import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createBridgeStore, isMainModule } from './store.mjs';
import { collectGitDiffSummary } from './bridge-cli.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, '../..');

const TOOL_DEFINITIONS = [
  {
    name: 'bridge_get_status',
    description: 'Xem trạng thái trực tiếp của Antigravity, Astra và danh sách tác vụ trên cầu nối.',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'bridge_list_tasks',
    description: 'Liệt kê các tác vụ trong cầu nối, có thể lọc theo status.',
    inputSchema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          enum: ['ASSIGNED_TO_ASTRA', 'IN_PROGRESS_ASTRA', 'READY_FOR_VERIFY', 'VERIFIED', 'REWORK_REQUIRED']
        }
      }
    }
  },
  {
    name: 'bridge_create_task',
    description: 'Antigravity tạo gói công việc mới giao cho Astra kèm danh sách file và tiêu chí kiểm chứng.',
    inputSchema: {
      type: 'object',
      required: ['title', 'objective'],
      properties: {
        title: { type: 'string' },
        objective: { type: 'string' },
        allowedFiles: { type: 'array', items: { type: 'string' } },
        verificationCommands: { type: 'array', items: { type: 'string' } },
        priority: { type: 'string', enum: ['P0', 'P1', 'P2'] }
      }
    }
  },
  {
    name: 'bridge_claim_task',
    description: 'Astra nhận tác vụ đang ở trạng thái ASSIGNED_TO_ASTRA hoặc REWORK_REQUIRED.',
    inputSchema: {
      type: 'object',
      required: ['taskId'],
      properties: {
        taskId: { type: 'string' },
        clientType: { type: 'string' },
        note: { type: 'string' }
      }
    }
  },
  {
    name: 'bridge_update_progress',
    description: 'Astra cập nhật phần trăm tiến độ, file đang sửa và ghi chú bước hiện tại.',
    inputSchema: {
      type: 'object',
      required: ['taskId', 'note'],
      properties: {
        taskId: { type: 'string' },
        note: { type: 'string' },
        percent: { type: 'number' },
        filesTouched: { type: 'array', items: { type: 'string' } }
      }
    }
  },
  {
    name: 'bridge_submit_report',
    description: 'Astra nộp báo cáo hoàn thành kèm file đã sửa, nguồn gốc trích dẫn và kết quả kiểm tra để Antigravity kiểm chứng.',
    inputSchema: {
      type: 'object',
      required: ['taskId', 'summary'],
      properties: {
        taskId: { type: 'string' },
        summary: { type: 'string' },
        filesChanged: { type: 'array', items: { type: 'string' } },
        sources: { type: 'array', items: { type: 'string' } },
        testEvidence: { type: 'string' }
      }
    }
  },
  {
    name: 'bridge_verify_task',
    description: 'Antigravity kiểm chứng độc lập (tự đọc git diff --stat nếu runGitCheck=true) và chốt verified hoặc rework.',
    inputSchema: {
      type: 'object',
      required: ['taskId', 'verdict'],
      properties: {
        taskId: { type: 'string' },
        verdict: { type: 'string', enum: ['verified', 'rework'] },
        notes: { type: 'string' },
        runGitCheck: { type: 'boolean' }
      }
    }
  }
];

