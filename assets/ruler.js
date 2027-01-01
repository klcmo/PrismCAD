// All anchors are kept in the normalized model coordinate system, not screen pixels.
let ruler,holdPick=null,holdTimer,delayedTap=null;
function rulerInit(m,mid,r){if(typeof frameInit==='function')frameInit();delayedTap=null;ruler={mid,r,straight:m.straight,raw:r,unit:cad.unit,records:[],points:[],undo:[],redo:[],mode:'dist',exact:null};$('method').value='dist';$('flatRound').hidden=$('flatArea').hidden=!flat;$('zLock').disabled=flat;$('calibrate').hidden=!flat;$('probeMode').disabled=true;$('flatMeasure').hidden=!flat;$('lock').value='free';$('snap').checked=flat;cad.snap=flat;$('autoRoundMode').hidden=flat;updateMode();hideLens()}
function snapshot(){return {smart:ruler.smart,reference:ruler.reference,records:ruler.records.slice(),points:ruler.points.slice(),mode:ruler.mode,raw:ruler.raw,unit:ruler.unit,lock:$('lock').value}}
function keep(){ruler.undo.push(snapshot());if(ruler.undo.length>80)ruler.undo.shift();ruler.redo=[]}
function recall(from,to){if(!from.length)return;if(pickedPatch){clearPatch();draw()}to.push(snapshot());let s=from.pop();Object.assign(ruler,s);$('method').value=s.mode;$('lock').value=s.lock;updateMode();overlay()}
function syncQuickModes(mode){
 const bar=$('quickModes');
 if(!bar?.querySelectorAll)return;
 for(const button of bar.querySelectorAll('button')){
  const key=button.dataset.mode;
  button.hidden=key.startsWith('cad')?!flat:key==='autoRound'&&flat;
  button.classList.toggle('active',key===mode);
  button.setAttribute('aria-pressed',String(key===mode));
 }
}
if($('quickModes'))$('quickModes').onclick=e=>{
 const mode=e.target.dataset.mode,select=$('method');
 if(!mode||mode===select.value||e.target.hidden)return;
 const option=Array.from(select.options).find(o=>o.value===mode);
 if(!option||option.disabled||option.hidden)return;
 select.value=mode;select.onchange();
};
function updateMode(){syncQuickModes(ruler.mode);if(typeof fieldHint==='function'){const hint=fieldHint(currentDoc,ruler);if($('fieldHint').textContent!==hint)$('fieldHint').textContent=hint}let mode=ruler.mode;const partial=!!(ruler.smart||ruler.reference||ruler.points.length);
 $('smartRow').hidden=!partial||!['smart','cadCircle','autoRound'].includes(mode);
 $('markActions').hidden=!ruler.records.length&&!ruler.undo.length&&!ruler.redo.length&&!partial;
 $('redoM').hidden=!ruler.redo.length;
 $('erase').hidden=!ruler.records.length;
 $('otherMode').textContent=['smart','dist','angle','autoRound','cadCircle','cadArea'].includes(mode)?'更多测量 ›':($('method').selectedOptions?.[0]?.textContent||'更多测量')+' ›';
 $('finishArea').hidden=mode!=='cadArea';$('finishArea').disabled=ruler.points.length<3;$('lock').hidden=mode!=='dist';$('snapBox').hidden=['cadCircle','autoRound','line','face','rim','planes','bore','axes','wall'].includes(mode);$('undoM').disabled=!ruler.undo.length;$('redoM').disabled=!ruler.redo.length;$('calibrate').disabled=!ruler.records.some(a=>a.len>0);$('flatMeasure').classList.toggle('active',flat&&cad.tool==='measure')}
