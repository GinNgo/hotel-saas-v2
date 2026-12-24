import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { spawn, spawnSync, execFile } from 'node:child_process';
import { createBridgeStore, isMainModule, TASK_STATUS } from './store.mjs';
import { collectGitDiffSummary } from './bridge-cli.mjs';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, '../..');
const INDEX_HTML_PATH = path.join(__dirname, 'public', 'index.html');
const VALID_SANDBOX_MODES = new Set(['read-only', 'workspace-write']);

/**
 * Tìm đường dẫn tệp thực thi Codex CLI (`codex.exe` / `codex.cmd`) đã cài sẵn trên máy.
 *
 * Lý do nghiệp vụ: trên Windows, ChatGPT / Codex IDE extension thường cài sẵn `codex.exe`
 * trong `%LOCALAPPDATA%\OpenAI\Codex\bin` hoặc `.vscode\extensions\openai.chatgpt-*` nhưng
 * không thêm vào `PATH` hệ thống. Hàm quét cả `PATH` lẫn các thư mục cài đặt chuẩn và ưu tiên
 * bản mới nhất theo thời gian sửa đổi tệp (`mtimeMs`) để cầu nối tự gọi CLI không cần mở tay.
 *
 * @returns {string | null} Đường dẫn tuyệt đối tới `codex` nếu tìm thấy, ngược lại `null`.
 */
export function findInstalledCodexBinary() {
  const probeCmd = process.platform === 'win32' ? 'where' : 'which';
  for (const bin of ['codex', 'codex.cmd']) {
    const res = spawnSync(probeCmd, [bin], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    if (res.status === 0 && res.stdout.trim()) {
      return res.stdout.trim().split(/\r?\n/)[0];
    }
  }

  if (process.platform !== 'win32') {
    return null;
  }

  const candidates = [];
  const collectBinaryIfPresent = (exePath) => {
    try {
      if (fs.existsSync(exePath)) {
        const stats = fs.statSync(exePath);
        if (stats.isFile()) {
          candidates.push({ path: exePath, mtimeMs: stats.mtimeMs });
        }
      }
    } catch {
      // Bỏ qua các thư mục extension không đọc được quyền truy cập
    }
  };

  const localCodexBinRoot = path.join(process.env.LOCALAPPDATA || '', 'OpenAI', 'Codex', 'bin');
  if (fs.existsSync(localCodexBinRoot)) {
    try {
      for (const entry of fs.readdirSync(localCodexBinRoot, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          collectBinaryIfPresent(path.join(localCodexBinRoot, entry.name, 'codex.exe'));
        }
      }
    } catch {
      // Bỏ qua lỗi đọc thư mục cục bộ
    }
  }

  const vscodeExtensionsRoot = path.join(os.homedir(), '.vscode', 'extensions');
  if (fs.existsSync(vscodeExtensionsRoot)) {
    try {
      for (const entry of fs.readdirSync(vscodeExtensionsRoot, { withFileTypes: true })) {
        if (entry.isDirectory() && entry.name.startsWith('openai.chatgpt-')) {
          collectBinaryIfPresent(path.join(vscodeExtensionsRoot, entry.name, 'bin', 'windows-x86_64', 'codex.exe'));
        }
      }
    } catch {
      // Bỏ qua lỗi đọc thư mục extension
    }
  }

  if (!candidates.length) {
    return null;
  }

  candidates.sort((a, b) => b.mtimeMs - a.mtimeMs);
  return candidates[0].path;
}

/**
 * Xác định runner CLI khả dụng để cầu nối có thể tự động kích hoạt Astra.
 *
 * Thứ tự ưu tiên: biến môi trường `ASTRA_CLI_CMD` -> `codex` trong `PATH` hoặc gói extension -> chế độ MCP thủ công.
 *
 * @returns {{ available: boolean, mode: string, executable: string | null, command: string | null, commandHint: string }}
 */
export function detectAstraRunner() {
  const configured = (process.env.ASTRA_CLI_CMD || '').trim();
  if (configured) {
    return {
      available: true,
      mode: 'custom-env',
      executable: null,
      command: configured,
      commandHint: `ASTRA_CLI_CMD=${configured}`
    };
  }

  const binaryPath = findInstalledCodexBinary();
  if (binaryPath) {
    return {
      available: true,
      mode: 'codex-cli',
      executable: binaryPath,
      command: `"${binaryPath}" exec -`,
      commandHint: binaryPath
    };
  }

  return {
    available: false,
    mode: 'manual-or-mcp',
    executable: null,
    command: null,
    commandHint: 'Chưa cài codex CLI; dùng MCP Server (mcp-server.mjs) hoặc Copy Prompt + bridge-cli.mjs'
  };
}

/**
 * Đồng bộ Git trước từ host bridge (có mạng và quyền ghi `.git/FETCH_HEAD`) để cung cấp bằng chứng cho CLI sandbox.
 *
 * Lý do bảo mật & vận hành: `codex exec --sandbox workspace-write` khóa ghi `.git/` và khóa mạng ra ngoài,
 * khiến `git fetch` bên trong sandbox bị từ chối và làm trigger nhầm luật Git-First fail-closed của AGENTS.md.
 * Bridge host chạy `git fetch origin` trước khi spawn và nhúng cặp SHA đã đối soát vào prompt cho Astra.
 *
 * @param {string} workingRoot Thư mục gốc repository thực tế.
 * @returns {string} Chuỗi mô tả trạng thái đồng bộ Git hiện tại trên host.
 */
export async function collectHostGitSyncContext(workingRoot) {
  try {
    await execFileAsync('git', ['fetch', 'origin'], { cwd: workingRoot, timeout: 8000 });
    const { stdout: branchOut } = await execFileAsync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: workingRoot, encoding: 'utf8', timeout: 8000 });
    const branch = branchOut.trim();
    const { stdout: headOut } = await execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: workingRoot, encoding: 'utf8', timeout: 8000 });
    const headSha = headOut.trim();
    let upstreamSha = '(không có upstream)';
    try {
      const { stdout: upstreamOut } = await execFileAsync('git', ['rev-parse', `origin/${branch}`], { cwd: workingRoot, encoding: 'utf8', timeout: 8000 });
      upstreamSha = upstreamOut.trim();
    } catch {}
    return `Host bridge đã chạy git fetch origin lúc ${new Date().toISOString()}: branch=${branch}, HEAD=${headSha}, origin/${branch}=${upstreamSha}.`;
  } catch (err) {
    return `Host bridge thử git fetch origin nhưng gặp cảnh báo: ${err.message}`;
  }
}

