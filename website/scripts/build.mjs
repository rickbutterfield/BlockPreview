// Builds every released version into dist. With --local, only checks this checkout's own docs.
import { spawn } from 'node:child_process';
import { cpSync, rmSync } from 'node:fs';
import { latest, versions } from '#versions';
import { sync } from './sync.mjs';

const local = process.argv.includes('--local');
const ids = local ? [latest] : versions.map(({ id }) => id);

const build = (id) => new Promise((resolve) => {
  const child = spawn(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], { env: { ...process.env, DOCS_VERSION: id } });
  let log = '';
  child.stdout.on('data', (data) => (log += data));
  child.stderr.on('data', (data) => (log += data));
  child.on('close', (code) => {
    console.log(`\n=== ${id}\n${log}`);
    resolve(code === 0);
  });
});

for (const id of ids) sync(id, { local });
const built = await Promise.all(ids.map(build));
if (built.includes(false)) process.exit(1);

rmSync('dist', { recursive: true, force: true });
for (const id of ids) cpSync(`.build/${id}`, id === latest ? 'dist' : `dist/${id}`, { recursive: true });
