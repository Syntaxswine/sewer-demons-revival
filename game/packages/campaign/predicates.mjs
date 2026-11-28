// A bounded, explicit expression grammar, not eval/Twine execution. Unsupported
// authored constructs remain unknown and are listed by the feasibility report.
export function compilePredicate(source) {
  const tokens = []; let offset = 0;
  const pattern = /\s*("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\$?[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*|\d+(?:\.\d+)?|===|!==|==|!=|>=|<=|&&|\|\||[!><(),])/y;
  try {
    if (typeof source !== 'string' || source.length > 4096) throw Error('expression budget');
    while (offset < source.length) {pattern.lastIndex = offset; const match = pattern.exec(source); if (!match || tokens.length >= 512) throw Error('token'); tokens.push(match[1]); offset = pattern.lastIndex;}
    let index = 0;
    function atom() {
      const token = tokens[index++]; if (token === undefined) throw Error('missing atom');
      if (token === 'not' || token === '!') return {op: 'not', value: atom()};
      if (token === '(') {const value = expression(0); if (tokens[index++] !== ')') throw Error('parenthesis'); return value;}
      if (token.startsWith('"')) return {op: 'literal', value: JSON.parse(token)};
      if (token.startsWith("'")) {if (/\\/.test(token)) throw Error('single-quote escape'); return {op: 'literal', value: token.slice(1,-1)};}
      if (/^\d/.test(token)) return {op: 'literal', value: Number(token)};
      if (['true','false','null'].includes(token)) return {op: 'literal', value: JSON.parse(token)};
      if (tokens[index] === '(') {
        index++; const args = [];
        while (tokens[index] !== ')') {if (args.length > 16) throw Error('arguments'); args.push(expression(0)); if (tokens[index] === ',') index++; else if (tokens[index] !== ')') throw Error('argument');}
        index++; return {op: 'call', name: token, args};
      }
      if (/^\$\w+$/.test(token)) return {op: 'variable', name: token.slice(1)};
      throw Error('unsupported atom');
    }
    const precedence = {or: 1, '||': 1, and: 2, '&&': 2, is: 3, eq: 3, isnot: 3, neq: 3, '==': 3, '===': 3, '!=': 3, '!==': 3, gt: 3, lt: 3, gte: 3, lte: 3, '>': 3, '<': 3, '>=': 3, '<=': 3};
    function expression(minimum) {let left = atom(); while ((precedence[tokens[index]] || 0) > minimum) {const op = tokens[index++], right = expression(precedence[op]); left = {op, left, right};} return left;}
    const result = expression(0); if (index !== tokens.length) throw Error('trailing tokens'); return result;
  } catch {return {op: 'unsupported', source};}
}
const unknown = Object.freeze({known: false});
export function evaluatePredicate(ast, context) {
  function visit(node) {
    if (node.op === 'literal') return {known: true, value: node.value};
    if (node.op === 'variable') return Object.hasOwn(context.flags, node.name) ? {known: true, value: context.flags[node.name]} : unknown;
    if (node.op === 'unsupported') return unknown;
    if (node.op === 'not') {const value = visit(node.value); return value.known ? {known: true, value: !value.value} : unknown;}
    if (node.op === 'call') {
      const args = node.args.map(visit); if (args.some(arg => !arg.known)) return unknown;
      const value = args.map(arg => arg.value);
      if (node.name === 'setup.has' && value.length === 1) return {known: true, value: context.items.includes(value[0])};
      if (node.name === 'setup.hasMark' && value.length === 1) return {known: true, value: context.marks.includes(value[0])};
      if (node.name === 'setup.hasSigil' && value.length === 0) return {known: true, value: ['sigil_warrens','sigil_rendering','sigil_deep'].every(id => context.sigils.includes(id))};
      if (node.name === '$sigil.includes' && value.length === 1) return {known: true, value: context.sigils.includes(value[0])};
      if (node.name === '$inventory.includes' && value.length === 1) return {known: true, value: context.items.includes(value[0])};
      return unknown;
    }
    const left = visit(node.left), right = visit(node.right);
    if (['and','&&'].includes(node.op)) {if (left.known && !left.value || right.known && !right.value) return {known: true, value: false}; return left.known && right.known ? {known: true, value: true} : unknown;}
    if (['or','||'].includes(node.op)) {if (left.known && left.value || right.known && right.value) return {known: true, value: true}; return left.known && right.known ? {known: true, value: false} : unknown;}
    if (!left.known || !right.known) return unknown;
    const a = left.value, b = right.value;
    const operations = {is: () => a === b, eq: () => a === b, '==': () => a === b, '===': () => a === b, isnot: () => a !== b, neq: () => a !== b, '!=': () => a !== b, '!==': () => a !== b, gt: () => a > b, '>': () => a > b, lt: () => a < b, '<': () => a < b, gte: () => a >= b, '>=': () => a >= b, lte: () => a <= b, '<=': () => a <= b};
    return operations[node.op] ? {known: true, value: operations[node.op]()} : unknown;
  }
  return visit(ast);
}
