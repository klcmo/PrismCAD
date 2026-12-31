// One model document at a time. Worker-owned geometry never crosses the display/export boundary.
const readers=Object.freeze({step:'OCCT Import',stp:'OCCT Import',iges:'OCCT Import',igs:'OCCT Import',brep:'OCCT Import',dxf:'DXF Parser',dwg:'LibreDWG → DXF Parser',catpart:'CARDIS',nxmesh:'jCADlib · JT',example:'Sculta · 装配示例'});
let serial=0,openTicket=0,pendingReader=null;
class EngineeringDocument {
 constructor(name='',ext='',bytes=0){
  this.id=++serial;this.source={name,ext,bytes,engine:readers[ext]||'Sculta'};
  this.kernel={input:null,session:null,report:null,loaded:false,lastSection:null};
  this.exporter=null;this.mesh=null;this.structure=null;this.annotations=null;this.sheet=null;
  this.appearance={faceColors:false,partColors:false,scene:null};this.unit='';
 }
 ingest(m){
  const p=m.positions,i=m.indices,n=p?.length/3;
  if(!Number.isInteger(n)||!n||!ArrayBuffer.isView(p))throw Error('顶点数据不完整');
  const packed=m.packed===true&&!m.flat;
  if(packed){if(n%3||n>9000000||i)throw Error('非索引网格无效或超过 300 万面')}
  else if(m.flat){if(n%2)throw Error('二维线段数据不完整')}
  else{
   if(!ArrayBuffer.isView(i)||!i.length||i.length%3||i.length>9000000)throw Error('三角索引不完整或超过 300 万面');
   for(let j=0;j<i.length;j++)if(!Number.isInteger(i[j])||i[j]<0||i[j]>=n)throw Error('模型索引越界');
   if(m.items?.length){let end=0;for(const part of m.items){
    if(part.start!==end||!Number.isInteger(part.count)||part.count<=0||part.count%3)throw Error('装配分段无效');end+=part.count;
   }if(end!==i.length)throw Error('装配分段与网格不一致')}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));if(!m.flat&&!packed)g.setIndex(new T.BufferAttribute(i,1));
  g.computeBoundingBox();let mid=g.boundingBox.getCenter(new T.Vector3()),dim=g.boundingBox.getSize(new T.Vector3()),r=dim.length()/2;
  if(!isFinite(r)||r<=0)throw Error('无有效尺寸');
  // Only normalize the worker's display copy, not export data or the B-Rep source.
  if(m.flat&&p.BYTES_PER_ELEMENT===8){
   // Normalize in double precision before uploading to WebGL (survey coordinates).
   const local=new Float32Array(p.length);
   for(let j=0;j<p.length;j+=3){local[j]=(p[j]-mid.x)/r;local[j+1]=(p[j+1]-mid.y)/r;local[j+2]=(p[j+2]-mid.z)/r}
   m.positions=local;g.setAttribute('position',new T.BufferAttribute(local,3));g.computeBoundingBox();
  }else{g.center();g.scale(1/r,1/r,1/r)}
  const triangles=m.flat?0:(packed?n:i.length)/3;
  if(m.nxInfo){this.source.engine=m.nxInfo.engine;this.source.nxInfo=m.nxInfo;}
  if(m.directStl)this.source.engine='二进制 STL 直读';
  this.mesh={large:triangles>(typeof meshLimit==='function'?meshLimit():350000),flat:!!m.flat,vertices:n,triangles,mid,dim,r,display:null};
  this.unit=m.units?' mm':' 模型单位';this.assumed=!!(m.units&&(m.nx||m.partPreview));
  this.appearance.faceColors=!!m.items?.some(a=>a.faces?.length);
  this.appearance.partColors=!!m.items?.some(a=>a.color);
  this.preview=!!(m.nx||m.partPreview||m.nxInfo);this.warningCount=Number(m.warnings)||0;
  if(m.flat)this.sheet={ins:m.ins,missing:m.missing||{},skip:m.skip||0,leaders:m.stats?.leaders||0,attributes:m.stats?.attributes||0,nativeMM:m.ins===4,layers:m.layers?.length||1,texts:m.labels?.length||0,lines:n/2};
  m.vertexCount=n;if(!m.flat)m.indexCount=triangles*3;
  return g;
 }
 toView(p){return p.clone().sub(this.mesh.mid).divideScalar(this.mesh.r)}
 toSource(p){return p.clone().multiplyScalar(this.mesh.r).add(this.mesh.mid)}
 // Importer ranges and OCCT 8 face indices use different orderings: only join on actual matched hits.
 bindFace(triangle,face){
  const item=this.structure?.items.find(a=>triangle*3>=a.start&&triangle*3<a.start+a.count);if(!item?.patches)return;
  const id=triangle-item.start/3,p=item.patches;let lo=0,hi=p.length/2-1;
  while(lo<=hi){const m=(lo+hi)>>1;if(id<p[2*m])hi=m-1;else if(id>p[2*m+1])lo=m+1;else{
   const links=item.faceLinks||(item.faceLinks=new Map());if(links.has(m)&&links.get(m)!==face)links.set(m,null);else links.set(m,face);return;
  }}
 }
 get canBrep(){return !!this.kernel.input&&!this.mesh?.flat}
 get topology(){return this.kernel.report||null}
 get marks(){return this.annotations?.records||[]}
 dispose(){this.exporter?.terminate();this.exporter=null;this.kernel.session?.terminate();this.kernel.session=null;this.kernel.input=null;this.appearance.scene=null}
 describe(){
  const m=this.mesh;if(!m)return '';
  const {ext,engine,bytes}=this.source,k=this.kernel,t=this.topology,rows=[];
  const format=ext==='nxmesh'?'JT 预览':(!ext||ext==='example'?'示例':ext.toUpperCase());
  rows.push('解析　'+format +' · '+engine+(bytes?' · '+(bytes/1048576).toFixed(2)+' MiB':''));
  if(this.source.nxInfo)rows.push(this.source.nxInfo.note);
  const calibrated=this.sheet&&this.annotations?.unit===' mm'&&(!this.sheet.nativeMM||this.annotations.raw!==this.mesh.r);
  rows.push('单位　'+(calibrated?'毫米（本次图纸校准）':this.assumed?'按毫米显示 · 须复核':this.unit===' mm'?'毫米':'未指定 · 模型单位'));
  if(m.large&&this.source.engine==='二进制 STL 直读')rows.push('二进制大图 · 仅截图或原 STL（不超过 48 MiB）');
  if(m.large)rows.push('轻量显示 · 关闭锐边缓存、平滑及网格闭合判断；完整几何用于拾取');
  if(this.preview)rows.push('试读预览　可能缺件或缺面，请核对原件与单位'+(this.warningCount?' · '+this.warningCount+' 条警告':''));
  if(this.sheet?.skip)rows.push('未展开　'+Object.entries(this.sheet.missing).map(([k,v])=>k+' × '+v).join('、'));
  if(this.sheet?.leaders)rows.push('直引线　'+this.sheet.leaders+' 条，仅显示路径，不还原箭头');
  if(this.sheet?.attributes)rows.push('块属性文字　'+this.sheet.attributes+' 条');
  if(this.sheet){rows.push('线稿　'+this.sheet.lines+' 线段 · '+this.sheet.layers+' 图层 · '+this.sheet.texts+' 文字','测量　按图纸坐标 · 请核对绘图比例');}
  else{
   rows.push('显示　'+m.vertices.toLocaleString()+' 顶点 · '+m.triangles.toLocaleString()+' 三角面');
   rows.push('几何　'+(!this.canBrep?'仅显示网格':t?'OCCT 8 · '+t.solids+' 实体 / '+t.faces+' 面 · '+(t.valid?'校验通过':'存在异常'):k.loaded?'OCCT 8 已读取 · 待分析':'可按需读取 STEP / BREP 原件'));
   if(t){rows.push('曲面　'+Object.entries(t.types).map(([name,count])=>(({plane:'平面',cylinder:'圆柱面',cone:'圆锥面',sphere:'球面',torus:'环面',bspline:'样条面'})[name]||name)+' × '+count).join('、'));if(t.volume>0)rows.push('体积　'+Number(t.volume.toPrecision(8))+this.unit+'³ · 原始实体合计')}
   if(k.lastSection)rows.push('实体截面　'+k.lastSection.axis.toUpperCase()+' · '+k.lastSection.count+' 条交线');
   const parts=this.structure?.items||[];
   const links=parts.reduce((n,p)=>n+(p.faceLinks?[...p.faceLinks.values()].filter(x=>x!=null).length:0),0);
   if(links)rows.push('拾取关联　'+links+' 个预览面区间 · 按需匹配');
   rows.push('结构　'+parts.filter(p=>p.visible).length+' / '+parts.length+' 网格组可见'+(this.structure?.tree?' · 含结构树':''));
   const a=this.appearance;rows.push('外观　'+([a.scene&&'原始材质',a.partColors&&'零件色',a.faceColors&&'面色'].filter(Boolean).join('、')||'工程着色'));
   rows.push(this.canBrep?'测量　直线与曲面可读原件；自由取点为网格近似':'测量　网格近似 · 不作为加工依据');
  }
  rows.push('标注　'+this.marks.length+' 组 · 本次会话');return rows.join('\n');
 }
}
let currentDoc=new EngineeringDocument();
function showDocumentInfo(){
 $('fileTitle').textContent=currentDoc.source.name||'榫迹';$('docSummary').textContent=currentDoc.describe();
 $('inspectDoc').hidden=!currentDoc.canBrep;$('detailsDlg').showModal();
}
function exportHint(){
 const f=$('fmt').value;
 $('exportNote').textContent=f==='shot'?'当前视图与测量标注 · PNG':currentDoc.source.engine==='二进制 STL 直读'?'保存原始二进制 STL，不写入视图效果。':f==='dxf'?'二维线稿转换，需用原软件复核':currentDoc.canBrep?'普通导出使用网格。保留实体请用「实体分析」中的 STEP / BREP 导出。':'按显示网格转换，不生成精确实体。';
 $('exportExact').hidden=!currentDoc.canBrep;
}
// A late reply from a cancelled reader must never replace a newer drawing.
async function openDocument(name,ext,bytes,key=0,onReady=null){
 const ticket=++openTicket;pendingReader?.terminate();pendingReader=null;
 const next=new EngineeringDocument(name,ext,bytes?.byteLength||0);
 if(key&&typeof Bridge!=='undefined'&&Bridge.fingerprint)next.digest=Bridge.fingerprint(key);
 if(typeof saveDesk==='function')saveDesk();
 function fail(msg){if(ended||ticket!==openTicket)return;if(key&&typeof Bridge!=='undefined'&&Bridge.failedOpen)Bridge.failedOpen(key);ended=true;clearTimeout(deadline);w?.terminate();pendingReader=null;done('');info('处理失败',msg)}
 let w,deadline,ended=false;
 try{
 const original=['step','stp','brep'].includes(ext)?{ext,bytes:bytes.slice()}:null;
 const hasArt=['glb','gltf'].includes(ext);
 const art=hasArt&&!(bytes.length>8*1048576&&typeof meshLimit==='function'&&meshLimit()<=100000)?bytes.slice():null;
 busy('正在解析几何…',true);
 deadline=setTimeout(()=>fail('解析超时，请尝试较小的文件'),120000);
  const started=Date.now();
  function tick(){if(ended||ticket!==openTicket)return;if(pendingReader&&ext!=='prt'&&ext!=='jt')busy('正在解析 '+ext.toUpperCase()+' · '+Math.floor((Date.now()-started)/1000)+' 秒',true);setTimeout(tick,1000)}
  setTimeout(tick,1000);
  w=await getWorker(ext);if(ended||ticket!==openTicket){w.terminate();return}
  pendingReader=w;
  w.onerror=e=>fail(e.message||'无法启动解析器');
  w.onmessage=({data:m})=>{
   if(ended||ticket!==openTicket)return;
   if(m.error){if(m.preview){ended=true;clearTimeout(deadline);w.terminate();pendingReader=null;done('');openSheet(m.preview,'jpg','仅内嵌预览图 · '+name,false,key);$('sheetTitle').title=m.error;return}if(m.legacy&&key&&typeof tryLegacy==='function'&&typeof Bridge!=='undefined'&&Bridge.legacyNx){ended=true;clearTimeout(deadline);w.terminate();pendingReader=null;tryLegacy(key,m.error);return}return fail(m.error)}
   try{
    show(m,name,next); attachCore(original);$('probeMode').disabled=!next.canBrep;
    next.exporter=w;pendingReader=null; ended=true;clearTimeout(deadline);
    w.onerror=e=>{if(currentDoc===next&&next.exporter===w){w.terminate();next.exporter=null;done(e.message||'转换失败，请重新打开文件')}};
    w.onmessage=({data:d})=>{if(currentDoc!==next||next.exporter!==w)return;if(d.error){done('');info('无法导出',d.error)}else if(d.output)write(d.output,d.format,d.partId)};
    if(ext==='dxf'||(m.directStl&&next.source.bytes>48*1048576)){w.terminate();next.exporter=null}
    done(next.sheet?.skip?'有 '+next.sheet.skip+' 项未展开，点文件名核对':next.mesh.large?'已启用轻量显示 · 全量三角面保留':m.nx?(m.nxInfo?.tip||'仅显示首段旧版 JT 网格 · 请复核单位及完整性'):m.partPreview?'实验性网格预览，可能缺面，请与原图核对':'');
    if(key&&typeof Bridge!=='undefined'&&Bridge.opened)Bridge.opened(key);if(typeof enterDrawing==='function')enterDrawing();if(typeof syncViewer==='function')syncViewer();if(typeof loadDesk==='function')loadDesk(next,key);
    try{studioInit(next.mesh.large?null:art);if(hasArt&&!art)done('低内存模式 · 保留网格，跳过材质副本')}catch{done('材质读取失败，已保留工程网格')}
    if(onReady)try{onReady(next)}catch{done("教程未能启动，仍可手动看图")}
   }catch(e){fail(e.message)}
  };
  if(ext==='jt'||ext==='prt'){
   const wasm=new Uint8Array(window.nxBinLength);let off=0,blocks=0;
   while(off<wasm.length){if(ticket!==openTicket||ended)return;const encoded=Bridge.nxBlock(off===0);if(!encoded||encoded==='!')throw Error('本地解析组件读取失败');const block=atob(encoded);for(let i=0;i<block.length;i++)wasm[off++]=block.charCodeAt(i);
    if(++blocks%10===0){busy('加载离线 NX / JT 引擎 '+Math.floor(100*off/wasm.length)+'%',true);await new Promise(r=>setTimeout(r,0))}
   }
   if(ticket!==openTicket||ended)return;Bridge.nxBlock(false);busy('识别模型和显示网格…',true);w.postMessage({ext,bytes,nxBinary:wasm.buffer},[bytes.buffer,wasm.buffer]);
  }else w.postMessage({ext,bytes},bytes?[bytes.buffer]:[]);
 }catch(e){if(ticket===openTicket)fail(e.message||'无法加载组件')}
}
