#!/usr/bin/env node
import { appendFile, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { auditTarget, urlsFromSitemap, compare, RULES, VERSION } from '../src/index.js';
import { toText, toMarkdown, toSarif, toHtml, toSummaryTable } from '../src/report.js';

const HELP = `pagelift ${VERSION}: find out why your landing page isn't converting

Usage
  pagelift <url|file.html|-> [more targets] [options]
  pagelift --sitemap https://example.com/sitemap.xml [options]

Output
  --format <text|json|md|sarif|html>  Output to stdout (default: text)
  --report <file>             Also write a report; format from extension (.html .md .json .sarif)
  --no-fix                    Hide the "Fix:" line under each finding
  --quiet                     Only print the score line per page

Checks
  --ad "<ad copy>"            Check the hero repeats the ad's promise (message match)
  --render                    Load the page in a real mobile browser (needs Playwright):
                              first-screen CTA, tap targets, font size, overflow, LCP, CLS
  --chrome <path>             Chrome/Chromium executable for --render
  --fold <chars>              Override the above-the-fold text window
  --ignore <ids>              Comma-separated rule ids to skip (PL-L01,PL-M02)
  --severity <id=level,...>   Override severities: PL-L01=off,PL-X04=info

Many pages
  --sitemap <url>             Audit pages listed in a sitemap
  --limit <n>                 Max pages from the sitemap (default 20)

CI gates
  --min-score <n>             Exit 1 if any page scores below n
  --fail-on <high|medium>     Exit 1 on any finding at this severity or worse
  --baseline <report.json>    Compare against a previous --format json report
  --fail-on-regression        Exit 1 if a score dropped or a new high finding appeared

Other
  --config <file>             Load options from JSON (default: pagelift.config.json or .pageliftrc.json)
  --rules                     List every rule
  -v, --version · -h, --help

Exit codes: 0 ok, 1 a CI gate failed, 2 a page could not be audited or bad arguments.
Inline: <!-- pagelift-ignore PL-L01 PL-C04 --> anywhere in the HTML skips those rules for that page.
`;

const die = (msg) => { console.error(`pagelift: ${msg}`); process.exit(2); };
const FORMATS = ['text', 'json', 'md', 'sarif', 'html'];

function parseArgs(argv) {
  const a = { targets: [] };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const next = () => { const v = argv[++i]; if (v === undefined || (v.startsWith('--') && v.length > 2)) die(`${k} needs a value`); return v; };
    const num = () => { const v = Number(next()); if (!Number.isFinite(v)) die(`${k} needs a number`); return v; };
    switch (k) {
      case '-h': case '--help': a.help = true; break;
      case '-v': case '--version': a.version = true; break;
      case '--rules': a.rules = true; break;
      case '-f': case '--format': a.format = next(); break;
      case '--json': a.format = 'json'; break;
      case '--report': case '--out': a.report = next(); break;
      case '--no-fix': a.noFix = true; break;
      case '--quiet': case '-q': a.quiet = true; break;
      case '--min-score': a.minScore = num(); break;
      case '--fail-on': a.failOn = next(); break;
      case '--ad': a.ad = next(); break;
      case '--fold': a.fold = num(); break;
      case '--ignore': a.ignore = next().split(',').map((s) => s.trim()).filter(Boolean); break;
      case '--severity': a.severity = Object.fromEntries(next().split(',').map((p) => p.split('=').map((s) => s.trim()))); break;
      case '--render': a.render = true; break;
      case '--chrome': a.chrome = next(); break;
      case '--sitemap': a.sitemap = next(); break;
      case '--limit': a.limit = num(); break;
      case '--baseline': a.baseline = next(); break;
      case '--fail-on-regression': a.failOnRegression = true; break;
      case '--config': a.config = next(); break;
      default:
        if (k.startsWith('--')) die(`unknown option ${k} (see --help)`);
        a.targets.push(k);
    }
  }
  return a;
}

async function loadConfig(path) {
  const file = path || ['pagelift.config.json', '.pageliftrc.json'].find((f) => existsSync(f));
  if (!file) return {};
  try { return JSON.parse(await readFile(file, 'utf8')); } catch (e) { return die(`could not read config ${file}: ${e.message}`); }
}

const cli = parseArgs(process.argv.slice(2));
if (cli.version) { console.log(VERSION); process.exit(0); }
if (cli.rules) {
  for (const r of RULES) console.log(`${r.id.padEnd(7)} ${r.sev.padEnd(6)} ${r.cat.padEnd(6)} ${r.title}`);
  process.exit(0);
}
if (cli.help) { console.log(HELP); process.exit(0); }