function resetRuler(){if(!ruler)return;ruler.smart=null;ruler.reference=null;clearPatch();ruler.points=[];ruler.records=[];ruler.undo=[];ruler.redo=[];updateMode()}
function pushMark(o){o.takenBy=ruler.mode;if(ruler.records.length>=40)ruler.records.shift();ruler.records.push(o);ruler.points=[];overlay()}
function message(s){hint(s)}
function restrictSegment(a,b){if(cad.axis<0)return true;let da=cad.plane.distanceToPoint(a),db=cad.plane.distanceToPoint(b);if(da<0&&db<0)return false;if(da<0||db<0)return false;return true}
function visibleSpot(p,px){if(flat)return true;let [x,y]=project(p),h=cast(x,y);return !h||h.distance+px*2>=p.distanceTo(ray.ray.origin)}
function nearest(x,y,whole,allowShort=false){let px=(camera.right-camera.left)/lastW,limit=whole?11:5;pointer.set(2*x/lastW-1,1-2*y/lastH);ray.setFromCamera(pointer,camera);let R=ray.ray.clone(),A=new V(),B=new V(),q=new V(),opts=[];
 function consider(a,b,len){if(a.equals(b)||!restrictSegment(a,b))return;let dist=Math.sqrt(Math.max(0,R.distanceSqToSegment(a,b,null,q)))/px;if(!isFinite(dist)||dist>limit)return;
 let d=a.clone().sub(b),projected=d.cross(R.direction).length()/px;if(whole&&!allowShort&&projected<1.8)return;let p=q.clone();if(!whole){let da=R.distanceSqToPoint(a),db=R.distanceSqToPoint(b);if(Math.min(da,db)<(px*2.25)**2)p=(da<=db?a:b).clone()}
 opts.push({a:a.clone(),b:b.clone(),p,len,dist,depth:p.distanceTo(R.origin)});if(opts.length>96){opts.sort(sort);opts.length=16}}
 function sort(a,b){return Math.abs(a.dist-b.dist)<.001?a.depth-b.depth:a.dist-b.dist}
 if(whole&&ruler.exact){let p=ruler.exact;for(let i=0;i<p.length;i+=7)consider(A.fromArray(p,i).sub(ruler.mid).divideScalar(ruler.r),B.fromArray(p,i+3).sub(ruler.mid).divideScalar(ruler.r),p[i+6])}
 else for(let obj of flat?[model]:whole?[cad.edges]:[cad.edges,cad.section]){if(!obj)continue;let g=obj.geometry,j=g.index?.array,p=g.attributes.position.array,n=Math.min(g.drawRange.count,j?.length??p.length/3);for(let i=0;i<n;i+=2){let ia=j?j[i]:i,ib=j?j[i+1]:i+1;if(flat&&whole&&ruler.straight&&!ruler.straight[ia/2])continue;consider(A.fromArray(p,3*ia),B.fromArray(p,3*ib))}}
 opts.sort(sort);for(let o of opts.slice(0,10))if(visibleSpot(o.p,px))return o;return null}
function readyExact(){if(cad.axis>=0||assembly?.amount||assembly?.items.some(p=>!p.visible)){hint('请先关闭剖切、还原全部零件');return false}return true}
function straight(x,y){if(cad.large&&!currentDoc.canBrep)return hint('轻量模式没有锐边缓存，请使用两点距离');if(!flat&&currentDoc.canBrep){if(!readyExact())return;if(!ruler.exact){delayedTap=[x,y];task('lines');return}}
 let o=nearest(x,y,true);if(!o)return hint('未选中直线，请放大后点直线中段');keep();pushMark({p:[o.a,o.b],mode:'line',len:o.a.distanceTo(o.b),exact:o.len})}
