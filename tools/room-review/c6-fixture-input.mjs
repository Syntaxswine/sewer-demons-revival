/** Offline-only input reader for the accepted, explicitly test-only C6.1 packet. */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
export const C6_PRODUCER_COMMIT='c81251909c8fbc0bf844540110127494f14d52c6';
export const U4_INPUT_BASELINE='bdcf628a5d6ae8becfe19f4715a8c7baba001973';
export const FIXTURE_PATH='source/room-library/fixtures/test-only-c6-1';
export const FIXTURE_HASHES=Object.freeze({
  world:'95c166fe795b2b9a8a75664139ad55b93a05e902be1c9df82008026f22ab6e8f',
  library:'eab5d700200d9c0205315e0c73a9d4f0c389be0e43b6844cc9e2fbe0338f98e7',
  assembly:'bdf01ea016a1b3501b5a41c43712a1fe3295da00b3c15728d8b0b609c3a988c0',
  report:'eb1674ec07ef77ddb86bef763336d3b692780f8e8622031e6d4547b607484cc1',
});
export const sha256=text=>createHash('sha256').update(text,'utf8').digest('hex');
export function loadFixedC6Fixture() {
  const values={},files=[];
  for(const [name,expected] of Object.entries(FIXTURE_HASHES)){
    const path=`${FIXTURE_PATH}/${name}.json`;
    // These fixed Git blobs are UTF-8/LF. Permit Git's Windows checkout CRLF only;
    // no JSON reserialization, seed substitution or other byte normalization.
    const text=readFileSync(new URL(`../../${path}`,import.meta.url),'utf8').replace(/\r\n/g,'\n');
    if(sha256(text)!==expected)throw Error(`Fixed C6 input hash mismatch: ${path}`);
    values[name]=JSON.parse(text);files.push({path,gitLFBytes:Buffer.byteLength(text,'utf8'),sha256:expected});
  }
  return {packet:{world:values.world,library:values.library,assembly:values.assembly},producerReport:values.report,files};
}
