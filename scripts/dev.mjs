import { spawn } from 'node:child_process';

const processes = [];

function start(command, args, options = {}) {
  const child = spawn(command, args, {
    stdio: 'inherit',
    shell: true,
    ...options,
  });

  processes.push(child);

  child.on('exit', (code) => {
    if (code && code !== 0) {
      shutdown(code);
    }
  });
}

function shutdown(code = 0) {
  for (const process of processes) {
    if (!process.killed) {
      process.kill('SIGINT');
    }
  }
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

start('npm', ['run', 'dev:backend']);
start('npm', ['run', 'dev:frontend']);
