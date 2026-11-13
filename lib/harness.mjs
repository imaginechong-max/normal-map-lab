import vm from'node:vm';import fs from'node:fs';
const kernel=fs.readFileSync(new URL('./normal-worker.js',import.meta.url),'utf8');
export function process(image,params={}){let reply;const sandbox={Uint8ClampedArray,Float32Array,postMessage:r=>reply=r};vm.createContext(sandbox);vm.runInContext(kernel+';normalWorker();',sandbox);sandbox.onmessage({data:{type:'init',data:Uint8ClampedArray.from(image.data).buffer,w:image.width,h:image.height}});sandbox.onmessage({data:{type:'process',id:1,params:{strength:4,blur:1,direction:'opengl',tileable:false,...params}}});if(reply.error)throw Error(reply.error);return{width:reply.w,height:reply.h,data:Buffer.from(reply.data)};}
export function image(w,h,fn){const data=Buffer.alloc(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++)data.set(fn(x,y),4*(y*w+x));return{width:w,height:h,data};}
export function periodic(w=64,h=48){return image(w,h,(x,y)=>{const v=Math.round(128+40*Math.sin(2*Math.PI*x/w)+30*Math.sin(2*Math.PI*y/h));return[v,v,v,255];});}
export function pixel(a,x,y){return[...a.data.subarray(4*(y*a.width+x),4*(y*a.width+x)+4)];}
export function pad(a,p){return image(a.width+2*p,a.height+2*p,(x,y)=>pixel(a,((x-p)%a.width+a.width)%a.width,((y-p)%a.height+a.height)%a.height));}