export function startMcpServer(options = {}) {
  const store = createBridgeStore({ repoRoot: options.repoRoot || DEFAULT_REPO_ROOT, stateDir: options.stateDir });
  const input = options.input || process.stdin;
  const output = options.output || process.stdout;
  let framingMode = 'ndjson';
  let buffer = Buffer.alloc(0);

  function sendMessage(msg) {
    const json = JSON.stringify(msg);
    if (framingMode === 'content-length') {
      const byteLen = Buffer.byteLength(json, 'utf8');
      output.write(`Content-Length: ${byteLen}\r\n\r\n${json}`);
    } else {
      output.write(`${json}\n`);
    }
  }

  function handleToolCall(name, args = {}) {
    switch (name) {
      case 'bridge_get_status':
        return store.getState();
      case 'bridge_list_tasks': {
        const state = store.getState();
        return args.status ? state.tasks.filter((t) => t.status === args.status) : state.tasks;
      }
      case 'bridge_create_task':
        return store.createTask(args);
      case 'bridge_claim_task':
        return store.claimTask(args.taskId, args);
      case 'bridge_update_progress':
        return store.updateProgress(args.taskId, args);
      case 'bridge_submit_report':
        return store.submitReport(args.taskId, args);
      case 'bridge_verify_task': {
        const gitDiffStat = args.runGitCheck === false ? '' : collectGitDiffSummary(store.repoRoot);
        return store.verifyTask(args.taskId, {
          verdict: args.verdict,
          notes: args.notes,
          gitDiffStat
        });
      }
      default:
        throw new Error(`Tool không tồn tại: ${name}`);
    }
  }

  function handleJsonRpc(req) {
    if (!req || typeof req !== 'object') return;
    const { id, method, params } = req;

    // Notifications do not receive responses
    if (id === undefined || id === null) {
      return;
    }

    try {
      if (method === 'initialize') {
        sendMessage({
          jsonrpc: '2.0',
          id,
          result: {
            protocolVersion: '2024-11-05',
            capabilities: { tools: {} },
            serverInfo: {
              name: 'hotelsaas-agent-bridge',
              version: '1.0.0'
            }
          }
        });
        return;
      }

      if (method === 'ping') {
        sendMessage({ jsonrpc: '2.0', id, result: {} });
        return;
      }

      if (method === 'tools/list') {
        sendMessage({
          jsonrpc: '2.0',
          id,
          result: { tools: TOOL_DEFINITIONS }
        });
        return;
      }

      if (method === 'tools/call') {
        const toolName = params?.name;
        const toolArgs = params?.arguments || {};
        try {
          const resultObj = handleToolCall(toolName, toolArgs);
          sendMessage({
            jsonrpc: '2.0',
            id,
            result: {
              content: [{ type: 'text', text: JSON.stringify(resultObj, null, 2) }],
              isError: false
            }
          });
        } catch (toolErr) {
          sendMessage({
            jsonrpc: '2.0',
            id,
            result: {
              content: [{ type: 'text', text: toolErr.message }],
              isError: true
            }
          });
        }
        return;
      }

      sendMessage({
        jsonrpc: '2.0',
        id,
        error: { code: -32601, message: `Method not supported: ${method}` }
      });
    } catch (err) {
      sendMessage({
        jsonrpc: '2.0',
        id,
        error: { code: -32603, message: err.message }
      });
    }
  }

  function drainBuffer() {
    while (buffer.length > 0) {
      if (buffer.subarray(0, 15).toString('ascii').toLowerCase().startsWith('content-length:')) {
        framingMode = 'content-length';
        const headerEnd = buffer.indexOf('\r\n\r\n');
        if (headerEnd === -1) return;
        const headerStr = buffer.subarray(0, headerEnd).toString('utf8');
        const match = /Content-Length:\s*(\d+)/i.exec(headerStr);
        if (!match) {
          buffer = Buffer.alloc(0);
          return;
        }
        const length = Number(match[1]);
        const bodyStart = headerEnd + 4;
        if (buffer.length < bodyStart + length) return;
        const bodySlice = buffer.subarray(bodyStart, bodyStart + length).toString('utf8');
        buffer = buffer.subarray(bodyStart + length);
        try {
          handleJsonRpc(JSON.parse(bodySlice));
        } catch {
          sendMessage({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
        }
        continue;
      }

      const nlIndex = buffer.indexOf('\n');
      if (nlIndex === -1) return;
      const line = buffer.subarray(0, nlIndex).toString('utf8').trim();
      buffer = buffer.subarray(nlIndex + 1);
      if (!line) continue;
      framingMode = 'ndjson';
      try {
        handleJsonRpc(JSON.parse(line));
      } catch {
        sendMessage({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
      }
    }
  }

  input.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'utf8')]);
    drainBuffer();
  });
}

if (isMainModule(process.argv[1], __filename)) {
  startMcpServer();
}
