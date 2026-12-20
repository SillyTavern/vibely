// Builds the website into dist/. The documentation preview in dist/docs comes from docs.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const root = import.meta.dirname;
const dist = path.join(root, 'dist');
const readJson = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const site = readJson('site.json');
const OWNER = 'https://github.com/SillyTavern/';

const STATUS = { vibely: 'In vibely', staging: 'Merged into staging' };

const escape = text => String(text).replace(/[&<>"]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[x]);
/** The only markup in the texts: **bold** and `code` */
const format = text => escape(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>');
const plain = text => escape(text.replace(/\*\*|`/g, ''));
const icon = name => `<i class="icon ${name}" aria-hidden="true"></i>`;
const day = date => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const time = date => `<time datetime="${date}">${day(date)}</time>`;
const list = (items, render) => items.map(render).join('\n');

function check(condition, message) {
    if (!condition) throw new Error(message);
}

/** Width and height of a WebP picture, so that the page does not jump while it loads */
function getSize(file) {
    const data = fs.readFileSync(file);
    const type = data.toString('latin1', 12, 16);
    if (type === 'VP8X') return [data.readUIntLE(24, 3) + 1, data.readUIntLE(27, 3) + 1];
    if (type === 'VP8 ') return [data.readUInt16LE(26) & 0x3fff, data.readUInt16LE(28) & 0x3fff];
    if (type === 'VP8L') { const bits = data.readUInt32LE(21); return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1]; }
    throw new Error(`${file} is not a WebP picture`);
}

const getHash = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 10);

function loadFeature(id) {
    const folder = path.join(root, 'features', id);
    const feature = { id, related: [], docs: [], questions: [], ...readJson(`features/${id}/feature.json`) };
    check(STATUS[feature.status], `${id}: unknown status "${feature.status}"`);
    check(feature.audience?.length, `${id}: "audience" is missing`);
    check(feature.highlights?.length, `${id}: "highlights" is missing`);
    check(feature.steps?.length, `${id}: no test steps`);
    for (const tag of feature.tags) check(site.tags[tag], `${id}: the tag "${tag}" is missing in site.json`);
    feature.pictures = (feature.pictures ?? []).map(picture => {
        const file = path.join(folder, picture.file);
        const [width, height] = getSize(file);
        return { ...picture, width, height, src: `features/${id}/${picture.file}?${getHash(file)}` };
    });
    for (const highlight of feature.highlights) {
        if (!highlight.picture) continue;
        highlight.index = feature.pictures.findIndex(x => x.file === highlight.picture);
        check(highlight.index >= 0, `${id}: the picture "${highlight.picture}" is missing`);
    }
    return feature;
}

const features = site.features.map(loadFeature);
for (const entry of site.changelog) check(!entry.feature || features.some(x => x.id === entry.feature), `The changelog names an unknown feature "${entry.feature}"`);

const renderTag = key => `<button type="button" class="tag" data-tag="${key}" aria-pressed="false" style="--tag: ${site.tags[key].color}" title="${escape(site.tags[key].description)}">${escape(site.tags[key].name)}</button>`;

const renderPull = pull => {
    const url = `${OWNER}${pull.repository}/pull/${pull.number}`;
    const name = pull.repository === 'SillyTavern' ? `#${pull.number}` : `${pull.repository.replace('SillyTavern-', '')} #${pull.number}`;
    return `<li><a href="${url}">${escape(pull.title)}</a> <span class="quiet">${escape(name)}${pull.merged ? ', merged' : ''}</span>${pull.why ? `<br>${format(pull.why)}` : ''}</li>`;
};

const renderAudience = ({ who, why }) => `<div><dt>${escape(who)}</dt><dd>${format(why)}</dd></div>`;

const renderHighlight = ({ name, text, picture, index }) => picture
    ? `<li class="highlight" data-picture="${index}"><button type="button" class="show" title="Show the picture">${escape(name)}${icon('image')}</button><p>${format(text)}</p></li>`
    : `<li class="highlight"><b>${escape(name)}</b><p>${format(text)}</p></li>`;

const renderStep = (step, index) => `
<li class="step" data-step="${index + 1}">
  <span class="node" aria-hidden="true"></span>
  <p class="do">${format(step.do)}</p>
  <p class="expect">${format(step.expect)}</p>
  <div class="marks">
    <button type="button" class="mark works" data-mark="works" aria-pressed="false">${icon('check')}Works</button>
    <button type="button" class="mark problem" data-mark="problem" aria-pressed="false">${icon('xmark')}Problem</button>
  </div>
</li>`;

const renderPicture = (feature, picture, index) => `
<figure id="${feature.id}-picture-${index + 1}">
  <a href="${picture.src}" class="open" aria-label="Enlarge: ${plain(picture.caption)}"><img src="${picture.src}" alt="${plain(picture.caption)}" width="${picture.width}" height="${picture.height}" loading="lazy"></a>
  <figcaption>${format(picture.caption)}</figcaption>
</figure>`;

const renderGallery = feature => !feature.pictures.length ? '' : `
<div class="gallery" role="group" aria-label="Pictures of ${escape(feature.name)}">
  <div class="strip" tabindex="0">${list(feature.pictures, (x, i) => renderPicture(feature, x, i))}</div>
  <div class="pager">
    <button type="button" class="previous" aria-label="Previous picture">${icon('left')}</button>
    <span class="count" aria-live="polite">1 / ${feature.pictures.length}</span>
    <button type="button" class="next" aria-label="Next picture">${icon('right')}</button>
  </div>
</div>`;

const renderBody = feature => `
<p class="summary">${format(feature.summary)}</p>
<div class="tags">${list(feature.tags, renderTag)}</div>
<section class="audience">
  <h3>Useful for</h3>
  <dl>${list(feature.audience, renderAudience)}</dl>
</section>
<div class="sheet">
  <section>
    <h3>What is new</h3>
    <ul class="highlights">${list(feature.highlights, renderHighlight)}</ul>
  </section>
  ${renderGallery(feature)}
</div>
<div class="test">
<section class="steps">
  <h3>How to test</h3>
  <ol>${list(feature.steps, renderStep)}</ol>
</section>
<section class="questions">
  <h3>What we want to know</h3>
  <ul>${list(feature.questions, x => `<li>${format(x)}</li>`)}</ul>
  <div class="report">
    <button type="button" class="copy">${icon('clone')}Copy results</button>
    <a href="${site.feedback.url}">Send feedback in ${escape(site.feedback.channel)}</a>
    <a href="${site.discord}">Join the Discord server</a>
    <span class="copied" role="status"></span>
  </div>
</section>
</div>
<div class="links">
  ${feature.docs.length ? `<section><h3>Documentation</h3><ul>${list(feature.docs, x => `<li><a href="docs/${x.path}">${escape(x.name)}</a></li>`)}</ul></section>` : ''}
  ${feature.pulls.length ? `<section><h3>Pull requests</h3><ul>${list(feature.pulls, renderPull)}</ul></section>` : ''}
  ${feature.related.length ? `<section><h3>Related</h3><ul>${list(feature.related, renderPull)}</ul></section>` : ''}
</div>`;

const attributes = feature => `class="feature" id="${feature.id}" data-name="${escape(feature.name)}" data-status="${feature.status}" data-tags="${feature.tags.join(' ')}"`;
const renderOpen = feature => `
<article ${attributes(feature)}>
  <h2><a href="#${feature.id}">${escape(feature.name)}</a></h2>
  ${renderBody(feature)}
</article>`;
const renderFolded = feature => `
<details ${attributes(feature)}>
  <summary><h3>${escape(feature.name)}</h3><span class="quiet">In staging since ${time(feature.merged ?? feature.since)}</span></summary>
  ${renderBody(feature)}
</details>`;

const getGroup = status => features.filter(x => x.status === status);
const renderIndex = group => list(group, x => `<li><a href="#${x.id}" data-for="${x.id}">${escape(x.name)}<span class="progress"></span></a></li>`);
const inVibely = getGroup('vibely');
const inStaging = getGroup('staging');

const values = {
    url: site.url,
    discord: site.discord,
    index: renderIndex(inVibely),
    stagingIndex: inStaging.length ? `<h2>${STATUS.staging}</h2><ul>${renderIndex(inStaging)}</ul>` : `<ul class="rest"><li><a href="#staging">${STATUS.staging}</a></li></ul>`,
    features: list(inVibely, renderOpen) || '<p>No features to test at the moment.</p>',
    staging: list(inStaging, renderFolded) || '<p class="quiet">Nothing yet.</p>',
    changelog: list(site.changelog, x => `<li>${time(x.date)}<p>${format(x.text)}${x.feature ? ` <a href="#${x.feature}">${escape(features.find(y => y.id === x.feature).name)}</a>` : ''}</p></li>`),
    style: `style.css?${getHash(path.join(root, 'site/style.css'))}`,
    script: `page.js?${getHash(path.join(root, 'site/page.js'))}`,
};

const template = fs.readFileSync(path.join(root, 'site/index.template.html'), 'utf8');
const page = template.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    check(key in values, `Unknown value "${key}" in the template`);
    return values[key];
});

for (const name of fs.existsSync(dist) ? fs.readdirSync(dist) : []) {
    if (name !== 'docs') fs.rmSync(path.join(dist, name), { recursive: true });
}
fs.cpSync(path.join(root, 'site'), dist, { recursive: true, filter: x => !x.endsWith('.template.html') });
for (const { id, pictures } of features) {
    fs.mkdirSync(path.join(dist, 'features', id), { recursive: true });
    for (const { file } of pictures) fs.copyFileSync(path.join(root, 'features', id, file), path.join(dist, 'features', id, file));
}
fs.writeFileSync(path.join(dist, 'index.html'), page);
fs.writeFileSync(path.join(dist, '.nojekyll'), '');
console.log(`Built ${features.length} ${features.length === 1 ? 'feature' : 'features'}.${fs.existsSync(path.join(dist, 'docs/index.html')) ? '' : ' The documentation preview is missing, run "npm run docs".'}`);