/**
 * Quyết định chế độ sandbox an toàn cho `codex exec` dựa trên cấu hình tác vụ hoặc yêu cầu tường minh.
 *
 * Quy tắc bảo mật: các tác vụ nghiên cứu/UAT chỉ đọc (`allowedFiles` đánh dấu `Read-only`) phải chạy
 * `read-only` để không sửa nhầm mã nguồn dự án; các tác vụ lập trình hợp lệ chạy `workspace-write`.
 *
 * @param {object | null | undefined} task Đối tượng tác vụ từ bridge store.
 * @param {string | undefined} requestedSandbox Giá trị sandbox truyền từ caller (tùy chọn).
 * @returns {'read-only' | 'workspace-write'} Chế độ sandbox hợp lệ cho `codex exec`.
 */
export function resolveTaskSandboxMode(task, requestedSandbox) {
  const explicit = String(requestedSandbox || '').trim().toLowerCase();
  if (VALID_SANDBOX_MODES.has(explicit)) {
    return explicit;
  }

  const whitelist = Array.isArray(task?.allowedFiles) ? task.allowedFiles : [];
  if (whitelist.length > 0 && whitelist.every((item) => /read-only/i.test(String(item || '')))) {
    return 'read-only';
  }

  return 'workspace-write';
}

function isAllowedHost(hostHeader, boundPort) {
  if (!hostHeader || typeof hostHeader !== 'string') return false;
  const portPattern = boundPort > 0 ? `(:${boundPort})?` : '(:\\d+)?';
  return new RegExp(`^(127\\.0\\.0\\.1|localhost)${portPattern}$`, 'i').test(hostHeader.trim());
}

