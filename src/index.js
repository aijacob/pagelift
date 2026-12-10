import { readFile } from 'node:fs/promises';
import { parseHtml } from './parse.js';
import { buildContext, runRules, CATEGORIES, POINTS } from './rules.js';

export { parseHtml, CATEGORIES, POINTS };
export { RULES } from './rules.js';

const UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36 pagelift';

export async function load(target, { userAgent = UA, timeout = 20000 } = {}) {
  if (/^https?:\/\//i.test(target)) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(target, { headers: { 'user-agent': userAgent, accept: 'text/html' }, redirect: 'follow', signal: ctrl.signal });
      const html = await res.text();
      return { html, url: res.url || target, status: res.status };
    } finally {
      clearTimeout(t);
    }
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
  const { findings, passed } = runRules(ctx, opts);
  const order = { high: 0, medium: 1, low: 2, info: 3 };
  findings.sort((a, b) => order[a.severity] - order[b.severity] || a.id.localeCompare(b.id));
  const lost = findings.reduce((s, f) => s + f.points, 0);
  const score = Math.max(0, 100 - lost);
  const categories = {};
  for (const [key, label] of Object.entries(CATEGORIES)) {
    const fs = findings.filter((f) => f.category === key);
    categories[key] = { label, issues: fs.length, pointsLost: fs.reduce((s, f) => s + f.points, 0) };
  }
  return {
    target: opts.target || opts.url || '',
    url: opts.url || '',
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
      forms: doc.forms.map((f) => ({ fields: f.fields.length, submit: f.submits[0] || '' })),
      images: doc.images.length,
      scripts: doc.scripts.length,
      htmlKB: Math.round(doc.bytes / 1024),
      foldText: ctx.foldText.slice(0, 400),
    },
    categories,
    findings,
    passed,
  };
}

export async function auditTarget(target, opts = {}) {
  const { html, url, status } = await load(target, opts);
  const report = audit(html, { ...opts, target, url: url || (/^https?:/i.test(target) ? target : '') });
  report.status = status;
  return report;
}
