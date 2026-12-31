// History entries and labels are displayed as text, never as provider-supplied markup.
function logRow(root,label,detail,open,remove){
 const row=document.createElement('div'),go=document.createElement('button'),time=document.createElement('small'),del=document.createElement('button');
 row.className='logItem';go.textContent=label;time.textContent=detail;go.append(time);del.textContent='移除';go.onclick=open;del.onclick=remove;row.append(go,del);root.append(row);
}
function recentFiles(){if(typeof showFiles==='function')return showFiles(false);if(typeof library==='function')return library();
 const list=$('recentRows');list.replaceChildren();let rows=[];
 try{rows=JSON.parse(Bridge.recents())}catch{}
 for(const r of rows)logRow(list,r.name,new Date(r.time).toLocaleString('zh-CN')+(r.keep?'':' · 临时授权'),()=>{$('recDlg').close();Bridge.reopen(r.id)},()=>{Bridge.forget(r.id);recentFiles()});
 if(!rows.length)list.textContent='还没有打开过文件。示例不会加入历史。';
 $('clearRec').disabled=!rows.length;if(!$('recDlg').open)$('recDlg').showModal();
}
function listMarks(){
 const root=$('markRows');root.replaceChildren();const records=ruler?.records||[];
 if(!records.length)root.textContent='当前图纸暂无标注';
 [...records].reverse().forEach((o,n)=>{
  const i=records.length-n-1;
  logRow(root,recordResult(o).text,'第 '+(i+1)+' 组 · 点击定位',()=>{
   $('marksDlg').close();if(cad.tool!=='measure')panel('measure');
   const box=new T.Box3().setFromPoints(o.p),center=box.getCenter(new V()),[x,y]=project(center),diam=box.getSize(new V()).length();
   const z=diam>1e-6?Math.min(500,1.35/diam):Math.max(zoom,2);
   detailView=null;$('fold').onclick();flyTo(yaw,pitch,z,(panX+lastW/2-x)*z/zoom,(panY+lastH/2-y)*z/zoom);hint(recordResult(o).text);
  },()=>{keep();records.splice(i,1);ruler.smart=null;clearPatch();draw();listMarks()});
 });if(!$('marksDlg').open)$('marksDlg').showModal();
}
function resetDrawer(){$('panel').classList.remove('peek');$('panel').style.transform=''}
(function(){const head=$('dragHead'),panel=$('panel');let start=null;
 head.onpointerdown=e=>{if(!e.isPrimary||e.target.closest('button'))return;start=e.clientY;head.setPointerCapture(e.pointerId)};
 head.onpointermove=e=>{if(start===null)return;let d=Math.max(-10,Math.min(94,e.clientY-start));panel.style.transform='translate(-50%,'+d+'px)'};
 head.onpointerup=e=>{if(start===null)return;let d=e.clientY-start;start=null;panel.style.transform='';if(d>78||(d>28&&panel.classList.contains('peek'))){resetDrawer();$('fold').onclick()}else if(d>26)panel.classList.add('peek');else if(d< -16)resetDrawer();else if(Math.abs(d)<6)panel.classList.toggle('peek')};
 head.onpointercancel=()=>{start=null;panel.style.transform=''};
})();
function quickZoom(x,y){
 if(!flat&&cad.mode!=='original'){
  const id=partAt(x,y);
  if(id<0){fitSmooth();return true}
  if(!cad.tool&&assembly?.items.length>1){selectPart(id);$('focusPart').onclick();return true}
 }
 return false;
}
function manualDistance(){$('method').value='dist';$('method').onchange()}
$('smartClear').onclick=()=>{ruler.smart=null;ruler.points=[];ruler.reference=null;clearPatch();draw();hint('已重置选择，原有标注保留')};
// All lengths remain in view coordinates until display, including after calibration.
function smartEdge(edge,face){
 const {a,b}=edge,prior=ruler.smart,u=b.clone().sub(a),length=u.length();
 if(length<1e-9)return hint('边太短，请放大后重选');
 u.divideScalar(length);
 if(prior?.kind==='edge'){
  const v=prior.b.clone().sub(prior.a).normalize(),cross=u.clone().cross(v).length();
  const rings=[[prior.a,prior.b],[a,b]];
  if(cross<1e-5){
   const s=prior.a.clone().sub(a).dot(u),t=prior.b.clone().sub(a).dot(u);
   const lo=Math.max(0,Math.min(s,t)),hi=Math.min(length,Math.max(s,t));
   if(lo<=hi+1e-8){
    const p=a.clone().addScaledVector(u,(lo+hi)/2),q=prior.a.clone().addScaledVector(v,p.clone().sub(prior.a).dot(v));
    const len=p.distanceTo(q);
    if(len<1e-7)return hint('两条线重合，请点另一条边');
    keep();ruler.smart=null;pushMark({mode:'edgeGap',p:[q,p],len,rings,face});return;
   }
  }else{
   // Smaller angle of the two directions; do not assume the finite segments meet.
   const degrees=Math.atan2(cross,Math.abs(u.dot(v)))*180/Math.PI;
   keep();ruler.smart=null;pushMark({mode:'edgeAngle',p:[prior.a.clone().lerp(prior.b,.5),a.clone().lerp(b,.5)],degrees,rings,face});return;
  }
 }
 keep();ruler.smart={kind:'edge',a,b};pushMark({mode:'line',p:[a,b],len:length,face,exact:edge.exact});
}
// A closed, isolated chain of sharp edges can describe a tessellated rim.
// Reject branches, open or irregular contours and nearly edge-on views.
function meshRim(edge){
 if(flat||cad.large||cad.axis>=0||!cad.edges||currentDoc.canBrep)return null;
 const g=cad.edges.geometry,attr=g.attributes.position,idx=g.index?.array,count=idx?idx.length:attr.count;
 if(!count||count>80000)return null;
 const key=p=>[p.x,p.y,p.z].map(n=>Math.round(n*500000)).join(',');
 if(ruler.rimGraph?.attr!==attr||ruler.rimGraph.version!==attr.version){
  const adj=new Map(),a=new V(),b=new V();
  function add(k,p,next){let n=adj.get(k);if(!n){n={p:p.clone(),to:[]};adj.set(k,n)}n.to.push(next)}
  for(let i=0;i<count;i+=2){
   a.fromBufferAttribute(attr,idx?idx[i]:i);b.fromBufferAttribute(attr,idx?idx[i+1]:i+1);
   const ka=key(a),kb=key(b);if(ka===kb)continue;add(ka,a,kb);add(kb,b,ka);
  }
  ruler.rimGraph={attr,version:attr.version,adj};
 }
 const {adj}=ruler.rimGraph,first=key(edge.a),points=[];let prev=null,k=first;
 do{const n=adj.get(k);if(!n||n.to.length!==2||points.length>=1024)return null;
  points.push(n.p);const next=n.to[0]===prev?n.to[1]:n.to[0];prev=k;k=next;
 }while(k!==first);
 const n=points.length;if(n<16)return null;
 const a=points[0],b=points[Math.floor(n/3)],c=points[Math.floor(2*n/3)];
 const fit=solve('circle',[a,b,c],1,'');if(!fit.center)return null;
 const center=fit.center,radius=center.distanceTo(a),normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
 if(radius<1e-5||radius*lastW/(camera.right-camera.left)<5||Math.abs(normal.dot(camera.getWorldDirection(new V())))<.12)return null;
 let sum=0,dir=0;
 for(let i=0;i<n;i++){
  const p=points[i].clone().sub(center),q=points[(i+1)%n].clone().sub(center);
  if(Math.abs(p.length()-radius)>radius*.002||Math.abs(p.dot(normal))>radius*.001)return null;
  const angle=Math.atan2(p.clone().cross(q).dot(normal),p.dot(q));
  if(Math.abs(angle)>.41||angle===0||(dir&&angle*dir<0))return null;
  sum+=angle;dir=angle;
 }
 if(Math.abs(Math.abs(sum)-2*Math.PI)>.001)return null;
 return {kind:'meshRim',center,radius,normal,ring:fit.ring};
}
function meshRound(hit,point){
 const prior=ruler.smart;
 if(prior?.kind==='meshRim'){
  if(prior.center.distanceTo(hit.center)<1e-7)return hint('已选这个圆，请点另一个圆边');
  const d=hit.center.clone().sub(prior.center);
  if(Math.abs(prior.normal.dot(hit.normal))>.99999&&Math.abs(d.dot(prior.normal))<Math.min(hit.radius,prior.radius)*.002){
   keep();ruler.smart=null;pushMark({mode:'centers',len:d.length(),p:[prior.center,hit.center],rings:[prior.ring,hit.ring]});return;
  }
 }
 keep();ruler.smart=hit;pushMark({mode:'meshDia',radius:hit.radius,p:[hit.center,point],rings:[hit.ring]});
}
function smartPick(x,y){
 const first=!ruler.points.length;
 if(currentDoc.canBrep&&cad.axis<0&&!assembly?.amount&&assembly?.items.every(p=>p.visible))return faceProbe(x,y);
 const edge=first&&!cad.large?nearest(x,y,true,true):null;
 if(flat&&first&&pickCadRound(x,y,edge?.dist))return;
 if(edge&&edge.dist<=9){
  if(!flat){const ring=meshRim(edge);if(ring)return meshRound(ring,edge.a)}
  if(ruler.mode!=='autoRound'&&edge.a.distanceTo(edge.b)*lastW/(camera.right-camera.left)>=1.8)return smartEdge(edge);
 }
 if(ruler.mode==='autoRound')return hint('未识别完整圆边，可用「更多测量 → 三点定圆」');
 const assisted=$('snap').checked?(flat&&typeof releaseSnap==='function'?releaseSnap(x,y):nearest(x,y,false)):null;
 let point;if(assisted)point=assisted.p;else if(flat){point=new V(2*x/lastW-1,1-2*y/lastH,0).unproject(camera);point.z=0}else point=cast(x,y)?.point;
 if(!point)return hint('未选到模型，点可见表面');const a=ruler.points[0];if(a&&a.distanceTo(point)<1e-8)return hint('请选择另一个点');
 keep();ruler.smart=null;
 if(!a){ruler.points=[point];overlay();return}
 pushMark({mode:'dist',p:[a,point],len:a.distanceTo(point),lock:'free'});
}
function smartProbe(f,point,name){
 const tol=7*(camera.right-camera.left)*ruler.r/lastW,u=cad.unit,toV=q=>currentDoc.toView(new V().fromArray(q));
 const prior=ruler.smart;
 function emit(text,p,next=null){keep();ruler.smart=next;pushMark({mode:'smart',p,text,face:f.face})}
 if(f.rim&&f.rim.offset<=tol&&f.rim.offset<=(f.line?.offset??Infinity)){
  const c=toV(f.rim.center);if(prior?.kind==='rim'&&prior.q.distanceTo(c)<=1e-7&&Math.abs(prior.radius-f.rim.radius)<1e-7)return hint('已选这个圆，请点另一圆边');if(prior?.kind==='rim'&&prior.q.distanceTo(c)>1e-7)return emit('圆心距 '+num(prior.q.distanceTo(c)*ruler.r)+u,[prior.q,c]);
  return emit('圆边 Ø '+num(2*f.rim.radius)+u+' · R '+num(f.rim.radius)+u,[c,toV(f.rim.point)],{kind:'rim',q:c,radius:f.rim.radius});
 }
 if(ruler.mode==='autoRound'&&f.type!=='cylinder')return hint('请靠近圆边，或点孔的内壁');
 if(ruler.mode!=='autoRound'&&f.line&&f.line.offset<=tol)return smartEdge({a:toV(f.line.a),b:toV(f.line.b),exact:f.line.length},f.face);
 const plane=f.type==='plane'&&f.normal,cylinder=f.type==='cylinder'&&f.axis;
 if(plane||cylinder){
  const kind=plane?'plane':'cylinder',n=new V().fromArray(plane?f.normal:f.axis).normalize(),q=plane?point:toV(f.center);
  if(prior?.kind===kind&&prior.face!==f.face){
   const cos=Math.min(1,Math.abs(prior.n.dot(n)));
   if(cos>1-1e-10){const v=q.clone().sub(prior.q),along=prior.n.clone().multiplyScalar(v.dot(prior.n)),delta=plane?along:v.sub(along);return emit((plane?'平行面距 ':'平行轴距 ')+num(delta.length()*ruler.r)+u,[prior.q,prior.q.clone().add(delta)])}
   if(plane)return emit('平面夹角 '+num(Math.acos(cos)*180/Math.PI)+'°',[prior.q,q]);
  }
  const next={kind,n,q,face:f.face};return plane?emit('平面面积 '+num(f.area)+u+'²',[point],next):emit('圆柱 Ø '+num(f.radius*2)+u+' · R '+num(f.radius)+u,[q,point],next);
 }
 emit(name+' · 面积 '+num(f.area)+u+'²',[point]);
}
const prefIds=['thumbs','saveDesk','safeMesh','reduceMotion','tapClean','showCount','rememberFiles','autoMeasure','grid','axisGuide','worldAxes','pivotLock','capFill','frameSnap','panOnly'];
let settings241={};try{settings241=JSON.parse(Bridge.settings())||{}}catch{}
function applyPrefs(){
 for(const id of prefIds)if(typeof settings241[id]==='boolean')$(id).checked=settings241[id];
 if(['lite','auto','high'].includes(settings241.quality))$('quality').value=settings241.quality;
 const tools=['lookBtn','measureBtn','sliceBtn','partsBtn'];if(tools.includes(settings241.firstTool))$('firstTool').value=settings241.firstTool;
 $('sliceBtn').hidden=$('firstTool').value!=='sliceBtn'&&cad.axis<0;
 for(const id of tools)$(id).style.order=id===$('firstTool').value?'1':'2';
 document.body.classList.toggle('still',$('reduceMotion').checked);document.body.classList.toggle('noCount',!$('showCount').checked);
}
function syncViewer(){
 applyPrefs();if(!ruler)return;
 for(const id of ['planesMode','boreMode','axesMode','wallMode','rimMode','probeMode'])$(id).hidden=!currentDoc.canBrep;
 $('method').value=$('autoMeasure').checked?'smart':'dist';$('method').onchange();draw();
}
for(const id of [...prefIds,'firstTool','quality'])$(id).addEventListener('change',()=>{
 settings241[id]=['firstTool','quality'].includes(id)?$(id).value:$(id).checked;
 applyPrefs();try{Bridge.saveSettings(JSON.stringify(settings241),$('rememberFiles').checked)}catch{}
});
applyPrefs();