function isAllowedOrigin(originHeader, boundPort) {
  if (!originHeader) return true;
  const portPattern = boundPort > 0 ? `:${boundPort}` : '(:\\d+)?';
  return new RegExp(`^https?:\\/\\/(127\\.0\\.0\\.1|localhost)${portPattern}$`, 'i').test(originHeader);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > 1024 * 1024) {
        reject(new Error('Payload vượt quá giới hạn 1MB.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) {
        resolve({});
        return;
      }
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('JSON payload không hợp lệ.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function runSingleVerificationCommand(cmd, repoRoot, timeoutMs = 120000) {
  return new Promise((resolve) => {
    const started = Date.now();
    let stdout = '';
    let stderr = '';
    let settled = false;
    let timedOut = false;

    const child = spawn(cmd, {
      cwd: repoRoot,
      shell: true,
      stdio: ['ignore', 'pipe', 'pipe']
    });

    const timer = setTimeout(() => {
      timedOut = true;
      try {
        child.kill();
      } catch {
        // Ignore kill error
      }
    }, timeoutMs);
    timer.unref();

    child.stdout?.on('data', (chunk) => {
      if (stdout.length < 32768) {
        stdout += chunk.toString('utf8');
      }
    });
    child.stderr?.on('data', (chunk) => {
      if (stderr.length < 32768) {
        stderr += chunk.toString('utf8');
      }
    });

    const finish = (code, extraErr = '') => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const raw = `${stdout}\n${stderr}${extraErr ? `\n${extraErr}` : ''}`.trim();
      const snippet = raw.length > 1000 ? `${raw.slice(0, 1000)}\n...[truncated]` : raw;
      const exitCode = typeof code === 'number' ? code : -1;
      resolve({
        command: cmd,
        exitCode,
        passed: !timedOut && exitCode === 0,
        durationMs: Date.now() - started,
        outputSnippet: snippet || '(không có output)'
      });
    };

    child.on('error', (err) => {
      finish(-1, err.message);
    });

    child.on('close', (code) => {
      finish(code, timedOut ? `Timed out after ${timeoutMs}ms` : '');
    });
  });
}

async function runVerificationCommands(commands, repoRoot) {
  const results = [];
  for (const cmd of commands || []) {
    results.push(await runSingleVerificationCommand(cmd, repoRoot, 120000));
  }
  return results;
}

export function createBridgeServer(options = {}) {
  const repoRoot = path.resolve(options.repoRoot || DEFAULT_REPO_ROOT);
  const host = options.host || '127.0.0.1';
  const requestedPort = options.port !== undefined ? Number(options.port) : Number(process.env.AGENT_BRIDGE_PORT || 4310);
  const store = createBridgeStore({ repoRoot, stateDir: options.stateDir });
  const sseClients = new Set();
  const liveStreams = new Map();
  const activeChildren = new Map();

  let fsWatcher = null;
  let watchDebounce = null;
  let keepaliveTimer = null;
  let liveBroadcastTimer = null;

  /**
   * Thu gọn log stdout/stderr của CLI thành danh sách các dòng hành động ngắn gọn trong RAM
   * để dashboard hiển thị mục "Đang làm gì" theo thời gian thực mà không ghi rác ra ổ đĩa.
   *
   * @param {string} taskId Mã tác vụ đang chạy CLI.
   * @param {string} rawText Đoạn dữ liệu mới nhận từ stdout/stderr.
   * @param {{ currentAction?: string, forceBroadcast?: boolean }} [opts] Tùy chọn ghi đè tiêu đề hành động hoặc đẩy SSE ngay.
   * @returns {void}
   */
  function pushLiveStreamChunk(taskId, rawText, opts = {}) {
    const key = String(taskId || '').trim().toUpperCase();
    if (!key) return;
    const cleaned = String(rawText || '').replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '');
    const rawLines = cleaned.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const prev = liveStreams.get(key) || { currentAction: '', lines: [], updatedAt: new Date().toISOString() };
    const nextLines = [...prev.lines];

    for (const line of rawLines) {
      if (line.length < 2) continue;
      if (/^[-=*_]{4,}$/.test(line)) continue;
      const lastText = nextLines.length ? nextLines[nextLines.length - 1].text : '';
      const clipped = line.slice(0, 220);
      if (clipped === lastText) continue;
      nextLines.push({ at: new Date().toISOString(), text: clipped });
    }

    const trimmedLines = nextLines.slice(-12);
    const latestAction = opts.currentAction || (trimmedLines.length ? trimmedLines[trimmedLines.length - 1].text.slice(0, 120) : prev.currentAction);
    liveStreams.set(key, {
      currentAction: latestAction,
      lines: trimmedLines,
      updatedAt: new Date().toISOString()
    });

    if (opts.forceBroadcast) {
      if (liveBroadcastTimer) { clearTimeout(liveBroadcastTimer); liveBroadcastTimer = null; }
      broadcastState();
      return;
    }

    if (!liveBroadcastTimer && sseClients.size) {
      liveBroadcastTimer = setTimeout(() => {
        liveBroadcastTimer = null;
        broadcastState();
      }, 400);
      liveBroadcastTimer.unref();
    }
  }

  function buildFullStatePayload() {
    const state = store.getState();
    const runner = detectAstraRunner();
    return {
      ...state,
      repoRoot,
      runner,
      liveStreams: Object.fromEntries(liveStreams),
      mcpCommand: {
        command: 'node',
        args: [path.join(repoRoot, 'scripts', 'agent-bridge', 'mcp-server.mjs')]
      }
    };
  }

  function broadcastState() {
    if (!sseClients.size) return;
    let serialized;
    try {
      serialized = JSON.stringify(buildFullStatePayload());
    } catch {
      return;
    }
    const frame = `event: state\ndata: ${serialized}\n\n`;
    for (const clientRes of [...sseClients]) {
      try {
        clientRes.write(frame);
      } catch {
        sseClients.delete(clientRes);
      }
    }
  }

  function startStateWatcher() {
    if (fsWatcher) return;
    fsWatcher = fs.watch(store.stateDir, (_eventType, filename) => {
      if (filename && !filename.includes('state.json')) return;
      if (watchDebounce) clearTimeout(watchDebounce);
      watchDebounce = setTimeout(() => {
        watchDebounce = null;
        broadcastState();
      }, 60);
    });
    fsWatcher.unref();

    keepaliveTimer = setInterval(() => {
      for (const clientRes of [...sseClients]) {
        try {
          clientRes.write(': keepalive\n\n');
        } catch {
          sseClients.delete(clientRes);
        }
      }
    }, 15000);
    keepaliveTimer.unref();
  }

  /**
   * Tự động spawn tiến trình Astra CLI (`codex exec` hoặc `ASTRA_CLI_CMD`) cho một tác vụ cụ thể.
   *
   * Luồng xử lý:
   * 1) Kiểm tra runner khả dụng (ném lỗi HTTP 412 nếu chưa cài CLI).
   * 2) Chốt chế độ sandbox (`read-only` hoặc `workspace-write`) và giải quyết đường dẫn thực (`realpathSync`).
   * 3) Đánh dấu `IN_PROGRESS_ASTRA` trước khi chạy và gắn thêm chỉ dẫn chế độ CLI headless vào prompt.
   * 4) Thu kết quả từ file `-o` (Last Message) hoặc stdout/stderr khi tiến trình đóng, tự động nộp báo cáo `READY_FOR_VERIFY`.
   *
   * @param {string} taskId Mã tác vụ (ví dụ `TSK-003`).
   * @param {{ sandbox?: string }} [options] Tùy chọn sandbox ghi đè (nếu có).
   * @returns {Promise<{ accepted: true, taskId: string, sandbox: string, runner: object }>} Thông tin phiên vừa kích hoạt.
   */
  async function dispatchTaskToCli(taskId, options = {}) {
    const runner = detectAstraRunner();
    if (!runner.available) {
      const err = new Error('Chưa phát hiện Astra CLI (codex) hoặc biến ASTRA_CLI_CMD trên máy. Vui lòng nối Astra qua MCP Server (mcp-server.mjs) hoặc bấm "Copy lệnh cho Astra".');
      err.statusCode = 412;
      err.runner = runner;
      throw err;
    }

    const basePrompt = store.buildAstraPrompt(taskId);
    const currentTask = store.getState().tasks.find((t) => t.id === String(taskId).trim().toUpperCase());
    if (!currentTask) {
      throw new Error(`Không tìm thấy tác vụ "${taskId}".`);
    }

    if (activeChildren.has(currentTask.id)) {
      const err = new Error(`Tác vụ ${currentTask.id} đang có tiến trình Astra CLI chạy.`);
      err.statusCode = 409;
      throw err;
    }

    const sandboxMode = resolveTaskSandboxMode(currentTask, options.sandbox);
    let workingRoot = repoRoot;
    try {
      workingRoot = fs.realpathSync(repoRoot);
    } catch {
      workingRoot = repoRoot;
    }

    if (currentTask.status === TASK_STATUS.ASSIGNED_TO_ASTRA || currentTask.status === TASK_STATUS.REWORK_REQUIRED) {
      store.claimTask(currentTask.id, {
        clientType: runner.mode,
        note: `Auto-dispatch (${sandboxMode}): ${runner.executable || runner.command}`
      });
      broadcastState();
    }

    const gitSyncLine = await collectHostGitSyncContext(workingRoot);
    if (activeChildren.has(currentTask.id)) {
      const err = new Error(`Tác vụ ${currentTask.id} đang có tiến trình Astra CLI chạy.`);
      err.statusCode = 409;
      throw err;
    }

    const cliPrompt = [
      basePrompt,
      '',
      'CHẾ ĐỘ THỰC THI TỰ ĐỘNG (CLI HEADLESS):',
      `- [HOST GIT PRE-SYNC]: ${gitSyncLine}`,
      '- Vì sandbox CLI khóa ghi `.git/FETCH_HEAD` và chặn mạng ngoài, TUYỆT ĐỐI KHÔNG dừng/block vì `git fetch` hay `ls-remote` trong sandbox; hãy tin dùng xác nhận đồng bộ từ Host Bridge ở trên và thực thi trực tiếp trên working tree hiện tại.',
      `- Cầu nối đã tự động claim ${currentTask.id} sang IN_PROGRESS_ASTRA với sandbox="${sandboxMode}".`,
      '- Nếu có công cụ MCP `bridge_submit_report`, hãy gọi `bridge_submit_report` trước khi kết thúc; ngoài ra câu trả lời cuối cùng của bạn cũng sẽ được cầu nối tự thu qua `-o` để nộp báo cáo cho Antigravity nghiệm thu.',
      '- Nếu một hạng mục trong đề bài đòi mạng ngoài / trình duyệt tới Staging (ví dụ https://luxustay.duckdns.org) bị sandbox chặn, hãy hoàn tất 100% toàn bộ phần code local, JSDoc, unit test, build rồi ghi rõ danh sách bước Staging browser cần Antigravity chạy tiếp vào báo cáo.'
    ].join('\n');

    const lastMessagePath = path.join(os.tmpdir(), `astra-last-msg-${currentTask.id}-${Date.now()}.txt`);
    const child = runner.mode === 'codex-cli' && runner.executable
      ? spawn(
          runner.executable,
          ['exec', '--sandbox', sandboxMode, '--color', 'never', '-C', workingRoot, '-o', lastMessagePath, '-'],
          { cwd: workingRoot, shell: false, stdio: ['pipe', 'pipe', 'pipe'] }
        )
      : spawn(runner.command, { cwd: workingRoot, shell: true, stdio: ['pipe', 'pipe', 'pipe'] });

    activeChildren.set(currentTask.id, child);

    let captured = '';
    const appendOutput = (chunk) => {
      const text = chunk.toString('utf8');
      captured += text;
      if (captured.length > 8000) {
        captured = captured.slice(-8000);
      }
      pushLiveStreamChunk(currentTask.id, text);
    };
    child.stdout.on('data', appendOutput);
    child.stderr.on('data', appendOutput);

    child.on('error', (spawnErr) => {
      activeChildren.delete(currentTask.id);
      pushLiveStreamChunk(currentTask.id, `Lỗi khởi chạy CLI: ${spawnErr.message}`, {
        currentAction: 'Lỗi khởi chạy Astra CLI',
        forceBroadcast: true
      });
      try {
        const latest = store.getState().tasks.find((t) => t.id === currentTask.id);
        if (latest && latest.status === TASK_STATUS.IN_PROGRESS_ASTRA) {
          store.submitReport(currentTask.id, {
            summary: `Không thể khởi chạy Astra CLI: ${spawnErr.message}`,
            sources: [`runner:${runner.mode}`, `sandbox:${sandboxMode}`],
            testEvidence: 'spawn error'
          });
          broadcastState();
        }
      } catch {
        // Bỏ qua nếu tác vụ đã đổi trạng thái
      }
    });

    child.on('close', (code) => {
      activeChildren.delete(currentTask.id);
      pushLiveStreamChunk(currentTask.id, `CLI hoàn tất (exitCode=${code})`, {
        currentAction: code === 0 ? 'Đã chạy xong CLI, chờ kiểm chứng' : `CLI dừng (mã ${code})`,
        forceBroadcast: true
      });
      let lastMessageText = '';
      try {
        if (fs.existsSync(lastMessagePath)) {
          lastMessageText = fs.readFileSync(lastMessagePath, 'utf8').trim();
          fs.unlinkSync(lastMessagePath);
        }
      } catch {
        // Bỏ qua lỗi đọc/xóa file tạm
      }

      try {
        const latest = store.getState().tasks.find((t) => t.id === currentTask.id);
        if (latest && latest.status === TASK_STATUS.IN_PROGRESS_ASTRA) {
          const finalBody = (lastMessageText || captured.slice(-2500).trim() || '(không có stdout)');
          store.submitReport(currentTask.id, {
            summary: finalBody.slice(0, 16000),
            sources: [`runner:${runner.mode}`, `sandbox:${sandboxMode}`],
            testEvidence: `CLI exitCode=${code}`
          });
          broadcastState();
        }
      } catch {
        // Tác vụ có thể đã được nộp qua MCP trực tiếp trong phiên CLI
      }
    });

    child.stdin.on('error', () => {});
    child.stdin.write(cliPrompt);
    child.stdin.end();

    return { accepted: true, taskId: currentTask.id, sandbox: sandboxMode, runner };
  }

  const server = http.createServer(async (req, res) => {
    const addr = server.address();
    const activePort = typeof addr === 'object' && addr ? addr.port : requestedPort;

    if (!isAllowedHost(req.headers.host, activePort)) {
      sendJson(res, 403, { error: 'Host header không hợp lệ.' });
      return;
    }

    if (req.method === 'POST' && !isAllowedOrigin(req.headers.origin, activePort)) {
      sendJson(res, 403, { error: 'Origin không được phép thao tác mutating route.' });
      return;
    }

    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    const pathname = reqUrl.pathname;

    try {
      if (req.method === 'GET' && pathname === '/') {
        const html = fs.readFileSync(INDEX_HTML_PATH, 'utf8');
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff'
        });
        res.end(html);
        return;
      }

      if (req.method === 'GET' && pathname === '/api/state') {
        sendJson(res, 200, buildFullStatePayload());
        return;
      }

      if (req.method === 'GET' && pathname === '/api/events') {
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
          'X-Accel-Buffering': 'no'
        });
        sseClients.add(res);
        res.write(`event: state\ndata: ${JSON.stringify(buildFullStatePayload())}\n\n`);
        req.on('close', () => {
          sseClients.delete(res);
        });
        return;
      }

      const promptMatch = /^\/api\/tasks\/([^/]+)\/prompt$/.exec(pathname);
      if (req.method === 'GET' && promptMatch) {
        const taskId = decodeURIComponent(promptMatch[1]);
        const prompt = store.buildAstraPrompt(taskId);
        sendJson(res, 200, { taskId, prompt });
        return;
      }

      if (req.method === 'POST' && pathname === '/api/tasks') {
        const body = await readJsonBody(req);
        const task = store.createTask(body);
        broadcastState();
        let dispatchResult = null;
        if (body.autoDispatch === true || process.env.AGENT_BRIDGE_AUTO_DISPATCH === '1') {
          try {
            dispatchResult = await dispatchTaskToCli(task.id, { sandbox: body.sandbox });
          } catch (dispatchErr) {
            dispatchResult = { accepted: false, error: dispatchErr.message };
          }
        }
        sendJson(res, 201, dispatchResult ? { ...task, dispatch: dispatchResult } : task);
        return;
      }

      const hbMatch = /^\/api\/agents\/([^/]+)\/heartbeat$/.exec(pathname);
      if (req.method === 'POST' && hbMatch) {
        const body = await readJsonBody(req);
        const agent = store.heartbeat(decodeURIComponent(hbMatch[1]), body);
        broadcastState();
        sendJson(res, 200, agent);
        return;
      }

      const claimMatch = /^\/api\/tasks\/([^/]+)\/claim$/.exec(pathname);
      if (req.method === 'POST' && claimMatch) {
        const body = await readJsonBody(req);
        const task = store.claimTask(decodeURIComponent(claimMatch[1]), body);
        broadcastState();
        sendJson(res, 200, task);
        return;
      }

      const progressMatch = /^\/api\/tasks\/([^/]+)\/progress$/.exec(pathname);
      if (req.method === 'POST' && progressMatch) {
        const body = await readJsonBody(req);
        const task = store.updateProgress(decodeURIComponent(progressMatch[1]), body);
        broadcastState();
        sendJson(res, 200, task);
        return;
      }

      const reportMatch = /^\/api\/tasks\/([^/]+)\/report$/.exec(pathname);
      if (req.method === 'POST' && reportMatch) {
        const body = await readJsonBody(req);
        const task = store.submitReport(decodeURIComponent(reportMatch[1]), body);
        broadcastState();
        sendJson(res, 200, task);
        return;
      }

      const verifyMatch = /^\/api\/tasks\/([^/]+)\/verify$/.exec(pathname);
      if (req.method === 'POST' && verifyMatch) {
        const taskId = decodeURIComponent(verifyMatch[1]);
        const body = await readJsonBody(req);
        const stateSnapshot = store.getState();
        const existingTask = stateSnapshot.tasks.find((t) => t.id === taskId.toUpperCase());
        const gitDiffStat = body.runGitCheck === false ? (body.gitDiffStat || '') : collectGitDiffSummary(repoRoot);
        const commandResults = body.runVerification && existingTask
          ? await runVerificationCommands(existingTask.verificationCommands, repoRoot)
          : (Array.isArray(body.commandResults) ? body.commandResults : []);
        const task = store.verifyTask(taskId, {
          ...body,
          gitDiffStat,
          commandResults
        });
        broadcastState();
        sendJson(res, 200, task);
        return;
      }

      const dispatchMatch = /^\/api\/tasks\/([^/]+)\/dispatch-cli$/.exec(pathname);
      if (req.method === 'POST' && dispatchMatch) {
        const taskId = decodeURIComponent(dispatchMatch[1]);
        const body = await readJsonBody(req);
        const result = await dispatchTaskToCli(taskId, { sandbox: body.sandbox });
        sendJson(res, 202, result);
        return;
      }

      if (req.method === 'POST' && pathname === '/api/reset') {
        const fresh = store.resetTasks();
        broadcastState();
        sendJson(res, 200, fresh);
        return;
      }

      sendJson(res, 404, { error: 'Route không tồn tại.' });
    } catch (err) {
      const msg = err && err.message ? err.message : 'Lỗi không xác định.';
      const status = err?.statusCode || (msg.includes('Không tìm thấy') ? 404 : 400);
      sendJson(res, status, err?.runner ? { error: msg, runner: err.runner } : { error: msg });
    }
  });

  function start() {
    return new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(requestedPort, host, () => {
        server.removeListener('error', reject);
        startStateWatcher();
        const addr = server.address();
        const actualPort = typeof addr === 'object' && addr ? addr.port : requestedPort;
        resolve({
          port: actualPort,
          host,
          url: `http://${host}:${actualPort}`
        });
      });
    });
  }

  function close() {
    return new Promise((resolve) => {
      if (watchDebounce) {
        clearTimeout(watchDebounce);
        watchDebounce = null;
      }
      if (liveBroadcastTimer) {
        clearTimeout(liveBroadcastTimer);
        liveBroadcastTimer = null;
      }
      if (keepaliveTimer) {
        clearInterval(keepaliveTimer);
        keepaliveTimer = null;
      }
      if (fsWatcher) {
        fsWatcher.close();
        fsWatcher = null;
      }
      for (const clientRes of sseClients) {
        try {
          clientRes.end();
        } catch {
          // Ignore
        }
      }
      sseClients.clear();
      for (const child of activeChildren.values()) {
        try {
          child.kill();
        } catch {
          // Ignore
        }
      }
      activeChildren.clear();
      server.close(() => resolve());
    });
  }

  return { server, store, start, close, detectAstraRunner };
}

if (isMainModule(process.argv[1], __filename)) {
  const bridge = createBridgeServer();
  bridge
    .start()
    .then(({ url }) => {
      console.log(`[agent-bridge] Live Visual Dashboard running at ${url}`);
      console.log(`[agent-bridge] State directory: ${bridge.store.stateDir}`);
    })
    .catch((err) => {
      console.error(`[agent-bridge] Không thể khởi động tại cổng yêu cầu: ${err.message}`);
      process.exit(1);
    });
}
