const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids.filter(Boolean));
  return node;
};

// Wrap each Chinese word so lines never break inside it; punctuation stays with its word.
function keepWords(root) {
  if (!Intl.Segmenter) return;
  const segmenter = new Intl.Segmenter('zh-Hant', { granularity: 'word' });
  // Names the segmenter would split.
  const names = /(克麗桑絲|美美菊花|湯婆婆|神隱少女|西遊記|粉靈豆|第二位讀者|閱讀社團|名字罐子)/;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (/[\u4e00-\u9fff]/.test(node.data) && !node.parentElement.closest('svg')) texts.push(node);
  }
  for (const node of texts) {
    const words = [];
    let opening = '';
    const segments = node.data.split(names).flatMap((part, i) =>
      (i % 2 ? [part] : [...segmenter.segment(part)].map((s) => s.segment)));
    for (const segment of segments) {
      if (/^[（「『《]+$/.test(segment)) opening += segment;
      else if (/^[，。？！：、；）」』》—–]+$/.test(segment) && words.length) words[words.length - 1] += segment;
      else { words.push(opening + segment); opening = ''; }
    }
    if (opening) words.push(opening);
    node.replaceWith(...words.map((w) => (w.trim() ? el('span', { className: 'w', textContent: w }) : w)));
  }
}

const list = document.querySelector('#syllabus');
try {
  const res = await fetch('data/syllabus-litlab.json');
  if (!res.ok) throw new Error(`syllabus: ${res.status}`);
  list.append(...(await res.json()).map((p) => {
    const [weeks, theme] = p.phaseTitle.split('｜');
    return el('li', {},
      el('img', { src: p.image, alt: p.imageAlt, width: 400, height: 300 }),
      el('div', { className: 'box' },
        el('p', { className: 'weeks', textContent: weeks }),
        el('h3', { textContent: theme }),
        p.texts && el('p', { className: 'books', textContent: p.texts }),
        el('p', { textContent: p.summary })));
  }));
} catch (error) {
  console.error(error);
  list.after(el('p', { textContent: '課表暫時載入不了，請重新整理頁面。' }));
}
keepWords(document.body);

// Slide content in from the sides; without motion or JS it is simply there.
if (window.IntersectionObserver && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.remove('wait');
    observer.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('#syllabus > li, section .grid > .box').forEach((n) => {
    n.classList.add('reveal', 'wait');
    observer.observe(n);
  });
}
document.body.dataset.ready = '';
