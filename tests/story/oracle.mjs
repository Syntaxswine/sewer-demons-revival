// Selected-fragment oracle, not full PassageHeader parity. Ambient encounter
// eligibility/rolls and broader header effects are deliberately outside C1.
// Nothing here is a production Twee interpreter.
import vm from 'node:vm';
import {readSources, passagesIn, assignedFunction, balanced} from '../../tools/migration/source-reader.mjs';
import {macrosIn} from '../../tools/migration/inventory.mjs';
const files = readSources(), core = files.find(file => file.path.endsWith('sewer-demons.twee')).text;
const passages = new Map(passagesIn(files).map(p => [p.name, p.body]));
export function originalOracle(life, seed = 1947) {
  const context = vm.createContext({State: {variables: JSON.parse(JSON.stringify(life)), passage: 'Hellmouth'}, setup: {}, randomDraws: 0, seed});
  vm.runInContext('Math.clamp = (n, a, b) => Math.min(b, Math.max(a, n)); Math.random = () => {randomDraws++; seed = (Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296;};', context);
  for (const name of ['SEAL_LIMIT','REST_TIME','MANA_PER_LEVEL','PERCEIVE_INSCRIPTION_DC']) {
    const line = new RegExp(`setup\\.${name}\\s*=\\s*([0-9]+)`).exec(core);
    if (!line) throw Error(`Missing original constant ${name}`);
    vm.runInContext(`setup.${name} = ${line[1]}`, context);
  }
  const start = core.indexOf('{', core.indexOf('setup.depthOf ='));
  vm.runInContext('setup.depthOf = ' + balanced(core, start), context);
  for (const name of ['mod','passTime','magicLevel','maxMana','recomputeMana','passivePerception','canReadInscription','learnMagic']) vm.runInContext(assignedFunction(core, name), context, {timeout: 1000});
  function expression(text) {return text.replace(/\$([A-Za-z]\w*)/g, 'State.variables.$1').replace(/\blt\b/g, '<').replace(/\bgte\b/g, '>=');}
  function fragment(text) {
    const active = [true];
    for (const token of macrosIn(text)) {
      if (token.name === 'if') active.push(active.at(-1) && !!vm.runInContext(expression(token.argument), context));
      else if (token.name === '/if') active.pop();
      else if (active.at(-1) && token.name === 'set') vm.runInContext(expression(token.argument).replace(/\s+to\s+/, ' = '), context);
      else if (active.at(-1) && token.name === 'run') vm.runInContext(token.argument, context);
      else if (!['set','run'].includes(token.name)) throw Error(`Unexpected oracle fragment macro ${token.name}`);
    }
  }
  return {
    enter(name) {
      context.State.passage = name;
      context.passage = () => name;
      const header = passages.get('PassageHeader'), begin = header.indexOf('<<set $deepTurns to $deepTurns +'), end = header.indexOf('<<run setup.discover', begin);
      if (begin < 0 || end < begin) throw Error('Original clock fragment changed');
      fragment(header.slice(begin, end));
      if (name === 'TheArrivals') fragment(passages.get(name).slice(0, passages.get(name).indexOf('<<if $arrivalsLooted>>')));
    },
    canRead() {return vm.runInContext('setup.canReadInscription()', context);},
    learn() {
      const actual = macrosIn(passages.get('Hellmouth')).find(token => token.name === 'run' && token.argument === 'setup.learnMagic("wall")');
      if (!actual) throw Error('Original inscription action changed');
      return vm.runInContext(actual.argument, context);
    },
    life() {return JSON.parse(JSON.stringify(context.State.variables));},
    draws() {return context.randomDraws;}
  };
}