function faceProbe(x,y){if(!currentDoc.canBrep||!readyExact())return;const hit=cast(x,y);ruler.hit=hit?{index:hit.faceIndex,point:hit.point.clone()}:null;pointer.set(2*x/lastW-1,1-2*y/lastH);ray.setFromCamera(pointer,camera);let origin=ray.ray.origin.clone().multiplyScalar(ruler.r).add(ruler.mid),direction=ray.ray.direction.clone().multiplyScalar(12*ruler.r);task('inspect',{method:ruler.mode==='autoRound'?'smart':ruler.mode,ray:{origin,direction}})}
function onProbe(d){if(d.lines){ruler.exact=d.lines;let a=delayedTap;delayedTap=null;if(a)straight(...a);return}return acceptProbe(d.probe)}
function acceptProbe(f){
 if(f.miss)return hint(ruler.mode==='autoRound'?'请点孔边有材料的一侧':'未点中实体，请点可见表面');
 const mode=ruler.mode,u=cad.unit,point=currentDoc.toView(new V().fromArray(f.point));
 const name=({plane:'平面',cylinder:'圆柱面',sphere:'球面',torus:'环面',cone:'圆锥面',bspline:'样条面'})[f.type]||f.type;
 if(ruler.hit&&point.distanceTo(ruler.hit.point)<.006)currentDoc.bindFace(ruler.hit.index,f.face);
 showPatch(f.patch);if(mode==='smart'||mode==='autoRound')return smartProbe(f,point,name);
 function record(text,p){keep();ruler.reference=null;pushMark({mode,text,p,face:f.face})}
 if(mode==='rim'){
  if(!f.rim||f.rim.offset>16*(camera.right-camera.left)*ruler.r/lastW)return hint('请靠近完整圆边，在实体一侧取点');
  const q=f.rim;return record('圆心 · Ø '+num(2*q.radius)+u,[currentDoc.toView(new V().fromArray(q.center)),currentDoc.toView(new V().fromArray(q.point))]);
 }
 if(mode==='wall'){
  if(!f.wall)return hint('需单一有效实体的平面或圆柱面，避开边界');
  return record('法向局部厚度 '+num(f.wall.dist)+u,[point,currentDoc.toView(new V().fromArray(f.wall.end))]);
 }
 if(mode==='bore'){
  if(!f.center)return hint('请点击内孔壁或外圆柱面');
  const center=currentDoc.toView(new V().fromArray(f.center));
  return record((f.inner?'内圆柱':'外圆柱')+' Ø '+num(f.radius*2)+u+' · R '+num(f.radius)+u,[center,point]);
 }
 if(mode==='planes'||mode==='axes'){
  const plane=mode==='planes';
  if(plane?f.type!=='plane'||!f.normal:!f.axis)return hint(plane?'请点平面':'请点圆柱面');
  const n=new V().fromArray(plane?f.normal:f.axis).normalize(),q=new V().fromArray(plane?f.base:f.center);
  if(!ruler.reference){keep();ruler.reference={n,q,face:f.face};ruler.points=[plane?point:currentDoc.toView(q)];overlay();return}
  const first=ruler.reference;
  if(first.face===f.face)return hint('已选中此面，请换另一个面');
  if(first.n.clone().cross(n).length()>1e-6)return hint('两者不平行，保留第一次选择');
  const delta=q.sub(first.q),along=first.n.clone().multiplyScalar(delta.dot(first.n)),offset=plane?along:delta.sub(along);
  const a=ruler.points[0],b=a.clone().addScaledVector(offset,1/ruler.r);
  return record((plane?'平行面间距 ':'平行轴距 ')+num(offset.length())+u,[a,b]);
 }
 record(name+' #'+(f.face+1)+' · '+(f.radius?'Ø '+num(f.radius*2)+u+' · ':f.major?'R '+num(f.major)+' / '+num(f.minor)+u+' · ':'')+num(f.area)+u+'²',[point]);
}
function rulerPick(x,y){let mode=ruler.mode;
 if(flat&&mode==='cadCircle'){if(!pickCadRound(x,y))hint('未找到完整圆，请放大点圆周，或选三点测圆');return}
 if(mode==='smart'||mode==='autoRound')return smartPick(x,y);if(mode==='line')return straight(x,y);if(['face','rim','planes','axes','bore','wall'].includes(mode))return faceProbe(x,y);
 let snap=$('snap').checked?((typeof releaseSnap==='function'&&releaseSnap(x,y))||nearest(x,y,false)):null,pt=snap?.p;if(!pt){if(flat){let co=new V(2*x/lastW-1,1-2*y/lastH,0).unproject(camera);co.z=0;pt=co}else pt=cast(x,y)?.point}if(!pt)return hint('未选中表面，放大后重试');let P=ruler.points;if(flat&&mode==='cadArea'){
  if(P.length>=3&&pt.distanceTo(P[0])*lastW/(camera.right-camera.left)<7)return finishCadArea();
  if(P.length>=160)return hint('已达 160 点，请完成或撤销');
  if(P.length&&pt.distanceTo(P[P.length-1])<1e-8)return hint('请勿重复选点');keep();P.push(pt.clone());overlay();return;
 }if(P.length&&P[P.length-1].distanceTo(pt)<1e-8)return hint('两点重合，请重新选点');if(mode==='centers')return centerPick(pt);
 keep();P.push(pt.clone());if(P.length===(mode==='dist'?2:3)){let lock=$('lock').value;if(mode==='dist'&&lock!=='free'){let i='xyz'.indexOf(lock),axis=!flat&&typeof activeFrame==='function'?activeFrame().axes[i]:new V().setComponent(i,1),delta=P[1].clone().sub(P[0]).dot(axis);P[1]=P[0].clone().addScaledVector(axis,delta)}pushMark({mode,p:P,len:mode==='dist'?P[0].distanceTo(P[1]):0,lock,ucs:!flat&&typeof work!=='undefined'&&work.mode==='user'})}else overlay()}
