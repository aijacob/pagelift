import { readFile } from 'node:fs/promises';
import { parseHtml } from './parse.js';
import { buildContext, runRules, CATEGORIES, POINTS, RULES } from './rules.js';

export { parseHtml, CATEGORIES, POINTS, RULES };

export const VERSION = '1.1.1';
const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36 pagelift';

async function fetchText(url, { userAgent = UA, timeout = 20000, accept = 'text/html' } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const res = await fetch(url, { headers: { 'user-agent': userAgent, accept }, redirect: 'follow', signal: ctrl.signal });
    return { res, body: await res.text() };
  } catch (e) {
    throw new Error(e.name === 'AbortError' ? `timed out after ${timeout / 1000}s` : (e.cause?.message || e.message));
  } finally {
    clearTimeout(t);
  }
}

export async function load(target, opts = {}) {
  if (/^https?:\/\//i.test(target)) {
    const { res, body } = await fetchText(target, opts);
    const type = res.headers.get('content-type') || '';
    if (type && !/html|xml/i.test(type)) throw new Error(`not an HTML page (content-type ${type})`);
    return { html: body, url: res.url || target, status: res.status, redirected: res.redirected, requestUrl: target };
  }
  if (target === '-') {
    const chunks = [];
    for await (const ch of process.stdin) chunks.push(ch);
    return { html: Buffer.concat(chunks).toString('utf8'), url: '', status: 200 };
  }
  return { html: await readFile(target, 'utf8'), url: '', status: 200 };
}

export function grade(score) {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 55) return 'D';
  return 'F';
}

export function audit(html, opts = {}) {
  const doc = parseHtml(html);
  const ctx = buildContext(doc, opts);
  let { findings, passed } = runRules(ctx, opts);
  // An error page is not a landing page: report the status and nothing else.
  if (opts.status >= 400) {
    findings = findings.filter((f) => f.id === 'PL-T06');
    passed = [];
  }
  const order = { high: 0, medium: 1, low: 2, info: 3 };
  findings.sort((a, b) => order[a.severity] - order[b.severity] || a.id.localeCompare(b.id));
  const lost = findings.reduce((s, f) => s + f.points, 0);
  const score = opts.status >= 400 ? 0 : Math.max(0, 100 - lost);
  const categories = {};
  for (const [key, label] of Object.entries(CATEGORIES)) {
    const fs = findings.filter((f) => f.category === key);
    const ran = RULES.filter((r) => r.cat === key).length;
    categories[key] = { label, issues: fs.length, pointsLost: fs.reduce((s, f) => s + f.points, 0), rules: ran };
  }
  return {
    tool: 'pagelift',
    version: VERSION,
    target: opts.target || opts.url || '',
    url: opts.finalUrl || opts.url || '',
    status: opts.status ?? 200,
    score,
    grade: grade(score),
    summary: {
      high: findings.filter((f) => f.severity === 'high').length,
      medium: findings.filter((f) => f.severity === 'medium').length,
      low: findings.filter((f) => f.severity === 'low').length,
      info: findings.filter((f) => f.severity === 'info').length,
      passed: passed.length,
    },
    facts: {
      title: doc.title,
      h1: ctx.h1s.map((h) => h.text),
      ctas: [...new Set(ctx.ctas.map((c) => c.text))].slice(0, 12),
      firstCtaOffset: ctx.ctas[0]?.offset ?? null,
      foldChars: ctx.fold,
      words: ctx.wordCount,
      forms: ctx.forms.map((f) => ({ fields: f.fields.length, submit: f.submits[0] || '' })),
      images: doc.images.length,
      scripts: doc.scripts.length,
      htmlKB: Math.round(doc.bytes / 1024),
      lang: doc.lang,
      ignoredInline: doc.ignores,
      foldText: ctx.foldText.slice(0, 400),
      render: opts.render || undefined,
    },
    screenshot: opts.screenshot || undefined,
    categories,
    findings,
    passed,
  };
}

// 401/403/429/503 with a challenge page means bot protection blocked the audit,
// not that the page is broken for people. Refuse to grade it.
function assertNotBlocked(status, html, target) {
  if (![401, 403, 429, 503].includes(status)) return;
  if (status === 503 && !/(captcha|challenge|cloudflare|access denied|attention required|are you a robot|ddos)/i.test(html)) return;
  throw new Error(`blocked by the site (HTTP ${status}, likely bot protection), so ${target} was not graded. Save the page from your browser (Ctrl+S) and audit the .html file instead.`);
}

export async function auditTarget(target, opts = {}) {
  if (opts.render) {
    const { renderPage } = await import('./render.js');
    const r = await renderPage(target, opts);
    assertNotBlocked(r.status, r.html, target);
    return audit(r.html, {
      ...opts, target, url: /^https?:/i.test(target) ? target : '', finalUrl: r.finalUrl,
      status: r.status, render: r.metrics, screenshot: r.screenshot,
      redirected: /^https?:/i.test(target) && r.finalUrl.replace(/\/$/, '') !== target.replace(/\/$/, ''), requestUrl: target,
    });
  }
  const { html, url, status, redirected, requestUrl } = await load(target, opts);
  assertNotBlocked(status, html, target);
  return audit(html, { ...opts, target, url: url || (/^https?:/i.test(target) ? target : ''), finalUrl: url, status, redirected, requestUrl });
}

// Collect page URLs from a sitemap (or sitemap index), up to `limit`.
export async function urlsFromSitemap(sitemapUrl, { limit = 20, ...opts } = {}) {
  const out = [];
  const queue = [sitemapUrl];
  const seen = new Set();
  while (queue.length && out.length < limit && seen.size < 10) {
    const u = queue.shift();
    if (seen.has(u)) continue;
    seen.add(u);
    const { res, body } = await fetchText(u, { ...opts, accept: 'application/xml,text/xml' });
    if (res.status >= 400) throw new Error(`sitemap ${u} returned HTTP ${res.status}`);
    const locs = [...body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1].replace(/&amp;/g, '&'));
    if (/<sitemapindex/i.test(body)) queue.push(...locs);
    else for (const l of locs) if (out.length < limit && !/\.(xml|jpg|jpeg|png|webp|pdf)(\?|$)/i.test(l)) out.push(l);
  }
  return out;
}

// Compare a report to a previous one (same target): score delta, new and fixed findings.
export function compare(current, baseline) {
  if (!baseline) return null;
  const before = new Set(baseline.findings.map((f) => f.id));
  const after = new Set(current.findings.map((f) => f.id));
  return {
    scoreBefore: baseline.score,
    scoreAfter: current.score,
    delta: current.score - baseline.score,
    added: current.findings.filter((f) => !before.has(f.id)),
    fixed: baseline.findings.filter((f) => !after.has(f.id)),
  };
}
