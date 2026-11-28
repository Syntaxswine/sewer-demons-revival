import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path';

export const repository = 'Syntaxswine/sewer-demons-revival';
export const branch = 'codex/pages-preview';
export const siteUrl = 'https://syntaxswine.github.io/sewer-demons-revival/';
export const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const extensions = new Set(['.html', '.css', '.js', '.mjs', '.json', '.gltf', '.bin', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.woff', '.woff2', '.ttf', '.txt', '.md']);
const textExtensions = new Set(['.html', '.css', '.js', '.mjs', '.json', '.gltf', '.svg', '.txt', '.md']);
const fail = message => { throw new Error(message); };

function checkedPath(path) {
  if (typeof path !== 'string' || !path || path.length > 240 || path.includes('\\')) fail('Invalid public path.');
  if (path === '.nojekyll') return path;
  const parts = path.split('/');
  if (parts.some(part => !/^[A-Za-z0-9_@+.-]+$/.test(part) || part.startsWith('.'))) fail(`Invalid public path: ${path}`);
  if (parts.some(part => ['node_modules', 'snapshots', 'tmp', 'output', 'tests', 'tools', 'private'].includes(part.toLowerCase()))) fail(`Non-runtime path: ${path}`);
  if (!extensions.has(extname(path).toLowerCase()) && !/^(?:LICENSE|NOTICE)(?:[.-][A-Za-z0-9_-]+)?$/.test(basename(path))) fail(`Unsupported public file: ${path}`);
  return path;
}

export function readTree(directory) {
  const root = resolve(directory);
  if (!existsSync(root) || lstatSync(root).isSymbolicLink() || !lstatSync(root).isDirectory()) fail('Site must be an ordinary directory.');
  const files = [];
  function walk(folder, prefix = '') {
    for (const entry of readdirSync(folder, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
      const path = prefix + entry.name, absolute = join(folder, entry.name);
      if (entry.isSymbolicLink()) fail(`Linked public resource: ${path}`);
      if (entry.isDirectory()) {
        // Check directory components before descending, including empty folders.
        checkedPath(path + '/directory.txt');
        walk(absolute, path + '/');
      } else if (entry.isFile()) {
        checkedPath(path);
        const bytes = readFileSync(absolute);
        if (path === '.nojekyll' && bytes.length) fail('.nojekyll must be empty.');
        if (textExtensions.has(extname(path).toLowerCase()) || /^(LICENSE|NOTICE)/.test(basename(path))) {
          const text = bytes.toString('utf8');
          if (/\b[A-Za-z]:[\\/]+(?:Users|workspaces?)[\\/]+/i.test(text) || /file:\/\/\//i.test(text)) fail(`Local path in public text: ${path}`);
          if (/sourceMappingURL\s*=/.test(text)) fail(`Source-map reference: ${path}`);
          if (/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{20,}|\bgithub_pat_[A-Za-z0-9_]{20,}/.test(text)) fail(`Credential-shaped text: ${path}`);
        }
        files.push({ path, bytes: bytes.length, sha256: hash(bytes) });
      } else fail(`Unsupported resource: ${path}`);
    }
  }
  walk(root);
  const insensitive = new Set();
  for (const file of files) {
    const key = file.path.toLowerCase();
    if (insensitive.has(key)) fail(`Case-colliding public path: ${file.path}`);
    insensitive.add(key);
  }
  if (!files.some(file => file.path === 'index.html')) fail('Missing index.html.');
  return files.sort((a, b) => a.path.localeCompare(b.path, 'en'));
}

export function checkAllowlist(directory, allowlist) {
  if (allowlist?.version !== 1 || !/^[a-f0-9]{40}$/.test(allowlist.sourceCommit) || !Array.isArray(allowlist.files)) fail('Invalid reviewed allowlist.');
  const files = readTree(directory), declared = new Map();
  for (const file of allowlist.files) {
    checkedPath(file?.path);
    if (declared.has(file.path) || !Number.isSafeInteger(file.bytes) || file.bytes < 0 || !/^[a-f0-9]{64}$/.test(file.sha256)) fail('Invalid allowlist file record.');
    declared.set(file.path, file);
  }
  if (declared.size !== files.length) fail('Public file set differs from reviewed allowlist.');
  for (const file of files) {
    const expected = declared.get(file.path);
    if (!expected || file.bytes !== expected.bytes || file.sha256 !== expected.sha256) fail(`Changed public file: ${file.path}`);
  }
  const totalBytes = files.reduce((sum, file) => sum + file.bytes, 0);
  if (allowlist.totalBytes !== totalBytes) fail('Public byte total differs from reviewed allowlist.');
  return { files, totalBytes };
}

export function checkPacket(directory, expectedHash) {
  if (!/^[a-f0-9]{64}$/.test(expectedHash ?? '')) fail('An explicit reviewed packet SHA-256 is required.');
  const path = join(directory, 'packet.json'), bytes = readFileSync(path);
  if (hash(bytes) !== expectedHash) fail('Packet identity differs from reviewed packet.');
  const packet = JSON.parse(bytes);
  if (packet.kind !== 'sewer-demons-pages-packet-v1' || packet.repository !== repository || packet.branch !== branch || packet.siteUrl !== siteUrl) fail('Unexpected publication destination.');
  checkAllowlist(join(directory, 'site'), packet);
  return packet;
}

export function distinctOutput(source, output) {
  const root = realpathSync(source), requested = resolve(output);
  // The existing parent is resolved too, so a directory alias cannot nest the
  // packet inside its own source. The packet's parent must already exist.
  const target = join(realpathSync(dirname(requested)), basename(requested)), rel = relative(root, target);
  if (!rel || (!isAbsolute(rel) && !rel.startsWith('..' + sep) && rel !== '..')) fail('Output must be outside the source site.');
  if (existsSync(target)) fail('Output already exists; choose a fresh packet directory.');
  return target;
}
