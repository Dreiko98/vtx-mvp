import {maxEvidenceBytes} from '../src/delivery.ts';

export const evidenceLimits={fileSize:maxEvidenceBytes,files:1,fields:2,fieldSize:4096,parts:4};

export function evidenceFile(file:Express.Multer.File){
 const bytes=file.buffer;
 const has=(signature:string,offset=0)=>bytes.toString('hex',offset,offset+signature.length/2)===signature;
 const formats=[
  {mime:'image/png',ext:'png',matches:has('89504e470d0a1a0a')},
  {mime:'image/jpeg',ext:'jpg',matches:has('ffd8ff')},
  {mime:'video/mp4',ext:'mp4',matches:bytes.length>=16&&bytes.toString('ascii',4,8)==='ftyp'&&bytes.readUInt32BE(0)>=16&&bytes.readUInt32BE(0)<=bytes.length},
  {mime:'application/pdf',ext:'pdf',matches:has('255044462d')}
 ];
 return formats.find(format=>format.mime===file.mimetype&&format.matches);
}