function centerPick(pt){
 const p=ruler.points, next=p.length+1;
 let fit;
 if(next%3===0){
  fit=solve('circle',[...p.slice(-2),pt],1,'');
  if(!fit.center)return hint('请换一个位置重选第三点');
 }
 keep();p.push(pt.clone());
 if(next!==6)return overlay();
 const first=solve('circle',p.slice(0,3),1,'');
 pushMark({mode:'centers',p:[first.center,fit.center],rings:[first.ring,fit.ring],len:first.center.distanceTo(fit.center)})
}
function recordResult(o){
 if(o.mode==='edgeGap')return {text:'平行线距 ≈ '+num(o.len*ruler.raw)+ruler.unit};
 if(o.mode==='edgeAngle')return {text:(flat?'夹角':'方向夹角')+' ≈ '+num(o.degrees)+'°'};
 if(o.mode==='meshDia')return {text:'拟合 Ø ≈ '+num(o.radius*2*ruler.raw)+ruler.unit};
 if(o.mode==='cadArea')return {text:'面积 ≈ '+num(o.area*ruler.raw*ruler.raw)+ruler.unit+'² · 周长 '+num(o.perimeter*ruler.raw)+ruler.unit,center:o.anchor};
 if(o.mode==='cadCircle')return {text:'Ø '+num(o.radius*2*ruler.raw)+ruler.unit+' · R '+num(o.radius*ruler.raw)+ruler.unit};if(o.mode==='centers')return {text:'中心距 ≈ '+num(o.len*ruler.raw)+ruler.unit};if(o.text)return {text:o.text};if(o.mode==='line')return {text:(o.exact?'实体直线 ':flat?'直线 ':'网格边 ≈ ')+num(o.exact??o.len*ruler.raw)+ruler.unit};let out=solve(o.mode,o.p,ruler.raw,ruler.unit);if(o.mode==='dist'&&o.lock!=='free')out.text=(o.ucs?'UCS ':'')+o.lock.toUpperCase()+' 向 '+out.text;return out}
