const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const { chromium, expect } = require('@playwright/test');
const { url, propertyId, tenantId, title, sessions } = JSON.parse(
  fs.readFileSync(0, 'utf8').trim(),
);
const root = path.resolve('frontend/dist/frontend/browser');
const log = (...args) => console.log(...args);
const artifacts = process.env.LUXE_EVIDENCE;
if (artifacts) fs.mkdirSync(artifacts, { recursive: true });
const snap = async (page, name) => {
  if (artifacts)
    await page.screenshot({ path: path.join(artifacts, name + '.png'), animations: 'disabled' });
};
async function open(browser, i) {
  const ctx = await browser.newContext({
    viewport: i === 2 ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    locale: 'vi-VN',
    permissions: ['microphone'],
  });
  await ctx.route('**/*', (route) => {
    const uri = new URL(route.request().url());
    if (uri.origin !== url) return route.abort();
    const p = decodeURIComponent(uri.pathname);
    if (/^\/(api|hubs|health)\//.test(p)) return route.continue();
    const fp = path.resolve(root, '.' + p);
    if (!fp.startsWith(root + path.sep)) return route.abort();
    if (fs.existsSync(fp) && fs.statSync(fp).isFile()) return route.fulfill({ path: fp });
    if (route.request().isNavigationRequest())
      return route.fulfill({ path: path.join(root, 'index.html') });
    return route.fulfill({ status: 404, body: '' });
  });
  const p = await ctx.newPage();
  p.setDefaultTimeout(16000);
  await p.addInitScript(
    ({ token, propertyId, tenantId, i }) => {
      if (window !== window.top) return;
      sessionStorage.setItem('hotel_saas_access_token', token);
      if (i === 0) {
        sessionStorage.setItem('hotel_saas_active_property_id', propertyId);
        sessionStorage.setItem('hotelsaas_context_mode', 'branch');
        sessionStorage.setItem(
          'hotel_saas_memberships',
          JSON.stringify([
            {
              tenantId,
              propertyId,
              roleName: 'Manager',
              propertyName: 'Hải Vân',
              propertyCode: 'HV',
            },
          ]),
        );
      }
      window.audioTracks = [];
      window.peers = [];
      window.iceErrors = [];
      const m = navigator.mediaDevices,
        get = m.getUserMedia.bind(m);
      m.getUserMedia = async (opt) => {
        const s = await get(opt);
        window.audioTracks.push(...s.getAudioTracks());
        return s;
      };
      const Peer = window.RTCPeerConnection;
      window.RTCPeerConnection = class extends Peer {
        constructor(...a) {
          super(...a);
          this.addEventListener('icecandidateerror', (event) => {
          window.iceErrors.push(event.errorCode);
        });
        window.peers.push(this);
        }
      };
    },
    { token: sessions[i], propertyId, tenantId, i },
  );
  await p.goto(url + (i === 2 ? '/booking/lookup' : '/support-inbox'), {
    waitUntil: 'domcontentloaded',
  });
  return p;
}
async function measure(p) {
  return p.evaluate(async () => {
    const stats = await window.peers.at(-1)?.getStats();
    const entries = [...(stats?.values() || [])];
    const pairId = entries.find((r) => r.type === 'transport')?.selectedCandidatePairId;
    const pair = stats?.get(pairId);
    const route = stats?.get(pair?.localCandidateId)?.candidateType;
    const policy = window.peers.at(-1)?.getConfiguration().iceTransportPolicy;
    return entries
      .filter((r) => r.kind === 'audio' && r.type === 'inbound-rtp')
      .map((r) => ({
        bytes: r.bytesReceived,
        packets: r.packetsReceived,
        energy: r.totalAudioEnergy,
        route,
        policy,
      }))[0];
  });
}
async function live() {
  assert(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(url).hostname));
  const browser = await chromium.launch({
    args: [
      '--use-fake-device-for-media-stream',
      '--allow-loopback-in-peer-connection',
      '--use-fake-ui-for-media-stream',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
  let pages = [];
  try {
    pages = await Promise.all([0, 1].map((i) => open(browser, i)));
    const [lan, minh] = pages;
    await Promise.all(pages.map((p) => p.getByText(title, { exact: true }).first().click()));
    await expect(lan.getByTestId('support-call')).toBeEnabled({ timeout: 20000 });
    await lan.getByTestId('support-call').click();
    await minh.getByRole('button', { name: /Nghe máy|Answer/ }).click();
    const samples = [];
    for (const p of pages) {
      await expect
        .poll(async () => (await measure(p))?.packets || 0, { timeout: 21000 })
        .toBeGreaterThan(20);
      const sample = await measure(p);
      samples.push(sample);
      assert(sample.bytes > 0 && sample.energy > 0);
      if (sample.policy === 'relay') assert.equal(sample.route, 'relay');
      log('inbound', JSON.stringify(sample));
    }
    await lan.getByTestId('support-message').fill('Đang nói chuyện và vẫn nhắn được');
    await lan.getByTestId('support-send').click();
    await minh.getByText('Đang nói chuyện và vẫn nhắn được').first().waitFor();
    await expect(lan.getByTestId('support-send')).toBeInViewport({ ratio: 1 });
    await expect(lan.getByTestId('support-message')).toBeInViewport({ ratio: 1 });
    await snap(lan, 'call-connected');
    await minh.getByRole('button', { name: /Kết thúc|Hang up/ }).click();
    for (const p of pages) {
      await p.waitForFunction(
        () =>
          window.audioTracks.length && window.audioTracks.every((t) => t.readyState === 'ended'),
      );
      log('tracks ended', await p.evaluate(() => window.audioTracks.length));
    }
    await lan.reload();
    await lan.getByText(title, { exact: true }).first().click();
    await expect(lan.getByText('Đang nói chuyện và vẫn nhắn được')).toHaveCount(1);
    log('reloaded ok');
    const guest = await open(browser, 2);
    pages.push(guest);
    await guest.getByTestId('ai-fab').waitFor();
    await snap(guest, 'assistant');
    await guest.getByTestId('ai-fab').click();
    const panel = guest.getByTestId('ai-chat-panel');
    const box = panel.getByRole('textbox');
    await expect(box).toBeVisible();
    await snap(guest, 'opening');
    await box.fill('Ở Đà Nẵng nên đi biển nào?');
    await box.press('Enter');
    await panel
      .getByText(/Mỹ Khê/)
      .first()
      .waitFor();
    const height = (await panel.boundingBox()).height;
    log('chat height', height);
    assert(Math.abs(height - 844 * 0.85) < 2);
    await panel.locator('img').first().waitFor();
    await guest.waitForFunction(() =>
      [...document.querySelectorAll('[data-testid="ai-chat-panel"] img')].some(
        (img) => img.naturalWidth > 0,
      ),
    );
    await snap(guest, 'chat-real');
    await guest.reload();
    await guest.getByTestId('ai-fab').click();
    await guest.getByTestId('ai-history').click();
    await guest.getByTestId('ai-chat-resume').first().click();
    await panel
      .getByText(/Mỹ Khê/)
      .first()
      .waitFor();
    log('chat restored');
    if (artifacts)
      fs.writeFileSync(
        path.join(artifacts, 'voice-check.json'),
        JSON.stringify(samples, null, 2) + '\n',
      );
  } catch (e) {
    for (const [idx, p] of pages.entries()) {
      const state = await p.evaluate(async () => {
        const peer = window.peers.at(-1);
        const stats = await peer?.getStats();
        const candidates = [...(stats?.values() || [])]
          .filter((r) => ['local-candidate', 'remote-candidate'].includes(r.type))
          .map((r) => [r.type, r.candidateType, r.relayProtocol]);
        return {
          state: peer?.connectionState,
          policy: peer?.getConfiguration().iceTransportPolicy,
          errors: window.iceErrors,
          candidates,
        };
      });
      log('Transport', idx, JSON.stringify(state));
      await snap(p, 'inspect' + idx);
    }
    throw e;
  } finally {
    await browser.close();
  }
}
live()
  .then(() => log('PASS'))
  .catch((e) => {
    log(String(e).slice(0, 460));
    process.exitCode = 1;
  });
