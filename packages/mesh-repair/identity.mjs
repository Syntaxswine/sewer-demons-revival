// Node hashing adapter. Geometry modules never import this file.
import { createHash } from 'node:crypto';
import { canonical } from './data.mjs';
export const contentId=(kind,value)=>'mesh-repair-'+kind+'-v1:'+createHash('sha256').update(canonical(value)).digest('hex');
