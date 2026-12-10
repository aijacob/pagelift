// Zero-dependency HTML extraction tuned for landing pages.
// It is not a spec-complete parser. It walks tags and text in document order,
// tracks a "visible text offset" for every element, and collects what a CRO
// audit needs: headings, links, buttons, forms, images, scripts and meta.

const VOID = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta',
  'param', 'source', 'track', 'wbr',
]);
const RAW_TEXT = new Set(['script', 'style', 'noscript', 'template', 'textarea', 'svg']);
const INLINE = new Set(['b', 'i', 'em', 'strong', 'u', 'mark', 'sup', 'sub', 'abbr', 'code', 'small', 's', 'del', 'ins', 'wbr']);
const CAPTURE = new Set([
  'a', 'button', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'label', 'title', 'p',
  'li', 'blockquote', 'figcaption', 'summary', 'nav', 'header', 'footer', 'q', 'cite',
]);

const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: "'", lsquo: "'",
  rdquo: '"', ldquo: '"', ndash: '-', mdash: '-', hellip: '...', copy: '(c)', reg: '(r)',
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
const clean = (s) => unspace(decode(s).replace(/\s+/g, ' ').trim());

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

export function parseHtml(html) {
  const src = String(html).replace(/<!--[\s\S]*?-->/g, '');
  const doc = {
    bytes: Buffer.byteLength(String(html), 'utf8'),
    lang: '',
    title: '',
    meta: {},
    links: [],
    buttons: [],
    headings: [],
    paragraphs: [],
    forms: [],
    images: [],
    scripts: [],
    stylesheets: [],
    iframes: [],
    videos: [],
    jsonLd: [],
    blockquotes: [],
    navLinks: 0,
    navHrefs: [],
    canonical: '',
    icon: false,
    text: '',
  };

  let text = '';
  let offset = 0;
  let inHead = true;
  const stack = []; // capture stack: {tag, attrs, text, offset}
  const formStack = [];
  const labelFor = new Set();
  let navDepth = 0;
  let footerDepth = 0;

  // Text inside <nav> is kept on captured elements (menu labels) but never
  // counted toward page copy or the fold offset, so mega menus cannot push
  // the hero "below the fold".
  const appendText = (raw) => {
    const t = decode(raw).replace(/\s+/g, ' ');
    if (!t.trim()) { sep(); return; }
    for (const el of stack) el.text += t;
    if (inHead || navDepth > 0) return;
    text += t;
    offset += t.length;
  };
  const sep = () => {
    for (const el of stack) if (!el.text.endsWith(' ')) el.text += ' ';
    if (!inHead && navDepth === 0 && text && !text.endsWith(' ')) { text += ' '; offset += 1; }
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
      } else if (tag === 'textarea') {
        handleField(tag, attrs);
      } else if (tag === 'noscript' && /facebook\.com\/tr/.test(inner)) {
        doc.scripts.push({ src: '', inline: 'fbq-noscript', inHead, async: false, defer: false, type: '' });
      }
      continue;
    }

    if (!INLINE.has(tag)) sep();

    if (closing) {
      if (tag === 'head') inHead = false;
      if (tag === 'form') formStack.pop();
      if (tag === 'nav') navDepth = Math.max(0, navDepth - 1);
      if (tag === 'footer') footerDepth = Math.max(0, footerDepth - 1);
      if (CAPTURE.has(tag)) {
        for (let i = stack.length - 1; i >= 0; i--) {
          if (stack[i].tag === tag) {
            const el = stack.splice(i, 1)[0];
            finish(el);
            break;
          }
        }
      }
      continue;
    }

    if (tag === 'body') inHead = false;
    if (tag === 'html' && attrs.lang) doc.lang = attrs.lang;
    if (tag === 'meta') {
      const key = (attrs.name || attrs.property || attrs['http-equiv'] || '').toLowerCase();
      if (key) doc.meta[key] = attrs.content ?? '';
      if (attrs.charset) doc.meta.charset = attrs.charset;
    }
    if (tag === 'link') {
      const rel = (attrs.rel || '').toLowerCase();
      if (rel.includes('stylesheet')) doc.stylesheets.push({ href: attrs.href || '', inHead, media: attrs.media || '' });
      if (rel === 'canonical') doc.canonical = attrs.href || '';
      if (rel.includes('icon')) doc.icon = true;
    }
    if (tag === 'form') {
      const form = { offset, action: attrs.action || '', fields: [], submits: [], captcha: false, attrs };
      doc.forms.push(form);
      formStack.push(form);
    }
    if (tag === 'nav') navDepth += 1;
    if (tag === 'footer') footerDepth += 1;
    if (tag === 'input' || tag === 'select') handleField(tag, attrs);
    if (tag === 'img') {
      doc.images.push({
        src: attrs.src || attrs['data-src'] || '', alt: attrs.alt, hasAlt: 'alt' in attrs,
        width: attrs.width, height: attrs.height, loading: (attrs.loading || '').toLowerCase(),
        fetchpriority: attrs.fetchpriority || '', cls: attrs.class || '', offset,
      });
    }
    if (tag === 'iframe') doc.iframes.push({ src: attrs.src || attrs['data-src'] || '', offset });
    if (tag === 'video') doc.videos.push({ autoplay: 'autoplay' in attrs, muted: 'muted' in attrs, offset });
    if (/(^|\s)(g-recaptcha|h-captcha|cf-turnstile)(\s|$)/.test(attrs.class || '') && formStack.length) {
      formStack[formStack.length - 1].captcha = true;
    }
    if (tag === 'label' && attrs.for) labelFor.add(attrs.for);

    if (CAPTURE.has(tag) && !VOID.has(tag)) {
      stack.push({ tag, attrs, text: '', offset, inNav: navDepth > 0, inFooter: footerDepth > 0, form: formStack[formStack.length - 1] });
    }
  }
  if (last < src.length) appendText(src.slice(last));
  while (stack.length) finish(stack.pop());

  function handleField(tag, attrs) {
    const form = formStack[formStack.length - 1];
    const type = tag === 'input' ? (attrs.type || 'text').toLowerCase() : tag;
    if (type === 'submit' || type === 'button' || type === 'image') {
      const label = clean(attrs.value || attrs['aria-label'] || (type === 'image' ? attrs.alt || '' : 'Submit'));
      if (form) form.submits.push(label);
      doc.buttons.push({ text: label, offset, kind: 'input', href: '', inNav: false, submit: Boolean(form) });
      return;
    }
    if (!form) return;
    if (type === 'hidden' || attrs.hidden !== undefined || /display:\s*none/.test(attrs.style || '')) return;
    if (/honeypot|hp_|bot-?field|botcheck|_gotcha|^b_[a-f0-9]{10,}|website_hp|ak_hp/i.test(`${attrs.name || ''} ${attrs.class || ''}`)) return;
    if (attrs.tabindex === '-1' || attrs['aria-hidden'] === 'true' || /left:\s*-\d{3,}px/.test(attrs.style || '')) return;
    form.fields.push({
      tag, type, name: attrs.name || '', id: attrs.id || '', required: 'required' in attrs,
      placeholder: attrs.placeholder || '', ariaLabel: attrs['aria-label'] || attrs['aria-labelledby'] || '',
      autocomplete: attrs.autocomplete || '', wrapped: stack.some((s) => s.tag === 'label'),
    });
  }

  function finish(el) {
    const t = clean(el.text);
    const { tag, attrs } = el;
    if (tag === 'title') { if (!doc.title) doc.title = t; return; }
    if (/^h[1-6]$/.test(tag)) { doc.headings.push({ level: Number(tag[1]), text: t, offset: el.offset }); return; }
    if (tag === 'p' || tag === 'li' || tag === 'figcaption') { if (t) doc.paragraphs.push({ tag, text: t, offset: el.offset }); return; }
    if (tag === 'blockquote' || tag === 'q') { if (t) doc.blockquotes.push({ text: t, offset: el.offset }); return; }
    if (tag === 'button') {
      const type = (attrs.type || 'submit').toLowerCase();
      const label = t || clean(attrs['aria-label'] || '');
      if (el.form && type === 'submit') el.form.submits.push(label);
      doc.buttons.push({
        text: label, offset: el.offset, kind: 'button', href: '', inNav: el.inNav, inFooter: el.inFooter, cls: attrs.class || '',
        submit: Boolean(el.form && type === 'submit'),
        toggle: 'aria-expanded' in attrs || 'aria-controls' in attrs || 'aria-haspopup' in attrs || type === 'reset',
      });
      return;
    }
    if (tag === 'a') {
      const link = {
        href: attrs.href || '', text: t || clean(attrs['aria-label'] || attrs.title || ''),
        offset: el.offset, inNav: el.inNav, inFooter: el.inFooter, cls: attrs.class || '', role: attrs.role || '',
        target: attrs.target || '',
        toggle: 'aria-expanded' in attrs || 'aria-haspopup' in attrs || /^#?$/.test(attrs.href || '') && !/btn|button|cta/i.test(attrs.class || ''),
      };
      doc.links.push(link);
      if (el.inNav && !el.inFooter) {
        doc.navLinks += 1;
        if (link.href && !link.toggle) doc.navHrefs.push(link.href.replace(/[#?].*$/, '').replace(/\/$/, '') || '/');
      }
      if (/(^|[\s_-])(btn|button|cta)([\s_-]|$)/i.test(link.cls) || link.role === 'button') {
        doc.buttons.push({ text: link.text, offset: link.offset, kind: 'link', href: link.href, inNav: el.inNav, inFooter: el.inFooter, cls: link.cls, toggle: link.toggle });
      }
    }
  }

  for (const form of doc.forms) {
    for (const f of form.fields) f.labelled = Boolean(f.wrapped || f.ariaLabel || (f.id && labelFor.has(f.id)));
  }

  doc.navUnique = new Set(doc.navHrefs).size;
  doc.text = unspace(text.replace(/\s+/g, ' ').trim());
  doc.textLength = offset;
  return doc;
}
