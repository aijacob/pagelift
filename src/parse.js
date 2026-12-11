// Zero-dependency HTML extraction tuned for landing pages.
// Not a spec-complete parser: it walks tags and text in document order with a
// real open-element stack (so it knows when it is inside a nav, footer or a
// hidden block), tracks a "visible copy offset" for every element, and
// collects what a CRO audit needs.

const VOID = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
  'param', 'source', 'track', 'wbr',
]);
const RAW_TEXT = new Set(['script', 'style', 'noscript', 'template', 'textarea', 'svg', 'select']);
const INLINE = new Set(['b', 'i', 'em', 'strong', 'u', 'mark', 'sup', 'sub', 'abbr', 'code', 'small', 's', 'del', 'ins', 'wbr', 'font', 'time']);
// Tag boundaries that browsers render without a gap but that page builders use
// as separate visual pieces (badges, pills, "4.9" + "Google rating", price + unit).
// At these we insert a space only when a letter or digit meets a letter or digit,
// so "Free trial</b><b>No card" reads as two phrases while "AED 99</b>/mo" stays joined.
const SOFT = new Set([...INLINE, 'a', 'span', 'label', 'button', 'cite', 'q', 'bdi', 'bdo', 'data', 'output']);
// Real in-word markup: always joins ("1<sup>st</sup>", "H<sub>2</sub>O", "long<wbr>word").
const JOIN = new Set(['sup', 'sub', 'wbr']);
// Embedded objects that sit between words visually (icons, form controls).
const HARD_RAW = new Set(['svg', 'select', 'textarea']);
const HEAD_TAGS = new Set(['html', 'head', 'title', 'meta', 'link', 'base', 'script', 'style', 'noscript', 'template']);
const CAPTURE = new Set([
  'a', 'button', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'label', 'title', 'p',
  'li', 'blockquote', 'figcaption', 'summary', 'q', 'cite',
]);
// Opening any of these closes an open <p> (HTML's implicit end tag rule).
const CLOSES_P = new Set([
  'p', 'div', 'section', 'article', 'aside', 'main', 'header', 'footer', 'nav', 'form', 'ul', 'ol',
  'dl', 'table', 'blockquote', 'figure', 'pre', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'details', 'fieldset',
]);
const NAV_CLASS = /(^|\s)(elementor-nav-menu[\w-]*|navbar|mega-?menu[\w-]*|main-navigation|site-navigation|primary-menu)(\s|$)/i;

const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: "'", lsquo: "'",
  rdquo: '"', ldquo: '"', ndash: '-', mdash: '-', hellip: '...', copy: '©', reg: '(r)',
  trade: '(tm)', middot: '.', bull: '*', times: 'x', laquo: '"', raquo: '"', star: '*',
};

export function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      try { return String.fromCodePoint(code); } catch { return ''; }
    }
    const v = ENTITIES[e.toLowerCase()];
    return v === undefined ? m : v;
  });
}

// Animated headings often wrap every letter in a span: "A t h u l". Re-join runs of 4+ single characters.
const unspace = (s) => s.replace(/(?:(?<=^|\s)\S )(?:\S ){3,}\S(?=\s|$)/gu, (m) => m.replace(/ /g, ''));
// Gaps inserted at soft tag boundaries are marked with U+2063 (invisible separator)
// while parsing, so they can be told apart from real spaces. A word written one
// letter per tag ("<span>A</span><span>t</span>...") is rejoined; every other
// marked gap becomes a normal space.
const SOFT_SP = '\u2063';
const resolveSoft = (s) => (s.includes(SOFT_SP) ? s.split(/(\s+)/).map((tok) => {
  if (!tok.includes(SOFT_SP)) return tok;
  const parts = tok.split(SOFT_SP).filter(Boolean);
  const single = (p) => [...p].length === 1;
  if (parts.every(single)) return parts.join('');
  const out = [];
  let run = [];
  const flush = () => { if (run.length >= 3) out.push(run.join('')); else out.push(...run); run = []; };
  for (const p of parts) { if (single(p)) run.push(p); else { flush(); out.push(p); } }
  flush();
  return out.join(' ');
}).join('') : s);
const clean = (s) => unspace(resolveSoft(decode(s).replace(/\s+/g, ' ').trim()));

