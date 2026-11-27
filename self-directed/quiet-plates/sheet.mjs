import {contours} from './contours.mjs';
import {stitch} from './stitch.mjs';
const xml=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
export function sheet(panels,{title='Quiet plates',subtitle='A nodal-line study · cosine standing waves on a square',columns=2,size=340}={}) {
  const gap=34,margin=48,rows=Math.ceil(panels.length/columns),width=margin*2+size*columns+gap*(columns-1),height=130+rows*(size+72)+46;
  const statistics=[];
  const plots=panels.map(({m,n,balance=1,label=`${m} : ${n}`},index)=>{
    const ox=margin+(index%columns)*(size+gap),oy=130+Math.floor(index/columns)*(size+72);
    const drawing=contours(m,n,{balance}),joined=stitch(drawing.segments);
    if(joined.used!==joined.segments)throw Error('Unvisited drawing segment');
    const path=joined.paths.map(points=>points.map((p,i)=>`${i?'L':'M'}${(p.x*size).toFixed(2)},${(p.y*size).toFixed(2)}`).join('')).join('');
    statistics.push({m,n,balance,strokes:joined.paths.length,segments:joined.segments,sampledCrossings:joined.singularVertices,zeroEverywhere:drawing.zeroEverywhere});
    return `<g transform="translate(${ox} ${oy})"><rect width="${size}" height="${size}" rx="8" fill="#102e35"/><path d="${path}" fill="none" stroke="#c9dfbe" stroke-width="1.15" stroke-linecap="round"/><text x="0" y="${size+28}" fill="#9ab8b1" font-size="16">${xml(label)}</text></g>`;
  }).join('');
  return {statistics,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#071b23"/><g font-family="Georgia,serif"><text x="48" y="64" font-size="31" fill="#ecdbb1">${xml(title)}</text><text x="48" y="96" font-size="15" fill="#9ab8b1">${xml(subtitle)}</text>${plots}<text x="48" y="${height-38}" font-size="13" fill="#9ab8b1">Idealised level sets, not measured sound or a physical plate simulation.</text></g></svg>`};
}
