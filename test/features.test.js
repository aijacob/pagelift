import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { audit, parseHtml, compare } from '../src/index.js';
import { toSarif, toHtml, toMarkdown } from '../src/report.js';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const BIN = new URL('../bin/pagelift.js', import.meta.url).pathname;
const ids = (r) => r.findings.map((f) => f.id);
const page = (body, head = '') => `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width"><title>A perfectly fine page title here</title>${head}</head><body>${body}</body></html>`;

// Parser fixes ---------------------------------------------------------
test('role="navigation" menus do not count as page copy or push the fold', () => {
  const menu = Array.from({ length: 80 }, (_, i) => `<a href="/p${i}">Menu item number ${i}</a>`).join('');
  const doc = parseHtml(page(`<div role="navigation">${menu}</div><h1>Real headline here today</h1>`));
  assert.ok(doc.headings[0].offset < 5, `offset ${doc.headings[0].offset}`);
  assert.ok(!doc.text.includes('Menu item'));
});

test('hidden blocks are ignored', () => {
  const doc = parseHtml(page('<div hidden><h1>Hidden H1</h1></div><div style="display:none"><a class="btn" href="/x">Buy now</a></div><h1>Visible one</h1>'));
  assert.deepEqual(doc.headings.map((h) => h.text), ['Visible one']);
  assert.ok(!doc.text.includes('Hidden'));
});

test('unclosed <p> and <li> close implicitly', () => {
  const doc = parseHtml(page('<p>First para<p>Second para<ul><li>One<li>Two</ul>'));
  assert.deepEqual(doc.paragraphs.map((p) => p.text), ['First para', 'Second para', 'One', 'Two']);
});

test('select options do not leak into copy', () => {
  const doc = parseHtml(page('<form><label>Age <select name="age"><option>8 years</option></select></label></form><p>Body</p>'));
  assert.ok(!doc.text.includes('8 years'));
  assert.equal(doc.forms[0].fields.length, 1);
});

test('Arabic copy counts as words (no thin-page or one-word-headline false positives)', () => {
  const body = `<h1>احجز درس الروبوتات المجاني لطفلك اليوم</h1><p>${'تعلم البرمجة وبناء الروبوتات مع مدربين معتمدين في دبي. '.repeat(20)}</p>`;
  const r = audit(page(body).replace('lang="en"', 'lang="ar" dir="rtl"'));
  assert.ok(!ids(r).includes('PL-W03'));
  assert.ok(!ids(r).includes('PL-H03'));
  assert.ok(!ids(r).includes('PL-X07'));
});

test('inline tags do not glue separate words together', () => {
  const text = (h) => parseHtml(`<body>${h}</body>`).text;
  assert.equal(text('<p><b>Free trial</b><b>No card needed</b></p>'), 'Free trial No card needed');
  assert.equal(text('<p><strong>4.9</strong><em>Google rating</em></p>'), '4.9 Google rating');
  assert.equal(text('<p>From<strong>AED 99</strong><small>/month</small></p>'), 'From AED 99/month');
  assert.equal(text('<h1>Learn<svg><path/></svg>Robotics</h1>'), 'Learn Robotics');
  assert.equal(text('<a class="btn"><span>Book</span><span>now</span></a>'), 'Book now');
  assert.equal(text('<h1><span>Build what comes next.</span><span>Robots.</span><span>Games.</span></h1>'), 'Build what comes next. Robots. Games.');
});

test('in-word markup and punctuation stay joined', () => {
  const text = (h) => parseHtml(`<body>${h}</body>`).text;
  assert.equal(text('<p>Our 1<sup>st</sup> class, H<sub>2</sub>O and super<wbr>long words</p>'), 'Our 1st class, H2O and superlong words');
  assert.equal(text('<p>Read the <a href="/x">guide</a>.</p>'), 'Read the guide.');
  assert.equal(text('<p><strong>$</strong>99 or <b>1,200</b>+ students</p>'), '$99 or 1,200+ students');
  assert.equal(parseHtml('<h1><b>A</b><b>t</b><b>h</b><b>u</b><b>l</b> builds</h1>').headings[0].text, 'Athul builds');
  const letters = (w) => [...w].map((ch) => `<span class="lt">${ch}</span>`).join('');
  assert.equal(parseHtml(`<h1>${letters('Athul')} ${letters('Iyju')}<br><em>${letters('Jacob')}</em></h1>`).headings[0].text, 'Athul Iyju Jacob');
  assert.equal(parseHtml(`<h1>${letters('Learn')} ${letters('to')} ${letters('code')}</h1>`).headings[0].text, 'Learn to code');
});

