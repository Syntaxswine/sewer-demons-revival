/** Explicit offline input IO. The projection itself accepts complete caller data. */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
export const ROOM_SET_PRODUCER='836e27e87bcb3ac9e178188db8ec8b65cedabb42';
export const ROOM_SET_PACKET=Object.freeze({
 path:'source/room-library/evidence/a5-six/packet.json',bytes:2998588,
 sha256:'7464dd19e60151b26ed6a2231a63f2c2a50ba3d4bb56fa202fd4679f0edd8ce8',
});
export function loadFixedRoomSetPacket(){
 const text=readFileSync(new URL('../../'+ROOM_SET_PACKET.path,import.meta.url),'utf8');
 if(Buffer.byteLength(text)!==ROOM_SET_PACKET.bytes||createHash('sha256').update(text).digest('hex')!==ROOM_SET_PACKET.sha256)
  throw Error('Fixed complete six-form packet bytes differ. Use the exact assigned Git input.');
 return {packet:JSON.parse(text),text,file:ROOM_SET_PACKET,producer:ROOM_SET_PRODUCER};
}
