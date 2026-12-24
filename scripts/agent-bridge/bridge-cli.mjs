import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createBridgeStore, isMainModule } from './store.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, '../..');

function parseCliArgs(argv) {
  const positionals = [];
  const flags = {};

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const eqIdx = token.indexOf('=');
      if (eqIdx !== -1) {
        flags[token.slice(2, eqIdx)] = token.slice(eqIdx + 1);
      } else {
        const key = token.slice(2);
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('--')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positionals.push(token);
    }
  }

  return { command: positionals[0] || 'status', args: positionals.slice(1), flags };
}

export function collectGitDiffSummary(repoRoot) {
  try {
    const status = execFileSync('git', ['status', '--short'], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    }).trim();
    const diffStat = execFileSync('git', ['diff', '--stat'], {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe']
    }).trim();
    const parts = [];
    if (status) parts.push(`[git status --short]\n${status}`);
    if (diffStat) parts.push(`[git diff --stat]\n${diffStat}`);
    return parts.length ? parts.join('\n\n') : '(working tree sạch, không có diff chưa commit)';
  } catch (err) {
    return `(không thể đọc git diff: ${err.message})`;
  }
}

function runVerificationShellCommand(command, repoRoot) {
  const res = spawnSync(command, {
    cwd: repoRoot,
    shell: true,
    encoding: 'utf8',
    timeout: 120000
  });
  const combinedOutput = `${res.stdout || ''}\n${res.stderr || ''}`.trim();
  const snippet = combinedOutput.length > 1200 ? `${combinedOutput.slice(0, 1200)}\n...[truncated]` : combinedOutput;
  return {
    command,
    exitCode: typeof res.status === 'number' ? res.status : -1,
    passed: res.status === 0,
    outputSnippet: snippet || '(không có stdout/stderr)'
  };
}

function printOutput(data, asJson) {
  if (asJson) {
    console.log(JSON.stringify(data, null, 2));
    return;
  }
  if (typeof data === 'string') {
    console.log(data);
    return;
  }
  console.log(JSON.stringify(data, null, 2));
}

function main() {
  const { command, args, flags } = parseCliArgs(process.argv.slice(2));
  const store = createBridgeStore({ repoRoot: flags.repo || DEFAULT_REPO_ROOT });
  const asJson = Boolean(flags.json);

  switch (command) {
    case 'status': {
      const state = store.getState();
      if (asJson) {
        printOutput(state, true);
      } else {
        console.log(`Antigravity: ${state.agents.antigravity.state} | ${state.agents.antigravity.note}`);
        console.log(`Astra:       ${state.agents.astra.state} | ${state.agents.astra.note}`);
        console.log(`Tasks:       ${state.tasks.length}`);
        for (const t of state.tasks) {
          console.log(`  - ${t.id} [${t.status}] (${t.progressPercent}%) ${t.title}`);
        }
      }
      break;
    }

    case 'create': {
      const task = store.createTask({
        title: flags.title,
        objective: flags.objective,
        allowedFiles: flags.files,
        verificationCommands: flags.verify,
        priority: flags.priority
      });
      printOutput(asJson ? task : `Đã tạo ${task.id} (${task.status}): ${task.title}`, asJson);
      break;
    }

    case 'claim': {
      const taskId = args[0] || flags.id;
      const task = store.claimTask(taskId, {
        clientType: flags.client,
        note: flags.note
      });
      printOutput(asJson ? task : `Đã nhận ${task.id} -> ${task.status}`, asJson);
      break;
    }

    case 'progress': {
      const taskId = args[0] || flags.id;
      const task = store.updateProgress(taskId, {
        note: flags.note,
        percent: flags.percent,
        filesTouched: flags.files
      });
      printOutput(asJson ? task : `Cập nhật ${task.id}: ${task.progressPercent}% - ${task.progressNote}`, asJson);
      break;
    }

    case 'report': {
      const taskId = args[0] || flags.id;
      const task = store.submitReport(taskId, {
        summary: flags.summary,
        filesChanged: flags.files,
        sources: flags.sources,
        testEvidence: flags.evidence
      });
      printOutput(asJson ? task : `Đã nộp báo cáo ${task.id} -> ${task.status}`, asJson);
      break;
    }

    case 'verify': {
      const taskId = args[0] || flags.id;
      const gitDiffStat = flags['no-git'] ? '' : collectGitDiffSummary(store.repoRoot);
      const commandResults = [];
      if (flags['run-cmd']) {
        const cmds = String(flags['run-cmd']).split(';;').map((s) => s.trim()).filter(Boolean);
        for (const cmd of cmds) {
          commandResults.push(runVerificationShellCommand(cmd, store.repoRoot));
        }
      }
      const task = store.verifyTask(taskId, {
        verdict: flags.verdict,
        notes: flags.notes,
        gitDiffStat,
        commandResults
      });
      printOutput(asJson ? task : `Kiểm chứng ${task.id} -> ${task.status}`, asJson);
      break;
    }

    case 'prompt': {
      const taskId = args[0] || flags.id;
      const prompt = store.buildAstraPrompt(taskId);
      printOutput(asJson ? { taskId, prompt } : prompt, asJson);
      break;
    }

    case 'heartbeat': {
      const agent = args[0] || flags.agent;
      const updated = store.heartbeat(agent, {
        state: flags.state,
        note: flags.note,
        clientType: flags.client
      });
      printOutput(updated, true);
      break;
    }

    case 'reset': {
      const state = store.resetTasks();
      printOutput(asJson ? state : 'Đã reset bảng tác vụ cầu nối.', asJson);
      break;
    }

    default:
      console.error(`Lệnh không hợp lệ: ${command}`);
      process.exitCode = 1;
  }
}

if (isMainModule(process.argv[1], __filename)) {
  try {
    main();
  } catch (err) {
    console.error(`Lỗi bridge-cli: ${err.message}`);
    process.exit(1);
  }
}
