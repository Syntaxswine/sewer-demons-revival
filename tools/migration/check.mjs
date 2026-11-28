import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {sha256} from './source-reader.mjs';
function filesIn(path) {return readdirSync(path, {withFileTypes: true}).flatMap(entry => entry.isDirectory() ? filesIn(join(path, entry.name)) : [join(path, entry.name)]);}
for (const file of ['package.json', ...['packages','apps','tools/migration','tools/browser','tests'].flatMap(filesIn)]) {
  if (file.endsWith('.mjs')) execFileSync(process.execPath, ['--check', file]);
  if (file.endsWith('.json')) JSON.parse(readFileSync(file, 'utf8'));
}
execFileSync(process.execPath, ['tools/migration/inventory.mjs', '--check'], {stdio: 'inherit'});
if (JSON.parse(readFileSync('source/hellmouth-selection.json','utf8')).productionGeometry)
  execFileSync(process.execPath,['tools/migration/check-hellmouth.mjs'],{stdio:'inherit'});
for (const file of filesIn('source/original/twine').filter(path => path.endsWith('provenance.json'))) {
  const manifest = JSON.parse(readFileSync(file, 'utf8'));
  for (const original of manifest.files) {
    const bytes = readFileSync(join(file, '..', original.path));
    if (sha256(bytes) !== original.sha256 || bytes.length !== original.bytes) throw Error(`Changed original: ${file}/${original.path}`);
  }
}
console.log('Syntax, JSON and immutable source/inventory checks passed.');
