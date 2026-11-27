// Read fixed Git objects through GitHub's blob API. No donor checkout is changed.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync, existsSync, readFileSync, writeFileSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const pins = {
  twine: {repository: 'Syntaxswine/sewer-demons', commit: '0f3451fc69956d68219d75f6c40928527c88e0ae',
    include: path => /^src\/[^/]+\.twee$/.test(path) || ['README.md', 'docs/COMBAT.md', 'docs/TRANSFORMATION.md', 'docs/MAP-ARCHITECTURE.md'].includes(path)},
  tactics: {repository: 'Syntaxswine/sewer-demons-tactics', commit: 'dc726c5aa657d5505cbaad984aec000ed1d25af0',
    include: path => /^dist\/tactics\/sewer-[^/]+\.js$/.test(path) || /^dist\/maps\/[^/]+\.rooms\.json$/.test(path) || ['README.md', 'docs/DESIGN-AIMED-MELEE.md', 'tools/port-corruption.mjs', 'tools/port-garrisons.mjs'].includes(path)}
};
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
function github(path) {
  return JSON.parse(execFileSync('gh', ['api', `repos/${path}`], {encoding: 'utf8', maxBuffer: 32 * 1024 * 1024}));
}
for (const [source, pin] of Object.entries(pins)) {
  const commit = github(`${pin.repository}/git/commits/${pin.commit}`);
  if (commit.sha !== pin.commit || !/^[a-f0-9]{40}$/.test(commit.tree?.sha)) throw Error(`Invalid pinned commit identity: ${source}`);
  const destination = resolve(root, 'source/original', source, pin.commit);
  const manifestPath = resolve(destination, 'provenance.json');
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    for (const file of manifest.files) if (sha256(readFileSync(resolve(destination, file.path))) !== file.sha256) throw Error(`Changed original: ${source}/${file.path}`);
    if (manifest.tree !== commit.tree.sha) {manifest.tree = commit.tree.sha; writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');}
    console.log(`${source}: verified ${manifest.files.length} preserved source files`);
    continue;
  }
  const tree = github(`${pin.repository}/git/trees/${commit.tree.sha}?recursive=1`);
  if (tree.truncated || tree.sha !== commit.tree.sha) throw Error(`Truncated or mismatched source tree: ${source}`);
  const selected = tree.tree.filter(entry => entry.type === 'blob' && (pin.include(entry.path) || /(^|\/)(LICENSE|COPYING|NOTICE)(\.[^/]*)?$/i.test(entry.path))).sort((a, b) => a.path.localeCompare(b.path, 'en'));
  const files = [];
  for (const entry of selected) {
    const blob = github(`${pin.repository}/git/blobs/${entry.sha}`);
    if (blob.encoding !== 'base64' || blob.sha !== entry.sha) throw Error(`Invalid source object: ${entry.path}`);
    const bytes = Buffer.from(blob.content, 'base64');
    const gitBlob = createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
    if (gitBlob !== entry.sha || bytes.length !== entry.size) throw Error(`Source integrity failure: ${entry.path}`);
    const target = resolve(destination, entry.path);
    if (!target.startsWith(destination + '/') && !target.startsWith(destination + '\\')) throw Error('Invalid source path');
    mkdirSync(dirname(target), {recursive: true});
    if (existsSync(target) && !readFileSync(target).equals(bytes)) throw Error(`Refusing to overwrite source: ${target}`);
    writeFileSync(target, bytes);
    files.push({path: entry.path, gitBlob, sha256: sha256(bytes), bytes: bytes.length});
  }
  writeFileSync(manifestPath, JSON.stringify({schemaVersion: 1, repository: `https://github.com/${pin.repository}`, commit: pin.commit, tree: tree.sha, purpose: 'Immutable source and parity evidence; not a runtime dependency or a license grant.', files}, null, 2) + '\n');
  console.log(`${source}: preserved ${files.length} original Git blobs at ${pin.commit}`);
}
