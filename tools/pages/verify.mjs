import { checkPacket } from './packet.mjs';

const args = process.argv.slice(2);
if (args.length !== 4 || args[0] !== '--packet' || args[2] !== '--sha256') throw new Error('Use --packet DIRECTORY --sha256 REVIEWED_PACKET_SHA256.');
const packet = checkPacket(args[1], args[3]);
console.log(JSON.stringify({ repository: packet.repository, branch: packet.branch, siteUrl: packet.siteUrl,
  sourceCommit: packet.sourceCommit, files: packet.files.length, totalBytes: packet.totalBytes }, null, 2));
