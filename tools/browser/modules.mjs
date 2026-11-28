// Small lexer for the selected plain-ESM distribution. It reads module tokens,
// rather than matching the word "from" in shader/prose strings or comments.
export function moduleTokens(text) {
  const tokens=[];let i=0;
  while(i<text.length) {
    const c=text[i],next=text[i+1];
    if(/\s/.test(c)){i++;continue;}
    if(c==='/'&&next==='/'){i=text.indexOf('\n',i+2);if(i<0)break;continue;}
    if(c==='/'&&next==='*'){const end=text.indexOf('*/',i+2);if(end<0)throw Error('UNTERMINATED_MODULE_COMMENT');i=end+2;continue;}
    if(c==='/'&&(!tokens.length||['=','(',':',',','[','{','!','&','|','?',';','return','case'].includes(tokens.at(-1).value)||tokens.at(-1)?.value==='>'&&tokens.at(-2)?.value==='=')) {
      const start=i++;let bracket=false,closed=false;
      while(i<text.length){const v=text[i++];if(v==='\\'){i++;continue;}if(v==='[')bracket=true;else if(v===']')bracket=false;else if(v==='/'&&!bracket){closed=true;break;}}
      if(!closed)throw Error('UNTERMINATED_MODULE_REGEX');while(i<text.length&&/[A-Za-z]/.test(text[i]))i++;tokens.push({kind:'regex',value:text.slice(start,i),start,end:i});continue;
    }
    if(c==='"'||c==="'"||c==='`') {
      const quote=c,start=++i;let value='';
      while(i<text.length&&text[i]!==quote){if(text[i]==='\\'){value+=text[i++];if(i<text.length)value+=text[i++];}else value+=text[i++];}
      if(i>=text.length)throw Error('UNTERMINATED_MODULE_STRING');i++;tokens.push({kind:quote==='`'?'template':'string',value,start:start-1,end:i});continue;
    }
    if(/[A-Za-z_$]/.test(c)){const start=i++;while(i<text.length&&/[A-Za-z0-9_$]/.test(text[i]))i++;tokens.push({kind:'word',value:text.slice(start,i),start,end:i});continue;}
    tokens.push({kind:'punctuation',value:c,start:i,end:++i});
  }
  return tokens;
}
export function moduleReferences(text) {
  const tokens=moduleTokens(text),references=[];
  for(let i=0;i<tokens.length;i++) {
    const token=tokens[i];if(token.kind!=='word'||tokens[i-1]?.value==='.')continue;
    if(token.value==='import'&&tokens[i+1]?.kind==='string'){references.push(tokens[i+1].value);continue;}
    if(token.value==='import'&&tokens[i+1]?.value==='(') {
      if(tokens[i+2]?.kind!=='string'||tokens[i+3]?.value!==')')throw Error('COMPUTED_BROWSER_IMPORT_UNSUPPORTED');references.push(tokens[i+2].value);continue;
    }
    if(token.value==='import'&&tokens[i+1]?.value!=='.'||token.value==='export'&&['{','*'].includes(tokens[i+1]?.value)) {
      for(let j=i+1;j<tokens.length&&tokens[j].value!==';';j++)if(tokens[j].kind==='word'&&tokens[j].value==='from'&&tokens[j+1]?.kind==='string'){references.push(tokens[j+1].value);break;}
    }
  }
  if(references.some(value=>value.includes('\\')))throw Error('ESCAPED_MODULE_SPECIFIER_UNSUPPORTED');
  return {references,nodeGlobals:tokens.filter((token,i)=>token.kind==='word'&&tokens[i-1]?.value!=='.'&&['Buffer','process','require','__dirname','__filename'].includes(token.value)&&(['.','('].includes(tokens[i+1]?.value)||token.value.startsWith('__'))).map(token=>token.value)};
}
