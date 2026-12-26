const assert=require('assert'),vm=require('vm'),fs=require('fs');
const asset=f=>fs.readFileSync('assets/'+f+'.js','utf8');
const engine=JSON.parse(asset('kernel').slice('const engineCode='.length));
assert(engine.includes(fs.readFileSync('drawing-worker.js','utf8')));
async function parse(ext,bytes){
 let result;const c=vm.createContext({crypto:require('crypto').webcrypto,postMessage:m=>result=m,console,TextDecoder,TextEncoder,atob,btoa,URL,Blob,performance,setTimeout,clearTimeout,location:{href:'blob:null/test'}});c.self=c;
 vm.runInContext((ext==='dwg'?JSON.parse(asset('dwg').slice('window.dwgLib='.length)):'')+'\n'+engine,c);
 await c.onmessage({data:{ext,bytes}});assert(!result.error,result.error);return result;
}
(async()=>{
 const input=[0,'SECTION',2,'ENTITIES',0,'LINE',10,50000000,20,0,11,50000000.1,21,0,0,'ENDSEC',0,'EOF'];
 const doc=vm.createContext({T:require('./assets/three.js'),m:await parse('dxf',Buffer.from(input.join('\n')))});
 const width=vm.runInContext(asset('document')+';const d=new EngineeringDocument();d.ingest(m);d.mesh.dim.x',doc);assert(Math.abs(width-.1)<1e-7);assert.equal(doc.m.positions.BYTES_PER_ELEMENT,4);
 const data=[0,'SECTION',2,'ENTITIES',0,'ATTRIB',1,'图号 A-01',10,0,20,1,40,2,0,'ATTRIB',1,'隐藏',70,1,10,1,20,1,0,'LEADER',10,1,20,2,10,5,20,6,0,'IMAGE',0,'ENDSEC',0,'EOF'];
 const m=await parse('dxf',Buffer.from(data.join('\n')));assert.equal(m.labels.length,1);assert.equal(m.labels[0].str,'图号 A-01');assert.equal(m.stats.leaders,1);assert.equal(m.missing.IMAGE,1);
 for(const path of process.argv.slice(2)){
  const ext=path.split('.').pop().toLowerCase(),r=await parse(ext,fs.readFileSync(path));assert(r.flat&&r.positions.length&&r.positions.every(Number.isFinite));console.log(ext,r.positions.length/6,r.labels.length,r.stats,r.missing);
 }
 console.log('field drawing checks OK');
})().catch(e=>{console.error(e.stack?.slice(-600));process.exit(1)})
