// Builds the documentation preview into dist/docs: the published documentation, and the open pull requests listed in site.json.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = import.meta.dirname;
const { url, docs } = JSON.parse(fs.readFileSync(path.join(root, 'site.json'), 'utf8'));
const work = path.join(root, '.docs');
const base = new URL('docs/', url);
const run = (command, args) => execFileSync(command, args, { cwd: work, stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true });
const git = (...args) => run('git', args);

if (!fs.existsSync(work)) {
    fs.mkdirSync(work);
    git('clone', '--quiet', '--filter=blob:none', docs.repository, '.');
}
git('fetch', '--quiet', '--prune', 'origin');
git('checkout', '--quiet', '--force', '--detach', 'origin/main');
for (const { name, wins } of docs.branches) {
    git('-c', 'user.name=preview', '-c', 'user.email=preview@localhost', 'merge', '--quiet', '--no-edit', ...(wins ? ['-X', 'theirs'] : []), `origin/${name}`);
}

const edit = (file, change) => {
    const before = fs.readFileSync(path.join(work, file), 'utf8');
    const after = change(before);
    if (after === before) throw new Error(`Nothing to change in ${file}. Compare it with docs.mjs.`);
    fs.writeFileSync(path.join(work, file), after);
};
edit('retype.yml', text => text
    .replace(/^url: .*$/m, `url: ${base.href.replace(/\/$/, '')}`)
    .replace(/^ {2}title: " \| docs\.ST\.app"$/m, '  title: " | vibely docs preview"')
    .replace(/^ {2}title: SillyTavern Documentation$/m, '  title: vibely docs preview')
    .replace(/^edit:\r?\n.*\r?\n/m, '')
    .replace(/^links:$/m, `links:\n- text: Features to test\n  link: ${url}`));
// Retype writes all folders in lower case, and GitHub Pages tells them apart
edit('_includes/head.html', text => `<meta name="robots" content="noindex">\n${text.replace(/"(\/static\/[^"]*)"/g, (_, file) => `"${base.pathname}${file.slice(1).toLowerCase()}"`)}`);

const retype = path.join(work, 'node_modules/retypeapp');
if (!fs.existsSync(retype)) execFileSync('npm ci --no-audit --no-fund', { cwd: work, shell: true, stdio: 'inherit', windowsHide: true });
const output = path.join(root, 'dist/docs');
fs.rmSync(output, { recursive: true, force: true });
execFileSync(`npx retype build . --output "${output}"`, { cwd: work, shell: true, stdio: 'inherit', windowsHide: true });
