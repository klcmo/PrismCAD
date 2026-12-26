import {OcctKernel} from './precision/dist/index.js';
let k,h,bounds,mm,report;
const floats=p=>[p.x,p.y,p.z], vec=([x,y,z])=>({x,y,z}),fmt=n=>Number(n.toPrecision(9)),bytes=s=>new TextEncoder().encode(s);
function survey(){
 const solids=k.getSubShapes(h,'solid'),faces=k.getSubShapes(h,'face'),types={},cyl=new Map(),bores=new Map();
 try{let valid=k.isValid(h),area=k.getSurfaceArea(h);bounds=k.getBoundingBox(h,{precise:true,useTriangulation:false});const dim=['x','y','z'].map(a=>bounds[a+'max']-bounds[a+'min']);
 let volume=null,center=null,inertia=null; if(solids.length&&valid){let total=0,weighted=[0,0,0];for(let s of solids){const v=k.getVolume(s);if(!(v>0)){total=0;break}let c=floats(k.getCenterOfMass(s));for(let i=0;i<3;i++)weighted[i]+=v*c[i];total+=v}if(total>0){volume=total;center=weighted.map(x=>x/total);if(solids.length===1)inertia=k.getInertia(solids[0]).filter((_,i)=>i%4===0)}}
 for(let f of faces){let kind=k.surfaceType(f);types[kind]=(types[kind]||0)+1;if(String(kind).toLowerCase()==='cylinder'){let d=k.getFaceCylinderData(f);if(d){let dia=fmt(d.radius*2);cyl.set(dia,(cyl.get(dia)||0)+1);if(solids.length===1&&valid&&(k.shapeOrientation(f)==='reversed')===d.isDirect)bores.set(dia,(bores.get(dia)||0)+1)}}}
 return {bores:[...bores],mm,valid,area,dim,volume,center,inertia,solids:solids.length,faces:faces.length,types,cyl:[...cyl].sort((a,b)=>a[0]-b[0])}
 }finally{for(let item of [...solids,...faces])k.release(item)}
}
function cut(axis,percent){let i='xyz'.indexOf(axis);if(i===-1||!(percent>=0&&percent<=100))throw Error('无效剖面');let coord=bounds[axis+'min']+(bounds[axis+'max']-bounds[axis+'min'])*percent/100,o=[0,0,0],n=[0,0,0];o[i]=coord;n[i]=1;let wire=k.sectionPlane(h,vec(o),vec(n));try{let edges=k.getSubShapes(wire,'edge');let count=edges.length;edges.forEach(x=>k.release(x));if(!count)throw Error('该截面没有交线，试试移动剖面。');let length=k.getLength(wire);return {count,length,axis,coord}}finally{k.release(wire)}}
// Exact face identifiers belong only to this OCCT shape, never to the preview importer.
const add=(a,b,t=1)=>a.map((x,i)=>x+t*b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),unit=a=>a.map(x=>x/Math.hypot(...a));
function wallAt(p,n){
 if(!report.valid||report.solids!==1||!n)return null;
 const size=Math.hypot(...report.dim),eps=Math.max(1e-6,size*1e-7);
 const inside=t=>k.containsPoint(h,vec(add(p,n,t)),eps*.1);
 const plus=inside(eps),minus=inside(-eps);if(plus===minus)return null;
 const dir=n.map(x=>x*(plus?1:-1)),a=add(p,dir,eps);
 const hit=k.castRays(h,[{origin:vec(a),direction:vec(dir.map(x=>x*size*2))}],eps*.1)[0];
 if(!hit)return null;
 const end=floats(hit.point),dist=dot(add(end,p,-1),dir);
 if(dist<=eps*2||k.containsPoint(h,vec(add(end,dir,eps)),eps*.1))return null;
 return {end,dist};
}
function inspectRay(ray,method){
 const hit=k.castRays(h,[ray])[0];if(!hit)return {miss:true};const faces=k.getSubShapes(h,'face');
 try{
  const face=faces[hit.face];if(face===undefined)return {miss:true};const point=floats(hit.point),type=k.surfaceType(face);let data={};try{data=k.surfaceData(face)}catch{}
  const f={face:hit.face,point,type,area:k.getSurfaceArea(face),radius:data.radius,major:data.majorRadius,minor:data.minorRadius};
  if(type==='plane'&&data.normal){f.normal=unit(floats(data.normal));f.base=floats(data.location)}
  if(type==='cylinder'&&data.axis){const d=f.axis=unit(floats(data.axis)),o=floats(data.location);f.center=add(o,d,dot(add(point,o,-1),d));f.normal=unit(add(point,f.center,-1));f.inner=(k.shapeOrientation(face)==='reversed')===data.isDirect}
  if(method==='rim'||method==='smart'){
   const edges=k.getSubShapes(face,'edge');let best=Infinity;
   try{for(const edge of edges){const kind=k.curveType(edge);if(method==='smart'&&kind==='line'&&type==='plane'){
    const p=k.wireframe(edge).points;if(p.length<6)continue;
    const a=Array.from(p.slice(0,3)),b=Array.from(p.slice(-3)),v=add(b,a,-1),len=dot(v,v);if(len<1e-16)continue;
    const t=Math.min(1,Math.max(0,dot(add(point,a,-1),v)/len)),dist=Math.hypot(...add(point,add(a,v,t),-1));
    if(!f.line||f.line.offset>dist)f.line={a,b,offset:dist,length:k.getLength(edge)};continue;
   }if(kind!=='circle')continue;const c=k.curveData(edge);if(!c.center||!c.axis||!(c.radius>0)||Math.abs(c.last-c.first)<2*Math.PI-1e-5)continue;
    const o=floats(c.center),normal=unit(floats(c.axis)),v=add(point,o,-1),t=dot(v,normal),u=add(v,normal,-t),l=Math.hypot(...u),dist=Math.hypot(t,l-c.radius);
    if(l>1e-9&&dist<best){best=dist;f.rim={center:o,radius:c.radius,point:add(o,u,c.radius/l),offset:dist}}
   }}finally{edges.forEach(e=>k.release(e))}
  }
  if(method==='wall'){try{f.wall=wallAt(point,f.normal)}catch{f.wall=null}}
  try{const size=Math.max(...report.dim),mesh=k.meshShape(face,{linearDeflection:Math.max(1e-6,size*.0004),angularDeflection:.23});if(mesh.indices.length&&mesh.indices.length<=450000)f.patch={positions:mesh.positions.slice(),indices:mesh.indices.slice()}}catch{}
  return f;
 }finally{faces.forEach(f=>k.release(f))}
}
function clashes(){
 const solids=k.getSubShapes(h,'solid');try{
  if(solids.length<2||solids.length>60||!report.valid)return {reason:'仅检查 2–60 个有效实体的模型'};
  const boxes=solids.map(a=>k.getBoundingBox(a,{precise:true,useTriangulation:false})),pairs=[];
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++)if(['x','y','z'].every(k=>Math.min(boxes[i][k+'max'],boxes[j][k+'max'])>Math.max(boxes[i][k+'min'],boxes[j][k+'min'])))pairs.push([i,j]);
  if(pairs.length>120)return {reason:'候选对超过 120，请拆分装配后检查'};
  const hits=[];let failed=0;
  for(const [i,j] of pairs){let common;try{common=k.common(solids[i],solids[j]);const v=Math.abs(k.getVolume(common));if(!Number.isFinite(v))failed++;else if(v>1e-9)hits.push([i+1,j+1,v])}catch{failed++}finally{if(common!==undefined)k.release(common)}}
  return {count:solids.length,candidates:pairs.length,hits,failed};
 }finally{solids.forEach(s=>k.release(s))}
}
function lines(){let edges=k.getSubShapes(h,'edge'),result=[];try{if(edges.length>35000)throw Error('边数量过多，暂不支持逐边读取');for(let e of edges){if(k.curveType(e)!=='line')continue;let p=k.wireframe(e).points;if(p.length>=6)result.push(p[0],p[1],p[2],p[p.length-3],p[p.length-2],p[p.length-1],k.getLength(e))}return new Float64Array(result)}finally{edges.forEach(e=>k.release(e))}}
self.onmessage=async({data:{action,wasm,raw,ext,axis,percent,view,ray,method}})=>{try{
 if(wasm){k=await OcctKernel.init({wasm});mm=ext!=='brep';let text=new TextDecoder().decode(raw);h=mm?k.importStep(text):k.fromBREP(text);report=survey();}if(action==='init'){postMessage({report});return}
 if(!h)throw Error('请重新载入模型');if(action==='clash'){postMessage({clash:clashes()});return}if(action==='inspect'){postMessage({probe:inspectRay(ray,method)});return}if(action==='lines'){postMessage({lines:lines()});return}if(action==='section'){postMessage({cut:cut(axis,percent)});return}
 let result;if(action==='svg'){const options={width:680,height:540,padding:32,strokeWidth:1.5,showHidden:true,showDimensions:mm};result=view==='quad'?k.toMultiviewSVG(h,options):k.toSVG(h,view,options)}else if(action==='brep')result=k.toBREP(h);else if(action==='step')result=k.exportStep(h);else throw Error('不支持的操作');let output=bytes(result);if(!output.length||output.length>48*1024*1024)throw Error('导出内容为空或过大');postMessage({output,format:action},[output.buffer]);
 }catch(e){postMessage({error:String(e.message||e).slice(0,180)})}}