const cfg = await loadConfig(cli.config);
const args = {
  format: 'text', ignore: [], severity: {}, limit: 20,
  ...cfg,
  ...Object.fromEntries(Object.entries(cli).filter(([, v]) => v !== undefined && !(Array.isArray(v) && !v.length))),
};
args.ignore = [...new Set([...(cfg.ignore || []), ...(cli.ignore || [])])];
args.severity = { ...(cfg.severity || {}), ...(cli.severity || {}) };
if (!cli.targets.length && Array.isArray(cfg.targets)) args.targets = cfg.targets;

if (!FORMATS.includes(args.format)) die(`--format must be one of ${FORMATS.join(', ')}`);
if (args.failOn && !['high', 'medium'].includes(args.failOn)) die('--fail-on must be high or medium');
for (const [id, lvl] of Object.entries(args.severity)) {
  if (!RULES.some((r) => r.id === id)) die(`--severity: unknown rule ${id}`);
  if (!['off', 'info', 'low', 'medium', 'high'].includes(lvl)) die(`--severity: ${id} must be off, info, low, medium or high`);
}
for (const id of args.ignore) if (!RULES.some((r) => r.id === id.toUpperCase())) die(`--ignore: unknown rule ${id}`);

if (args.sitemap) {
  try { args.targets = [...(args.targets || []), ...await urlsFromSitemap(args.sitemap, { limit: args.limit })]; } catch (e) { die(e.message); }
  if (!args.targets.length) die('the sitemap listed no pages');
}
if (!args.targets?.length) { console.log(HELP); process.exit(2); }

let baseline = null;
if (args.baseline) {
  try {
    const b = JSON.parse(await readFile(args.baseline, 'utf8'));
    baseline = Array.isArray(b) ? b : [b];
  } catch (e) { die(`could not read baseline ${args.baseline}: ${e.message}`); }
}

// Audit with modest concurrency (sitemaps can be long).
const opts = { ad: args.ad, fold: args.fold, ignore: args.ignore, severity: args.severity, render: args.render, chrome: args.chrome };
const results = new Array(args.targets.length);
let errors = 0;
let cursor = 0;
const worker = async () => {
  while (cursor < args.targets.length) {
    const i = cursor++;
    const target = args.targets[i];
    try { results[i] = await auditTarget(target, opts); } catch (e) {
      errors += 1;
      console.error(`pagelift: could not audit ${target}: ${e.message}`);
    }
  }
};
await Promise.all(Array.from({ length: args.render ? 1 : 4 }, worker));
const reports = results.filter(Boolean);
const diffs = reports.map((r) => compare(r, baseline?.find((b) => b.target === r.target) || (baseline?.length === 1 && reports.length === 1 ? baseline[0] : null)));

let failed = false;
reports.forEach((r, i) => {
  if (Number.isFinite(args.minScore) && r.score < args.minScore) failed = true;
  if (args.failOn === 'high' && r.summary.high > 0) failed = true;
  if (args.failOn === 'medium' && r.summary.high + r.summary.medium > 0) failed = true;
  const d = diffs[i];
  if (args.failOnRegression && d && (d.delta < 0 || d.added.some((f) => f.severity === 'high'))) failed = true;
});

const render = (fmt) => {
  if (fmt === 'json') return JSON.stringify(reports.length === 1 ? reports[0] : reports, null, 2);
  if (fmt === 'md') return toMarkdown(reports, { diffs });
  if (fmt === 'sarif') return JSON.stringify(toSarif(reports), null, 2);
  if (fmt === 'html') return toHtml(reports, { diffs });
  return null;
};

if (reports.length) {
  if (args.format === 'text') {
    if (args.quiet) for (const r of reports) console.log(`${r.score}/100 ${r.grade}  ${r.target}`);
    else {
      reports.forEach((r, i) => console.log(toText(r, { fixes: !args.noFix, diff: diffs[i] })));
      if (reports.length > 1) console.log(toSummaryTable(reports));
    }
  } else {
    console.log(render(args.format));
  }
  if (args.report) {
    const ext = { htm: 'html', html: 'html', md: 'md', json: 'json', sarif: 'sarif' }[(args.report.match(/\.(\w+)$/) || [])[1]?.toLowerCase()];
    await writeFile(args.report, `${render(ext || 'md')}\n`);
    if (args.format === 'text' && !args.quiet) console.error(`pagelift: report written to ${args.report}`);
  }
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `${toMarkdown(reports, { diffs })}\n`).catch(() => {});
  if (process.env.GITHUB_OUTPUT) {
    const min = reports.reduce((a, b) => (b.score < a.score ? b : a));
    await appendFile(process.env.GITHUB_OUTPUT, `score=${min.score}\ngrade=${min.grade}\n`).catch(() => {});
  }
}

process.exitCode = errors ? 2 : failed ? 1 : 0;
