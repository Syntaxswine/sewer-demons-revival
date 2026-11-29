/** Explicit opt-in capture of the fixed six-form v2 presentation. No server. */
import {fileURLToPath} from 'node:url';
import {loadFixedRoomSetPacket} from './room-set-input.mjs';
import {createRoomSetReportV2} from '../../packages/room-review/room-set-report-v2.mjs';
import {verifyFrozenRoomSetReportV1,verifyArchivedRoomSetReportV2,writeRoomSetReportV2} from './room-set-report-v2-files.mjs';
try{
 const args=process.argv.slice(2);if(!(args.length===0||args.length===1&&args[0]==='--check'))throw Error('Use capture-room-set-report-v2.mjs [--check].');
 const root=fileURLToPath(new URL('../../',import.meta.url)),preserved=verifyFrozenRoomSetReportV1(root),archivedV2=verifyArchivedRoomSetReportV2(root);
 const r=createRoomSetReportV2(loadFixedRoomSetPacket().packet);if(!r.ok)throw Error(`${r.error.code} ${r.error.path}: ${r.error.message}`);
 const result=writeRoomSetReportV2(r.pack,{root,check:args.length===1});verifyFrozenRoomSetReportV1(root);verifyArchivedRoomSetReportV2(root);
 process.stdout.write(JSON.stringify({ok:true,check:args.length===1,identity:r.pack.identity,preserved,archivedV2,...result})+'\n');
}catch(error){process.stderr.write(JSON.stringify({ok:false,error:error.message})+'\n');process.exitCode=1;}
