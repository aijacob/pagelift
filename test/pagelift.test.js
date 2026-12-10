import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { audit, parseHtml, RULES } from '../src/index.js';

const fixture = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const ids = (r) => r.findings.map((f) => f.id);

test('weak page fails hard and flags the obvious problems', () => {
  const r = audit(fixture('weak.html'));
  assert.ok(r.score < 40, `score ${r.score}`);
  assert.equal(r.grade, 'F');
  for (const id of ['PL-H02', 'PL-H04', 'PL-C02', 'PL-C03', 'PL-F01', 'PL-F02', 'PL-F03', 'PL-S01', 'PL-W01', 'PL-L01', 'PL-L02', 'PL-T01']) {
    assert.ok(ids(r).includes(id), `expected ${id}`);
  }
});

test('strong page passes clean', () => {
  const r = audit(fixture('strong.html'));
  assert.equal(r.findings.filter((f) => f.severity !== 'info').length, 0, JSON.stringify(r.findings, null, 2));
  assert.equal(r.grade, 'A');
});

test('message match flags an unrelated ad', () => {
  const r = audit(fixture('strong.html'), { ad: 'Enterprise cloud accounting software for finance teams' });
  assert.ok(ids(r).includes('PL-A01'));
  const ok = audit(fixture('strong.html'), { ad: 'Free robotics class for kids' });
  assert.ok(!ids(ok).includes('PL-A01'));
});

test('ignore skips rules', () => {
  const r = audit(fixture('weak.html'), { ignore: ['PL-S01', 'PL-M02'] });
  assert.ok(!ids(r).includes('PL-S01'));
  assert.ok(!ids(r).includes('PL-M02'));
});

test('form fields wrapped in labels count as labelled', () => {
  const doc = parseHtml('<form><label>Email <input type="email" name="email"></label><button>Go</button></form>');
  assert.equal(doc.forms[0].fields[0].labelled, true);
});

test('hidden and honeypot fields are not counted', () => {
  const doc = parseHtml('<form><input type="hidden" name="t"><input name="_gotcha"><input name="email" aria-label="Email"></form>');
  assert.equal(doc.forms[0].fields.length, 1);
});

test('scripts and styles never leak into visible text', () => {
  const doc = parseHtml('<head><title>T</title><style>.a{}</style></head><body><script>var x="Buy now";</script><p>Hello</p></body>');
  assert.equal(doc.text, 'Hello');
});

test('every rule has a unique id, category and severity', () => {
  const seen = new Set();
  for (const r of RULES) {
    assert.match(r.id, /^PL-[A-Z]\d{2}$/);
    assert.ok(!seen.has(r.id), r.id);
    seen.add(r.id);
    assert.ok(['high', 'medium', 'low', 'info'].includes(r.sev));
  }
});
