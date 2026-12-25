// Odd files, such as one with a hundred thousand blank lines, used to keep pagelift busy for a minute or more.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/pagelift.js', import.meta.url));
const long = {
  'one very long number': '<p>' + '1,'.repeat(60_000) + '</p>',
};

for (const [name, text] of Object.entries(long)) {
  test(`${name} is checked quickly`, () => {
    const dir = mkdtempSync(join(tmpdir(), 'pagelift-slow-'));
    try {
      for (const file of ['index.html']) writeFileSync(join(dir, file), text);
      const r = spawnSync(process.execPath, [cli, 'index.html'], { cwd: dir, encoding: 'utf8', timeout: 30_000 });
      assert.equal(r.error, undefined, `stopped after 30 seconds: ${name}`);
      assert.equal(r.signal, null);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}