function rulerOverlay(ctx){if(!ruler||cad.tool!=='measure')return;updateMode();let m=ruler.mode,P=ruler.points,last=ruler.records.at(-1),tip={autoRound:'点完整圆边；再点另一个量孔距',cadArea:'沿边界取点，点完成闭合',cadCircle:'轻点完整圆周，再选另一圆测中心距',smart:flat?'点线量长度，点圆量直径':currentDoc.canBrep?'点直线、圆边或面 · 连选同类自动配对':'点边或圆口，也可点两点量距离',rim:'轻点完整圆边旁的实体表面',planes:P.length?'选第二个平行面':'选第一个平面',axes:P.length?'选另一个平行圆柱面':'选第一个圆柱面',bore:'点圆柱侧壁 · 标出点所在截面的轴心',wall:'点平面或圆柱面 · 沿局部法向向内',centers:(P.length<3?'第一圆':'第二圆')+' · 取圆周第 '+(P.length%3+1)+' 点',dist:'依次取两点 · 长按精调',line:'轻点直线中段，自动取两端',face:'点击 STEP / BREP 实体曲面',angle:'依次点 A、顶点 B、C',circle:'在同一圆周上分散取三点'}[m];const display=!P.length&&last&&(last.takenBy?last.takenBy===m:last.mode===m||m==='smart'||m==='cadCircle'&&last.mode==='centers');
 $('copyMeasure').hidden=!display;
 hint(P.length?(m==='smart'?'已取第一点，请点终点':`已选 ${P.length} 点 · `+tip):display?recordResult(last).text:tip);
 const help=$('measureNext');if(help){const k=ruler.smart?.kind;
 const text=m!=='smart'&&m!=='autoRound'&&m!=='cadCircle'?'':k==='edge'?'再点一条边，量间距或夹角':k==='meshRim'?'再点同平面的圆边量孔距':k==='cadCircle'||k==='rim'?'再点另一圆边量中心距':k==='plane'?'再点一个面，量间距或夹角':k==='cylinder'?'再点平行圆柱面量轴距':'';
 if(help.textContent!==text)help.textContent=text;help.hidden=!text}
 if(!ruler.records.length&&!P.length)return;ctx.save();ctx.font='bold 12px sans-serif';ctx.lineWidth=2;ctx.shadowColor='#07111c';ctx.shadowBlur=3;let boxes=[];
 function stroke(list){ctx.beginPath();list.forEach((p,i)=>{let a=project(p);if(i)ctx.lineTo(...a);else ctx.moveTo(...a)});ctx.stroke()}
 function render(o,active,partial){let pts=o.p,out=partial?null:recordResult(o);ctx.fillStyle=ctx.strokeStyle=active?'#ffc85a':'#8cecd7';if(o.rings)o.rings.forEach(stroke);
 if(!partial&&o.mode==='cadArea'){stroke([...pts,pts[0]]);ctx.save();ctx.globalAlpha=.13;ctx.fill();ctx.restore()}
 else if(partial&&m==='centers'&&pts.length>=3){const first=solve('circle',pts.slice(0,3),1,'');stroke(first.ring);stroke(pts.slice(3));pts=[first.center,...pts.slice(3)]}
 else if(out?.ring){stroke(out.ring);stroke([pts[0],out.center])}else stroke(pts);for(let p of pts){let [x,y]=project(p);ctx.beginPath();ctx.arc(x,y,active?4:3,0,Math.PI*2);ctx.fill()}
 if(!out)return;let [x,y]=project(out.center||pts[0].clone().lerp(pts[pts.length-1],.5));if(x<0||x>lastW||y<0||y>lastH)return;let w=Math.min(lastW-12,ctx.measureText(out.text).width+14);x=Math.max(6,Math.min(lastW-w-6,x-w/2));y=Math.max(4,y-36);for(let k=0;k<10&&boxes.some(b=>Math.abs(y-b.y)<24&&x<b.x+b.w&&x+w>b.x);k++)y=y<30?y+75:y-25;boxes.push({x,y,w});ctx.fillStyle='#0d1928ee';ctx.fillRect(x,y,w,23);ctx.fillStyle=active?'#ffdc96':'#a6f3e6';ctx.fillText(out.text,x+7,y+16,w-14)}
 for(let o of ruler.records)render(o,o===last&&!P.length,false);if(P.length)render({p:P},true,true);ctx.restore()}
