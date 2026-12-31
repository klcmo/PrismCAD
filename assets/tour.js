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
 settings241.liveLesson=1;
 try{Bridge.saveSettings(JSON.stringify(settings241),$('rememberFiles').checked)}catch{}
}
function openTour(auto=false){
 if(!homeVisible()||document.querySelector('dialog[open]')||(auto&&settings241.liveLesson))return;
 const start=()=>openDocument('练习 · 双孔连接板.dxf','dxf',lessonDxf(),0,beginLesson);
 if(!model)return start();
 // Never silently replace the active drawing or its unsaved measurements.
 const box=$('tourConfirm');$('tourReplace').onclick=()=>{box.close();start()};box.showModal();
}
function beginLesson(doc){
 const holes=[...(drawing2d?.circles||[])].sort((a,b)=>a.center.x-b.center.x);
 if(doc!==currentDoc||holes.length!==2||!flat||!doc.sheet?.nativeMM)return done('练习图未能识别，请返回首页重试');
 const dlg=$('tour'),spot=$('tourSpot'),next=$('tourNext'),pause=$('tourPause');
 let stage=0,tick=0,paused=$('reduceMotion').checked||!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,practice=false;
 const labels=[['双指放大，单指平移','观察左孔。双指向外分开，可以放大局部。'],['回到全图','点底部「复位」，让整张图重新居中。'],['打开测量','点底栏「测量」，展开常用测量工具。'],['选择圆径','点「圆径」，再点圆周。注意不要点圆心。'],['点左孔的圆周','圆周亮起后，图上会显示直径和半径。'],['再点右孔的圆周','连续选择两个孔，就能量出圆心之间的距离。'],['轮到你了','']];
 function point(i){const h=holes[i];return project(h.center.clone().add(new V(0,-h.radius,0)))}
 function locate(){
  if(!dlg.open)return;
  let x,y;const target=[null,$('fit'),$('flatMeasure'),document.querySelector('#quickModes [data-mode="cadCircle"]')][stage];
  spot.hidden=stage===6;
  if(spot.hidden)return;
  if(target){const r=target.getBoundingClientRect();x=r.left+r.width/2;y=r.top+r.height/2}
  else{const r=view.getBoundingClientRect();[x,y]=point(stage===5?1:0);x+=r.left;y+=r.top}
  spot.style.left=x+'px';spot.style.top=y+'px';
 }
 function zoomLeft(){
  const [x,y]=project(holes[0].center),z=2.15;
  flyTo(yaw,pitch,z,(panX+lastW/2-x)*z/zoom,(panY+lastH/2-y)*z/zoom,680);
 }
 function schedule(){
  clearTimeout(tick);pause.textContent=paused?'继续':'暂停';
  if(!paused&&!document.hidden&&stage<6)tick=setTimeout(advance,stage===3?3500:3100);
 }
 function present(){
  $('tourCount').textContent=stage<6?`实图演示  ${stage+1} / 6`:'演示完成';
  $('tourTitle').textContent=labels[stage][0];$('tourBody').textContent=labels[stage][1];
  next.textContent=stage===6?'自己试试':'下一步';pause.hidden=stage===6;
  $('tourSkip').textContent=stage===6?'回首页':'跳过';
  spot.setAttribute('aria-label',labels[stage][0]);locate();schedule();
 }
 function advance(){
  if(!dlg.open||doc!==currentDoc)return;
  if(stage===6){practice=true;dlg.close();return}
  if(stage===0)zoomLeft();
  if(stage===1)$('fit').onclick();
  if(stage===2)$('flatMeasure').onclick();
  if(stage===3){$('method').value='cadCircle';$('method').onchange();$('fold').onclick();reset()}
  if(stage===4||stage===5){
   const n=ruler.records.length;rulerPick(...point(stage-4));
   if(ruler.records.length!==n+1){paused=true;schedule();$('tourBody').textContent='未捕捉到圆周，点下一步重新选取。';return}
   const result=recordResult(ruler.records.at(-1)).text;
   if(stage===4)labels[5][1]=`左孔 ${result}。再点右孔边缘量孔距。`;
   else labels[6][1]=`${result}。点「自己试试」清除演示标注，在这张图上重新量一次。`;
  }
  stage++;present();
 }
 function resize(){if(dlg.open){draw();locate()}}
 function visibility(){if(document.hidden){paused=true;schedule()}}
 next.onclick=spot.onclick=advance;pause.onclick=()=>{paused=!paused;schedule()};$('tourSkip').onclick=()=>dlg.close();
 dlg.onclose=()=>{
  clearTimeout(tick);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',visibility);
  spot.onclick=next.onclick=pause.onclick=dlg.onclose=null;
  if(doc!==currentDoc)return;
  stopFlight();resetRuler();reset();
  if(practice){draw();done('试着先点左孔边缘，再点右孔边缘')}
  else{if(cad.tool)panel('');goStart()}
 };
 window.addEventListener('resize',resize);document.addEventListener('visibilitychange',visibility);
 dlg.showModal();rememberLesson();present();
}
