const assert = require('node:assert/strict');
const http = require('node:http');
const { once } = require('node:events');
const { test } = require('node:test');

async function listen(server, t) {
  server.listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');
  return 'http://127.0.0.1:' + server.address().port;
}

test('forwards only the readiness probe, preserving JSON and status independently of liveness', async t => {
  const paths = [];
  const upstream = http.createServer((req, res) => {
    paths.push(req.url);
    const ready = paths.length === 1;
    res.writeHead(ready ? 200 : 503, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(ready
      ? { status: 'ready', database: 'connected' }
      : { status: 'degraded', database: 'unreachable' }));
  });
  const previous = process.env.BACKEND_API_URL;
  t.after(() => {
    if (previous === undefined) delete process.env.BACKEND_API_URL;
    else process.env.BACKEND_API_URL = previous;
  });
  process.env.BACKEND_API_URL = await listen(upstream, t);
  const frontend = await listen(require('./prod-server'), t);
  const ready = await fetch(frontend + '/health/ready');
  assert.equal(ready.status, 200);
  assert.match(ready.headers.get('content-type'), /application\/json/);
  assert.deepEqual(await ready.json(), { status: 'ready', database: 'connected' });
  const degraded = await fetch(frontend + '/health/ready?check=1');
  assert.equal(degraded.status, 503);
  assert.deepEqual(await degraded.json(), { status: 'degraded', database: 'unreachable' });
  const local = await fetch(frontend + '/healthz');
  assert.equal((await local.json()).status, 'ok');
  for (const path of ['/health/details', '/health/ready/extra', '/dashboard']) {
    const page = await fetch(frontend + path);
    assert.match(page.headers.get('content-type'), /text\/html/);
    await page.text();
  }
  assert.deepEqual(paths, ['/health/ready', '/health/ready?check=1']);
});
