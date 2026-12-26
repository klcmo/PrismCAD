// Pass paths to your own test models. No user files are bundled.
const fs=require('fs'),vm=require('vm'),assert=require('assert');
const read=f=>fs.readFileSync('assets/'+f+'.js','utf8');
const source=JSON.parse(read('nxreader').split('window.nxreaderLib=')[1].split(';window.nxBinLength=')[0])+JSON.parse(read('kernel').split('const engineCode=')[1]);
async function run(name,bytes){
 let out;const c=vm.createContext({console,TextEncoder,TextDecoder,atob,performance,setTimeout,clearTimeout,URL,Blob,postMessage:m=>out=m,location:{href:'blob:null/test'}});c.self=c;vm.runInContext(source,c);
 const ext=name.toLowerCase().endsWith('.jt')?'jt':'prt';await c.onmessage({data:{ext,bytes,nxBinary:fs.readFileSync('assets/nx/reader.wasm')}});
 if(out.error)return out;
 const mesh=out;let sum=0;for(const a of mesh.items){assert(a.start===sum);sum+=a.count}assert(sum===mesh.indexCount&&sum>0);for(let id of mesh.indices)assert(id<mesh.vertexCount);
 let lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);for(let i=0;i<mesh.positions.length;i++){const v=mesh.positions[i];lo[i%3]=Math.min(lo[i%3],v);hi[i%3]=Math.max(hi[i%3],v)}
 console.log(ext,mesh.nxInfo.engine,mesh.indexCount/3,mesh.parts,hi.map((x,i)=>+(x-lo[i]).toPrecision(6)),mesh.nxInfo.note);
 await c.onmessage({data:{format:'stl',partId:0}});assert.equal(out.output?.length,84+mesh.items[0].count/3*50);return mesh;
}
(async()=>{for(const f of process.argv.slice(2)){const result=await run(f,fs.readFileSync(f));assert(!result.error,result.error)}
for(const [s,err] of [['#UGC:','Creo'],['Version 11.0 JT','11.0'],['Version 9.4 JT','目录'],['not a prt','未找到']]){const t=await run('bad.prt',Buffer.from(s.padEnd(256)));assert(t.error?.includes(err),t.error)}console.log('diagnostic and mesh checks passed')})().catch(e=>{console.error(e.stack?.slice(-720));process.exit(1)})
