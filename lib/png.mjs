// Minimal authored PNG writer: RGBA8, filter0, one IDAT. Not a general image decoder.
import{deflateSync}from'node:zlib';
function crc(b){let c=0xffffffff;for(const v of b){c^=v;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;}return(c^0xffffffff)>>>0;}
function chunk(t,b){const n=Buffer.alloc(4),s=Buffer.concat([Buffer.from(t),b]),c=Buffer.alloc(4);n.writeUInt32BE(b.length);c.writeUInt32BE(crc(s));return Buffer.concat([n,s,c]);}
export function png(a){const h=Buffer.alloc(13);h.writeUInt32BE(a.width);h.writeUInt32BE(a.height,4);h[8]=8;h[9]=6;const raw=Buffer.alloc(a.height*(1+4*a.width));for(let y=0;y<a.height;y++)a.data.copy(raw,y*(1+4*a.width)+1,y*a.width*4,(y+1)*a.width*4);return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',h),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);}
