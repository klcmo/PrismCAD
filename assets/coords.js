// All coordinates below are in the imported engineering mesh frame before centering.
let work;
const basis=()=>[new V(1,0,0),new V(0,1,0),new V(0,0,1)];
function frameInit(){
 work={world:{o:new V(),axes:basis()},custom:null,mode:'world',stage:'idle',p:[],sample:null};
 $('frameMode').value='world';$('userFrame').disabled=true;$('frameTip').textContent='';
 $('frameLayer').innerHTML='';$('coords').hidden=true;
 for(const k of ['XY','YZ','XZ'])$('plane'+k).checked=false;
}
function activeFrame(){return work.mode==='user'?work.custom:work.world}
function toMesh(p){return currentDoc.toView(p)}
function fromMesh(p){return currentDoc.toSource(p)}
function localPoint(p,f=activeFrame()){const d=p.clone().sub(f.o);return f.axes.map(a=>d.dot(a))}
function frameFromThree(o,x,p){
 const i=x.clone().sub(o),j=p.clone().sub(o),eps=ruler.r*1e-7;
 if(i.length()<eps||j.length()<eps)return null;
 i.normalize();const k=i.clone().cross(j.normalize());if(k.length()<.001)return null;
 k.normalize();return {o:o.clone(),axes:[i,k.clone().cross(i),k]};
}
function frameText(t){$('frameTip').textContent=t;if(cad.tool==='coords'&&!$('unfold').hidden)compactLabel()}
function coordinateText(p){return (work.mode==='world'?'WCS':'UCS')+'  '+localPoint(p).map((x,i)=>'XYZ'[i]+' '+(Math.abs(x)<1e-8?'0':+x.toPrecision(8))).join('   ')+cad.unit}
function frameAction(stage){
 work.stage=stage;work.p=[];work.sample=null;quickTap=null;
 $('readXYZ').classList.toggle('active',stage==='read');$('setUcs').classList.toggle('active',stage==='set');
 $('readXYZ').textContent=stage==='read'?'结束读点':'点坐标';$('setUcs').textContent=stage==='set'?'取消建系':'三点建系';
 frameText(stage==='read'?'轻点模型表面读取坐标 · 网格近似':stage==='set'?'1/3 选新原点 O':'当前原点 · '+(work.mode==='world'?'世界坐标 (0, 0, 0)':'自定义坐标 (0, 0, 0)'));
 overlay();
}
function framePick(x,y){
 if(work.stage==='idle')return;
 const snap=$('frameSnap').checked?nearest(x,y,false):null ;
 if(snap)return acceptFramePoint(fromMesh(snap.p));
 const hit=cast(x,y);if(!hit)return frameText('未点中表面，请重试');
 acceptFramePoint(fromMesh(hit.point));
}
function acceptFramePoint(p){
 if(work.stage==='read'){work.sample=p;frameText(coordinateText(p));overlay();return}
 if(work.stage!=='set')return;
 const P=work.p;
 if(!P.length){P.push(p);frameText('2/3 选 X 正方向上的一点')}
 else if(P.length===1){if(P[0].distanceTo(p)<ruler.r*1e-7)return frameText('与原点重合，请重选 X 方向');P.push(p);frameText('3/3 选 XY 平面上靠近 Y 正侧的一点')}
 else{
  const next=frameFromThree(P[0],P[1],p);if(!next)return frameText('三点过近或共线，请重选第三点');
  work.custom=next;work.mode='user';$('userFrame').disabled=false;$('frameMode').value='user';$('worldAxes').checked=true;
  frameAction('idle');frameText('UCS 已建立 · 读点和轴向测量使用新坐标系');return;
 }
 overlay();
}
function aimOrigin(){
 const [x,y]=project(toMesh(activeFrame().o));
 detailView=null;$('worldAxes').checked=true;
 flyTo(yaw,pitch,zoom,panX+lastW/2-x,panY+lastH/2-y,260);
}
// A single closed contour: no shaft or separate outline underneath the pointed tip.
function axisArrow(ox,oy,x,y,color){
 const dx=x-ox,dy=y-oy,d=Math.hypot(dx,dy);
 if(d<4)return '';
 const u=dx/d,v=dy/d,h=Math.min(11,d*.55),wing=h*.43,shaft=Math.min(1.1,wing*.48);
 const pt=(back,side)=>[x-u*back-v*side,y-v*back+u*side].join(',');
 const points=[pt(d,-shaft),pt(h,-shaft),pt(h,-wing),pt(0,0),pt(h,wing),pt(h,shaft),pt(d,shaft)];
 return '<path d="M'+points.join(' L')+' Z" fill="'+color+'" stroke="#0c1a29" stroke-width="0.85" stroke-linejoin="round" paint-order="stroke fill"/>';
}
function plotFrame(){
 const svg=$('frameLayer');
 if(!work||flat||!model||!ruler||assembly?.amount||cad.mode==='original'){svg.innerHTML='';return}
 const f=activeFrame(),len=ruler.r*(Number($('axisLen').value)||45)/100;
 const axis=f.axes.map(d=>d.clone().multiplyScalar(len));
 const proj=p=>project(toMesh(p)),o=proj(f.o),colors=['#ff716c','#63ed9b','#68b4ff'];
 const mark=(p,t,c)=>`<text x="${p[0]}" y="${p[1]}" text-anchor="middle" font-size="13" font-weight="700" fill="${c}" stroke="#091321" stroke-width="3" paint-order="stroke">${t}</text>`;
 let planes='',lines='',labels='';
 for(const [i,j,k,id] of [[0,1,2,'XY'],[1,2,0,'YZ'],[0,2,1,'XZ']])if($('plane'+id).checked){
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>proj(f.o.clone().addScaledVector(axis[i],u*.83).addScaledVector(axis[j],v*.83)));
  planes+=`<polygon points="${corners.join(' ')}" fill="${colors[k]}" fill-opacity=".11" stroke="${colors[k]}" stroke-opacity=".75" stroke-dasharray="5 3"/>`;
 }
 if($('worldAxes').checked){
  const [ox,oy]=o;
  if(ox>=0&&oy>=0&&ox<=lastW&&oy<=lastH)labels+=mark([ox+21,oy-12],work.mode==='user'?'UCS':'WCS','#c9e8f9');
  const spots=[];
  for(let i=0;i<3;i++){
   const [x,y]=proj(f.o.clone().add(axis[i])),dx=x-ox,dy=y-oy,d=Math.hypot(dx,dy),c=colors[i];
   if(d<4){labels+=mark([ox+19,oy+18],'XYZ'[i]+(axis[i].dot(camera.position)>0?'⊙':'⊗'),c);continue}
   const u=dx/d,v=dy/d;
   lines+=axisArrow(ox,oy,x,y,c);
   let X=x+u*12,Y=y+v*12+4;
   for(const p of spots)if(Math.hypot(p[0]-X,p[1]-Y)<17){X-=v*18;Y+=u*18}
   spots.push([X,Y]);labels+=mark([X,Y],'XYZ'[i],c);
  }
  lines+=`<rect x="${ox-4}" y="${oy-4}" width="8" height="8" fill="#142331" stroke="#fff" stroke-width="1.6"/>`;
  labels+=mark([ox-12,oy+16],'O','#fff');
 }
 if(cad.tool==='coords')for(const [i,p] of (work.sample?[work.sample]:work.p).entries()){
  const [x,y]=proj(p);lines+=`<circle cx="${x}" cy="${y}" r="5" stroke="#142331" stroke-width="2" fill="#ffce6b"/>`;
  labels+=mark([x,y-10],work.sample?'P':i?'X':'O','#ffce6b');
 }
 svg.innerHTML=planes+lines+labels;
}
$('coordsBtn').onclick=()=>{panel('coords');frameAction('idle')};
$('framePrev').onclick=()=>panel('look');
$('frameMode').onchange=()=>{work.mode=$('frameMode').value;frameAction('idle')};
$('readXYZ').onclick=()=>frameAction(work.stage==='read'?'idle':'read');
$('setUcs').onclick=()=>frameAction(work.stage==='set'?'idle':'set');
$('findZero').onclick=aimOrigin;
for(const id of ['worldAxes','planeXY','planeYZ','planeXZ','axisLen'])$(id).oninput=()=>overlay();

if(window.ResizeObserver){
 const lift=()=>{
  const panel=$('panel');const offset=panel.hidden?70:panel.getBoundingClientRect().height+76;
  view.style.setProperty('--triadBottom',Math.min(offset,Math.max(10,lastH-90))+'px');
 };
 const observer=new ResizeObserver(lift);observer.observe($('panel'));observer.observe(view);
}
