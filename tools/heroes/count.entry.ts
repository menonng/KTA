// Triangles of every hand-built building (always drawn, near by only), weakest first, and any that fail to build (count.sh).
import { build } from '../../web/src/render/heroes/build';
import { HEROES } from '../../web/src/render/heroes/places';
const area:any={}, n:any={}, rows:any[]=[];
const { readFileSync } = (process as any).getBuiltinModule('node:fs'); const body = readFileSync('web/src/render/heroes/guests.bin');
(globalThis as any).fetch = async () => ({ ok: true, arrayBuffer: async () => body.buffer.slice(body.byteOffset, body.byteOffset + body.length) }); // the people of the shops
(async()=>{
const any=new Proxy(new Map(),{get:(t:any,k)=>k==='get'?()=>({u0:0,v0:0,u1:1,v1:1,w:2}):k==='has'?()=>true:Reflect.get(t,k)});
for(const h of HEROES){ const b:any=await build({id:h.id,of:h.of!,x:h.at[0][0],z:h.at[0][1],signs:any as any}); if(b.err){console.log(h.id,b.err);continue;}
 let base=0,fine=0,g=0,gw=0,rm=0; 
 for(const [set,f] of [[b.base,0],[b.fine,1]] as any) for(const [m,a] of set){ const c=a.p.length/9; f?fine+=c:base+=c;
  for(let i=0;i<a.p.length;i+=9){const p=a.p; const u=[p[i+3]-p[i],p[i+4]-p[i+1],p[i+5]-p[i+2]],v=[p[i+6]-p[i],p[i+7]-p[i+1],p[i+8]-p[i+2]]; const A=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;
   const k=m+(['stone','conc','brick','metal'].includes(m)?` ${a.x[i].toFixed(2)}x${a.x[i+1].toFixed(2)}/${a.x[i+2]}`:m==='glass'?` use${a.x[i+2]}`:''); area[k]=(area[k]??0)+A; n[k]=(n[k]??0)+1; if(m==='glass')g+=A; if(m==='pane')gw+=A; if(m==='room')rm+=A;}}
 rows.push([h.id,base|0,fine|0,g|0,gw|0,rm|0]); }
rows.sort((a,b)=>a[2]-b[2]); for(const r of rows) console.log(r.slice(0,3).join(' ')); console.log('BUILDINGS', rows.length, 'base', rows.reduce((s,r)=>s+r[1],0), 'fine', rows.reduce((s,r)=>s+r[2],0), 'over 15k/60k:', rows.filter((r)=>r[1]>15000||r[2]>60000).map((r)=>r[0]).join(' ')||'none');
})();
