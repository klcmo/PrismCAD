// Local-only workspace. Never use a provider name as identity; pair URI record ID with a content digest.
let deskImage=null,deskTimer,spinFrame=0,inkMode=false,inkLines=[],strokeNow=null;
function meshLimit(){let mb=0;try{mb=Bridge.memoryMB()}catch{}return window.prismLite||$('safeMesh').checked||mb&&mb<=192?100000:350000}
function localRead(id){try{return JSON.parse(Bridge.local('state',id)||'null')}catch{return null}}
function writeState(id,digest,s){
 if(!id||!digest||!$('rememberFiles').checked||!$('saveDesk').checked)return;
 try{let data=JSON.stringify({v:1,digest,...s});if(data.length>240000){data=JSON.stringify({v:1,digest,...s,records:[],ink:[]})}Bridge.store('state',id,data)}catch{}
}
function saveDesk(){
 const d=currentDoc;if(!model||!d.localId ||!ruler||!lastW||!lastH)return;
 const base=Math.min(lastW,lastH),cameraState=[yaw,pitch,zoom,panX/base,panY/base];
 writeState(d.localId,d.digest,{cameraState,spots:d.spots||[],style:cad.mode,axis:cad.axis,at:$('cutat').value,sign:cad.sign,
  visible:assembly?.items.map(a=>a.visible),spread:assembly?.amount,layers:drawing2d?.on,
  ucs:work?.custom?{o:work.custom.o.toArray(),axes:work.custom.axes.map(v=>v.toArray()),mode:work.mode}:null,
  records:ruler.records.map(o=>({...o,p:o.p.map(v=>v.toArray()),anchor:o.anchor?.toArray(),rings:o.rings?.map(r=>r.map(v=>v.toArray()))})),raw:ruler.raw,unit:ruler.unit});
}
function restoreDesk(s,d){
 if(!s||s.v!==1||s.digest!==d.digest||!s.cameraState||!$('saveDesk').checked)return false;
 if(typeof validSpot==='function'&&Array.isArray(s.spots))d.spots=s.spots.filter(validSpot).slice(0,8);
 const [a,b,z,x,y]=s.cameraState;if(![a,b,z,x,y].every(Number.isFinite)||z<.1||z>500)return false;
 if(assembly&&s.visible?.length===assembly.items.length&&s.visible.some(Boolean)){
  assembly.items.forEach((p,i)=>p.visible=!!s.visible[i]);if(assembly.items.length>1)spread(Math.max(0,Math.min(1,s.spread||0)));
 }
 if(!flat){
  if(['solid','edges','hide','wire','glass'].includes(s.style)){$('style').value=s.style;setStyle(false)}
  if([0,1,2].includes(s.axis)){$('cutaxis').value=s.axis;$('cutat').value=s.at;cad.sign=s.sign===-1?-1:1;section()}
  if(s.ucs){work.custom={o:new V().fromArray(s.ucs.o),axes:s.ucs.axes.map(v=>new V().fromArray(v))};work.mode=s.ucs.mode;$('userFrame').disabled=false;$('frameMode').value=work.mode}
 }else if(drawing2d&&s.layers?.length===drawing2d.on.length){drawing2d.on.forEach((_,i)=>{drawing2d.on[i]=drawing2d.boxes[i].checked=!!s.layers[i]});filterDrawing(false)}
 if(s.raw>0&&Number.isFinite(s.raw)){ruler.raw=s.raw;ruler.unit=s.unit}
 if(Array.isArray(s.records))ruler.records=s.records.slice(-40).map(o=>({...o,p:o.p.map(p=>new V().fromArray(p)),anchor:o.anchor?new V().fromArray(o.anchor):undefined,rings:o.rings?.map(r=>r.map(p=>new V().fromArray(p)))}));
 yaw=a;pitch=b;zoom=z;panX=x*Math.min(lastW,lastH);panY=y*Math.min(lastW,lastH);draw();return true;
}
function makePreview(id,source,overlay){
 if(!id||!$('thumbs').checked||!$('rememberFiles').checked)return;
 try{const c=document.createElement('canvas');c.width=192;c.height=144;const g=c.getContext('2d');g.fillStyle='#182534';g.fillRect(0,0,192,144);
 const w=source.naturalWidth||source.width,h=source.naturalHeight||source.height,sc=Math.min(192/w,144/h),rect=[(192-w*sc)/2,(144-h*sc)/2,w*sc,h*sc];g.drawImage(source,...rect);if(overlay)g.drawImage(overlay,...rect);Bridge.store('thumb',id,c.toDataURL('image/jpeg',.78))}catch{}
}
function loadDesk(d,key){
 if(!key||!$('rememberFiles').checked)return;
 try{d.localId=Bridge.historyId();if(!d.localId)return;const s=localRead(d.localId);d.restored=restoreDesk(s,d);makePreview(d.localId,renderer.domElement,$('marks'))}catch{}
}
function loadImageDesk(key){
 deskImage=null;if(!key||!$('rememberFiles').checked)return;
 try{const id=Bridge.historyId(),digest=Bridge.fingerprint(key);deskImage={id,digest};const s=localRead(id);if($('saveDesk').checked&&s?.digest===digest&&s.imageRatio>0)pageRule.ratio=s.imageRatio;makePreview(id,img)}catch{}
}
function saveImageDesk(){if(deskImage&&pageRule)writeState(deskImage.id,deskImage.digest,{imageRatio:pageRule.ratio});deskImage=null}
function previewChip(el,id){if(!$('thumbs').checked)return;try{let value=Bridge.local('thumb',id);if(value.startsWith('data:image/jpeg;base64,')){let pic=document.createElement('img');pic.src=value;pic.alt='';el.replaceChildren(pic);el.classList.add('previewChip')}}catch{}}
let inSaved=false;
function library(){
 let items=[];try{items=JSON.parse(Bridge.recents())}catch{}
 if(inSaved)items=savedRows.slice();
 if(typeof fileHeader==='function')fileHeader();
 const q=$('libSearch').value.trim().toLowerCase(),fav=$('onlyStar').checked,root=$('recentRows');root.replaceChildren();$('clearRec').disabled=!items.length;
 items=items.filter(r=>(!fav||r.star)&&r.name.toLowerCase().includes(q));const by=$('libSort').value;
 if(by==='name')items.sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'));if(by==='ext')items.sort((a,b)=>a.name.split('.').pop().localeCompare(b.name.split('.').pop()));
 root.classList.toggle('tiles',$('tiles').checked);
 for(const row of items){
  const line=document.createElement('div'),open=document.createElement('button'),chip=document.createElement('span'),name=document.createElement('span'),star=document.createElement('button'),remove=document.createElement('button');
  chip.className='docType';chip.textContent=row.name.split('.').pop().slice(0,5).toUpperCase();previewChip(chip,row.id);name.textContent=row.name;
  if(inSaved){const details=document.createElement('small');details.textContent=fileSize(row.size)+' · '+new Date(row.time).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});name.append(details)}
  line.className='shelfItem';open.append(chip,name);open.title=row.name;open.onclick=()=>{$('recDlg').close();if(inSaved)Bridge.openSaved(row.id);else Bridge.reopen(row.id)};
  star.textContent=row.star?'★':'☆';star.setAttribute('aria-label',row.star?'取消收藏':'收藏');star.onclick=()=>{if(inSaved){Bridge.starSaved(row.id);row.star=!row.star}else Bridge.favorite(row.id);library()};remove.className='manageOnly';remove.textContent=inSaved?'删除':'移除';remove.onclick=()=>{if(inSaved)return confirmCopy(row);Bridge.forget(row.id);library()};line.append(open,star);
  if(inSaved){const save=document.createElement('button');save.textContent='另存';save.onclick=()=>Bridge.exportSaved(row.id);line.append(save)}
  line.append(remove);root.append(line)
 }
 if(!items.length)root.textContent=q||fav?'没有匹配的图纸':inSaved?'还没有副本，打开一张图纸试试。':'暂无打开记录';if(!$('recDlg').open)$('recDlg').showModal();
}
function chooseTheme(){const q=$('uiTheme').value;document.body.dataset.theme=q;document.body.classList.toggle('paperTheme',q==='light'||q==='system'&&window.matchMedia('(prefers-color-scheme: light)').matches);if(model)draw()}
function materialPreset(){if(!model||flat||cad.mode==='original')return;let m=model.material,k=$('finishPreset').value;
 if(k==='file'){setStyle();return}
 if(cad.mode==='hide'||cad.mode==='wire')return;
 const a={al:[0xd5d9df,.42,.44],iron:[0x777c83,.21,.75],brass:[0xeab354,.43,.36],white:[0xf4f4ef,.01,.73],poly:[0x78afda,.08,.34]}[k];if(!a)return;
 m.vertexColors=false;m.color.setHex(a[0]);m.metalness=a[1];m.roughness=a[2];m.needsUpdate=true;draw();
}
function spin(){if(spinFrame){stopSpin();return}if(!model||flat)return;let last=performance.now();$('spin').textContent='停止旋转';function tick(now){yaw+=Math.min(now-last,80)*.00045;last=now;movingDraw();spinFrame=requestAnimationFrame(tick)}spinFrame=requestAnimationFrame(tick)}
function stopSpin(){if(spinFrame){cancelAnimationFrame(spinFrame);spinFrame=0;$('spin').textContent='自动旋转';draw()}}
function diagnostic(){const d=currentDoc;if(!d.mesh)return '';return ['TenonCAD 1.1.0-beta.3',d.source.ext.toUpperCase()||'示例',d.source.engine,d.mesh.flat?'二维预览':d.canBrep?'实体原件可用':'网格预览','顶点 '+d.mesh.vertices+' / 三角面 '+d.mesh.triangles,'单位 '+(d.assumed?'推断':d.unit),'实体检查 '+(d.topology?(d.topology.valid?'通过':'异常'):'未执行')].join('\n')}
function textFind(dir){
 if(!flat||!drawing2d)return;
 const q=$('findQuery').value.trim().toLowerCase(),s=drawing2d;let matches=[];
 for(const l of s.labels){l.focus=false;l.match=!!q&&s.on[l.id]&&l.str.toLowerCase().includes(q);if(l.match)matches.push(l)}
 if(!matches.length){$('findCount').textContent=q?'未找到':'输入标注';draw();return}
 s.pos=s.q===q?((s.pos||0)+dir+matches.length)%matches.length:0;s.q=q;let item=matches[s.pos];item.focus=true;
 $('findCount').textContent=(s.pos+1)+' / '+matches.length;$('labelsOn').checked=true;let [x,y]=project(item.point),z=Math.max(zoom,Math.min(500,34/Math.max(.001,item.h*Math.min(lastW,lastH))));
 flyTo(yaw,pitch,z,(panX+lastW/2-x)*z/zoom,(panY+lastH/2-y)*z/zoom,220);
}
function openFind(){$('layers').close();$('findBar').hidden=false;$('findQuery').focus()}
function closeFind(){$('findBar').hidden=true;$('findQuery').value='';textFind(0)}
function releaseSnap(x,y){
 if(!flat||!drawing2d)return null;let scale=lastW/(camera.right-camera.left),radius=9/scale,nearby=[],best=null;
 const pt=new V((x-lastW/2-panX)/scale,(lastH/2+panY-y)/scale,0),p=model.geometry.attributes.position.array;
 function add(q,kind){let dist=pt.distanceTo(q);if(dist<radius&&(!best||best.dist>dist))best={p:q,kind,dist}}
 for(const circle of drawing2d.circles){if(!drawing2d.on[circle.id])continue;add(circle.center,'圆心');for(const k of [0,1,2,3])add(circle.center.clone().add(new V(Math.cos(k*Math.PI/2)*circle.radius,Math.sin(k*Math.PI/2)*circle.radius,0)),'象限点')}
 for(let i=0;i<drawing2d.ids.length;i++){
  if(!drawing2d.on[drawing2d.ids[i]]||!ruler.straight?.[i])continue;let j=i*6;
  if(pt.x<Math.min(p[j],p[j+3])-radius||pt.x>Math.max(p[j],p[j+3])+radius||pt.y<Math.min(p[j+1],p[j+4])-radius||pt.y>Math.max(p[j+1],p[j+4])+radius)continue;
  const a=new V().fromArray(p,j),b=new V().fromArray(p,j+3),v=b.clone().sub(a);if(v.lengthSq()<1e-16)continue;
  add(a,'端点');add(b,'端点');add(a.clone().lerp(b,.5),'中点');
  if(ruler.points.length){const t=ruler.points.at(-1).clone().sub(a).dot(v)/v.lengthSq();if(t>=0&&t<=1)add(a.clone().addScaledVector(v,t),'垂足')}
  if(nearby.length<40)nearby.push([a,v]);
 }
 for(let i=0;i<nearby.length;i++)for(let j=0;j<i;j++){const [a,v]=nearby[i],[b,w]=nearby[j],cross=(s,t)=>s.x*t.y-s.y*t.x,d=cross(v,w);if(Math.abs(d)<1e-14)continue;const q=b.clone().sub(a),u=cross(q,w)/d,t=cross(q,v)/d;if(u>=0&&u<=1&&t>=0&&t<=1)add(a.clone().addScaledVector(v,u),'交点')}
 if(best){$('snapInfo').textContent=best.kind;clearTimeout(deskTimer);deskTimer=setTimeout(()=>$('snapInfo').textContent='',1200)}return best;
}
if(['system','light','dark','blue'].includes(settings241.theme))$('uiTheme').value=settings241.theme;
$('uiTheme').onchange=()=>{settings241.theme=$('uiTheme').value;chooseTheme();Bridge.saveSettings(JSON.stringify(settings241),$('rememberFiles').checked)};
window.matchMedia?.('(prefers-color-scheme: light)').addEventListener?.('change',chooseTheme);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopSpin();saveDesk();if(deskImage&&pageRule)writeState(deskImage.id,deskImage.digest,{imageRatio:pageRule.ratio})}});
view.addEventListener('pointerdown',e=>{if(e.target.id!=='spin')stopSpin()},true);
chooseTheme();
function exportMeasures(){
 if(!ruler?.records.length)return done('请先测量尺寸');
 const report=ruler.records.map((o,i)=>{
  const exact=o.face!==undefined||!!o.exact;
  const source=flat?'图纸':exact?'实体':'网格近似';
  return `${i+1}. [${source}] ${recordResult(o).text}`;
 });
 Bridge.report(JSON.stringify([currentDoc.source.ext.toUpperCase()+' · '+currentDoc.source.engine,...report]));
}
