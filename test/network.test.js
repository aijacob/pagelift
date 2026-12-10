import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { auditTarget, urlsFromSitemap } from '../src/index.js';

const strong = readFileSync(new URL('./fixtures/strong.html', import.meta.url), 'utf8');
let server;
let base;

before(async () => {
  server = createServer((req, res) => {
    const send = (code, body, type = 'text/html') => { res.writeHead(code, { 'content-type': type }); res.end(body); };
    switch (req.url) {
      case '/': return send(200, strong);
      case '/old': res.writeHead(301, { location: '/' }); return res.end();
      case '/missing': return send(404, '<h1>Not found</h1>');
      case '/blocked': return send(403, '<title>Attention Required! | Cloudflare</title>');
      case '/file.pdf': return send(200, '%PDF', 'application/pdf');
      case '/sitemap_index.xml': return send(200, `<sitemapindex><sitemap><loc>${base}/pages.xml</loc></sitemap></sitemapindex>`, 'application/xml');
      case '/pages.xml': return send(200, `<urlset><url><loc>${base}/</loc></url><url><loc>${base}/old</loc></url><url><loc>${base}/img.jpg</loc></url></urlset>`, 'application/xml');
      default: return send(404, 'no');
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

test('audits a live URL', async () => {
  const r = await auditTarget(`${base}/`);
  assert.equal(r.status, 200);
  assert.ok(r.score >= 90, String(r.score));
  assert.ok(r.findings.some((f) => f.id === 'PL-T04'), 'http URL should flag PL-T04');
});

test('flags redirects (PL-T07)', async () => {
  const r = await auditTarget(`${base}/old`);
  assert.ok(r.findings.some((f) => f.id === 'PL-T07'));
});

test('404 is graded 0 with only PL-T06', async () => {
  const r = await auditTarget(`${base}/missing`);
  assert.equal(r.score, 0);
  assert.deepEqual(r.findings.map((f) => f.id), ['PL-T06']);
});

test('bot protection is refused, not graded', async () => {
  await assert.rejects(auditTarget(`${base}/blocked`), /bot protection/);
});

test('non-HTML content is refused', async () => {
  await assert.rejects(auditTarget(`${base}/file.pdf`), /not an HTML page/);
});

test('sitemap index is followed and non-page URLs skipped', async () => {
  const urls = await urlsFromSitemap(`${base}/sitemap_index.xml`);
  assert.deepEqual(urls, [`${base}/`, `${base}/old`]);
  assert.equal((await urlsFromSitemap(`${base}/sitemap_index.xml`, { limit: 1 })).length, 1);
});
