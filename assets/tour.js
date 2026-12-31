// A small, millimetre DXF goes through the same worker as a user's drawing.
function lessonDxf(){
 const data=[0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1021',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES'];
 const line=(x,y,u,v,layer='PLATE')=>data.push(0,'LINE',8,layer,10,x,20,y,30,0,11,u,21,v,31,0);
 const outline=[[5,0],[95,0],[100,5],[100,55],[95,60],[5,60],[0,55],[0,5]];
 outline.forEach(([x,y],i)=>line(x,y,...outline[(i+1)%outline.length]));
 for(const x of [20,80]){
  data.push(0,'CIRCLE',8,'HOLES',10,x,20,30,30,0,40,8);
  line(x-2,30,x+2,30,'CENTRE');line(x,28,x,32,'CENTRE');
 }
 for(const y of [10,50])line(34,y,66,y,'PLATE');
 data.push(0,'ENDSEC',0,'EOF','');return new TextEncoder().encode(data.join('\r\n'));
}
function rememberLesson(){
 settings241.practiceVersion=2;
 try{Bridge.saveSettings(JSON.stringify(settings241),$('rememberFiles').checked)}catch{}
}
function openTour(auto=false){
 if(!homeVisible()||document.querySelector('dialog[open]')||(auto&&settings241.practiceVersion===2))return;
 const box=$('lessonMenu');box.onclose=rememberLesson;
 $('lesson2').onclick=()=>choose(true);$('lesson3').onclick=()=>choose(false);
 $('lessonSkip').onclick=()=>box.close();box.showModal();
 function choose(two){
  box.close();if(!model)return loadLesson(two);
  const confirm=$('tourConfirm');$('tourReplace').onclick=()=>{confirm.close();loadLesson(two)};confirm.showModal();
 }
}
function loadLesson(two){
 return two?openDocument('练习 · 双孔连接板.dxf','dxf',lessonDxf(),0,beginLesson):openDocument('练习 · 七件法兰组件','example',undefined,0,beginLesson);
}
let activeLesson=null;
function beginLesson(doc){
 const two=flat,holes=[...(drawing2d?.circles||[])].sort((a,b)=>a.center.x-b.center.x);
 if(doc!==currentDoc||(two?holes.length!==2||!doc.sheet?.nativeMM:!assembly||assembly.items.length<2))return done('练习加载失败，请返回首页重试');
 const root=$('tour'),screen=$('lessonPad'),spot=$('tourSpot'),coach=$('tourCoach'),next=$('tourNext'),auto=$('tourPause');
 const steps=two?[
 ['pan','移动图纸','一根手指在图上拖动，让连接板跟着手指走。'],
 ['zoom','放大图纸','两指放在图上，向外分开。'],
 ['fit','找回整张图','点底部「复位」。放大后迷失位置也用它。'],
 ['flatMeasure','打开测量','点底部「测量」。'],
 ['smart','选择智能测量','点「智能」，同一工具可以选直线和圆。'],
 ['fold','收起面板','点「收起」，腾出画面，测量仍然开启。'],
 ['line','选一段直线','轻点连接板下方长边的中段，不用分别点两个端点。'],
 ['left','选左孔','点左边圆孔的边线，不是圆心。'],
 ['right','再选右孔','点右孔的边线，读取两个圆心之间的距离。']
 ]:[
 ['rotate','转动组件','单指在模型上左右拖动，看看法兰的侧面。'],
 ['zoom','放大模型','双指向外分开，把模型放大。'],
 ['move','平移模型','两根手指一起向同一方向拖动。'],
 ['fit','恢复初始视角','点底部「复位」，让整个组件回到画面中央。'],
 ['select','选中零件','轻点任意实体表面，选中的零件会变橙色。'],
 ['clear','取消选择','再点一次橙色零件，或点模型外的空白处。'],
 ['again','选择要单独看的零件','点一个零件，接下来只看它。'],
 ['partsBtn','打开装配工具','点底部「装配」，查看所选零件的操作。'],
 ['isolate','只看所选零件','点「隔离」，暂时隐藏其他零件。'],
 ['allParts','恢复整个组件','点「全部还原」，让所有零件重新显示。']
 ];
 const gestures=['pan','rotate','zoom','move'],picks=['line','left','right','select','clear','again'];
 let index=0,playing=false,timer=0,settle=0,anchor=null,frame=0,feedback='',savedPan=$('panOnly').checked,partPoint=null;
 const key=()=>steps[index]?.[0]||'end';
 const target=k=>k==='smart'?document.querySelector('#quickModes [data-mode="smart"]'):$(k);
 const local=(x,y)=>{const b=view.getBoundingClientRect();return [x-b.left,y-b.top]};
 function guidePoint(k){
  if(k==='line')return project(new V(50,0,0).sub(ruler.mid).divideScalar(ruler.r));
  if(k==='left'||k==='right'){const h=holes[k==='left'?0:1];return project(h.center.clone().add(new V(0,-h.radius,0)))}
  if(k==='clear'&&partPoint&&partAt(...partPoint)===assembly.selected)return partPoint;
  if(k==='clear')return [lastW*.08,lastH*.54];
  // Hit-test the visible mesh rather than pointing at a fixed empty hole.
  for(const a of [[.72,.5],[.28,.5],[.5,.62],[.5,.36],[.63,.6],[.36,.4]]){
   const p=[lastW*a[0],lastH*a[1]];if(partAt(...p)>=0)return p;
  }
  return project(assembly.items[2].box.getCenter(new V()).add(new V(.25,0,0)));
 }
 function locate(){
  const k=key();spot.hidden=k==='end';if(spot.hidden)return;
  const b=view.getBoundingClientRect();let x,y;
  if(gestures.includes(k)){x=b.left+lastW*.5;y=b.top+lastH*.55}
  else if(picks.includes(k)){[x,y]=guidePoint(k);x+=b.left;y+=b.top}
  else{const t=target(k),r=t.getBoundingClientRect();x=r.left+r.width/2;y=r.top+r.height/2}
  spot.style.left=x+'px';spot.style.top=y+'px';spot.dataset.action=k;
  const r=coach.getBoundingClientRect();coach.classList.toggle('low',y<r.height+16&&x<r.right&&x>r.left);
 }
 function schedule(){clearTimeout(timer);if(playing&&!document.hidden&&key()!=='end')timer=setTimeout(demo,3000)}
 function present(){
  const k=key(),end=k==='end';anchor=null;
  if(end)playing=false;
  $('tourCount').textContent=(two?'2D 图纸':'3D 模型')+(end?' · 完成':`  ${index+1} / ${steps.length}`);
  $('tourTitle').textContent=end?(two?'已量出直径与孔距':'已完成选件和隔离'):steps[index][1];
  $('tourBody').textContent=(feedback?feedback+' · ':'')+(end?'留下自由练习，或换一课。':steps[index][2]);
  next.textContent=end?'自由练习':'演示这步';auto.textContent=end?(two?'学 3D':'学 2D'):(playing?'暂停':'自动演示');
  $('tourSkip').textContent=end?'回首页':'退出';
  if(!end&&!gestures.includes(k)&&!picks.includes(k))target(k).scrollIntoView?.({block:'nearest'});
  locate();clearTimeout(settle);settle=setTimeout(()=>{if(activeLesson===endLesson)locate()},230);schedule();
 }
 function pass(msg=''){feedback=msg;index++;present()}
 function miss(text){$('tourBody').textContent=text;playing=false;auto.textContent='自动演示';clearTimeout(timer)}
 function pick(k,x,y){
  if(two){
   if(k==='line'){
    const [cx,cy]=guidePoint(k);if(Math.abs(y-cy)>17||Math.abs(x-cx)>lastW*.39)return miss('点最下方的长直线，靠近亮圈即可。');
    x=cx;y=cy;
   }else{
    const h=holes[k==='left'?0:1],[cx,cy]=project(h.center),r=h.radius*lastW/(camera.right-camera.left),d=Math.hypot(x-cx,y-cy);
    if(!d||Math.abs(d-r)>Math.min(r*.72,17))return miss('点亮圈所在的圆周，避开圆心。');
    x=cx+(x-cx)*r/d;y=cy+(y-cy)*r/d;
   }
   const n=ruler.records.length;rulerPick(x,y);const rec=ruler.records.at(-1);
   if(ruler.records.length===n||rec.mode!==({line:'line',left:'cadCircle',right:'centers'})[k])return miss('未选中，点「演示这步」看一下。');
   pass(recordResult(rec).text);
  }else{
   const id=partAt(x,y);
   if(k==='clear'){
    if(id>=0&&id!==assembly.selected)return miss('这是另一件。点橙色零件或空白处取消。');
    choosePart(x,y);return pass('已取消选择');
   }
   if(id<0)return miss('这里是空白处。试试点法兰的实心表面。');
   choosePart(x,y);partPoint=[x,y];pass('选中 '+assembly.items[id].name);
  }
 }
 function control(k){
  const button=target(k);if(!button||button.disabled)return miss('请先完成上一步，或退出后重新进入。');
  button.click();
  if(k==='fit')reset();
  if(k==='smart'&&ruler.mode!=='smart')return miss('请再点一次「智能」。');
  if(k==='allParts')panel('');
  pass(k==='isolate'?'只剩所选零件':'');
 }
 function demo(){
  if(activeLesson!==endLesson)return;
  const k=key();if(k==='end')return endLesson('stay');
  if(picks.includes(k))return pick(k,...guidePoint(k));
  if(!gestures.includes(k))return control(k);
  const a=k==='rotate'?0.85:0,z=k==='zoom'?1.45:zoom,dx=k==='pan'||k==='move'?lastW*.13:0;
  flyTo(yaw+a,pitch,z,panX+dx,panY,550);pass();
 }
 function touch(e){
  const k=key();if(!gestures.includes(k))return;
  if(e.type==='touchstart'){
   if(playing){playing=false;clearTimeout(timer);auto.textContent='自动演示'}
   anchor={n:e.touches.length,x:panX,y:panY,z:zoom,a:yaw,b:pitch};surface.ontouchstart(e);return;
  }
  if(e.type==='touchmove'){if(anchor)surface.ontouchmove(e);return}
  surface.ontouchend(e);if(e.touches.length||!anchor)return;
  const s=anchor;anchor=null;if(e.type==='touchcancel')return;
  if(e.cancelable)e.preventDefault();
  const delta=Math.hypot(panX-s.x,panY-s.y);
  const ok=k==='zoom'?s.n===2&&zoom>s.z*1.06:k==='rotate'?s.n===1&&Math.hypot(yaw-s.a,pitch-s.b)>.12:k==='pan'?s.n===1&&delta>12:s.n===2&&delta>12&&Math.abs(zoom/s.z-1)<.24;
  if(ok)pass();else miss(steps[index][2]+' 也可以点「演示这步」。');
 }
 screen.onclick=e=>{
  const k=key();if(k==='end'||gestures.includes(k))return;
  if(picks.includes(k))return pick(k,...local(e.clientX,e.clientY));
  const r=target(k).getBoundingClientRect();if(e.clientX<r.left-6||e.clientX>r.right+6||e.clientY<r.top-6||e.clientY>r.bottom+6)return miss('请点亮圈标出的按钮。');control(k);
 };
 function resize(){window.cancelAnimationFrame?.(frame);frame=window.requestAnimationFrame(()=>{if(activeLesson===endLesson){draw();locate()}})}
 function hidden(){if(document.hidden&&playing){playing=false;present()}}
 function endLesson(action='home'){
  if(activeLesson!==endLesson)return;
  activeLesson=null;clearTimeout(timer);clearTimeout(settle);window.cancelAnimationFrame?.(frame);
  window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',hidden);
  for(const type of events)screen.removeEventListener(type,touch);
  screen.onclick=next.onclick=auto.onclick=$('tourSkip').onclick=null;root.hidden=true;last=null;stopFlight();
  if(currentDoc!==doc)return;
  $('panOnly').checked=savedPan;
  if(action==='stay'){if(two){resetRuler();draw();done('点直线或圆周试试，轻点浮条可展开测量')}else done('轻点零件选中，长按打开快捷操作');return}
  if(cad.tool)panel('');resetRuler();if(!two)visibility('reset');reset();goStart();
  if(action==='switch')loadLesson(!two);
 }
 const events=['touchstart','touchmove','touchend','touchcancel'];
 for(const type of events)screen.addEventListener(type,touch,{passive:type!=='touchend'});
 next.onclick=demo;auto.onclick=()=>{if(key()==='end')return endLesson('switch');playing=!playing;present();if(playing)demo()};
 $('tourSkip').onclick=()=>endLesson();window.addEventListener('resize',resize);document.addEventListener('visibilitychange',hidden);
 activeLesson=endLesson;$('panOnly').checked=false;root.hidden=false;present();
}
