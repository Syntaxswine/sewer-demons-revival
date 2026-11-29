/** Finite sequential tool driver. Holds only current packet text + compact refs. */
import assert from 'node:assert/strict';
import {getMeasuredRoomCatalogueInput,createMeasuredRoomCatalogueDescriptor,createMeasuredRoomCatalogueLocal} from 'sewer-demons-revival/room-library/catalogue';
import {createCatalogueReportPacket,createCatalogueReportDescriptor} from 'sewer-demons-revival/room-review/catalogue-report-complete';
export const completeDirectory='docs/ui/room-review/catalogue-report-complete-v1';
export function buildCompleteCatalogueReport({onPacket=()=>{},onDescriptor=()=>{}}={}){
 const input=getMeasuredRoomCatalogueInput(),descriptor=createMeasuredRoomCatalogueDescriptor(),references=[];
 const take=local=>{const r=createCatalogueReportPacket(input,descriptor,local);assert.equal(r.ok,true,JSON.stringify(r.error));onPacket(r.packet);references.push(r.packet.reference);};
 take(null);for(const f of descriptor.forms)take(createMeasuredRoomCatalogueLocal(f.archetypeId));
 const result=createCatalogueReportDescriptor(input,descriptor,references);assert.equal(result.ok,true,JSON.stringify(result.error));onDescriptor(result.descriptor);
 const final=result.descriptor,files=[...references.flatMap(r=>r.files),(({text,...r})=>r)(final.file)].sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 return {reportVersion:1,scope:'development-catalogue-complete-delivery',identity:final.identity,descriptorId:final.descriptorId,totalBytes:final.totalBytes,resourceCount:final.resourceCount,packets:references.map(({packetId,slot,kind,totalBytes})=>({packetId,slot,kind,totalBytes})),files};
}
