/** Fixed U4.4 capture. No server, native import, moving source or alternate input family. */
import {fileURLToPath} from 'node:url';
import {loadFixedRoomSetPacket} from './room-set-input.mjs';
import {createRoomSetReport} from '../../packages/room-review/room-set-report.mjs';
import {verifyPreservedRoomReview,writeRoomSetReport} from './room-set-report-files.mjs';
try{
 const args=process.argv.slice(2);if(!(args.length===0||args.length===1&&args[0]==='--check'))throw Error('Use capture-room-set-report.mjs [--check].');
 const check=args.length===1,root=fileURLToPath(new URL('../../',import.meta.url)),prior=verifyPreservedRoomReview(root);
 const {packet}=loadFixedRoomSetPacket(),r=createRoomSetReport(packet);if(!r.ok)throw Error(`${r.error.code} ${r.error.path}: ${r.error.message}`);
 const result=writeRoomSetReport(r.pack,{root,check});verifyPreservedRoomReview(root);
 process.stdout.write(JSON.stringify({ok:true,check,identity:r.pack.identity,preserved:prior,...result})+'\n');
}catch(error){process.stderr.write(JSON.stringify({ok:false,error:error.message})+'\n');process.exitCode=1;}
