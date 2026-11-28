import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { branch, checkAllowlist, distinctOutput, hash, readTree, repository, siteUrl } from './packet.mjs';

export function prepare({ site, allowlist, out }) {
  const input = resolve(site), target = distinctOutput(input, out);
  const allowlistBytes = readFileSync(allowlist), reviewed = JSON.parse(allowlistBytes);
  const checked = checkAllowlist(input, reviewed);
  // Capture verified bytes before creating the output; input changes cannot enter
  // the packet between its hash check and its copy.
  const contents = checked.files.map(file => {
    const bytes = readFileSync(join(input, file.path));
    if (bytes.length !== file.bytes || hash(bytes) !== file.sha256) throw new Error(`Changed during preparation: ${file.path}`);
    return { path: file.path, bytes };
  });
  mkdirSync(join(target, 'site'), { recursive: true });
  for (const file of contents) {
    const path = join(target, 'site', file.path);
    mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, file.bytes, { flag: 'wx' });
  }
  if (!contents.some(file => file.path === '.nojekyll')) writeFileSync(join(target, 'site', '.nojekyll'), '', { flag: 'wx' });
  const files = readTree(join(target, 'site'));
  const packet = { kind: 'sewer-demons-pages-packet-v1', version: 1, repository, branch, siteUrl,
    sourceCommit: reviewed.sourceCommit, inputAllowlistSha256: hash(allowlistBytes), files,
    totalBytes: files.reduce((sum, file) => sum + file.bytes, 0) };
  const bytes = Buffer.from(JSON.stringify(packet, null, 2) + '\n');
  writeFileSync(join(target, 'packet.json'), bytes, { flag: 'wx' });
  return { packet: target, sha256: hash(bytes), sourceCommit: packet.sourceCommit, files: files.length, totalBytes: packet.totalBytes };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const options = {};
  for (let i = 2; i < process.argv.length; i += 2) {
    const key = process.argv[i];
    if (!['--site', '--allowlist', '--out'].includes(key) || !process.argv[i + 1] || options[key.slice(2)]) throw new Error('Use --site DIR --allowlist FILE --out NEW_DIRECTORY.');
    options[key.slice(2)] = process.argv[i + 1];
  }
  if (!options.site || !options.allowlist || !options.out) throw new Error('Use --site DIR --allowlist FILE --out NEW_DIRECTORY.');
  console.log(JSON.stringify(prepare(options), null, 2));
}
