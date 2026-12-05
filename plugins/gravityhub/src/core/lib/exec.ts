import { execFile, spawn } from 'node:child_process';

export interface RunOptions {
  timeout?: number;
  maxBuffer?: number;
}

export class CommandError extends Error {
  readonly command: string;
  readonly stderr: string;
  readonly stdout: string;

  constructor(command: string, stderr: string, message: string, stdout = '') {
    super(message);
    this.name = 'CommandError';
    this.command = command;
    this.stderr = stderr;
    this.stdout = stdout;
  }
}

export function run(cmd: string, args: string[], cwd: string, opts: RunOptions = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      cmd,
      args,
      {
        cwd,
        timeout: opts.timeout ?? 20_000,
        maxBuffer: opts.maxBuffer ?? 16 * 1024 * 1024,
        windowsHide: true,
        encoding: 'utf8',
      },
      (error, stdout, stderr) => {
        if (error) {
          reject(
            new CommandError(
              `${cmd} ${args.join(' ')}`,
              String(stderr ?? ''),
              String(error.message),
              String(stdout ?? ''),
            ),
          );
          return;
        }
        resolve(String(stdout ?? ''));
      },
    );
  });
}

export const git = (cwd: string, args: string[], opts: RunOptions = {}): Promise<string> =>
  run('git', ['-c', 'core.quotepath=false', ...args], cwd, opts);

/** Runs a git command and returns null instead of throwing (repo may be empty / unborn branch). */
export async function gitSafe(cwd: string, args: string[], opts: RunOptions = {}): Promise<string | null> {
  try {
    return await git(cwd, args, opts);
  } catch {
    return null;
  }
}

/**
 * Streams git stdout line-by-line and terminates early when `onLine` returns `false`.
 * Never throws: resolves cleanly on exit, early stop, or error.
 */
export function gitSafeStreamLines(
  cwd: string,
  args: string[],
  onLine: (line: string) => boolean | void,
  opts: { timeout?: number } = {},
): Promise<void> {
  return new Promise((resolve) => {
    const child = spawn('git', ['-c', 'core.quotepath=false', ...args], {
      cwd,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'ignore'],
    });

    let settled = false;
    let remainder = '';
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve();
    };

    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        /* ignore */
      }
      finish();
    }, opts.timeout ?? 20_000);

    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      if (settled) return;
      const text = remainder + chunk;
      let start = 0;
      while (true) {
        const nl = text.indexOf('\n', start);
        if (nl < 0) break;
        const raw = text.slice(start, nl);
        const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw;
        start = nl + 1;
        if (onLine(line) === false) {
          try {
            child.kill();
          } catch {
            /* ignore */
          }
          finish();
          return;
        }
      }
      remainder = text.slice(start);
    });

    child.on('error', finish);
    child.on('close', () => {
      if (!settled && remainder.length > 0) {
        const line = remainder.endsWith('\r') ? remainder.slice(0, -1) : remainder;
        onLine(line);
      }
      finish();
    });
  });
}
