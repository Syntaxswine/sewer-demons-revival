// One bounded JSON document in, one complete JSON response out. No file writes.
import { MESH_REPAIR_LIMITS, executeRepairRequest, decodeRepairValue, encodeRepairValue, errorRecord, MeshRepairError } from 'sewer-demons-revival/mesh-repair';
const chunks=[];let bytes=0;const timer=setTimeout(()=>{process.stdin.destroy(new MeshRepairError('INPUT_TIMEOUT'));},30000);timer.unref();
try {
  for await(const chunk of process.stdin){bytes+=chunk.byteLength;if(bytes>MESH_REPAIR_LIMITS.bytes)throw new MeshRepairError('DATA_BUDGET');chunks.push(chunk);}
  clearTimeout(timer);let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks,bytes));}catch{throw new MeshRepairError('INVALID_UTF8');}
  const value=executeRepairRequest(decodeRepairValue(text)),output=encodeRepairValue({ok:true,value});
  if(Buffer.byteLength(output)+1>MESH_REPAIR_LIMITS.bytes)throw new MeshRepairError('DATA_BUDGET');process.stdout.write(output+'\n');
}catch(error){clearTimeout(timer);process.stdin.destroy();process.stdout.write(encodeRepairValue({ok:false,error:errorRecord(error)})+'\n');process.exitCode=1;}
