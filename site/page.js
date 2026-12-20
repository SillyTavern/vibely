// Galleries, marks on the test steps, and the tag filter. Without this script, everything can still be read.
const STORAGE_KEY = 'vibely-marks-2';
const features = [...document.querySelectorAll('.feature')];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** @type {Record<string, Record<string, 'works' | 'problem'>>} Marks of each step, by feature */
let marks = {};
try {
    marks = JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? {};
} catch {
    // The browser blocks storage, or the saved marks are broken. They start empty
}

const saveMarks = () => {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(marks));
    } catch {
        // The marks work until the page is closed
    }
};

function setUpGallery(feature) {
    const gallery = feature.querySelector('.gallery');
    if (!gallery) return () => { };
    const strip = gallery.querySelector('.strip');
    const pictures = [...strip.children];
    const count = gallery.querySelector('.count');
    let current = 0;
    /** The picture a click is scrolling to, until it is reached */
    let target = null;

    const update = index => {
        current = index;
        count.textContent = `${index + 1} / ${pictures.length}`;
        for (const highlight of feature.querySelectorAll('.highlight')) highlight.classList.toggle('shown', highlight.dataset.picture === String(index));
    };
    const show = (index, behavior = calm.matches ? 'instant' : 'smooth') => {
        index = (index + pictures.length) % pictures.length;
        target = index;
        strip.scrollTo({ left: pictures[index].offsetLeft, behavior });
        update(index);
    };

    strip.addEventListener('scrollend', () => {
        const index = Math.round(strip.scrollLeft / strip.clientWidth);
        // The end of an earlier scroll can arrive after the next click
        if (target !== null && target !== index) return;
        target = null;
        update(index);
    });
    for (const type of ['pointerdown', 'wheel']) strip.addEventListener(type, () => { target = null; }, { passive: true });
    strip.addEventListener('keydown', event => {
        const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
        if (!move) return;
        event.preventDefault();
        show(current + move);
    });
    gallery.querySelector('.previous').addEventListener('click', () => show(current - 1));
    gallery.querySelector('.next').addEventListener('click', () => show(current + 1));
    new ResizeObserver(() => strip.scrollTo({ left: pictures[current].offsetLeft, behavior: 'instant' })).observe(strip);
    pictures.forEach((picture, index) => picture.querySelector('.open').addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        openViewer(pictures, index, show);
    }));
    update(0);
    return show;
}

const viewer = document.querySelector('.viewer');
let view = { pictures: [], index: 0, done: () => { } };

function drawViewer(index) {
    view.index = (index + view.pictures.length) % view.pictures.length;
    const picture = view.pictures[view.index];
    const image = picture.querySelector('img');
    Object.assign(viewer.querySelector('img'), { src: image.src, alt: image.alt, width: image.width, height: image.height });
    viewer.querySelector('p').replaceChildren(...picture.querySelector('figcaption').cloneNode(true).childNodes);
    viewer.querySelector('.count').textContent = `${view.index + 1} / ${view.pictures.length}`;
}

function openViewer(pictures, index, done) {
    view = { pictures, index, done };
    drawViewer(index);
    viewer.showModal();
}

viewer.querySelector('.previous').addEventListener('click', () => drawViewer(view.index - 1));
viewer.querySelector('.next').addEventListener('click', () => drawViewer(view.index + 1));
viewer.querySelector('.close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
viewer.addEventListener('close', () => view.done(view.index, 'instant'));
viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') drawViewer(view.index - 1);
    if (event.key === 'ArrowRight') drawViewer(view.index + 1);
});

function drawMarks(feature) {
    const steps = [...feature.querySelectorAll('.step')];
    const own = marks[feature.id] ?? {};
    for (const step of steps) {
        step.dataset.state = own[step.dataset.step] ?? '';
        for (const button of step.querySelectorAll('.mark')) button.setAttribute('aria-pressed', String(button.dataset.mark === step.dataset.state));
    }
    const done = steps.filter(x => x.dataset.state).length;
    document.querySelector(`[data-for="${feature.id}"] .progress`).textContent = done ? `${done} / ${steps.length}` : '';
}

function getResults(feature) {
    const groups = { works: [], problem: [], open: [] };
    for (const step of feature.querySelectorAll('.step')) groups[step.dataset.state || 'open'].push(step);
    const numbers = steps => steps.map(x => x.dataset.step).join(', ') || 'none';
    return [
        `**${feature.dataset.name}** (${feature.dataset.status})`,
        `Works: ${numbers(groups.works)}`,
        `Not tested: ${numbers(groups.open)}`,
        groups.problem.length ? 'Problems:' : 'Problems: none',
        ...groups.problem.map(x => `${x.dataset.step}. ${x.querySelector('.do').textContent}\n   What happened: `),
        'Device and browser: ',
        'Notes: ',
    ].join('\n');
}

for (const feature of features) {
    const show = setUpGallery(feature);
    for (const highlight of feature.querySelectorAll('.highlight[data-picture]')) highlight.querySelector('.show').addEventListener('click', () => {
        show(Number(highlight.dataset.picture));
        feature.querySelector('.gallery').scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'instant' : 'smooth' });
    });
    for (const step of feature.querySelectorAll('.step')) {
        for (const button of step.querySelectorAll('.mark')) button.addEventListener('click', () => {
            const own = marks[feature.id] ??= {};
            if (own[step.dataset.step] === button.dataset.mark) delete own[step.dataset.step];
            else own[step.dataset.step] = button.dataset.mark;
            saveMarks();
            drawMarks(feature);
        });
    }
    const copied = feature.querySelector('.copied');
    feature.querySelector('.copy').addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(getResults(feature));
            copied.textContent = 'Copied.';
        } catch {
            copied.textContent = 'Could not copy. The browser blocks the clipboard.';
        }
        setTimeout(() => { copied.textContent = ''; }, 4000);
    });
    drawMarks(feature);
}

// A tag shows only the features that have it
const filter = document.querySelector('.filter');
function setTag(tag) {
    for (const feature of features) feature.hidden = Boolean(tag) && !feature.dataset.tags.split(' ').includes(tag);
    let name = '';
    for (const button of document.querySelectorAll('.tag')) {
        const pressed = button.dataset.tag === tag;
        button.setAttribute('aria-pressed', String(pressed));
        if (pressed) name = button.textContent;
    }
    filter.hidden = !tag;
    filter.querySelector('span').textContent = `Features with the tag ${name}: ${features.filter(x => !x.hidden).length} of ${features.length}`;
}
document.addEventListener('click', event => {
    const button = event.target.closest('.tag');
    if (button) setTag(button.getAttribute('aria-pressed') === 'true' ? '' : button.dataset.tag);
});
filter.querySelector('button').addEventListener('click', () => setTag(''));

// Links to a folded feature unfold it
const unfold = () => {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target instanceof HTMLDetailsElement) target.open = true;
    if (target?.hidden) setTag('');
};
addEventListener('hashchange', unfold);
unfold();

// Marks the feature on the screen in the index
const watcher = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
        const link = document.querySelector(`[data-for="${target.id}"]`);
        if (isIntersecting) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
    }
}, { rootMargin: '-30% 0px -60%' });
for (const feature of features) watcher.observe(feature);
document.documentElement.classList.add('ready');
