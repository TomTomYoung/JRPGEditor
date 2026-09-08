/** A deliberately narrow PNG codec for this batch: RGBA8, non-interlaced, filter 0. */
import { deflateSync, inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export function crc32(bytes) {
  let n=0xffffffff;
  for(const byte of bytes){n^=byte;for(let k=0;k<8;k++)n=(n>>>1)^((n&1)?0xedb88320:0);}
  return (n^0xffffffff)>>>0;
}
const signature=Buffer.from([137,80,78,71,13,10,26,10]);
function chunk(type,data){
  const b=Buffer.alloc(data.length+12);b.writeUInt32BE(data.length);b.write(type,4,4,'ascii');data.copy(b,8);
  b.writeUInt32BE(crc32(b.subarray(4,-4)),b.length-4);return b;
}
export function encodePNG(width,height,pixels){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>4194304||pixels.length!==width*height*4)throw Error('Invalid RGBA dimensions');
  const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(width);ihdr.writeUInt32BE(height,4);ihdr[8]=8;ihdr[9]=6;
  const scan=Buffer.alloc(height*(width*4+1));
  for(let y=0;y<height;y++)scan.set(pixels.subarray(y*width*4,(y+1)*width*4),y*(width*4+1)+1);
  return Buffer.concat([signature,chunk('IHDR',ihdr),chunk('IDAT',deflateSync(scan,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
export function decodePNG(bytes){
  const b=Buffer.from(bytes);if(b.length>16*1024*1024||!b.subarray(0,8).equals(signature))throw Error('Invalid PNG');
  let width,height,end=false,seenData=false;const compressed=[];
  for(let i=8;i<b.length;){
    if(i+12>b.length)throw Error('Truncated chunk');
    const len=b.readUInt32BE(i),type=b.toString('ascii',i+4,i+8),stop=i+12+len;
    if(stop>b.length||crc32(b.subarray(i+4,stop-4))!==b.readUInt32BE(stop-4))throw Error('PNG CRC mismatch');
    const d=b.subarray(i+8,stop-4);
    if(type==='IHDR'){
      if(i!==8||len!==13||d[8]!==8||d[9]!==6||d[10]||d[11]||d[12])throw Error('Expected RGBA8 PNG');
      width=d.readUInt32BE();height=d.readUInt32BE(4);
      if(!width||!height||width*height>4194304)throw Error('PNG dimensions exceed budget');
    }else if(type==='IDAT') {if(!width)throw Error('IHDR missing');compressed.push(d);seenData=true;}
    else if(type==='IEND'){if(len||stop!==b.length||!seenData)throw Error('Invalid PNG end');end=true;}
    else throw Error('Unsupported chunk in production PNG');
    i=stop;
  }
  if(!end)throw Error('PNG end missing');
  const row=width*4+1,raw=inflateSync(Buffer.concat(compressed),{maxOutputLength:row*height});
  if(raw.length!==row*height)throw Error('PNG scanline mismatch');
  const pixels=new Uint8ClampedArray(width*height*4);
  for(let y=0;y<height;y++){if(raw[y*row]!==0)throw Error('Expected filter 0');pixels.set(raw.subarray(y*row+1,(y+1)*row),y*width*4);}
  return {width,height,pixels};
}
export function blit(dst,width,src,sw,sh,x,y,scale=1){
  for(let j=0;j<sh;j++)for(let i=0;i<sw;i++)for(let sy=0;sy<scale;sy++)for(let sx=0;sx<scale;sx++){
    const target=((y+j*scale+sy)*width+x+i*scale+sx)*4;
    dst.set(src.subarray((j*sw+i)*4,(j*sw+i)*4+4),target);
  }
}
