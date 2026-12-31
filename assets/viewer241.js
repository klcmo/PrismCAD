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
function smartPick(x,y){
 if(flat&&!ruler.points.length&&pickCadRound(x,y))return;
 if(flat)ruler.smart=null;
 if(currentDoc.canBrep&&cad.axis<0&&!assembly?.amount&&assembly?.items.every(p=>p.visible))return faceProbe(x,y);
 const assisted=flat&&$('snap').checked&&typeof releaseSnap==='function'?releaseSnap(x,y):null;
 const edge=!assisted&&!ruler.points.length&&!cad.large?nearest(x,y,true):null;
 if(edge&&edge.dist<=6){keep();pushMark({mode:'line',p:[edge.a,edge.b],len:edge.a.distanceTo(edge.b)});hint(recordResult(ruler.records.at(-1)).text);return}
 let point;if(assisted)point=assisted.p;else if(flat){point=new V(2*x/lastW-1,1-2*y/lastH,0).unproject(camera);point.z=0}else point=cast(x,y)?.point;
 if(!point)return hint('请点可见表面');const a=ruler.points[0];if(a&&a.distanceTo(point)<1e-8)return hint('请选择另一个点');keep();
 if(!a){ruler.points=[point];overlay();hint('已取第一点，轻点第二点');return}
 pushMark({mode:'dist',p:[a,point],len:a.distanceTo(point),lock:'free'});hint(recordResult(ruler.records.at(-1)).text);
}
function smartProbe(f,point,name){
 const tol=7*(camera.right-camera.left)*ruler.r/lastW,u=cad.unit,toV=q=>currentDoc.toView(new V().fromArray(q));
 const prior=ruler.smart;
 function emit(text,p,next=null){keep();ruler.smart=next;pushMark({mode:'smart',p,text,face:f.face})}
 if(f.rim&&f.rim.offset<=tol&&f.rim.offset<=(f.line?.offset??Infinity)){
  const c=toV(f.rim.center);if(prior?.kind==='rim'&&prior.q.distanceTo(c)>1e-7)return emit('圆心距 '+num(prior.q.distanceTo(c)*ruler.r)+u,[prior.q,c]);
  return emit('圆边 Ø '+num(2*f.rim.radius)+u+' · R '+num(f.rim.radius)+u,[c,toV(f.rim.point)],{kind:'rim',q:c});
 }
 if(f.line&&f.line.offset<=tol)return emit('直线 '+num(f.line.length)+u,[toV(f.line.a),toV(f.line.b)]);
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
