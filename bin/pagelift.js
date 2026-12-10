#!/usr/bin/env node
import { appendFile, readFile } from 'node:fs/promises';
import { auditTarget, RULES } from '../src/index.js';
import { toText, toMarkdown } from '../src/report.js';

const HELP = `pagelift: find out why your landing page is not converting

Usage
  pagelift <url|file.html|-> [more targets] [options]

Options
  --format <text|json|md>   Output format (default: text)
  --min-score <n>           Exit 1 if any page scores below n
  --fail-on <high|medium>   Exit 1 if any finding at this severity or worse
  --ad "<ad copy>"          Check message match between the ad and the hero
  --fold <chars>            Override the above-the-fold text window
  --ignore <ids>            Comma-separated rule ids to skip (e.g. PL-M02,PL-X04)
  --out <file>              Also write the markdown report to a file
  --rules                   List every rule and exit
  -v, --version             Print version
  -h, --help                Show this help

Examples
  pagelift https://example.com/offer
  pagelift dist/index.html --min-score 80
  pagelift https://example.com/lp --ad "Free robotics class for kids 8-14 in Dubai"
`;

function parseArgs(argv) {
  const a = { targets: [], format: 'text', ignore: [] };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const next = () => argv[++i];
    if (k === '-h' || k === '--help') a.help = true;
    else if (k === '-v' || k === '--version') a.version = true;
    else if (k === '--rules') a.rules = true;
    else if (k === '--format' || k === '-f') a.format = next();
    else if (k === '--json') a.format = 'json';
    else if (k === '--min-score') a.minScore = Number(next());
    else if (k === '--fail-on') a.failOn = next();
    else if (k === '--ad') a.ad = next();
    else if (k === '--fold') a.fold = Number(next());
    else if (k === '--ignore') a.ignore = next().split(',').map((s) => s.trim()).filter(Boolean);
    else if (k === '--out') a.out = next();
    else if (k.startsWith('--')) { console.error(`Unknown option ${k}`); process.exit(2); }
    else a.targets.push(k);
  }
  return a;
}

const args = parseArgs(process.argv.slice(2));

if (args.version) {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  console.log(pkg.version);
  process.exit(0);
}
if (args.rules) {
  for (const r of RULES) console.log(`${r.id.padEnd(7)} ${r.sev.padEnd(6)} ${r.cat.padEnd(6)} ${r.title}`);
  process.exit(0);
}
if (args.help || !args.targets.length) {
  console.log(HELP);
  process.exit(args.help ? 0 : 2);
}

const reports = [];
let failed = false;
for (const target of args.targets) {
  try {
    const r = await auditTarget(target, { ad: args.ad, fold: args.fold, ignore: args.ignore });
    reports.push(r);
    if (Number.isFinite(args.minScore) && r.score < args.minScore) failed = true;
    if (args.failOn === 'high' && r.summary.high > 0) failed = true;
    if (args.failOn === 'medium' && (r.summary.high + r.summary.medium) > 0) failed = true;
  } catch (e) {
    console.error(`pagelift: could not audit ${target}: ${e.message}`);
    process.exitCode = 2;
  }
}

if (args.format === 'json') console.log(JSON.stringify(reports.length === 1 ? reports[0] : reports, null, 2));
else if (args.format === 'md') console.log(toMarkdown(reports));
else for (const r of reports) console.log(toText(r));

if (args.out) await appendFile(args.out, `${toMarkdown(reports)}\n`);
if (process.env.GITHUB_STEP_SUMMARY && args.format !== 'md') {
  await appendFile(process.env.GITHUB_STEP_SUMMARY, `${toMarkdown(reports)}\n`).catch(() => {});
}
if (process.env.GITHUB_OUTPUT && reports.length) {
  const min = Math.min(...reports.map((r) => r.score));
  await appendFile(process.env.GITHUB_OUTPUT, `score=${min}\ngrade=${reports.find((r) => r.score === min).grade}\n`).catch(() => {});
}
if (failed) process.exitCode = 1;