export function parseAttrs(str = '') {
  const attrs = {};
  const re = /([^\s=/"'>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let m;
  while ((m = re.exec(str))) {
    const name = m[1].toLowerCase();
    const val = m[2] ?? m[3] ?? m[4] ?? '';
    if (!(name in attrs)) attrs[name] = decode(val);
  }
  return attrs;
}

const isHidden = (tag, a) => 'hidden' in a || a['aria-hidden'] === 'true' || (tag === 'dialog' && !('open' in a))
  || /(display\s*:\s*none|visibility\s*:\s*hidden)/i.test(a.style || '');

export function parseHtml(html) {
  const raw = String(html);
  const ignores = new Set();
  for (const m of raw.matchAll(/<!--\s*pagelift-ignore(?:-file)?\s+([\s\S]*?)-->/gi)) {
    for (const id of m[1].split(/[\s,]+/)) if (/^PL-[A-Z]\d{2}$/i.test(id)) ignores.add(id.toUpperCase());
  }
  // Drop comments, <!doctype>/<![CDATA[]]> declarations and <?xml?> instructions: none are copy.
  const src = raw.replace(/<!--[\s\S]*?-->/g, '').replace(/<![^>]*>/g, '').replace(/<\?[\s\S]*?\?>/g, '');
  const doc = {
    bytes: Buffer.byteLength(raw, 'utf8'),
    lang: '', dir: '', title: '', meta: {},
    links: [], buttons: [], headings: [], paragraphs: [], forms: [], images: [], pictureTypes: [],
    scripts: [], stylesheets: [], fonts: [], preconnects: [], iframes: [], videos: [], jsonLd: [], blockquotes: [],
    navLinks: 0, navHrefs: [], canonical: '', icon: false, text: '', ignores: [...ignores],
  };

  let text = '';
  let offset = 0;
  let inHead = true;
  const open = []; // {tag, nav, footer, hidden, cap?}
  const formStack = [];
  const labelFor = new Set();
  const top = () => open[open.length - 1] || { nav: false, footer: false, hidden: false };
  const caps = () => open.filter((e) => e.cap);

  // Nav and hidden text is kept on captured elements (menu labels) but never
  // counted toward page copy or the fold offset, so mega menus and hidden
  // duplicates cannot push the hero "below the fold".
  const counts = () => !inHead && !top().nav && !top().hidden;
  let soft = false; // a soft tag boundary sits between the last text and the next
  const WORD_END = /[\p{L}\p{N}.!?;:,)\]]$/u; // a word, or the end of a sentence or clause
  const WORD_START = /^[\p{L}\p{N}]/u;
  const glue = (prev, next) => (soft && WORD_END.test(prev) && WORD_START.test(next) ? SOFT_SP : '');
  const appendText = (rawText) => {
    const t = decode(rawText).replace(/\s+/g, ' ');
    if (!t.trim()) { sep(); return; }
    // Text outside <title> while still "in head" means the document has no <body>
    // (a pasted fragment or page-builder block): browsers treat it as body copy.
    if (inHead && !open.some((e) => e.tag === 'title')) inHead = false;
    for (const e of caps()) e.cap.text += glue(e.cap.text, t) + t;
    if (counts()) {
      const g = glue(text, t);
      text += g + t;
      offset += g.length + t.length;
    }
    soft = false;
  };
  const sep = () => {
    soft = false;
    for (const e of caps()) if (e.cap.text && !e.cap.text.endsWith(' ')) e.cap.text += ' ';
    if (counts() && text && !text.endsWith(' ')) { text += ' '; offset += 1; }
  };

  const popTo = (idx) => {
    while (open.length > idx) {
      const e = open.pop();
      if (e.tag === 'form') formStack.pop();
      if (e.cap) finish(e.cap, e);
    }
  };
  const closeTag = (tag) => {
    for (let i = open.length - 1; i >= 0; i--) {
      if (open[i].tag === tag) { popTo(i); return; }
    }
  };

  const tagRe = /<\/?([a-zA-Z][a-zA-Z0-9:-]*)([^>]*)>/g;
  let last = 0;
  let m;
  while ((m = tagRe.exec(src))) {
    if (m.index > last) appendText(src.slice(last, m.index));
    last = tagRe.lastIndex;
    const full = m[0];
    const tag = m[1].toLowerCase();
    const closing = full[1] === '/';
    const attrs = closing ? {} : parseAttrs(m[2]);

    if (!closing && RAW_TEXT.has(tag) && !full.endsWith('/>')) {
      if (HARD_RAW.has(tag)) sep();
      const endRe = new RegExp(`</${tag}\\s*>`, 'ig');
      endRe.lastIndex = last;
      const end = endRe.exec(src);
      const inner = end ? src.slice(last, end.index) : src.slice(last);
      last = end ? endRe.lastIndex : src.length;
      tagRe.lastIndex = last;
      if (tag === 'script') {
        const type = (attrs.type || '').toLowerCase();
        if (type === 'application/ld+json') {
          try { doc.jsonLd.push(JSON.parse(inner.trim())); } catch { /* ignore bad JSON-LD */ }
        } else {
          doc.scripts.push({
            src: attrs.src || '', inline: attrs.src ? '' : inner,
            inHead, async: 'async' in attrs, defer: 'defer' in attrs, type,
          });
        }
      } else if (tag === 'textarea' || tag === 'select') {
        handleField(tag, attrs);
      } else if (tag === 'noscript' && /facebook\.com\/tr/.test(inner)) {
        doc.scripts.push({ src: '', inline: 'fbq-noscript', inHead, async: false, defer: false, type: '' });
      } else if (tag === 'style') {
        for (const f of inner.matchAll(/font-family\s*:\s*['"]?([^'";,}]+)/gi)) doc.fonts.push(f[1].trim().toLowerCase());
      }
      continue;
    }

    if (!closing && inHead && !HEAD_TAGS.has(tag)) inHead = false;
    if (JOIN.has(tag)) { /* in-word markup: no boundary */ } else if (SOFT.has(tag)) soft = true; else sep();

    if (closing) {
      if (tag === 'head') inHead = false;
      if (!VOID.has(tag)) closeTag(tag);
      continue;
    }

    // Implicit end tags
    if (CLOSES_P.has(tag)) {
      const p = open.map((e) => e.tag).lastIndexOf('p');
      if (p !== -1 && open.slice(p + 1).every((e) => INLINE.has(e.tag) || e.tag === 'a')) popTo(p);
    }
    if (tag === 'li') {
      const tags = open.map((e) => e.tag);
      const li = tags.lastIndexOf('li');
      const list = Math.max(tags.lastIndexOf('ul'), tags.lastIndexOf('ol'));
      if (li > list) popTo(li);
    }

    if (tag === 'body') inHead = false;
    if (tag === 'html') { doc.lang = attrs.lang || ''; doc.dir = attrs.dir || ''; }
    if (tag === 'body' && attrs.dir && !doc.dir) doc.dir = attrs.dir;
    if (tag === 'meta') {
      const key = (attrs.name || attrs.property || attrs['http-equiv'] || '').toLowerCase();
      if (key) doc.meta[key] = attrs.content ?? '';
      if (attrs.charset) doc.meta.charset = attrs.charset;
    }
    if (tag === 'link') {
      const rel = (attrs.rel || '').toLowerCase();
      const href = attrs.href || '';
      if (rel.includes('stylesheet')) doc.stylesheets.push({ href, inHead, media: attrs.media || '' });
      if (rel === 'canonical') doc.canonical = href;
      if (rel.includes('icon')) doc.icon = true;
      if (rel.includes('preconnect') || rel.includes('dns-prefetch')) doc.preconnects.push(href);
      if (/fonts\.googleapis\.com/.test(href)) {
        for (const f of href.matchAll(/family=([^&:]+)/g)) doc.fonts.push(decodeURIComponent(f[1]).replace(/\+/g, ' ').toLowerCase());
      }
    }
    if (tag === 'source' && attrs.type) doc.pictureTypes.push(attrs.type.toLowerCase());

    const parent = top();
    const entry = {
      tag,
      nav: parent.nav || tag === 'nav' || attrs.role === 'navigation' || NAV_CLASS.test(attrs.class || ''),
      footer: parent.footer || tag === 'footer' || attrs.role === 'contentinfo',
      hidden: parent.hidden || isHidden(tag, attrs),
    };

    if (tag === 'form') {
      const form = { offset, action: attrs.action || '', fields: [], submits: [], captcha: false, hidden: entry.hidden, attrs };
      doc.forms.push(form);
      formStack.push(form);
    }
    if (tag === 'input') handleField(tag, attrs, entry.hidden);
    if (tag === 'img') {
      doc.images.push({
        src: attrs.src || attrs['data-src'] || attrs['data-lazy-src'] || '', srcset: attrs.srcset || attrs['data-srcset'] || '',
        alt: attrs.alt, hasAlt: 'alt' in attrs, width: attrs.width, height: attrs.height,
        loading: (attrs.loading || '').toLowerCase(), fetchpriority: attrs.fetchpriority || '',
        cls: attrs.class || '', offset, hidden: entry.hidden, inNav: entry.nav,
      });
    }
    if (tag === 'iframe') doc.iframes.push({ src: attrs.src || attrs['data-src'] || '', offset, loading: attrs.loading || '' });
    if (tag === 'video') doc.videos.push({ autoplay: 'autoplay' in attrs, muted: 'muted' in attrs, offset });
    if (/(^|\s)(g-recaptcha|h-captcha|cf-turnstile)(\s|$)/.test(attrs.class || '') && formStack.length) {
      formStack[formStack.length - 1].captcha = true;
    }
    if (tag === 'label' && attrs.for) labelFor.add(attrs.for);

    if (VOID.has(tag) || full.endsWith('/>')) continue;
    if (CAPTURE.has(tag)) {
      entry.cap = { tag, attrs, text: '', offset, inNav: entry.nav, inFooter: entry.footer, hidden: entry.hidden, form: formStack[formStack.length - 1] };
    }
    open.push(entry);
  }
  if (last < src.length) appendText(src.slice(last));
  popTo(0);

  function handleField(tag, attrs, hiddenParent = top().hidden) {
    const form = formStack[formStack.length - 1];
    const type = tag === 'input' ? (attrs.type || 'text').toLowerCase() : tag;
    if (type === 'submit' || type === 'button' || type === 'image') {
      const label = clean(attrs.value || attrs['aria-label'] || (type === 'image' ? attrs.alt || '' : 'Submit'));
      if (form) form.submits.push(label);
      doc.buttons.push({ text: label, offset, kind: 'input', href: '', inNav: false, submit: Boolean(form), hidden: hiddenParent });
      return;
    }
    if (!form) return;
    if (type === 'hidden' || isHidden(tag, attrs)) return;
    if (/honeypot|hp_|bot-?field|botcheck|_gotcha|^b_[a-f0-9]{10,}|website_hp|ak_hp/i.test(`${attrs.name || ''} ${attrs.class || ''}`)) return;
    if (attrs.tabindex === '-1' || /left:\s*-\d{3,}px/.test(attrs.style || '')) return;
    form.fields.push({
      tag, type, name: attrs.name || '', id: attrs.id || '', required: 'required' in attrs || attrs['aria-required'] === 'true',
      placeholder: attrs.placeholder || '', ariaLabel: attrs['aria-label'] || attrs['aria-labelledby'] || '',
      autocomplete: attrs.autocomplete || '', wrapped: open.some((e) => e.tag === 'label'),
    });
  }

  function finish(el) {
    const t = clean(el.text);
    const { tag, attrs } = el;
    if (tag === 'title') { if (!doc.title) doc.title = t; return; }
    if (el.hidden) return;
    if (/^h[1-6]$/.test(tag)) { doc.headings.push({ level: Number(tag[1]), text: t, offset: el.offset, inNav: el.inNav }); return; }
    if (tag === 'p' || tag === 'li' || tag === 'figcaption') { if (t && !el.inNav) doc.paragraphs.push({ tag, text: t, offset: el.offset }); return; }
    if (tag === 'blockquote' || tag === 'q') { if (t) doc.blockquotes.push({ text: t, offset: el.offset }); return; }
    if (tag === 'button') {
      const type = (attrs.type || 'submit').toLowerCase();
      const label = t || clean(attrs['aria-label'] || attrs.title || '');
      if (el.form && type === 'submit') el.form.submits.push(label);
      doc.buttons.push({
        text: label, offset: el.offset, kind: 'button', href: '', inNav: el.inNav, inFooter: el.inFooter, cls: attrs.class || '',
        submit: Boolean(el.form && type === 'submit'), named: Boolean(label),
        toggle: 'aria-expanded' in attrs || 'aria-controls' in attrs || 'aria-haspopup' in attrs || type === 'reset',
      });
      return;
    }
    if (tag === 'a') {
      const href = (attrs.href || '').trim();
      const link = {
        href, text: t || clean(attrs['aria-label'] || attrs.title || ''),
        offset: el.offset, inNav: el.inNav, inFooter: el.inFooter, cls: attrs.class || '', role: attrs.role || '',
        target: attrs.target || '', hasHref: 'href' in attrs,
        js: /^(#|javascript:|$)/i.test(href) && !/^#[\w-]{2,}/.test(href),
        toggle: 'aria-expanded' in attrs || 'aria-haspopup' in attrs || (/^#?$/.test(href) && !/btn|button|cta/i.test(attrs.class || '')),
      };
      doc.links.push(link);
      if (el.inNav && !el.inFooter) {
        doc.navLinks += 1;
        if (href && !link.toggle && !/^(tel:|mailto:|javascript:)/i.test(href)) doc.navHrefs.push(href.replace(/[#?].*$/, '').replace(/\/$/, '') || '/');
      }
      if (/(^|[\s_-])(btn|button|cta)([\s_-]|$)/i.test(link.cls) || link.role === 'button') {
        doc.buttons.push({ text: link.text, offset: link.offset, kind: 'link', href, js: link.js, inNav: el.inNav, inFooter: el.inFooter, cls: link.cls, toggle: link.toggle, target: link.target });
      }
    }
  }

  for (const form of doc.forms) {
    for (const f of form.fields) f.labelled = Boolean(f.wrapped || f.ariaLabel || (f.id && labelFor.has(f.id)));
  }

  doc.navUnique = new Set(doc.navHrefs).size;
  doc.text = unspace(resolveSoft(text.replace(/\s+/g, ' ').trim()));
  doc.textLength = offset;
  return doc;
}
