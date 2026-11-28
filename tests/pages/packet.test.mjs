import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { checkAllowlist, checkPacket, distinctOutput, hash, readTree } from '../../tools/pages/packet.mjs';
import { prepare } from '../../tools/pages/prepare.mjs';

function fixture(t) {
  const parent = realpathSync(tmpdir()), root = mkdtempSync(join(parent, 'sdr-pages-test-'));
  t.after(() => {
    const checked = realpathSync(root);
    assert.equal(dirname(checked), parent); assert.ok(basename(checked).startsWith('sdr-pages-test-'));
    rmSync(checked, { recursive: true, force: true });
  });
  const site = join(root, 'input'); mkdirSync(site);
  const put = (path, bytes) => { mkdirSync(dirname(join(site, path)), { recursive: true }); writeFileSync(join(site, path), bytes); };
  put('index.html', '<script type="module" src="./runtime/main.mjs"></script>');
  put('runtime/main.mjs', 'export const ready = true;'); put('NOTICE.txt', 'Runtime notices.');
  const files = readTree(site), allowlist = { version: 1, sourceCommit: 'a'.repeat(40), files, totalBytes: files.reduce((sum, file) => sum + file.bytes, 0) };
  const path = join(root, 'allowlist.json'); writeFileSync(path, JSON.stringify(allowlist));
  return { root, site, put, allowlist, path };
}

test('preparation preserves exact reviewed bytes and separates its receipt from public content', t => {
  const f = fixture(t), out = join(f.root, 'packet'), result = prepare({ site: f.site, allowlist: f.path, out });
  const packet = checkPacket(out, result.sha256);
  assert.equal(packet.files.length, f.allowlist.files.length + 1);
  for (const file of f.allowlist.files) assert.equal(hash(readFileSync(join(out, 'site', file.path))), file.sha256);
  assert.ok(packet.files.some(file => file.path === '.nojekyll' && file.bytes === 0));
  assert.ok(!packet.files.some(file => file.path === 'packet.json'));
  assert.throws(() => prepare({ site: f.site, allowlist: f.path, out }), /already exists/);
});

for (const mutation of ['content', 'extra', 'missing', 'length', 'total', 'duplicate', 'traversal', 'unfixed-source']) test('refuses '+mutation+' before publication', t => {
  const f = fixture(t), list = structuredClone(f.allowlist);
  if (mutation === 'content') f.put('runtime/main.mjs', 'export const ready = false;');
  if (mutation === 'extra') f.put('extra.txt', 'unreviewed');
  if (mutation === 'missing') rmSync(join(f.site, 'NOTICE.txt'));
  if (mutation === 'length') list.files[0].bytes++;
  if (mutation === 'total') list.totalBytes++;
  if (mutation === 'duplicate') list.files.push(list.files[0]);
  if (mutation === 'traversal') list.files[0].path = '../outside.txt';
  if (mutation === 'unfixed-source') list.sourceCommit = 'main';
  assert.throws(() => checkAllowlist(f.site, list));
});

for (const [path, bytes] of [
  ['runtime/leak.mjs', 'const path = "C:\\\\Users\\\\baals\\\\private";'],
  ['runtime/map.mjs', '//# sourceMappingURL=main.js.map'],
  ['runtime/main.js.map', '{}'],
  ['sdk.tgz', 'archive'],
  ['private/note.txt', 'private note'],
  ['photos/ref.txt', 'file:///private/reference.png'],
  ['runtime/key.txt', '-----BEGIN OPENSSH PRIVATE KEY-----'],
]) test('refuses excluded public payload '+path, t => {
  const f = fixture(t); f.put(path, bytes); assert.throws(() => readTree(f.site));
});

test('publication requires the explicit reviewed packet hash and rejects later file or destination drift', t => {
  const f = fixture(t), out = join(f.root, 'packet'), result = prepare({ site: f.site, allowlist: f.path, out });
  assert.throws(() => checkPacket(out), /explicit reviewed/);
  assert.throws(() => checkPacket(out, '0'.repeat(64)), /identity/);
  writeFileSync(join(out, 'site', 'index.html'), 'changed');
  assert.throws(() => checkPacket(out, result.sha256), /Changed public file/);
  writeFileSync(join(out, 'site', 'index.html'), readFileSync(join(f.site, 'index.html')));
  const original = JSON.parse(readFileSync(join(out, 'packet.json')));
  for (const change of [{ repository: 'other/repository' }, { branch: 'main' }, { siteUrl: 'https://other.example/' }]) {
    const packet = { ...original, ...change }, bytes = Buffer.from(JSON.stringify(packet));
    writeFileSync(join(out, 'packet.json'), bytes);
    assert.throws(() => checkPacket(out, hash(bytes)), /destination/);
  }
});

test('output cannot overwrite or be nested in the input tree', t => {
  const f = fixture(t);
  assert.throws(() => distinctOutput(f.site, f.site), /outside/);
  assert.throws(() => distinctOutput(f.site, join(f.site, 'nested')), /outside/);
  assert.equal(distinctOutput(f.site, join(f.root, 'fresh')), join(f.root, 'fresh'));
});
