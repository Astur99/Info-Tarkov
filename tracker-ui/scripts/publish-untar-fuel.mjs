import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readCounter } from '../netlify/edge-functions/untar-fuel.js';

const reading = await readCounter();
const repo = 'https://github.com/Astur99/Info-Tarkov.git';
const branch = 'untar-fuel-data';
const cwd = mkdtempSync(join(tmpdir(), 'infotarkov-fuel-'));
const git = (...args) => execFileSync('git', args, {
  cwd, encoding: 'utf8', timeout: 30000,
  env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' }
});
try {
  git('init', '-q', '-b', branch);
  if (git('ls-remote', repo, 'refs/heads/' + branch).trim()) {
    git('fetch', '-q', '--depth=1', repo, branch);
    git('reset', '--soft', 'FETCH_HEAD');
  }
  writeFileSync(join(cwd, 'reading.json'), JSON.stringify(reading));
  git('add', 'reading.json');
  git('-c', 'user.name=InfoTarkov', '-c', 'user.email=fuel@localhost',
    'commit', '-qm', 'Update UNTAR fuel [skip ci]');
  git('push', '-q', repo, 'HEAD:refs/heads/' + branch);
  console.log(reading);
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
