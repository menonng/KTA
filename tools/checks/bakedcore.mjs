// node --max-old-space-size=6000 tools/checks/bakedcore.mjs <a build>: the baked start (web/scripts/bakecore.mjs) against the computed one.
import { createHash } from 'node:crypto'; import { readFileSync } from 'node:fs'; import zlib from 'node:zlib';
const R=new URL('../../web',import.meta.url).pathname, D=process.argv[2], w0=await import(R+'/src/wasm/kta_wasm.js'), w1=await import(R+'/src/wasm/kta_wasm.js?b');
const html=readFileSync(D+'/index.html','utf8'), core=JSON.parse(/const c = (\{.*?\}), k = window/.exec(html)[1]); const j=f=>JSON.parse(readFileSync(`${R}/public/data/${f}`,'utf8'));
const mod=readFileSync(R+'/src/wasm/kta_wasm_bg.wasm'); const a=w0.initSync({module:mod}), b=w1.initSync({module:mod});
// baked
a.memory.grow(Math.ceil((core.bytes-a.memory.buffer.byteLength)/65536)); for(const[i,f,l]of core.pieces){const z=zlib.gunzipSync(readFileSync(D+'/'+f)),q=l>>2;const h=Math.ceil(q/16384),W=new Uint32Array(a.memory.buffer,i*(8<<20),q);if(z.length!==h+l)throw f;for(let k=0;k<q;k++){const s=z[k>>14];W[k]=(z[h+k]|z[h+q+k]<<8|z[h+2*q+k]<<16|z[h+3*q+k]<<24)+(s&&(k&16383)>=s?W[k-s]:0)}}
const A=w0.Game.__wrap(core.ptr); A.keep_crowd(1700);
// computed, the land read the way the page reads it (loadTerrain + terrainForCore)
const parts=j('seoul.tiles.json').tiles.map(t=>readFileSync(`${R}/public/data/${t.file}`)),h=Buffer.alloc(8+4*parts.length);h.write('KTAM');h.writeUInt32LE(parts.length,4);parts.forEach((p,i)=>h.writeUInt32LE(p.length,8+4*i));
const gb=new w1.GameBoot(new Uint8Array(Buffer.concat([h,...parts])),20261127,1700);
const tb=readFileSync(R+'/public/data/seoul.terrain.bin'),buf=tb.buffer.slice(tb.byteOffset,tb.byteOffset+tb.length),dv=new DataView(buf),nx=dv.getUint32(20,true),nz=dv.getUint32(24,true),unit=dv.getFloat32(28,true);const q=new Uint16Array(buf,36,nx*nz),t=new Float32Array(nx*nz);for(let i=0;i<t.length;i++)t[i]=q[i]*unit;const tail=36+t.length*2,bits=(t.length+7)>>3;const riv=dv.getUint32(tail,true)===0x52564952,at=tail+(riv?4+bits:0);let T=t;if(buf.byteLength>=at+8&&dv.getUint32(at,true)===0x50454544){const n=Math.min(dv.getUint32(at+4,true),Math.floor((buf.byteLength-at-8)/6));T=new Float32Array(t.length+n*2);T.set(t);for(let i=0;i<n;i++)(T[t.length+i*2]=dv.getUint32(at+8+i*6,true)),(T[t.length+i*2+1]=dv.getInt16(at+12+i*6,true)*unit);console.log('deeper',n)}
const H=new Float32Array([dv.getFloat32(8,true),dv.getFloat32(12,true),dv.getFloat32(16,true),nx,nz]);gb.set_land(H,T);gb.set_stations('['+j('stations/index.json').filter(s=>s.ready).map(s=>readFileSync(`${R}/public/data/stations/${s.key}.json`,'utf8')).join(',')+']');gb.set_streams(new Float32Array(j('seoul.streams.json').flat));const u=j('seoul.realuse.json');gb.set_real_uses(new Float32Array(u.flat));gb.set_grounds(new Float32Array(u.grounds??[]));while(!gb.step());const B=gb.finish();B.set_terrain(H,T);B.settle_signs(new Float32Array(j('seoul.complexes.json').flat),new Float32Array(j('seoul.uses.json').restyle),new Float32Array(j('seoul.campus.json').flat));
// everything the game hands over whole
const sha=v=>createHash('sha1').update(ArrayBuffer.isView(v)?new Uint8Array(v.buffer,v.byteOffset,v.byteLength):String(v)).digest('hex').slice(0,10);
let n=0,bad=0;const skip=/free|finish|take|clear|release|build|new$|^set|^add|^step|ptr|crowd|ped|memory|hide|constructor|^__/;
for(const k of Object.getOwnPropertyNames(w0.Game.prototype)){if(w0.Game.prototype[k].length||skip.test(k))continue;let x,y;try{x=sha(A[k]());y=sha(B[k]())}catch(e){console.log('threw',k,String(e).slice(0,80));continue}n++;if(x!==y){bad++;console.log('DIFF',k,x,y)}}
const xz=new Float32Array(6000).map((_,i)=>((i*7919)%9000)-(i%2?3000:3500));n++;if(sha(A.ground_ys(xz))!==sha(B.ground_ys(xz))){bad++;console.log('DIFF ground_ys')}
console.log('people',A.crowd_count(),B.crowd_count(),'compared',n,'different',bad);
for(let i=0;i<300;i++){A.step(1/60,1,0,1)}console.log('stepped ok',A.ground_y(0,0));
