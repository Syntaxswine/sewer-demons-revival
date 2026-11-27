/** Install exact candidate archives offline, then run the U2 bridge in an empty consumer. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  readFileSync, writeFileSync, mkdirSync, mkdtempSync, readdirSync,
  existsSync, copyFileSync, realpathSync, rmSync,
} from 'node:fs';
import { resolve, join, dirname, basename, relative, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { values } = parseArgs({ options: {
  'producer-commit': { type: 'string' }, 'ui-commit': { type: 'string' },
  'core-archive': { type: 'string' }, 'game-archive': { type: 'string' },
  'output-dir': { type: 'string' },
} });
const producerPin = values['producer-commit'];
const uiPin = values['ui-commit'] ?? '5dd93d2706833fcd33c849ee45259a30b4d99946';
for (const pin of [producerPin, uiPin]) assert.match(pin ?? '', /^[a-f0-9]{40}$/);
assert.ok(values['core-archive'] && values['game-archive'] && values['output-dir']);
const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const git = (pin, path) => execFileSync('git', ['show', pin + ':' + path], {
  cwd: repositoryRoot, maxBuffer: 32 * 1024 * 1024,
});
const coreInput = resolve(values['core-archive']);
const gameInput = resolve(values['game-archive']);
assert.equal(producerPin, 'f6a8ba3e45bea501c08f5a91b9caa68c4770b93d', 'This checkpoint proves the fixed final stair producer only.');
assert.equal(hash(readFileSync(gameInput)), '48fbd143d21755e9eece43f2d9bcfa8ec2a47069693008529f435e52295a5454',
  'Use the exact game pack from the clean fixed-source proof.');
const selection = JSON.parse(git(producerPin, 'source/nautilus-selection.json'));
const upstream = JSON.parse(git(producerPin, 'source/evidence/c4-final-installed.json'));
assert.equal(selection.commit, '5d19e6198b25e14ef98caf8dbad04ba739f96506');
assert.equal(selection.tree, '4504277cc6576a7c425c1c6668aa82041403c4bc');
assert.equal(hash(readFileSync(coreInput)), selection.archiveSHA256);
assert.equal(selection.archiveSHA256, '4c6eaf15f5d053f84e9e89351afc304c0b89d8effa187814977e1bff7e1e9e20');
const npmCli = [process.env.npm_execpath, join(dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js')]
  .find(path => path && basename(path) === 'npm-cli.js' && existsSync(path));
assert.ok(npmCli, 'Run with Node/npm installed, or through npm.');
const task = mkdtempSync(join(tmpdir(), 'sdr-u2final-'));
const taskName = basename(task);
const env = { ...process.env, npm_config_offline: 'true', npm_config_cache: join(task, 'npm-cache'),
  npm_config_audit: 'false', npm_config_fund: 'false' };
const run = (exe, args, cwd) => execFileSync(exe, args, {
  cwd, env, windowsHide: true, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
});
function filesIn(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    assert.equal(entry.isSymbolicLink(), false, 'Package payload symlink is outside this proof');
    return entry.isDirectory() ? filesIn(join(directory, entry.name)) : [join(directory, entry.name)];
  });
}
writeFileSync(join(task, 'owner.json'), JSON.stringify({
  owner: '01a21a96-7532-7c83-a744-b8763b4d550e', purpose: 'Stateless fixed C4/U2 consumer proof',
  producerPin, uiPin, endCondition: 'Exit and remove isolated consumer after evidence capture',
}));
try {
  const unpacked = join(task, 'unpacked');
  mkdirSync(unpacked);
  run('tar', ['-xf', gameInput, '-C', unpacked], task);
  const packageRoot = realpathSync(join(unpacked, 'package'));
  const producerPayloadHashes = {};
  for (const file of filesIn(packageRoot).sort()) {
    const path = relative(packageRoot, file).replaceAll('\\', '/');
    const bytes = readFileSync(file);
    assert.deepEqual(bytes, git(producerPin, path), 'Packed game differs from fixed Git bytes at ' + path);
    producerPayloadHashes[path] = hash(bytes);
  }
  const archives = join(task, 'archives');
  mkdirSync(archives);
  const coreArchive = join(archives, 'core.tgz'), gameArchive = join(archives, 'game.tgz');
  copyFileSync(coreInput, coreArchive);
  copyFileSync(gameInput, gameArchive);
  const consumer = join(task, 'consumer');
  mkdirSync(consumer);
  writeFileSync(join(consumer, 'package.json'), JSON.stringify({ name: 'u2-c4-proof', private: true, type: 'module' }));
  run(process.execPath, [npmCli, 'install', '--offline', '--ignore-scripts', '--package-lock=false',
    '--no-audit', '--no-fund', coreArchive, gameArchive], consumer);
  const driver = readFileSync(new URL('./c4-final-consumer.mjs', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
  const apiBytes = git(uiPin, 'packages/location-view/index.mjs');
  writeFileSync(join(consumer, 'proof.mjs'), driver);
  writeFileSync(join(consumer, 'location-view.mjs'), apiBytes);
  const inputs = join(consumer, 'inputs');
  mkdirSync(inputs);
  const sourceArtifactHashes = {};
  for (const [path, name] of [
    ['source/evidence/c4-final-snapshots.json', 'snapshots.json'],
    ['source/evidence/c4-final-commands.json', 'commands.json'],
    ['source/evidence/c4-final-save.json', 'save.json'],
    ['source/evidence/c4-final-stair-save.json', 'stair-save.json'],
    ['source/evidence/c4-flat-save.json', 'flat-save.json'],
  ]) {
    const bytes = git(producerPin, path);
    sourceArtifactHashes[path] = hash(bytes);
    writeFileSync(join(inputs, name), bytes);
  }
  const meta = {
    producerCommit: producerPin, uiApiCommit: uiPin, uiApiSHA256: hash(apiBytes),
    driverCanonicalLFSHA256: hash(driver), sourceArtifactHashes,
    coreArchiveSHA256: hash(readFileSync(coreArchive)),
    packedProducerArchiveSHA256: hash(readFileSync(gameArchive)),
    earlierProducerRecordedArchiveSHA256: upstream.archives.revival.sha256,
    producerPayloadHashes, engineCommit: selection.commit, engineTree: selection.tree,
    installedScope: 'Empty offline consumer; exact public producer/core packages and fixed UI API bytes',
  };
  writeFileSync(join(consumer, 'proof-context.json'), JSON.stringify(meta));
  const output = run(process.execPath, ['proof.mjs'], consumer);
  const bytes = readFileSync(join(consumer, 'u2-c4-final-evidence.json'));
  const outputDir = resolve(values['output-dir']);
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, 'c4-final-bridge.json'), bytes);
  console.log(output.trim());
  console.log(JSON.stringify({ fixtureSHA256: hash(bytes), producerPayloadFiles: Object.keys(producerPayloadHashes).length }));
} finally {
  const checkedTask = realpathSync(task);
  assert.ok(checkedTask.startsWith(realpathSync(tmpdir()) + sep) && basename(checkedTask) === taskName);
  const owner = JSON.parse(readFileSync(join(task, 'owner.json'), 'utf8'));
  assert.equal(owner.owner, '01a21a96-7532-7c83-a744-b8763b4d550e');
  assert.equal(owner.producerPin, producerPin);
  rmSync(checkedTask, { recursive: true, force: true });
  assert.equal(existsSync(checkedTask), false, 'Isolated proof directory remains');
}