test('fragments without <body> are read as page copy', () => {
  const doc = parseHtml('<style>.x{}</style><section><h1>Book a free robotics class</h1><p>Hands-on, ages 8 to 14.</p><a class="btn" href="#book">Book my seat</a></section>');
  assert.equal(doc.headings[0].text, 'Book a free robotics class');
  assert.match(doc.text, /^Book a free robotics class Hands-on/);
  const r = audit('Leading text first, then <b>bold</b> copy');
  assert.match(r.facts.foldText, /^Leading text first, then bold copy/);
});

// Rule fixes -----------------------------------------------------------
test('"cheap" and "amplitude" in scripts are not analytics', () => {
  const r = audit(page('<p>x</p>', '<script>var cheapest=1; var amplitude=2;</script>'));
  assert.ok(ids(r).includes('PL-M01'));
});

test('"30-day programme" is not a guarantee, "30-day money-back guarantee" is', () => {
  assert.ok(ids(audit(page('<p>Join our 30-day programme</p>'))).includes('PL-T01'));
  assert.ok(!ids(audit(page('<p>30-day money-back guarantee</p>'))).includes('PL-T01'));
});

test('generic nouns are not social proof', () => {
  assert.ok(ids(audit(page('<p>Our happy students and members love learning</p>'))).includes('PL-P01'));
  assert.ok(!ids(audit(page('<p>Rated 4.8/5 by parents</p>'))).includes('PL-P01'));
});

test('US the country does not count as "us"', () => {
  const r = audit(page(`<p>${'Ship to the US and UK. '.repeat(6)}You get fast delivery.</p>`));
  assert.ok(!ids(r).includes('PL-W01'));
});

test('subheadline in a div is detected', () => {
  const r = audit(page('<h1>Build a robot in one free class</h1><div>A sixty minute hands-on session for kids aged eight to fourteen in Dubai.</div>'));
  assert.ok(!ids(r).includes('PL-H06'));
});

// New rules ------------------------------------------------------------
test('new rules fire on the right markup', () => {
  const html = page(`
    <h1>Free trial for growing sales teams</h1>
    <a class="btn" href="#">Get started free</a>
    <a class="btn" href="/signup" target="_blank">Start my trial</a>
    <a href="https://wa.me/971500000000">WhatsApp</a>
    <a href="/pricing?utm_source=home">Pricing</a>
    <p>Wow! Amazing! Great! Best! Now! Today! Go!</p>
    <iframe src="https://www.youtube.com/embed/abc"></iframe>
    <button class="icon"></button>
    <footer>© 2021 Acme</footer>`, '<meta name="robots" content="noindex">');
  const r = audit(html, { now: '2026-12-10' });
  for (const id of ['PL-C07', 'PL-C08', 'PL-C09', 'PL-M03', 'PL-W05', 'PL-S10', 'PL-S11', 'PL-T08', 'PL-X05', 'PL-X06']) {
    assert.ok(ids(r).includes(id), `expected ${id}`);
  }
});

test('RTL language without dir="rtl" is flagged', () => {
  assert.ok(ids(audit('<html lang="ar"><body><p>مرحبا</p></body></html>')).includes('PL-X07'));
});

test('error status reports only PL-T06 and scores 0', () => {
  const r = audit(fixture('strong.html'), { status: 404 });
  assert.deepEqual(ids(r), ['PL-T06']);
  assert.equal(r.score, 0);
});

test('every finding carries a fix', () => {
  for (const f of audit(fixture('weak.html')).findings) assert.ok(f.fix && f.fix.length > 10, f.id);
});

// Config, overrides, inline ignores ------------------------------------
test('severity overrides and "off"', () => {
  const r = audit(fixture('weak.html'), { severity: { 'PL-S01': 'low', 'PL-L01': 'off' } });
  assert.equal(r.findings.find((f) => f.id === 'PL-S01').severity, 'low');
  assert.ok(!ids(r).includes('PL-L01'));
});

