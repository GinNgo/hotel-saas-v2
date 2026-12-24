import fs from 'node:fs';
import path from 'node:path';

export function isMainModule(entryPath, metaFilename) {
  if (!entryPath) return false;
  try {
    const left = fs.realpathSync(path.resolve(entryPath));
    const right = fs.realpathSync(path.resolve(metaFilename));
    return process.platform === 'win32' ? left.toLowerCase() === right.toLowerCase() : left === right;
  } catch {
    return false;
  }
}

export const TASK_STATUS = Object.freeze({
  ASSIGNED_TO_ASTRA: 'ASSIGNED_TO_ASTRA',
  IN_PROGRESS_ASTRA: 'IN_PROGRESS_ASTRA',
  READY_FOR_VERIFY: 'READY_FOR_VERIFY',
  VERIFIED: 'VERIFIED',
  REWORK_REQUIRED: 'REWORK_REQUIRED'
});

const AGENT_KEYS = new Set(['antigravity', 'astra']);
const VALID_PRIORITIES = new Set(['P0', 'P1', 'P2']);

const CLAIMABLE_STATES = new Set([TASK_STATUS.ASSIGNED_TO_ASTRA, TASK_STATUS.REWORK_REQUIRED]);
const PROGRESSABLE_STATES = new Set([TASK_STATUS.IN_PROGRESS_ASTRA]);
const REPORTABLE_STATES = new Set([
  TASK_STATUS.IN_PROGRESS_ASTRA,
  TASK_STATUS.ASSIGNED_TO_ASTRA,
  TASK_STATUS.REWORK_REQUIRED
]);
const VERIFIABLE_STATES = new Set([TASK_STATUS.READY_FOR_VERIFY, TASK_STATUS.IN_PROGRESS_ASTRA]);

/**
 * Normalizes array-like string inputs (array or comma/semicolon-separated string).
 */
function normalizeList(input) {
  if (!input) return [];
  const items = Array.isArray(input)
    ? input
    : String(input).split(/[,\n;]/);
  return [...new Set(items.map((x) => String(x || '').trim()).filter(Boolean))];
}

function nowIso() {
  return new Date().toISOString();
}

function createInitialState(timestamp = nowIso()) {
  return {
    version: 1,
    updatedAt: timestamp,
    agents: {
      antigravity: {
        name: 'Antigravity',
        role: 'Điều phối & Kiểm chứng',
        state: 'IDLE',
        currentTaskId: null,
        note: 'Sẵn sàng giao việc & kiểm chứng độc lập',
        clientType: 'Antigravity IDE',
        updatedAt: timestamp
      },
      astra: {
        name: 'Astra',
        role: 'Thực thi (ChatGPT IDE / CLI)',
        state: 'IDLE',
        currentTaskId: null,
        note: 'Đang chờ tác vụ từ cầu nối',
        clientType: 'ChatGPT IDE / CLI',
        updatedAt: timestamp
      }
    },
    tasks: [],
    activity: []
  };
}

/**
 * Writes text atomically via temp file + rename to avoid half-written JSON during fs.watch reads.
 */
function writeFileAtomic(filePath, content) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${filePath}.tmp.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}`;
  fs.writeFileSync(tmpPath, content, 'utf8');

  let lastErr = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      fs.renameSync(tmpPath, filePath);
      return;
    } catch (err) {
      lastErr = err;
      if (err && (err.code === 'EPERM' || err.code === 'EBUSY')) {
        const until = Date.now() + 15;
        while (Date.now() < until) {
          // Brief backoff for Windows file indexers / antivirus scanners
        }
        continue;
      }
      break;
    }
  }

  try {
    fs.writeFileSync(filePath, content, 'utf8');
  } finally {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // Best-effort temp cleanup
    }
  }

  if (lastErr && !fs.existsSync(filePath)) {
    throw lastErr;
  }
}

function renderBoardMarkdown(state) {
  const lines = [
    '# Dual-Agent Coordination Board (Antigravity ↔ Astra)',
    '',
    `Cập nhật lúc: \`${state.updatedAt}\``,
    '',
    '## Trạng thái Agent',
    '',
    '| Agent | Vai trò | Trạng thái | Task hiện tại | Ghi chú |',
    '| :--- | :--- | :--- | :--- | :--- |',
    `| **Antigravity** | ${state.agents.antigravity.role} | \`${state.agents.antigravity.state}\` | ${state.agents.antigravity.currentTaskId || '—'} | ${state.agents.antigravity.note} |`,
    `| **Astra** | ${state.agents.astra.role} | \`${state.agents.astra.state}\` | ${state.agents.astra.currentTaskId || '—'} | ${state.agents.astra.note} |`,
    '',
    '## Danh sách Tác vụ',
    ''
  ];

  if (!state.tasks.length) {
    lines.push('_Chưa có tác vụ nào._');
  } else {
    lines.push('| Mã | Ưu tiên | Tiêu đề | Trạng thái | Tiến độ | Kết quả kiểm chứng |');
    lines.push('| :--- | :---: | :--- | :--- | :---: | :--- |');
    for (const task of state.tasks) {
      const verdictText = task.verification
        ? `${task.verification.verdict.toUpperCase()}: ${task.verification.notes || '—'}`
        : '—';
      lines.push(
        `| \`${task.id}\` | ${task.priority} | ${task.title.replace(/\|/g, '/')} | \`${task.status}\` | ${task.progressPercent ?? 0}% | ${verdictText.replace(/\|/g, '/')} |`
      );
    }
  }

  lines.push('');
  return lines.join('\n');
}

