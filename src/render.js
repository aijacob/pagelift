// Optional rendered mode. Loads the page in a real mobile browser (Playwright),
// measures what a phone visitor actually sees on the first screen, and returns
// the post-JavaScript HTML for the static rules. Playwright is an optional peer:
// pagelift stays zero-dependency unless you ask for --render.

import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ACTION_START, WEAK_CTA } from './rules.js';

const MOBILE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1 pagelift';
const NOISE_SRC = '(\\bmenu\\b|search|^\\d+$|\\bcart\\b|^close|toggle|cookie|^(yes|no)\\b|accept|reject|decline|got it|dismiss|^skip|log ?in|sign ?in)';

async function loadPlaywright() {
  for (const name of ['playwright', 'playwright-core']) {
    try { return await import(name); } catch { /* try next */ }
  }
  throw new Error('--render needs Playwright. Install it next to pagelift: npm i -D playwright && npx playwright install chromium (or npm i -D playwright-core and pass --chrome <path to Chrome>).');
}

export async function renderPage(target, opts = {}) {
  const pw = await loadPlaywright();
  const chromium = pw.chromium || pw.default?.chromium;
  const viewport = { width: opts.width || 390, height: opts.height || 844 };
  const executablePath = opts.chrome || process.env.PAGELIFT_CHROME || undefined;
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy } } : {}) });
  try {
    const context = await browser.newContext({ viewport, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: MOBILE_UA });
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.__pl = { lcp: 0, cls: 0 };
      try {
        new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__pl.lcp = e.startTime; })
          .observe({ type: 'largest-contentful-paint', buffered: true });
        new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__pl.cls += e.value; })
          .observe({ type: 'layout-shift', buffered: true });
      } catch { /* older engines */ }
    });
    const url = /^https?:\/\//i.test(target) ? target : pathToFileURL(resolve(target)).href;
    const res = await page.goto(url, { waitUntil: 'load', timeout: opts.timeout || 30000 });
    await page.waitForTimeout(opts.settle ?? 2500);

    const metrics = await page.evaluate(({ actionSrc, weakSrc, noiseSrc }) => {
      const act = new RegExp(actionSrc, 'i');
      const weak = new RegExp(weakSrc, 'i');
      const noise = new RegExp(noiseSrc, 'i');
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const shown = (el) => {
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return false;
        if (el.checkVisibility) return el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true });
        const s = getComputedStyle(el);
        return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05;
      };
      // Really on screen: inside the viewport and not covered (closed menus, overlays, clipped panels).
      const onScreen = (el) => {
        const r = el.getBoundingClientRect();
        if (!(r.top < vh && r.bottom > 0 && r.left < vw && r.right > 0)) return false;
        const x = Math.min(vw - 1, Math.max(0, r.left + r.width / 2));
        const y = Math.min(vh - 1, Math.max(0, r.top + Math.min(r.height / 2, 20)));
        const hit = document.elementFromPoint(x, y);
        return Boolean(hit && (el === hit || el.contains(hit) || hit.contains(el)));
      };
      const label = (el) => (el.innerText || el.value || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ');
      const clickables = [...document.querySelectorAll('a[href], button, input[type=submit], input[type=button], [role=button]')].filter(shown);
      const ctas = clickables
        .map((el) => ({ el, text: label(el), r: el.getBoundingClientRect() }))
        .filter((x) => x.text && x.text.split(' ').length <= 10 && !noise.test(x.text) && (act.test(x.text) || weak.test(x.text)));
      const ctasInView = ctas.filter((x) => onScreen(x.el)).map((x) => x.text);
      const firstCtaY = ctas.length ? Math.round(Math.min(...ctas.map((x) => x.r.top + window.scrollY))) : null;
      const h1 = [...document.querySelectorAll('h1')].find(shown);
      const small = clickables.filter((el) => {
        if (el.closest('p, li p, td')) return false; // inline text links are exempt
        const r = el.getBoundingClientRect();
        return (r.width < 40 || r.height < 40) && label(el);
      });
      const sizes = [...document.querySelectorAll('p')].filter((p) => shown(p) && p.innerText.trim().length > 40)
        .map((p) => parseFloat(getComputedStyle(p).fontSize)).sort((a, b) => a - b);
      return {
        viewport: `${vw}x${vh}`,
        ctasInView: [...new Set(ctasInView)].slice(0, 8),
        firstCtaY,
        h1InView: h1 ? onScreen(h1) : null,
        smallTargets: small.length,
        smallExamples: [...new Set(small.map(label))].slice(0, 3),
        bodyFontPx: sizes.length ? Math.round(sizes[Math.floor(sizes.length / 2)]) : null,
        overflowPx: Math.max(0, document.documentElement.scrollWidth - vw),
        lcpMs: Math.round(window.__pl?.lcp || 0) || null,
        cls: Math.round((window.__pl?.cls || 0) * 1000) / 1000,
      };
    }, { actionSrc: ACTION_START.source, weakSrc: WEAK_CTA.source, noiseSrc: NOISE_SRC });

    const html = await page.content();
    const shot = opts.screenshot !== false ? (await page.screenshot({ type: 'jpeg', quality: 70 })).toString('base64') : null;
    return { html, metrics, screenshot: shot, status: res ? res.status() : 200, finalUrl: page.url() };
  } finally {
    await browser.close();
  }
}