$('method').onchange=()=>{ruler.smart=null;if(pickedPatch){clearPatch();draw()}ruler.reference=null;ruler.mode=$('method').value;ruler.points=[];updateMode();overlay()};$('lock').onchange=()=>{ruler.points=[];overlay()};$('erase').onclick=()=>{keep();ruler.smart=null;ruler.reference=null;if(pickedPatch){clearPatch();draw()}ruler.records=[];ruler.points=[];overlay()};$('undoM').onclick=()=>recall(ruler.undo,ruler.redo);$('redoM').onclick=()=>recall(ruler.redo,ruler.undo);$('flatMeasure').onclick=()=>{panel('measure');updateMode()};
$('copyMeasure').onclick=()=>{
 const rec=ruler?.records.at(-1);if(!rec||ruler.points.length)return;
 Bridge.copyReport(recordResult(rec).text);done('已复制测量结果');
};
$('calibrate').onclick=()=>{$('known').value='';$('calDialog').showModal()};$('applyCal').onclick=()=>{let len=[...ruler.records].reverse().find(o=>o.len>0)?.len,mm=Number($('known').value);if(!(mm>0&&isFinite(mm)&&len))return;keep();ruler.raw=mm/len;ruler.unit=' mm';$('calDialog').close();overlay();hint('已用最近一条长度校准 · 仅本次图纸')};
function hideLens(){clearTimeout(holdTimer);holdPick=null;$('loupe').hidden=true}
function loupe(x,y){let lens=$('loupe'),c=lens.getContext('2d'),s=flat&&drawing2d?.styles?$('marks'):renderer.domElement,k=s.width/lastW;lens.hidden=false;lens.style.left=Math.max(4,Math.min(lastW-108,x-52))+'px';lens.style.top=(y<128?y+22:y-128)+'px';c.fillStyle='#11202d';c.fillRect(0,0,210,210);c.drawImage(s,(x-17)*k,(y-17)*k,34*k,34*k,0,0,210,210);c.strokeStyle='#ffc75a';c.lineWidth=2;c.beginPath();c.moveTo(80,105);c.lineTo(130,105);c.moveTo(105,80);c.lineTo(105,130);c.stroke()}
function pointerAt(e){let r=view.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
let pressTime=0;
function browseTap(x,y,time){
 if(!model||cad.tool==='measure'||cad.tool==='parts'){quickTap=null;return}
 const prev=quickTap;quickTap={x,y,time};
 if(!prev||time-prev.time>320||Math.hypot(x-prev.x,y-prev.y)>26)return;
 quickTap=null;
 const scale=Math.min(lastW,lastH);if(!scale)return;
 if(typeof quickZoom==='function'&&quickZoom(x,y))return;
 if(detailView){
  const v=detailView;detailView=null;
  flyTo(v.yaw,v.pitch,v.zoom,v.x*scale,v.y*scale,250);
 }else{
  const factor=Math.min(2.5,500/zoom);
  detailView={yaw,pitch,zoom,x:panX/scale,y:panY/scale};
  flyTo(yaw,pitch,zoom*factor,(panX+lastW/2-x)*factor,(panY+lastH/2-y)*factor,260);
 }
}
let immersive=false,delayedClick;
if(typeof document.addEventListener==='function')document.addEventListener('pointerdown',e=>{if(e.target!==surface){clearTimeout(delayedClick);quickTap=null}},true);
function fileInfo(){showDocumentInfo()}
function saveShot(){if(!model)return;const before=fmt.value;try{fmt.value='shot';$('save').onclick()}finally{fmt.value=before}}
function compactView(on){
 if(on&&cad.tool==='measure')return done('请先退出测量');
 if(on&&cad.tool)panel('');
 immersive=on;document.body.classList.toggle('compact',on);quickTap=null;draw();
}
function viewerBack(){
 if($('updateDlg')?.open){foldUpdate();return true}
 if(typeof activeLesson==='function'){activeLesson();return true}
 clearTimeout(delayedClick);quickTap=null;
 const top=document.activeElement?.closest?.('dialog[open]')||Array.from(document.querySelectorAll('dialog[open]')).pop();
 if(!$('wait').hidden&&$('stopLoad').hidden===false){$('stopLoad').onclick();return true}
 if(top){if(top.id==='paper'&&typeof pageRule!=='undefined'&&pageRule?.active){togglePaper();return true}top.close();return true}
 if(typeof homeVisible==='function'&&homeVisible())return !$('wait').hidden;
 if(typeof closeFind==='function'&&!$('findBar').hidden){closeFind();return true}if(immersive){compactView(false);return true}
 if(cad.tool==='coords'&&work.stage!=='idle'){frameAction('idle');return true}
 if(cad.tool==='coords'){panel('look');return true}if(cad.tool){panel('');return true}
 if(assembly?.selected>=0){selectPart(-1);return true}
 if(typeof goStart==='function'){goStart();return true}
 return false;
}
function partAt(x,y){
 if(!assembly||flat||cad.mode==='original')return -1;
 const hit=cast(x,y);if(!hit)return -1;
 const i=hit.faceIndex*3;return assembly.items.findIndex(p=>p.visible&&i>=p.start&&i<p.start+p.count);
}
function shortcuts(x,y){
 const id=partAt(x,y);if(id<0)return;
 tapStart=null;quickTap=null;selectPart(id);
 $('quickName').textContent=assembly.items[id].name;
 $('qGhost').hidden=$('qHide').hidden=$('qSolo').hidden=$('qAll').hidden=assembly.items.length<2;
 $('quickDlg').showModal();
}
function singleBrowse(x,y){
 if(immersive){compactView(false);return}
 if(cad.tool)return;
 const id=partAt(x,y);
 if(id>=0){selectPart(assembly.selected===id?-1:id);return}
 if(assembly?.selected>=0){selectPart(-1);return}
 if(!$('tapClean').checked)return;
 if(flat&&nearest(x,y,false))return;
 if(!flat&&cad.mode==='original'&&cast(x,y))return;
 compactView(true);
}
function handleBrowse(x,y,t){
 browseTap(x,y,t);const pending=quickTap,object=model;
 if(pending)delayedClick=setTimeout(()=>{
  if(quickTap!==pending||model!==object)return;
  quickTap=null;singleBrowse(x,y);
 },330);
}
surface.addEventListener('pointerdown',e=>{clearTimeout(delayedClick);pressTime=e.timeStamp;if(!e.isPrimary||cad.tool==='parts'||cad.tool==='measure')quickTap=null;hideLens();tapStart=e.isPrimary?[e.pointerId,e.clientX,e.clientY]:null;if(tapStart&&cad.tool==='measure')holdTimer=setTimeout(()=>{if(tapStart){holdPick=e.pointerId;loupe(...pointerAt(e))}},320);else if(tapStart&&!immersive&&assembly&&(!cad.tool||cad.tool==='parts'))holdTimer=setTimeout(()=>{if(tapStart)shortcuts(...pointerAt(e))},490)});
surface.addEventListener('pointermove',e=>{if(holdPick===e.pointerId){loupe(...pointerAt(e));return}if(tapStart&&Math.hypot(e.clientX-tapStart[1],e.clientY-tapStart[2])>6){tapStart=null;hideLens()}});
surface.addEventListener('pointerup',e=>{if(tapStart&&tapStart[0]===e.pointerId){if(cad.tool==='coords')framePick(...pointerAt(e));else if(cad.tool==='parts')choosePart(...pointerAt(e));else if(cad.tool==='measure')rulerPick(...pointerAt(e));else if(model&&e.timeStamp-pressTime<280&&Math.hypot(e.clientX-tapStart[1],e.clientY-tapStart[2])<=6)handleBrowse(...pointerAt(e),e.timeStamp)}tapStart=null;hideLens()});surface.addEventListener('pointercancel',()=>{quickTap=null;tapStart=null;hideLens()});
// Native circles survive rotation, reflection and uniform INSERT scaling.
function pickCadRound(x,y,lineDistance=Infinity){
 const sc=lastW/(camera.right-camera.left);let hit=null,dist=12;
 for(const q of drawing2d?.circles||[]){if(!drawing2d.on[q.id])continue;let [a,b]=project(q.center),err=Math.abs(Math.hypot(x-a,y-b)-q.radius*sc);if(err<dist&&err<=lineDistance+0.35){dist=err;hit=q}}
 if(!hit)return false;
 const c=hit.center,rad=hit.radius,ring=Array.from({length:97},(_,k)=>c.clone().add(new V(rad*Math.cos(k*Math.PI/48),rad*Math.sin(k*Math.PI/48),0)));
 const prev=ruler.smart;if(prev?.kind==='cadCircle'&&prev.center.distanceTo(c)<1e-8&&Math.abs(prev.radius-rad)<1e-8){hint('已选这个圆，请点另一个圆');return true}keep();
 if(prev?.kind==='cadCircle'&&drawing2d.on[prev.id]&&prev.center.distanceTo(c)>1e-8){
  ruler.smart=null;pushMark({mode:'centers',len:prev.center.distanceTo(c),p:[prev.center,c],rings:[prev.ring,ring]});
 }else{
  const [a,b]=project(c),ang=Math.atan2(b-y,x-a);ruler.smart={kind:'cadCircle',id:hit.id,center:c,radius:rad,ring};
  pushMark({mode:'cadCircle',radius:rad,p:[c,c.clone().add(new V(rad*Math.cos(ang),rad*Math.sin(ang),0))],rings:[ring]});
 }
 return true;
}
function finishCadArea(){
 const pts=ruler.points;if(!flat||ruler.mode!=='cadArea'||pts.length<3)return;
 const origin=pts[0];let measure;
 try{measure=paperCompute('area',pts.map(v=>[(v.x-origin.x)*ruler.r,(v.y-origin.y)*ruler.r]))}catch(e){return hint(e.message)}
 const perimeter=pts.reduce((s,v,i)=>s+v.distanceTo(pts[(i+1)%pts.length]),0),anchor=pts.reduce((a,v)=>a.add(v),new V()).divideScalar(pts.length);
 keep();pushMark({mode:'cadArea',area:measure.value/ruler.r/ruler.r,perimeter,anchor,p:pts.slice()});
}
$('finishArea').onclick=finishCadArea;
