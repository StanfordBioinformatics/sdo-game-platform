import zlib from 'node:zlib';
import { crc32 } from './integrity.mjs';
/** Minimal deterministic ZIP writer for a small, explicit distribution. No ZIP64. */
export function zipFiles(entries){
  const locals=[],central=[];let offset=0;
  for(const {name,bytes} of entries){
    if(typeof name!=='string'||name.startsWith('/')||name.includes('\\')||name.split('/').includes('..'))throw new Error('Unsafe ZIP path.');
    const n=Buffer.from(name),data=zlib.deflateRawSync(bytes,{level:9}),crc=crc32(bytes);
    if(n.length>65535||bytes.length>0xffffffff)throw new Error('ZIP entry too large.');
    const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);h.writeUInt16LE(8,8);h.writeUInt16LE(0x21,12);h.writeUInt32LE(crc,14);h.writeUInt32LE(data.length,18);h.writeUInt32LE(bytes.length,22);h.writeUInt16LE(n.length,26);
    locals.push(h,n,data);
    const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(0x0314,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x800,8);c.writeUInt16LE(8,10);c.writeUInt16LE(0x21,14);c.writeUInt32LE(crc,16);c.writeUInt32LE(data.length,20);c.writeUInt32LE(bytes.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE((0o100644<<16)>>>0,38);c.writeUInt32LE(offset,42);central.push(c,n);
    offset+=h.length+n.length+data.length;
  }
  if(entries.length>65535)throw new Error('Too many ZIP entries.');
  const dir=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(dir.length,12);end.writeUInt32LE(offset,16);
  return Buffer.concat([...locals,dir,end]);
}
