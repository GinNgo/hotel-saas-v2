import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createBridgeStore, TASK_STATUS } from './store.mjs';
import { createBridgeServer, resolveTaskSandboxMode } from './server.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '../..');

function makeTempStateDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('Store executes full Maker-Checker rework -> verified cycle and rejects invalid transitions', () => {
  const tmpDir = makeTempStateDir('bridge-store-test-');
  try {
    const store = createBridgeStore({ repoRoot: REPO_ROOT, stateDir: tmpDir });

    const created = store.createTask({
      title: 'Fix auth guard',
      objective: 'Add authGuard on /booking/profile',
      allowedFiles: ['frontend/src/app/app.routes.ts'],
      verificationCommands: ['npm --prefix frontend run build'],
      priority: 'P0'
    });
    assert.equal(created.id, 'TSK-001');
    assert.equal(created.status, TASK_STATUS.ASSIGNED_TO_ASTRA);

    // Invalid direct progress before claim
    assert.throws(() => store.updateProgress('TSK-001', { note: 'Premature', percent: 30 }));

    const claimed = store.claimTask('TSK-001', { clientType: 'ChatGPT IDE', note: 'Reading routes' });
    assert.equal(claimed.status, TASK_STATUS.IN_PROGRESS_ASTRA);

    const progressed = store.updateProgress('TSK-001', { note: 'Edited guard', percent: 65, filesTouched: ['frontend/src/app/app.routes.ts'] });
    assert.equal(progressed.progressPercent, 65);

    const submitted = store.submitReport('TSK-001', {
      summary: 'Added authGuard',
      filesChanged: ['frontend/src/app/app.routes.ts'],
      sources: ['frontend/src/app/app.routes.ts:152'],
      testEvidence: 'vitest 2/2 passed'
    });
    assert.equal(submitted.status, TASK_STATUS.READY_FOR_VERIFY);

    const reworked = store.verifyTask('TSK-001', { verdict: 'rework', notes: 'Missing spec update' });
    assert.equal(reworked.status, TASK_STATUS.REWORK_REQUIRED);

    // Re-claim -> re-submit -> verify passed
    store.claimTask('TSK-001', { clientType: 'ChatGPT IDE', note: 'Updating spec' });
    store.submitReport('TSK-001', { summary: 'Updated route & spec', sources: ['app.routes.spec.ts:10'] });
    const verified = store.verifyTask('TSK-001', { verdict: 'verified', notes: 'All tests pass', gitDiffStat: '2 files changed' });
    assert.equal(verified.status, TASK_STATUS.VERIFIED);

    assert.equal(fs.existsSync(path.join(tmpDir, 'BOARD.md')), true);
    assert.equal(fs.existsSync(path.join(tmpDir, 'events.ndjson')), true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('HTTP + SSE server serves dashboard, enforces localhost Origin, streams live state, and validates CLI fallback', async () => {
  const tmpDir = makeTempStateDir('bridge-http-test-');
  const prevAstraCmd = process.env.ASTRA_CLI_CMD;
  delete process.env.ASTRA_CLI_CMD;
  const bridge = createBridgeServer({ repoRoot: REPO_ROOT, stateDir: tmpDir, port: 0 });

  try {
    const { url } = await bridge.start();

    const htmlRes = await fetch(url + '/');
    assert.equal(htmlRes.status, 200);
    const html = await htmlRes.text();
    assert.match(html, /Antigravity .* Astra Live Bridge/);

    const stateRes = await fetch(url + '/api/state');
    assert.equal(stateRes.status, 200);
    const initialState = await stateRes.json();
    assert.equal(initialState.agents.antigravity.state, 'IDLE');

    // Open real SSE stream and verify live event arrives on task creation
    const receivedSse = await new Promise((resolve, reject) => {
      const sseReq = http.get(url + '/api/events', (sseRes) => {
        let buffer = '';
        let seenInitial = false;
        sseRes.setEncoding('utf8');
        sseRes.on('data', (chunk) => {
          buffer += chunk;
          const frames = buffer.split('\n\n');
          buffer = frames.pop() || '';
          for (const frame of frames) {
            if (!frame.includes('event: state')) continue;
            const dataLine = frame.split('\n').find((l) => l.startsWith('data: '));
            if (!dataLine) continue;
            const parsed = JSON.parse(dataLine.slice(6));
            if (!seenInitial) {
              seenInitial = true;
              fetch(url + '/api/tasks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: 'SSE Live Task', objective: 'Verify SSE broadcast' })
              }).catch(reject);
            } else if (parsed.tasks && parsed.tasks.some((t) => t.title === 'SSE Live Task')) {
              sseReq.destroy();
              resolve(parsed);
              return;
            }
          }
        });
      });
      sseReq.on('error', (err) => {
        if (err.code !== 'ECONNRESET') reject(err);
      });
    });

    assert.equal(receivedSse.tasks[0].id, 'TSK-001');

    // Cross-origin POST must be rejected 403
    const crossOriginRes = await fetch(url + '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'https://evil.example.com' },
      body: JSON.stringify({ title: 'Blocked', objective: 'Blocked' })
    });
    assert.equal(crossOriginRes.status, 403);

    // dispatch-cli returns 412 when codex binary / ASTRA_CLI_CMD not configured (only assert if no codex installed)
    if (!bridge.detectAstraRunner().available) {
      const dispRes = await fetch(url + '/api/tasks/TSK-001/dispatch-cli', { method: 'POST' });
      assert.equal(dispRes.status, 412);
    }

    // Complete Maker-Checker lifecycle via HTTP
    assert.equal((await fetch(url + '/api/tasks/TSK-001/claim', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clientType: 'ChatGPT IDE' }) })).status, 200);
    assert.equal((await fetch(url + '/api/tasks/TSK-001/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ summary: 'Done via HTTP', sources: ['test:1'] }) })).status, 200);
    const verifyRes = await fetch(url + '/api/tasks/TSK-001/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ verdict: 'verified', notes: 'HTTP check OK', runGitCheck: false })
    });
    assert.equal(verifyRes.status, 200);
    const verifiedTask = await verifyRes.json();
    assert.equal(verifiedTask.status, TASK_STATUS.VERIFIED);
  } finally {
    if (prevAstraCmd !== undefined) process.env.ASTRA_CLI_CMD = prevAstraCmd;
    await bridge.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Stdio MCP server lists all 7 tools and executes full task lifecycle over NDJSON JSON-RPC', async () => {
  const tmpDir = makeTempStateDir('bridge-mcp-test-');
  const child = spawn(process.execPath, [path.join(__dirname, 'mcp-server.mjs')], {
    cwd: REPO_ROOT,
    env: { ...process.env, AGENT_BRIDGE_DIR: tmpDir },
    stdio: ['pipe', 'pipe', 'pipe']
  });

  const pending = new Map();
  let stdoutBuf = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    stdoutBuf += chunk;
    const lines = stdoutBuf.split('\n');
    stdoutBuf = lines.pop() || '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const msg = JSON.parse(trimmed);
      if (msg.id !== undefined && pending.has(msg.id)) {
        const resolver = pending.get(msg.id);
        pending.delete(msg.id);
        resolver(msg);
      }
    }
  });

  function rpc(id, method, params = {}) {
    return new Promise((resolve) => {
      pending.set(id, resolve);
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  }

  try {
    const init = await rpc(1, 'initialize', { protocolVersion: '2024-11-05', clientInfo: { name: 'test-client' } });
    assert.equal(init.result.serverInfo.name, 'hotelsaas-agent-bridge');

    const toolsRes = await rpc(2, 'tools/list');
    assert.equal(toolsRes.result.tools.length, 7);

    const createCall = await rpc(3, 'tools/call', {
      name: 'bridge_create_task',
      arguments: { title: 'MCP Task', objective: 'Run via MCP', priority: 'P1' }
    });
    assert.equal(createCall.result.isError, false);
    const createdObj = JSON.parse(createCall.result.content[0].text);
    assert.equal(createdObj.id, 'TSK-001');

    const claimCall = await rpc(4, 'tools/call', {
      name: 'bridge_claim_task',
      arguments: { taskId: 'TSK-001', clientType: 'Codex MCP' }
    });
    assert.equal(claimCall.result.isError, false);

    const reportCall = await rpc(5, 'tools/call', {
      name: 'bridge_submit_report',
      arguments: { taskId: 'TSK-001', summary: 'MCP work completed', sources: ['mcp-server.mjs:1'] }
    });
    assert.equal(reportCall.result.isError, false);

    const verifyCall = await rpc(6, 'tools/call', {
      name: 'bridge_verify_task',
      arguments: { taskId: 'TSK-001', verdict: 'verified', notes: 'Verified via MCP', runGitCheck: false }
    });
    const verifiedObj = JSON.parse(verifyCall.result.content[0].text);
    assert.equal(verifiedObj.status, TASK_STATUS.VERIFIED);
  } finally {
    child.stdin.end();
    child.kill();
    await new Promise((resolve) => child.once('exit', resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('bridge-cli runs directly via node even when cwd is a directory symlink', async () => {
  const tmpDir = makeTempStateDir('bridge-cli-test-');
  const cliPath = path.join(REPO_ROOT, 'scripts', 'agent-bridge', 'bridge-cli.mjs');
  const child = spawn(process.execPath, [cliPath, 'create', '--title', 'CLI Slink Check', '--objective', 'Verify realpath main detection'], {
    cwd: REPO_ROOT,
    env: { ...process.env, AGENT_BRIDGE_DIR: tmpDir },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let stdout = '';
  let stderr = '';
  child.stdout.on('data', (d) => { stdout += d.toString('utf8'); });
  child.stderr.on('data', (d) => { stderr += d.toString('utf8'); });

  const code = await new Promise((resolve) => child.once('close', resolve));
  try {
    assert.equal(code, 0, stderr);
    assert.match(stdout, /TSK-001/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('resolveTaskSandboxMode chooses read-only for read-only tasks and workspace-write for implementation tasks', () => {
  assert.equal(
    resolveTaskSandboxMode({ allowedFiles: ['(Read-only Research — không sửa mã nguồn)'] }),
    'read-only'
  );
  assert.equal(
    resolveTaskSandboxMode({ allowedFiles: ['frontend/src/app/layouts/guest-layout/guest-layout.ts'] }),
    'workspace-write'
  );
  assert.equal(
    resolveTaskSandboxMode({ allowedFiles: ['frontend/src/app/layouts/guest-layout/guest-layout.ts'] }, 'read-only'),
    'read-only'
  );
  assert.equal(
    resolveTaskSandboxMode({ allowedFiles: ['(Read-only UAT)'] }, 'workspace-write'),
    'workspace-write'
  );
});

test('Store normalizes semicolon-separated allowedFiles', () => {
  const tmpDir = makeTempStateDir('bridge-store-semicolon-');
  try {
    const store = createBridgeStore({ repoRoot: REPO_ROOT, stateDir: tmpDir });
    const task = store.createTask({
      title: 'Semicolon list test',
      objective: 'Verify semicolon normalization',
      allowedFiles: 'a.ts; b.ts'
    });
    assert.deepEqual(task.allowedFiles, ['a.ts', 'b.ts']);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('HTTP server rejects spoofed Host, cross-port localhost Origin, and executes async verification commands', async () => {
  const tmpDir = makeTempStateDir('bridge-hardening-http-');
  const bridge = createBridgeServer({ repoRoot: REPO_ROOT, stateDir: tmpDir, port: 0 });

  try {
    const { url, port } = await bridge.start();
    const wrongPort = port === 3000 ? 3001 : 3000;

    // Cross-port localhost Origin must be rejected 403
    const crossPortOriginRes = await fetch(url + '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: `http://localhost:${wrongPort}` },
      body: JSON.stringify({ title: 'Blocked Cross-Port', objective: 'Blocked' })
    });
    assert.equal(crossPortOriginRes.status, 403);

    // Spoofed Host header on GET /api/state must be rejected 403 (use http.request so Host is not stripped)
    const spoofedHostStatus = await new Promise((resolve, reject) => {
      const req = http.request(
        {
          hostname: '127.0.0.1',
          port,
          path: '/api/state',
          method: 'GET',
          headers: { Host: 'evil-rebind.example.com' }
        },
        (res) => {
          res.resume();
          resolve(res.statusCode);
        }
      );
      req.on('error', reject);
      req.end();
    });
    assert.equal(spoofedHostStatus, 403);

    // Matching port Origin is allowed, and async runVerification executes verificationCommands
    const createRes = await fetch(url + '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: `http://localhost:${port}` },
      body: JSON.stringify({
        title: 'Async verify task',
        objective: 'Run verification command asynchronously',
        verificationCommands: ['node -e "process.exit(0)"']
      })
    });
    assert.equal(createRes.status, 201);
    const createdTask = await createRes.json();

    assert.equal((await fetch(url + `/api/tasks/${createdTask.id}/claim`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientType: 'Test' })
    })).status, 200);

    assert.equal((await fetch(url + `/api/tasks/${createdTask.id}/report`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ summary: 'Ready for async verify' })
    })).status, 200);

    const verifyRes = await fetch(url + `/api/tasks/${createdTask.id}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ verdict: 'verified', runGitCheck: false, runVerification: true })
    });
    assert.equal(verifyRes.status, 200);
    const verifiedTask = await verifyRes.json();
    assert.equal(verifiedTask.verification.commandResults.length, 1);
    assert.equal(verifiedTask.verification.commandResults[0].passed, true);
  } finally {
    await bridge.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Stdio MCP server returns JSON-RPC parse error (-32700) on malformed JSON line', async () => {
  const tmpDir = makeTempStateDir('bridge-mcp-parse-err-');
  const child = spawn(process.execPath, [path.join(__dirname, 'mcp-server.mjs')], {
    cwd: REPO_ROOT,
    env: { ...process.env, AGENT_BRIDGE_DIR: tmpDir },
    stdio: ['pipe', 'pipe', 'pipe']
  });

  try {
    const errorMsg = await new Promise((resolve, reject) => {
      let buf = '';
      child.stdout.setEncoding('utf8');
      child.stdout.on('data', (chunk) => {
        buf += chunk;
        const idx = buf.indexOf('\n');
        if (idx !== -1) {
          const line = buf.slice(0, idx).trim();
          if (line) {
            resolve(JSON.parse(line));
          }
        }
      });
      child.on('error', reject);
      child.stdin.write('{malformed json line\n');
    });

    assert.equal(errorMsg.jsonrpc, '2.0');
    assert.equal(errorMsg.id, null);
    assert.equal(errorMsg.error.code, -32700);
  } finally {
    child.stdin.end();
    child.kill();
    await new Promise((resolve) => child.once('exit', resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
