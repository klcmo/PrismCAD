const $=id=>document.getElementById(id),T=THREE,view=$('view'),fmt=$('fmt'),formats='glb gltf obj stl ply off 3mf usdz usda dae amf x3d wrl'.split(' ');
let chunks=[],title,flat,model,timer,timeout,panX,panY,yaw,pitch,zoom;
function info(t='榫迹 · 1.1.0-beta.4',s=''){
 const about=arguments.length===0;
 $('guide').hidden=!about;$('msg').hidden=about;
 if(about)for(const item of $('guide').children)item.open=false;
 $('cubeHome').hidden=!about||!!flat||!model||(typeof homeVisible==='function'&&homeVisible());$('weight').hidden=true;
 $('title').textContent=t;$('msg').textContent=s;$('dlg').showModal();$('dlg').scrollTop=0
}
function busy(t,cancel=false){$('waitLabel').textContent=t;$('stopLoad').hidden=!cancel;$('wait').hidden=false}
let copyId=0;
$('stopLoad').onclick=()=>{if(copyId){Bridge.cancelCopy(copyId);copyId=0}if(blockKey&&typeof Bridge!=='undefined'&&Bridge.failedOpen)Bridge.failedOpen(blockKey);blockKey++;openTicket++;pendingReader?.terminate();pendingReader=null;done('已取消读取')};
function done(t){clearTimeout(timeout);$('wait').hidden=true;if(t){clearTimeout(timer);$('toast').textContent=t;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,3200)}}
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,50);camera.up.set(0,0,1);
let renderer;try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));view.prepend(renderer.domElement)}catch(e){info('无法启动三维视图','请更新 Android 系统 WebView 并启用硬件加速。');throw e}
scene.add(new T.AmbientLight(0xc0dafa,1.15));for(let [x,y,z,p,c] of [[3,-4,6,2.5,0xffffff],[-4,3,2,2,0x71e7ff],[1,1,-3,1,0xaccbff]]){let l=new T.DirectionalLight(c,p);l.position.set(x,y,z);scene.add(l)}
// Cache the Android heap class rather than crossing the bridge on every frame.
const smallHeap=(()=>{try{const mb=Bridge.memoryMB();return mb>0&&mb<=192}catch{return false}})();
function pixelScale(w,h){
 const q=window.prismLite?'lite':$('quality').value,heavy=(model?.geometry?.attributes?.position?.count||0)>600000;
 const limited=smallHeap||$('safeMesh').checked,hd=q==='high',lite=q==='lite';
 // Give vector linework a higher sampling rate, without raising low-memory limits.
 if(flat&&!limited&&!lite){
  const cap=hd?5600000:heavy?3200000:4200000;
  return Math.min(devicePixelRatio*(hd?1.45:1.18),hd?5:4,Math.sqrt(cap/(w*h)),(renderer.capabilities.maxTextureSize||4096)/Math.max(w,h));
 }
 const limit=lite?1.4:hd?4:heavy?2.25:3.25;
 const budget=lite?1050000:limited?(heavy?1400000:2150000):hd?(heavy?3400000:4200000):heavy?2000000:3200000;
 const dpr=devicePixelRatio*(hd&&!limited&&!heavy?1.2:1);
 return Math.min(dpr,limit,Math.sqrt(budget/(w*h)),(renderer.capabilities.maxTextureSize||4096)/Math.max(w,h));
}
$('quality').onchange=()=>draw();
let lastW=0,lastH=0; function draw(){if(window.prismLost||!model)return;const {width:w,height:h}=view.getBoundingClientRect();if(!(w>0&&h>0))return;const pixels=pixelScale(w,h);if(renderer.getPixelRatio()!==pixels)renderer.setPixelRatio(pixels);if(w!==lastW||h!==lastH){
// Preserve the same model point under the viewport center after a layout change.
if(model&&lastW&&lastH){stopFlight();const ratio=Math.min(w,h)/Math.min(lastW,lastH);panX*=ratio;panY*=ratio}
renderer.setSize(w,h,false);lastW=w;lastH=h}let k=1.14*(1+(assembly?.amount||0)*.85)/Math.min(w,h)/zoom;Object.assign(camera,{left:(-w-2*panX)*k,right:(w-2*panX)*k,top:(h+2*panY)*k,bottom:(-h+2*panY)*k});camera.position.set(Math.sin(yaw)*Math.cos(pitch),-Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch)).multiplyScalar(6);camera.lookAt(0,0,0);if(orbitAnchor&&last?.n===1&&!flat&&!$('panOnly').checked){const v=orbitAnchor.p.clone().applyQuaternion(camera.quaternion.clone().invert());panX=orbitAnchor.x-w/2-v.x/(2*k);panY=orbitAnchor.y-h/2+v.y/(2*k);Object.assign(camera,{left:(-w-2*panX)*k,right:(w-2*panX)*k,top:(h+2*panY)*k,bottom:(-h+2*panY)*k})}camera.updateProjectionMatrix();paint(w,h);if(!flat)cube();overlay()}
window.addEventListener("resize",draw);if(window.ResizeObserver){const observer=new ResizeObserver(draw);observer.observe(view)}draw();
function reset(a=.58,b=.68){stopFlight();detailView=null;quickTap=null;yaw=flat?0:a;pitch=flat?Math.PI/2-1e-7:b;panX=panY=0;zoom=1;draw()}
// Camera transitions are demand-driven. No render loop when idle.
let flight=null;
function stopFlight(){
 if(!flight)return;
 window.cancelAnimationFrame(flight.frame);flight=null;
}
function flyTo(a,b,z,x,y,ms=260){
 stopFlight();
 const A=yaw,B=pitch,Z=zoom,X=panX,Y=panY;
 const delta=Math.atan2(Math.sin(a-A),Math.cos(a-A));
 const finish=()=>{yaw=a;pitch=b;zoom=z;panX=x;panY=y;draw()};
 if(!model||!Z||!window.requestAnimationFrame||$('reduceMotion').checked||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||
    (Math.abs(delta)<1e-9&&B===b&&X===x&&Y===y&&Z===z))return finish();
 const job=flight={start:performance.now(),frame:0};
 function step(now){
  if(flight!==job)return;
  const t=Math.max(0,(now-job.start)/ms);
  if(t>=1){flight=null;finish();return}
  const s=t*t*(3-2*t);
  yaw=A+delta*s;pitch=B+(b-B)*s;
  zoom=Z*Math.pow(z/Z,s);
  // Couple translation to magnification so a selected point travels straight to center.
  const u=Math.abs(z-Z)<1e-9?s:(zoom-Z)/(z-Z);
  panX=X+(x-X)*u;panY=Y+(y-Y)*u;
  draw();if(flight===job)job.frame=window.requestAnimationFrame(step);
 }
 job.frame=window.requestAnimationFrame(step);
}
function fitSmooth(a=.58,b=.68){detailView=quickTap=null;flyTo(flat?0:a,flat?Math.PI/2-1e-7:b,1,0,0,300)}
$('fit').onclick=()=>fitSmooth();
$('reduceMotion').onchange=()=>{stopFlight();document.body.classList.toggle('still',$('reduceMotion').checked)};
if(typeof document.addEventListener==='function')document.addEventListener('pointerdown',stopFlight,true);
let detailView=null,quickTap=null;
let orbitAnchor=null;
function trackAnchor(e){orbitAnchor=null;if(!model||flat||!$('pivotLock').checked||e.touches.length!==1||cad.mode==='original')return;const box=view.getBoundingClientRect(),x=e.touches[0].clientX-box.left,y=e.touches[0].clientY-box.top,hit=cast(x,y);if(hit)orbitAnchor={p:hit.point,x,y}}
let last;function point(e){let [a,b=a]=e.touches;if(!a)return;return {n:e.touches.length,x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}}
renderer.domElement.ontouchstart=e=>{last=point(e);trackAnchor(e)};renderer.domElement.ontouchend=renderer.domElement.ontouchcancel=e=>{last=point(e);orbitAnchor=null};renderer.domElement.ontouchmove=e=>{if(!model||!last||holdPick!==null)return;let p=point(e),dx=p.x-last.x,dy=p.y-last.y;if(p.n===1&&tapStart&&Math.hypot(p.x-tapStart[1],p.y-tapStart[2])<=6)return;if(p.n===last.n){if(flat||p.n>1||$('panOnly').checked){let box=view.getBoundingClientRect(),z=last.d?Math.max(.1,Math.min(500,zoom*p.d/last.d)):zoom;panX+=dx+(last.x-box.left-lastW/2-panX)*(1-z/zoom);panY+=dy+(last.y-box.top-lastH/2-panY)*(1-z/zoom);zoom=z}else{yaw-=dx*.009;pitch=Math.max(-1.57079,Math.min(1.57079,pitch+dy*.009))}movingDraw()}last=p};
function show(m,name,doc=new EngineeringDocument(name,name.includes('.')?name.split('.').pop().toLowerCase():'')){
 if(typeof stopSpin==='function'){stopSpin(); $('findBar').hidden=true;$('findQuery').value='';$('finishPreset').value='file'}
 const g=doc.ingest(m),{mid,dim,r}=doc.mesh;
 stopFlight();orbitAnchor=null;if(typeof stopCore==='function')stopCore();currentDoc.dispose();currentDoc=doc;
 if(model){if(effects){effects.target.dispose();for(const m of effects.pass.children){m.geometry.dispose();m.material.dispose()}effects=null}scene.remove(model) ;model.geometry.dispose();model.material.dispose()}
 flat=!!m.flat;model=flat?new T.LineSegments(g,new T.LineBasicMaterial({color:0x68eddb})):new T.Mesh(g,new T.MeshStandardMaterial({color:0x8dcfe5,side:T.DoubleSide,flatShading:true,roughness:.43,metalness:.22}));scene.add(model);title=name;$('name').textContent=name;$('tag').textContent=flat?(m.dwg?'DWG':'DXF')+'  /  二维图纸':`${m.vertexCount.toLocaleString()} 顶点  ·  ${(m.indexCount/3).toLocaleString()} 三角面`;
 $('tag').classList.toggle('fieldWarning',!!(doc.preview||doc.sheet?.skip));
 if(doc.preview)$('tag').textContent='试读 · 可能缺件，请核对单位';
 if(doc.sheet)$('tag').textContent=(m.dwg?'DWG':'DXF')+(doc.sheet.skip?' · 未展开 '+doc.sheet.skip+' 项':'')+(m.units?' · 毫米，核对比例':' · 需校准');
 $('stats').textContent=flat?'二维图纸 · 单指平移，双指缩放':'包围盒 '+dim.toArray().map(v=>+v.toPrecision(5)).join(' × ')+(m.units?' mm':'')+(m.nx?' · NX / JT 预览 · 单位需复核':m.partPreview?' · CATIA 试读'+(m.warnings?' · '+m.warnings+' 条解析警告':''):m.parts?' · '+m.parts+' 组网格':' · 单指旋转，双指缩放 / 平移');
 $('panOnly').checked=false;setupCad(m,r);if(typeof rulerInit==='function')rulerInit(m,mid,r);if(typeof readLayers==='function')readLayers(m,mid,r);
 $('findMenu').hidden=!flat;doc.mesh.display=model;doc.structure=assembly;doc.annotations=typeof ruler==='undefined'?null:ruler;
 if(doc.sheet&&typeof drawing2d!=='undefined')doc.sheet.state=drawing2d;
 fmt.replaceChildren();for(let f of m.directStl?(doc.source.bytes>48*1048576?['shot']:['stl','shot']):flat?(m.dwg?['dxf','shot']:['shot']):[...formats,'svg','png','shot'] )fmt.add(new Option(({shot:'当前视图 PNG',png:'四视图 PNG',svg:'工程图 SVG'})[f]||f.toUpperCase(),f));if(/\.glb$/i.test(name))fmt.value='stl';$('save').disabled=false;reset()}
