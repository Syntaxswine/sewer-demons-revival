import {createHash} from 'node:crypto';
import {readFileSync, readdirSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const twineRoot = resolve(root, 'source/original/twine/0f3451fc69956d68219d75f6c40928527c88e0ae');
export const sha256 = value => createHash('sha256').update(value).digest('hex');
export function readSources() {
  const manifest = JSON.parse(readFileSync(resolve(twineRoot, 'provenance.json'), 'utf8'));
  for (const file of manifest.files) if (sha256(readFileSync(resolve(twineRoot, file.path))) !== file.sha256) throw Error(`Source hash mismatch: ${file.path}`);
  return readdirSync(resolve(twineRoot, 'src')).filter(name => name.endsWith('.twee')).sort().map(name => ({path: `src/${name}`, text: readFileSync(resolve(twineRoot, 'src', name), 'utf8')}));
}
export function passagesIn(files) {
  const passages = [];
  for (const file of files) {
    const headings = [...file.text.matchAll(/^::\s+([^\r\n]+)/gm)];
    for (let i = 0; i < headings.length; i++) {
      const heading = headings[i], name = heading[1].split(/\s*\[/)[0].trim();
      const tags = (heading[1].match(/\[([^\]]*)\]/)?.[1] || '').split(/\s+/).filter(Boolean);
      const start = heading.index + heading[0].length;
      const body = file.text.slice(start, headings[i + 1]?.index ?? file.text.length);
      passages.push({name, tags, body, path: file.path, line: file.text.slice(0, heading.index).split('\n').length, bodyDigest: sha256(body)});
    }
  }
  const names = new Set();
  for (const passage of passages) {if (names.has(passage.name)) throw Error(`Duplicate passage: ${passage.name}`); names.add(passage.name);}
  return passages;
}
// Lexical scan for a fixed source object/function. Handles comments and quoted
// braces; it does not execute Twine markup or provide a runtime interpreter.
export function balanced(text, start, open = '{', close = '}') {
  let depth = 0, quote = null, line = false, comment = false;
  for (let i = start; i < text.length; i++) {
    const char = text[i], next = text[i + 1];
    if (line) {if (char === '\n') line = false; continue;}
    if (comment) {if (char === '*' && next === '/') {comment = false; i++;} continue;}
    if (quote) {if (char === '\\') i++; else if (char === quote) quote = null; continue;}
    if (char === '/' && next === '/') {line = true; i++; continue;}
    if (char === '/' && next === '*') {comment = true; i++; continue;}
    if ('"\'`'.includes(char)) {quote = char; continue;}
    if (char === open) depth++;
    if (char === close) {depth--; if (depth === 0) return text.slice(start, i + 1);}
  }
  throw Error('Unclosed source record');
}
export function assignedFunction(text, name) {
  const match = new RegExp(`setup\\.${name}\\s*=\\s*function\\s*\\([^)]*\\)\\s*\\{`).exec(text);
  if (!match) throw Error(`Missing original function: ${name}`);
  const start = match.index + match[0].lastIndexOf('{');
  return text.slice(match.index, start) + balanced(text, start) + ';';
}
