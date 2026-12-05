import os from 'node:os';
import { gitSafe, run } from '../lib/exec.js';

export interface Identity {
  login: string;
  name: string;
  email: string;
}

let cachedIdentity: Identity | null = null;

export async function getIdentity(): Promise<Identity> {
  if (cachedIdentity) return cachedIdentity;

  const cwd = os.homedir();
  const [name, email] = await Promise.all([
    gitSafe(cwd, ['config', '--global', 'user.name']),
    gitSafe(cwd, ['config', '--global', 'user.email']),
  ]);

  const fallbackName = process.env.USERNAME ?? os.userInfo().username;
  const resolvedName = (name ?? '').trim() || fallbackName;
  const login = resolvedName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'local';

  cachedIdentity = {
    login,
    name: resolvedName,
    email: (email ?? '').trim(),
  };
  return cachedIdentity;
}

export async function hostname(): Promise<string> {
  return os.hostname();
}

export async function gitVersion(): Promise<string | null> {
  try {
    const out = await run('git', ['--version'], os.homedir());
    return out.trim();
  } catch {
    return null;
  }
}