let blockKey=0;
async function readStaged(name,n,key,native=false){
 blockKey=key;chunks=[];
 try{
  if(!n||n>144*1048576) throw Error('文件为空或过大');
  busy('正在读入 0%',true);const bytes=new Uint8Array(n);let offset=0,count=0;
  while(offset<n){
   if(key!==blockKey)return;
   const str=Bridge.nextBlock(key);if(!str||str==='!')throw Error('文件读取中断');
   const part=atob(str);if(!part.length||part.length>n-offset)throw Error('数据块长度异常');for(let j=0;j<part.length;j++)bytes[offset++]=part.charCodeAt(j);
   if(++count%5===0){busy('正在读入 '+Math.floor(offset*100/n)+'%',true);await new Promise(r=>setTimeout(r,0))}
  }
  if(key===blockKey)receive(name,native,bytes,key);
 }catch(e){if(key===blockKey)done(e.message||'内存不足，无法打开')}finally{Bridge.endBlocks(key)}
}
function receive(name,native=false,raw=null,key=0){let ext=native?'nxmesh':name.split('.').pop().toLowerCase();let sheetType=['svg','png','jpg','jpeg','webp'].includes(ext);if(!native&&!sheetType&&![...formats,'dxf',...routes.keys()].includes(ext)){if(key&&Bridge.failedOpen)Bridge.failedOpen(key);chunks=[];done('');info('暂不支持此格式',advice(ext));return}let bytes=raw;if(!bytes){bytes=new Uint8Array(chunks.reduce((k,s)=>k+s.length*3/4-(s.endsWith('==')?2:s.endsWith('=')?1:0),0));let offset=0;for(let k=0;k<chunks.length;k++){const b=atob(chunks[k]);chunks[k]='';for(let j=0;j<b.length;j++)bytes[offset++]=b.charCodeAt(j)}chunks=[]}if(sheetType){done('');openSheet(bytes,ext,name,false,key);return}load(name,ext,bytes,key)}
function advice(ext){let s=({catproduct:'CATIA 装配体',catdrawing:'CATIA 工程图',prt:'UG / NX 或 Creo 零件',sldprt:'SolidWorks 零件',sldasm:'SolidWorks 装配体',slddrw:'SolidWorks 工程图',x_t:'Parasolid',x_b:'Parasolid'})[ext];return s?s+' 的原生格式目前没有离线解析器。请在原软件中'+(ext==='catdrawing'||ext==='slddrw'?'导出 DWG 或文本 DXF。':'导出 STEP（.stp / .step），再打开导出的文件。装配体请将所有零件写入同一个文件。'):'可试读 NX PRT、JT、单件 ZIP、CATPart、DWG、文本 DXF、STEP、IGES、BREP 或单文件网格：'+formats.join('、')}
// Only load the local engine when a document actually needs a worker.
const pendingModules=new Map();
function loadViewerScript(name){
 if(!pendingModules.has(name)){
  const job=new Promise((resolve,reject)=>{
   const script=document.createElement('script');script.src=name+'.js';
   script.onload=resolve;script.onerror=()=>reject(Error('无法加载本地组件：'+name));
   document.head.append(script);
  });
  pendingModules.set(name,job);
  const clear=()=>pendingModules.delete(name);job.then(clear,clear);
 }
 return pendingModules.get(name);
}
async function getWorker(ext){
 const k=routes.get(ext),key=k+'Lib';
 const core=typeof engineCode==='string'?null:loadViewerScript('kernel');
 const plugin=k&&!window[key]?loadViewerScript(k):null;
 if(core||plugin)await Promise.all([core,plugin]);
 if(typeof engineCode!=='string'||(k&&!window[key]))throw Error('缺少解析组件');
 const source=k?window[key]:'';
 if(k)setTimeout(()=>{if(window[key]===source)window[key]=null},0);
 const u=URL.createObjectURL(new Blob([source,engineCode],{type:'application/javascript'}));
 try{return new Worker(u)}finally{setTimeout(()=>URL.revokeObjectURL(u),10000)}
}
function load(name,ext,bytes,key=0){return openDocument(name,ext,bytes,key)}
function write(bytes,f,partId){clearTimeout(timeout);if(bytes.length>48*1024*1024)return done('输出超过 48 MiB');Bridge.begin();for(let i=0;i<bytes.length;i+=24576)if(!Bridge.add(btoa(String.fromCharCode(...bytes.subarray(i,i+24576)))))return done('写入失败');let suffix=partId===undefined?'导出':(partId+1)+'-'+(assembly?.items[partId]?.name||'零件').replace(/[^a-zA-Z0-9一-龥_-]/g,'_').slice(0,25);Bridge.save(title.replace(/\.[^.]+$/,'').slice(0,45)+'-'+suffix+'.'+f)}
$('save').onclick=()=>{$('exportDlg').close();busy('正在生成文件…');if(fmt.value==='shot'){draw();let c=document.createElement('canvas'),src=renderer.domElement;c.width=src.width;c.height=src.height;let ctx=c.getContext('2d');ctx.fillStyle='#14202d';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(src,0,0);ctx.drawImage($('marks'),0,0);write(Uint8Array.from(atob(c.toDataURL().split(',')[1]),x=>x.charCodeAt(0)),'png')}else if(currentDoc.exporter){const doc=currentDoc;timeout=setTimeout(()=>{if(doc!==currentDoc)return;doc.exporter?.terminate();doc.exporter=null;done('转换超时，请重新打开模型')},45000);doc.exporter.postMessage({format:fmt.value})}else done('请重新打开模型')};

function chooseAgain(msg){done('');$('retryText').textContent=msg;if(!$('retryOpen').open)$('retryOpen').showModal()}
