// Installs commitlint and turns on the hooks in .githooks. Run once per clone: `npm run setup`.
// Linked worktrees share the setting and use the main checkout's commitlint.
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const options = { cwd: fileURLToPath(new URL('..', import.meta.url)), stdio: 'inherit' };

execSync('npm ci', options);
execSync('git config core.hooksPath .githooks', options);

console.log('\nCommit messages are now checked. To turn this off: git config --unset core.hooksPath');
