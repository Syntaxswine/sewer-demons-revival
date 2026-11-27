import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import {root, readSources, passagesIn, balanced, sha256} from './source-reader.mjs';

export function macrosIn(text) {
  const out = [];
  for (let i = 0; i < text.length;) {
    const endComment = text.startsWith('/*', i) ? '*/' : text.startsWith('/%', i) ? '%/' : text.startsWith('<!--', i) ? '-->' : null;
    if (endComment) {const end = text.indexOf(endComment, i + 2); i = end < 0 ? text.length : end + endComment.length; continue;}
    if (!text.startsWith('<<', i)) {i++; continue;}
    const start = i;
    i += 2;
    let quote = null, line = false, comment = false;
    for (; i < text.length; i++) {
      const c = text[i], n = text[i + 1];
      if (line) {if (c === '\n') line = false; continue;}
      if (comment) {if (c === '*' && n === '/') {comment = false; i++;} continue;}
      if (quote) {if (c === '\\') i++; else if (c === quote) quote = null; continue;}
      if (c === '/' && n === '*') {comment = true; i++; continue;}
      if (c === '/' && n === '/') {line = true; i++; continue;}
      if (c === '"' || c === "'") {quote = c; continue;}
      if (c === '>' && n === '>') break;
    }
    if (i >= text.length) throw Error(`Unclosed macro at offset ${start}`);
    const raw = text.slice(start + 2, i).trim(), match = /^(\/?[\w-]+|[=-])(?:\s+([\s\S]*))?$/.exec(raw);
    if (!match) throw Error(`Unclassified macro: ${raw.slice(0, 80)}`);
    out.push({name: match[1], argument: match[2] || '', offset: start, line: text.slice(0, start).split('\n').length});
    i += 2;
  }
  return out;
}
const titles = ['The Storm Drains', 'The Trunk Mains', 'The Old Drains', 'The Drowned Galleries', 'The Hellmouth / Throat', 'The Shambles', 'The Belly of the Beast', 'The Rendering Works', 'The Sulphur Deep'];
export function buildInventory() {
  const files = readSources(), passages = passagesIn(files);
  const core = files.find(file => file.path.endsWith('sewer-demons.twee')).text;
  const depthStart = core.indexOf('{', core.indexOf('setup.depthOf ='));
  const depths = vm.runInNewContext('(' + balanced(core, depthStart) + ')', Object.create(null), {timeout: 1000});
  const byName = new Map(passages.map(p => [p.name, p]));
  const aliases = {TheGapCleared: 'TheGapCrossing', TheCleanPoolWon: 'TheCleanPool'};
  for (const name of Object.keys(depths)) if (name.endsWith('Cleared') && byName.has(name.slice(0, -7))) aliases[name] = name.slice(0, -7);
  const places = Object.entries(depths).filter(([name, depth]) => depth > 0 && byName.has(name) && !aliases[name]).map(([name, depth]) => ({
    contentId: name, levelId: `L${depth}`, passageIds: [name, ...Object.keys(aliases).filter(key => aliases[key] === name)], tags: byName.get(name).tags,
    source: {path: byName.get(name).path, line: byName.get(name).line}, requiredPorts: []
  })).sort((a, b) => a.contentId.localeCompare(b.contentId, 'en'));
  const placeFor = new Map(places.flatMap(place => place.passageIds.map(id => [id, place.contentId])));
  const exits = [], effects = [], unresolved = [], definitions = [];
  const macroCounts = {};
  for (const passage of passages) {
    const tokens = macrosIn(passage.body), conditions = [], containers = [];
    let index = 0;
    for (const token of tokens) {
      macroCounts[token.name] = (macroCounts[token.name] || 0) + 1;
      if (token.name === 'if') conditions.push({seen: [token.argument], active: token.argument});
      if (token.name === 'elseif' || token.name === 'else') {
        const top = conditions.at(-1);
        if (!top) throw Error(`Unbalanced ${token.name} in ${passage.name}`);
        top.active = `not (${top.seen.join(' or ')})${token.name === 'elseif' ? ` and (${token.argument})` : ''}`;
        if (token.name === 'elseif') top.seen.push(token.argument);
      }
      if (['link', 'linkreplace', 'button'].includes(token.name)) containers.push({name: token.name, label: token.argument, effects: []});
      if (['set', 'run', 'corrupt', 'soothe', 'acquire'].includes(token.name)) {
        effects.push({effectId: `${passage.name}:effect:${effects.filter(e => e.passageId === passage.name).length}`, passageId: passage.name, macro: token.name, source: token.argument, conditions: conditions.map(c => c.active), trigger: containers.length ? 'action' : 'entry', line: passage.line + token.line});
        if (containers.length) containers.at(-1).effects.push(token.argument);
      }
      if (token.name === 'goto') {
        const literal = /^(?:"([^"]+)"|'([^']+)')$/.exec(token.argument), target = literal ? literal[1] || literal[2] : null;
        const from = placeFor.get(passage.name) || null, to = placeFor.get(target) || null;
        const action = containers.at(-1);
        const kind = action?.effects.some(e => /takeWorkCurse|pressGang|doShift/.test(e)) ? 'story' : 'physical';
        const exit = {exitId: `${passage.name}:exit:${index++}`, passageId: passage.name, targetPassageId: target, expression: target ? null : token.argument,
          fromContentId: from, toContentId: to, kind, classification: !target ? 'dynamic' : !byName.has(target) ? 'missing' : !from || !to ? 'story-system' : from === to ? 'state-variant' : depths[passage.name] !== depths[target] ? (kind === 'story' ? 'cross-level-story-transfer' : 'cross-level-shortcut') : 'local-route',
          conditions: conditions.map(c => c.active), actionLabel: action?.label || null, precedingActionEffects: action?.effects.slice() || [], source: {path: passage.path, line: passage.line + token.line}};
        exits.push(exit);
        if (!target || !byName.has(target)) unresolved.push({passageId: passage.name, exitId: exit.exitId, reason: target ? 'missing-target' : 'dynamic-target-requires-handler', expression: token.argument});
      }
      if (token.name === '/if') {if (!conditions.length) throw Error(`Unbalanced /if: ${passage.name}`); conditions.pop();}
      if (['/link', '/linkreplace', '/button'].includes(token.name)) containers.pop();
    }
    if (conditions.length) throw Error(`Unclosed if in ${passage.name}`);
    const dynamicReturns = [...passage.body.matchAll(/setup\.startFight\(([^)]*)\)/g)].map(match => [...match[1].matchAll(/"([^"]+)"/g)].at(-1)?.[1]).filter(name => name && byName.has(name));
    definitions.push({passageId: passage.name, classification: aliases[passage.name] ? 'state-variant' : placeFor.has(passage.name) ? 'place' : passage.tags.includes('ending') || passage.name.startsWith('Ending') ? 'ending' : passage.tags.includes('widget') ? 'widget' : 'system-or-action',
      contentId: placeFor.get(passage.name) || null, levelId: depths[passage.name] > 0 ? `L${depths[passage.name]}` : null,
      source: {path: passage.path, line: passage.line, bodyDigest: passage.bodyDigest}, dynamicCombatReturns: [...new Set(dynamicReturns)], macros: [...new Set(tokens.map(t => t.name))].sort()});
  }
  for (const place of places) place.requiredPorts = exits.filter(e => e.fromContentId === place.contentId && e.toContentId && e.toContentId !== place.contentId).map(e => e.exitId);
  const initialScalars = {};
  for (const token of macrosIn(passages.find(p => p.name === 'StoryInit').body)) {
    const value = token.name === 'set' && /^\$(\w+)\s+to\s+(true|false|null|\d+|"[^"\\]*")$/.exec(token.argument);
    if (value) initialScalars[value[1]] = JSON.parse(value[2]);
  }
  const catalogue = {schemaVersion: 1, sourceCommit: '0f3451fc69956d68219d75f6c40928527c88e0ae', initialScalars, levels: titles.map((title, i) => ({levelId: `L${i + 1}`, title, band: i < 3 ? 'sewer' : i < 6 ? 'between' : 'hell'})), places, passages: definitions, exits, effects, macroCounts, unresolved,
    limitations: ['Macro/condition source records are inventory evidence, not an arbitrary Twine interpreter.', 'Only explicitly bound first-slice behaviors are executable. Other gates/effects require typed bindings before play.', 'Dynamic targets and combat return landers require explicit story handlers; do not turn them into random physical rooms.']};
  const json = JSON.stringify(catalogue, null, 2) + '\n';
  if (process.argv.includes('--check')) {if (readFileSync(resolve(root, 'source/catalogue.json'), 'utf8').replace(/\r\n/g, '\n') !== json) throw Error('Source catalogue drift');}
  else writeFileSync(resolve(root, 'source/catalogue.json'), json);
  console.log(JSON.stringify({passages: definitions.length, places: places.length, exits: exits.length, unresolved: unresolved.length, digest: sha256(json), levels: catalogue.levels.map(level => ({levelId: level.levelId, places: places.filter(p => p.levelId === level.levelId).length}))}));
  return catalogue;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) buildInventory();