test('inline <!-- pagelift-ignore --> comments skip rules', () => {
  const r = audit(fixture('weak.html').replace('<body>', '<body><!-- pagelift-ignore PL-L01, PL-S01 -->'));
  assert.ok(!ids(r).includes('PL-L01'));
  assert.ok(!ids(r).includes('PL-S01'));
  assert.deepEqual(r.facts.ignoredInline.sort(), ['PL-L01', 'PL-S01']);
});

test('baseline compare reports delta, new and fixed', () => {
  const before = audit(fixture('weak.html'));
  const after = audit(fixture('strong.html'));
  const d = compare(after, before);
  assert.ok(d.delta > 50);
  assert.ok(d.fixed.length > 10);
});

// Output formats -------------------------------------------------------
test('SARIF output is valid-shaped', () => {
  const s = toSarif([audit(fixture('weak.html'), { target: 'weak.html' })]);
  assert.equal(s.version, '2.1.0');
  assert.ok(s.runs[0].tool.driver.rules.length > 60);
  assert.ok(s.runs[0].results.every((x) => x.ruleId && x.level && x.locations[0].physicalLocation.artifactLocation.uri === 'weak.html'));
});

test('HTML report escapes page content', () => {
  const r = audit(page('<h1>&lt;script&gt;alert(1)&lt;/script&gt; headline here</h1>'), { target: '<x>' });
  const html = toHtml([r]);
  assert.ok(!html.includes('<script>alert'));
  assert.ok(html.includes('&lt;x&gt;'));
});

test('markdown includes the fix column and escapes tags', () => {
  const m = toMarkdown([audit(fixture('weak.html'))]);
  assert.match(m, /\| Fix \|/);
  assert.ok(m.includes('&lt;meta name="viewport"'));
});

// CLI ------------------------------------------------------------------
// Child runs must not write into the real GitHub job summary when the suite runs in CI.
const cleanEnv = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GITHUB_')));
const run = (args, opts = {}) => spawnSync(process.execPath, [BIN, ...args], { encoding: 'utf8', env: cleanEnv, ...opts });

test('CLI rejects bad arguments with exit 2', () => {
  assert.equal(run(['x.html', '--format', 'pdf']).status, 2);
  assert.equal(run(['x.html', '--min-score']).status, 2);
  assert.equal(run(['x.html', '--ignore', 'PL-ZZ99']).status, 2);
  assert.equal(run(['missing-file.html']).status, 2);
});

test('CLI gates: --min-score and --fail-on', () => {
  const weak = new URL('./fixtures/weak.html', import.meta.url).pathname;
  const strong = new URL('./fixtures/strong.html', import.meta.url).pathname;
  assert.equal(run([weak, '--min-score', '50', '-q']).status, 1);
  assert.equal(run([strong, '--min-score', '90', '-q']).status, 0);
  assert.equal(run([strong, '--fail-on', 'medium', '-q']).status, 0);
});

test('CLI --report writes by extension and --config is honoured', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pagelift-'));
  const weak = new URL('./fixtures/weak.html', import.meta.url).pathname;
  writeFileSync(join(dir, 'pagelift.config.json'), JSON.stringify({ targets: [weak], ignore: ['PL-S01'] }));
  const res = run(['--report', 'out.html', '-q'], { cwd: dir });
  assert.equal(res.status, 0, res.stderr);
  const html = readFileSync(join(dir, 'out.html'), 'utf8');
  assert.match(html, /pagelift report/);
  assert.ok(!html.includes('PL-S01'));
  run(['--report', 'out.sarif', '-q'], { cwd: dir });
  assert.equal(JSON.parse(readFileSync(join(dir, 'out.sarif'), 'utf8')).version, '2.1.0');
});

test('CLI --baseline with --fail-on-regression', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pagelift-'));
  const strong = new URL('./fixtures/strong.html', import.meta.url).pathname;
  const weak = new URL('./fixtures/weak.html', import.meta.url).pathname;
  writeFileSync(join(dir, 'base.json'), execFileSync(process.execPath, [BIN, strong, '--json'], { env: cleanEnv }));
  assert.equal(run([weak, '--baseline', join(dir, 'base.json'), '--fail-on-regression', '-q']).status, 1);
  assert.equal(run([strong, '--baseline', join(dir, 'base.json'), '--fail-on-regression', '-q']).status, 0);
});