/**
 * Creates a file-backed bridge store using pure Node.js built-ins.
 */
export function createBridgeStore(options = {}) {
  const repoRoot = path.resolve(options.repoRoot || process.cwd());
  const rawStateDir =
    options.stateDir ||
    (process.env.AGENT_BRIDGE_DIR ? path.resolve(repoRoot, process.env.AGENT_BRIDGE_DIR) : path.join(repoRoot, '.agent-bridge'));
  const stateDir = path.resolve(rawStateDir);
  const stateFilePath = path.join(stateDir, 'state.json');
  const boardFilePath = path.join(stateDir, 'BOARD.md');
  const eventsFilePath = path.join(stateDir, 'events.ndjson');

  function ensureStoreFiles() {
    fs.mkdirSync(stateDir, { recursive: true });
    if (!fs.existsSync(stateFilePath)) {
      const initial = createInitialState();
      writeFileAtomic(stateFilePath, JSON.stringify(initial, null, 2));
      writeFileAtomic(boardFilePath, renderBoardMarkdown(initial));
    }
  }

  function readState() {
    ensureStoreFiles();
    const raw = fs.readFileSync(stateFilePath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed.agents || !parsed.tasks || !parsed.activity) {
      throw new Error('Bridge state.json bị hỏng cấu trúc.');
    }
    return parsed;
  }

  function commitState(state, eventEntry = null) {
    const timestamp = nowIso();
    state.updatedAt = timestamp;
    if (eventEntry) {
      const fullEvent = {
        id: `evt-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
        at: timestamp,
        ...eventEntry
      };
      state.activity.push(fullEvent);
      if (state.activity.length > 80) {
        state.activity = state.activity.slice(-80);
      }
      fs.mkdirSync(stateDir, { recursive: true });
      fs.appendFileSync(eventsFilePath, JSON.stringify(fullEvent) + '\n', 'utf8');
    }

    writeFileAtomic(stateFilePath, JSON.stringify(state, null, 2));
    writeFileAtomic(boardFilePath, renderBoardMarkdown(state));
    return state;
  }

  function findTaskOrThrow(state, taskId) {
    const cleanId = String(taskId || '').trim().toUpperCase();
    const task = state.tasks.find((t) => t.id === cleanId);
    if (!task) {
      throw new Error(`Không tìm thấy tác vụ "${taskId}".`);
    }
    return task;
  }

  function getState() {
    return readState();
  }

  function heartbeat(agentKey, payload = {}) {
    const key = String(agentKey || '').trim().toLowerCase();
    if (!AGENT_KEYS.has(key)) {
      throw new Error(`Agent không hợp lệ: "${agentKey}". Chỉ nhận antigravity hoặc astra.`);
    }
    const state = readState();
    const timestamp = nowIso();
    const agent = state.agents[key];

    if (payload.state) agent.state = String(payload.state).trim().toUpperCase();
    if (payload.note !== undefined) agent.note = String(payload.note).trim() || agent.note;
    if (payload.clientType) agent.clientType = String(payload.clientType).trim();
    if (payload.currentTaskId !== undefined) agent.currentTaskId = payload.currentTaskId || null;
    agent.updatedAt = timestamp;

    commitState(state, {
      actor: key,
      type: 'HEARTBEAT',
      taskId: agent.currentTaskId,
      message: `${agent.name} (${agent.state}): ${agent.note}`
    });
    return state.agents[key];
  }

  function createTask(payload = {}) {
    const title = String(payload.title || '').trim();
    const objective = String(payload.objective || '').trim();
    if (!title) throw new Error('Thiếu tiêu đề tác vụ (title).');
    if (!objective) throw new Error('Thiếu mô tả yêu cầu (objective).');

    const rawPriority = String(payload.priority || 'P1').trim().toUpperCase();
    const priority = VALID_PRIORITIES.has(rawPriority) ? rawPriority : 'P1';
    const allowedFiles = normalizeList(payload.allowedFiles);
    const verificationCommands = Array.isArray(payload.verificationCommands)
      ? payload.verificationCommands.map((c) => String(c || '').trim()).filter(Boolean)
      : String(payload.verificationCommands || '')
          .split(';;')
          .map((c) => c.trim())
          .filter(Boolean);

    const state = readState();
    const nextNumber = state.tasks.reduce((maxNum, item) => {
      const m = /^TSK-(\d+)$/.exec(item.id);
      return m ? Math.max(maxNum, Number(m[1])) : maxNum;
    }, 0) + 1;
    const taskId = `TSK-${String(nextNumber).padStart(3, '0')}`;
    const timestamp = nowIso();

    const task = {
      id: taskId,
      title,
      objective,
      priority,
      status: TASK_STATUS.ASSIGNED_TO_ASTRA,
      allowedFiles,
      filesTouched: [],
      verificationCommands,
      progressPercent: 0,
      progressNote: 'Đã đóng gói đề bài, chờ Astra nhận việc',
      createdAt: timestamp,
      updatedAt: timestamp,
      startedAt: null,
      submittedAt: null,
      verifiedAt: null,
      astraReport: null,
      verification: null,
      timeline: [
        {
          at: timestamp,
          actor: 'antigravity',
          event: 'CREATED',
          detail: `Giao ${taskId} cho Astra (${priority})`
        }
      ]
    };

    state.tasks.unshift(task);
    state.agents.antigravity.state = 'WAITING_ASTRA';
    state.agents.antigravity.currentTaskId = taskId;
    state.agents.antigravity.note = `Đã đóng gói ${taskId}, chờ Astra thực thi`;
    state.agents.antigravity.updatedAt = timestamp;

    if (state.agents.astra.state === 'IDLE') {
      state.agents.astra.note = `Có tác vụ mới chờ nhận: ${taskId}`;
      state.agents.astra.updatedAt = timestamp;
    }

    commitState(state, {
      actor: 'antigravity',
      type: 'TASK_CREATED',
      taskId,
      message: `Giao ${taskId}: ${title}`
    });
    return task;
  }

  function claimTask(taskId, payload = {}) {
    const state = readState();
    const task = findTaskOrThrow(state, taskId);
    if (!CLAIMABLE_STATES.has(task.status)) {
      throw new Error(`Không thể claim ${task.id} khi đang ở trạng thái ${task.status}.`);
    }

    const timestamp = nowIso();
    const clientType = String(payload.clientType || 'ChatGPT IDE / CLI').trim();
    const note = String(payload.note || 'Astra đã nhận việc và đang phân tích mã nguồn').trim();

    task.status = TASK_STATUS.IN_PROGRESS_ASTRA;
    task.startedAt = task.startedAt || timestamp;
    task.updatedAt = timestamp;
    task.progressPercent = Math.max(task.progressPercent || 0, 10);
    task.progressNote = note;
    task.timeline.push({
      at: timestamp,
      actor: 'astra',
      event: 'CLAIMED',
      detail: `${clientType}: ${note}`
    });

    state.agents.astra.state = 'WORKING';
    state.agents.astra.currentTaskId = task.id;
    state.agents.astra.clientType = clientType;
    state.agents.astra.note = note;
    state.agents.astra.updatedAt = timestamp;

    if (state.agents.antigravity.currentTaskId === task.id) {
      state.agents.antigravity.state = 'WAITING_ASTRA';
      state.agents.antigravity.note = `Astra đang thực thi ${task.id}`;
      state.agents.antigravity.updatedAt = timestamp;
    }

    commitState(state, {
      actor: 'astra',
      type: 'TASK_CLAIMED',
      taskId: task.id,
      message: `Astra (${clientType}) bắt đầu làm ${task.id}`
    });
    return task;
  }

  function updateProgress(taskId, payload = {}) {
    const state = readState();
    const task = findTaskOrThrow(state, taskId);
    if (!PROGRESSABLE_STATES.has(task.status)) {
      throw new Error(`Chỉ cập nhật tiến độ được khi ${task.id} ở trạng thái IN_PROGRESS_ASTRA (hiện tại: ${task.status}).`);
    }

    const timestamp = nowIso();
    const note = String(payload.note || '').trim() || 'Đang xử lý';
    const rawPercent = payload.percent !== undefined && payload.percent !== null ? Number(payload.percent) : task.progressPercent;
    const clampedPercent = Number.isFinite(rawPercent) ? Math.min(99, Math.max(0, Math.round(rawPercent))) : task.progressPercent;
    const filesTouched = normalizeList(payload.filesTouched);

    task.progressPercent = clampedPercent;
    task.progressNote = note;
    task.updatedAt = timestamp;
    if (filesTouched.length) {
      task.filesTouched = [...new Set([...task.filesTouched, ...filesTouched])];
    }
    task.timeline.push({
      at: timestamp,
      actor: 'astra',
      event: 'PROGRESS',
      detail: `${clampedPercent}% — ${note}`
    });

    state.agents.astra.state = 'WORKING';
    state.agents.astra.currentTaskId = task.id;
    state.agents.astra.note = `${clampedPercent}%: ${note}`;
    state.agents.astra.updatedAt = timestamp;

    commitState(state, {
      actor: 'astra',
      type: 'TASK_PROGRESS',
      taskId: task.id,
      message: `${task.id} (${clampedPercent}%): ${note}`
    });
    return task;
  }

  function submitReport(taskId, payload = {}) {
    const summary = String(payload.summary || '').trim();
    if (!summary) {
      throw new Error('Báo cáo nộp việc phải có summary mô tả kết quả đã làm.');
    }

    const state = readState();
    const task = findTaskOrThrow(state, taskId);
    if (!REPORTABLE_STATES.has(task.status)) {
      throw new Error(`Không thể nộp báo cáo cho ${task.id} từ trạng thái ${task.status}.`);
    }

    const timestamp = nowIso();
    const filesChanged = normalizeList(payload.filesChanged);
    const sources = normalizeList(payload.sources);
    const testEvidence = String(payload.testEvidence || '').trim();

    task.status = TASK_STATUS.READY_FOR_VERIFY;
    task.progressPercent = 100;
    task.progressNote = 'Astra đã nộp báo cáo, chờ Antigravity kiểm chứng';
    task.submittedAt = timestamp;
    task.updatedAt = timestamp;
    if (filesChanged.length) {
      task.filesTouched = [...new Set([...task.filesTouched, ...filesChanged])];
    }
    task.astraReport = {
      summary,
      filesChanged,
      sources,
      testEvidence,
      submittedAt: timestamp
    };
    task.timeline.push({
      at: timestamp,
      actor: 'astra',
      event: 'SUBMITTED',
      detail: summary
    });

    state.agents.astra.state = 'IDLE';
    state.agents.astra.currentTaskId = null;
    state.agents.astra.note = `Đã nộp ${task.id}, chờ Antigravity nghiệm thu`;
    state.agents.astra.updatedAt = timestamp;

    state.agents.antigravity.state = 'VERIFYING';
    state.agents.antigravity.currentTaskId = task.id;
    state.agents.antigravity.note = `Đang kiểm chứng diff, nguồn gốc & test cho ${task.id}`;
    state.agents.antigravity.updatedAt = timestamp;

    commitState(state, {
      actor: 'astra',
      type: 'TASK_SUBMITTED',
      taskId: task.id,
      message: `Astra nộp báo cáo ${task.id} (chờ Antigravity kiểm chứng)`
    });
    return task;
  }

  function verifyTask(taskId, payload = {}) {
    const verdict = String(payload.verdict || '').trim().toLowerCase();
    if (verdict !== 'verified' && verdict !== 'rework') {
      throw new Error('Verdict kiểm chứng phải là "verified" hoặc "rework".');
    }

    const state = readState();
    const task = findTaskOrThrow(state, taskId);
    if (!VERIFIABLE_STATES.has(task.status)) {
      throw new Error(`Không thể kiểm chứng ${task.id} khi đang ở trạng thái ${task.status}.`);
    }

    const timestamp = nowIso();
    const notes = String(payload.notes || '').trim() || (verdict === 'verified' ? 'Đã đối chiếu git diff và test đạt yêu cầu.' : 'Cần chỉnh sửa lại theo nhận xét kiểm chứng.');
    const gitDiffStat = String(payload.gitDiffStat || '').trim();
    const commandResults = Array.isArray(payload.commandResults) ? payload.commandResults : [];
    const checkedBy = String(payload.checkedBy || 'Antigravity').trim();

    const nextStatus = verdict === 'verified' ? TASK_STATUS.VERIFIED : TASK_STATUS.REWORK_REQUIRED;
    task.status = nextStatus;
    task.verifiedAt = timestamp;
    task.updatedAt = timestamp;
    if (verdict === 'rework') {
      task.progressPercent = 60;
      task.progressNote = `Cần sửa lại: ${notes}`;
    } else {
      task.progressPercent = 100;
      task.progressNote = 'Đã nghiệm thu ĐẠT';
    }
    task.verification = {
      verdict,
      notes,
      gitDiffStat,
      commandResults,
      checkedBy,
      verifiedAt: timestamp
    };
    task.timeline.push({
      at: timestamp,
      actor: 'antigravity',
      event: verdict === 'verified' ? 'VERIFIED' : 'REWORK_REQUIRED',
      detail: notes
    });

    if (verdict === 'verified') {
      state.agents.antigravity.state = 'IDLE';
      state.agents.antigravity.currentTaskId = null;
      state.agents.antigravity.note = `Đã nghiệm thu ĐẠT ${task.id}`;
      state.agents.astra.note = `Hoàn tất ${task.id}`;
    } else {
      state.agents.antigravity.state = 'WAITING_ASTRA';
      state.agents.antigravity.currentTaskId = task.id;
      state.agents.antigravity.note = `Yêu cầu Astra sửa lại ${task.id}`;
      state.agents.astra.note = `Cần sửa lại ${task.id}: ${notes}`;
    }
    state.agents.antigravity.updatedAt = timestamp;
    state.agents.astra.updatedAt = timestamp;

    commitState(state, {
      actor: 'antigravity',
      type: verdict === 'verified' ? 'TASK_VERIFIED' : 'TASK_REWORK',
      taskId: task.id,
      message: `${verdict === 'verified' ? 'Nghiệm thu ĐẠT' : 'Trả về sửa lại'} ${task.id}: ${notes}`
    });
    return task;
  }

  function buildAstraPrompt(taskId) {
    const state = readState();
    const task = findTaskOrThrow(state, taskId);
    const cliPrefix = 'node scripts/agent-bridge/bridge-cli.mjs';
    const filesText = task.allowedFiles.length ? task.allowedFiles.join(', ') : '(không giới hạn cố định, chỉ sửa đúng phạm vi)';
    const verifyText = task.verificationCommands.length ? task.verificationCommands.join(' ; ') : '(chạy build/test liên quan trước khi báo cáo)';
    const reworkBlock =
      task.status === TASK_STATUS.REWORK_REQUIRED && task.verification?.notes
        ? ['', `PHẢN HỒI YÊU CẦU SỬA LẠI TỪ ANTIGRAVITY: ${task.verification.notes}`]
        : [];

    return [
      `[AGENT-BRIDGE HANDOFF] Mã tác vụ: ${task.id} (${task.priority})`,
      `Tiêu đề: ${task.title}`,
      `Yêu cầu cụ thể: ${task.objective}`,
      `File được phép chỉnh sửa: ${filesText}`,
      `Lệnh/tiêu chí kiểm chứng bắt buộc: ${verifyText}`,
      ...reworkBlock,
      '',
      'Quy trình phối hợp với Antigravity:',
      `1. Nhận việc ngay (bằng MCP tool "bridge_claim_task" với taskId="${task.id}" hoặc chạy lệnh):`,
      `   ${cliPrefix} claim ${task.id} --client "ChatGPT IDE"`,
      `2. Cập nhật tiến độ giữa chừng ("bridge_update_progress" hoặc chạy lệnh):`,
      `   ${cliPrefix} progress ${task.id} --percent 50 --note "Mô tả ngắn bước đang làm"`,
      `3. Khi xong, nộp báo cáo kèm nguồn gốc kiểm chứng ("bridge_submit_report" hoặc chạy lệnh):`,
      `   ${cliPrefix} report ${task.id} --summary "Đã xong ..." --files "file1,file2" --sources "file:line hoặc output test" --evidence "Kết quả test thật"`,
      '4. Sau khi nộp, Antigravity sẽ tự đối chiếu git diff + chạy test thực tế để nghiệm thu hoặc trả về REWORK.'
    ].join('\n');
  }

  function resetTasks() {
    const fresh = createInitialState();
    commitState(fresh, null);
    return fresh;
  }

  ensureStoreFiles();

  return {
    repoRoot,
    stateDir,
    stateFilePath,
    boardFilePath,
    eventsFilePath,
    getState,
    heartbeat,
    createTask,
    claimTask,
    updateProgress,
    submitReport,
    verifyTask,
    buildAstraPrompt,
    resetTasks
  };
}
