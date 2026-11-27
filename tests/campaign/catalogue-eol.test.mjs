import test from 'node:test';
import assert from 'node:assert/strict';
import {cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync, realpathSync} from 'node:fs';
import {resolve, join, sep} from 'node:path';
import {execFileSync} from 'node:child_process';
test('clean inventory verification accepts LF/CRLF generated files but still detects semantic drift', () => {
  const base = resolve('tmp'); mkdirSync(base, {recursive: true});
  const temporary = mkdtempSync(join(base, 'catalogue-eol-'));
  try {
    mkdirSync(join(temporary, 'tools/migration'), {recursive: true});
    for (const name of ['inventory.mjs','source-reader.mjs']) cpSync(`tools/migration/${name}`, join(temporary, `tools/migration/${name}`));
    cpSync('source/original/twine', join(temporary, 'source/original/twine'), {recursive: true});
    const original = readFileSync('source/catalogue.json', 'utf8').replace(/\r\n/g, '\n');
    const target = join(temporary, 'source/catalogue.json'), tool = join(temporary, 'tools/migration/inventory.mjs');
    for (const text of [original, original.replace(/\n/g, '\r\n')]) {
      writeFileSync(target, text);
      execFileSync(process.execPath, [tool, '--check'], {stdio: 'pipe'});
    }
    const changed = JSON.parse(original); changed.exits[0].targetPassageId = 'unexpected-target';
    writeFileSync(target, JSON.stringify(changed, null, 2) + '\n');
    assert.throws(() => execFileSync(process.execPath, [tool, '--check'], {stdio: 'pipe'}), /Source catalogue drift/);
  } finally {
    const checked = realpathSync(temporary), parent = realpathSync(base);
    assert.ok(checked.startsWith(parent + sep) && checked !== parent);
    rmSync(checked, {recursive: true});
  }
});
