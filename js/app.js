const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids.filter(Boolean));
  return node;
};
const load = async (name) => {
  const res = await fetch(`data/${name}.json`);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  return res.json();
};
const httpsOnly = (url) => (/^https:\/\//.test(url || '') ? url : '');
const paragraphs = (text) => text.split(/\n\s*\n/).map((t) => el('p', { textContent: t }));
const meta = (...parts) => el('p', { className: 'meta', textContent: parts.filter(Boolean).join('｜') });

function logCard(log) {
  const text = el('div', {}, meta(log.date, log.weekOrTag), el('h3', { textContent: log.title }), ...paragraphs(log.bodyMarkdown));
  if (httpsOnly(log.padletUrl)) {
    text.append(el('a', { href: log.padletUrl, target: '_blank', rel: 'noopener', textContent: log.padletLabel || '查看學生共創白板（僅檢視）' }));
  }
  const figure = el('div', { className: 'photo', textContent: '作品照片準備中' });
  // Only files committed under images/ are shown; a broken one is removed.
  if (/^images\/[\w\-./]+$/.test(log.imageUrl)) {
    figure.textContent = '';
    figure.append(el('img', { src: log.imageUrl, alt: log.imageAlt, loading: 'lazy', onerror: () => figure.remove() }));
  }
  return el('article', { className: 'log reveal' }, text, figure);
}

const renderers = {
  bio: async (box) => box.append(...(await load('profile')).bioParagraphs.map((t) => el('p', { textContent: t }))),
  experiences: async (box) => box.append(...(await load('profile')).experiences.map((x) =>
    el('li', {}, meta(x.period, x.org), el('h3', { textContent: x.role }), el('p', { textContent: x.highlight })))),
  publications: async (box) => box.append(...(await load('profile')).publicationsAndTalks.map((x) =>
    el('li', { className: 'card' }, meta(x.year, x.category, x.status), el('h3', { textContent: x.title }), el('p', { textContent: x.note })))),
  syllabus: async (box) => box.append(...(await load('syllabus-litlab')).map((p) =>
    el('details', {}, el('summary', { textContent: p.phaseTitle }), el('p', { textContent: p.summary }),
      ...p.weeks.map((w) => el('p', { textContent: `第 ${w.week} 週｜${w.theme}` }))))),
  logs: async (box) => box.append(...(await load('class-logs'))
    .filter((l) => l.project === box.dataset.project && l.consentChecked === true && l.visible === true)
    .map(logCard)),
  evolution: async (box) => box.append(...(await load('evolution-timeline')).map((s) =>
    el('li', { className: 'reveal' }, meta(s.step, s.tag), el('h2', { textContent: s.title }),
      el('p', { className: 'problem', textContent: s.problem }), el('p', { className: 'fix', textContent: s.solution })))),
  tools: async (box) => box.append(...(await load('site-config')).tools.filter((t) => t.visible).map((t) =>
    el('li', { className: 'card' }, meta(t.category, t.status), el('h2', { textContent: t.name }), el('p', { textContent: t.summary }),
      httpsOnly(t.url) && el('a', { href: t.url, target: '_blank', rel: 'noopener', textContent: '開啟工具' })))),
  notes: async (box) => {
    const notes = (await load('notes')).filter((n) => n.visible);
    const note = notes.find((n) => n.slug === new URLSearchParams(location.search).get('slug'));
    if (note) {
      box.append(el('a', { className: 'back', href: 'notes.html', textContent: '← 回文章列表' }),
        el('article', {}, meta(note.date, note.category), el('h2', { textContent: note.title }), ...paragraphs(note.bodyMarkdown)));
      return;
    }
    box.append(...notes.map((n) => el('a', { className: 'card', href: `notes.html?slug=${encodeURIComponent(n.slug)}` },
      meta(n.date, n.category), el('h2', { textContent: n.title }), el('p', { textContent: n.excerpt }))));
  },
};

async function frame() {
  const config = await load('site-config');
  const here = location.pathname.split('/').pop() || 'index.html';
  const section = ['litlab.html', 'writing.html'].includes(here) ? 'lab.html' : here;
  const menu = el('ul', { id: 'menu' }, ...config.navModules.filter((m) => m.visible).sort((a, b) => a.order - b.order)
    .map((m) => el('li', {}, el('a', { href: m.href, textContent: m.label, ariaCurrent: m.href === section ? 'page' : null }))));
  const button = el('button', { type: 'button', textContent: '選單', ariaExpanded: 'false' });
  button.setAttribute('aria-controls', 'menu');
  const toggle = (open) => { button.ariaExpanded = String(open); button.textContent = open ? '關閉 ✕' : '選單'; menu.classList.toggle('open', open); };
  button.onclick = () => toggle(button.ariaExpanded !== 'true');
  addEventListener('keydown', (e) => e.key === 'Escape' && toggle(false));
  $('#site-header').append(el('nav', { ariaLabel: '主選單' }, el('a', { className: 'brand', href: 'index.html', textContent: config.siteTitle }), button, menu));
  $('#site-footer').append(
    el('p', { textContent: `© ${new Date().getFullYear()} ${config.siteTitle}｜${config.subtitle}` }),
    el('p', { textContent: '聯絡與研習邀約：準備中' }));
  document.querySelectorAll('[data-config]').forEach((n) => { n.textContent = config[n.dataset.config]; });
}

// Wrap each Chinese word so lines never break inside it; punctuation stays with its word.
function keepWords(root) {
  if (!Intl.Segmenter) return;
  const segmenter = new Intl.Segmenter('zh-Hant', { granularity: 'word' });
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) if (/[\u4e00-\u9fff]/.test(walker.currentNode.data)) texts.push(walker.currentNode);
  for (const node of texts) {
    const words = [];
    let opening = '';
    for (const { segment } of segmenter.segment(node.data)) {
      if (/^[（「『《]+$/.test(segment)) opening += segment;
      else if (/^[，。？！：、；）」』》]+$/.test(segment) && words.length) words[words.length - 1] += segment;
      else { words.push(opening + segment); opening = ''; }
    }
    if (opening) words.push(opening);
    node.replaceWith(...words.map((w) => (w.trim() ? el('span', { className: 'w', textContent: w }) : w)));
  }
}

function reveal() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !window.IntersectionObserver) return;
  const observer = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    observer.unobserve(e.target);
  }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.reveal').forEach((n) => { n.classList.add('wait'); observer.observe(n); });
}

const fail = (box) => (error) => {
  console.error(error);
  box.append(el('p', { textContent: '內容暫時載入不了，請重新整理頁面。' }));
};
await Promise.all([
  frame().catch(fail($('#main'))),
  ...[...document.querySelectorAll('[data-render]')].map((box) => renderers[box.dataset.render](box).catch(fail(box))),
]);
keepWords(document.body);
reveal();
