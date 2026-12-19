// Builds everything and puts it on the gh-pages branch, which is the website.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = import.meta.dirname;
const dist = path.join(root, 'dist');
const pages = path.join(root, '.pages');
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', windowsHide: true }).trim();

if (git(root, 'status', '--porcelain')) throw new Error('Commit your changes first.');
if (git(root, 'branch', '--show-current') !== 'main') throw new Error('Switch to main first.');
git(root, 'fetch', '--quiet', 'origin');
if (git(root, 'rev-parse', 'HEAD') !== git(root, 'rev-parse', 'origin/main')) throw new Error('main is not the same as on GitHub. Pull and push first.');

if (!process.argv.includes('--keep-docs')) await import('./docs.mjs');
await import('./build.mjs');
if (!fs.existsSync(path.join(dist, 'docs/index.html'))) throw new Error('The documentation preview is missing. Run without --keep-docs.');

if (!fs.existsSync(pages)) git(root, 'worktree', 'add', '--quiet', '--detach', pages, 'origin/gh-pages');
git(pages, 'checkout', '--quiet', '--detach', 'origin/gh-pages');
for (const name of fs.readdirSync(pages)) {
    if (name !== '.git') fs.rmSync(path.join(pages, name), { recursive: true });
}
fs.cpSync(dist, pages, { recursive: true });
git(pages, 'add', '--all');
if (git(pages, 'status', '--porcelain')) {
    git(pages, 'commit', '--quiet', '-m', `Publish ${git(root, 'rev-parse', '--short', 'HEAD')}`);
    git(pages, 'push', '--quiet', 'origin', 'HEAD:gh-pages');
    console.log('Published. GitHub needs a minute or two to show it.');
} else console.log('Nothing changed.');
