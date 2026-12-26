// Store anchors in intrinsic image coordinates, independent of display zoom and pan.
let pageRule,paperTap;
const paperKinds={dist:'距离',x:'水平',y:'垂直',pair:'中心距',angle:'角度',circle:'圆径',area:'面积'};
function resetPaperRule(){
 stopPaperLens();paperTap=null;pageRule={active:false,mode:'dist',points:[],marks:[],ratio:0,undo:[],redo:[]};
 $('imageMode').value='dist';$('imageTape').classList.remove('active');$('imageTape').textContent='测量';$('imageMarks').replaceChildren();$('paperTools').hidden=true;
}
function pageScale(){return mag*Math.min(sheet.clientWidth/img.naturalWidth,sheet.clientHeight/img.naturalHeight)}
function paperScreen([x,y]){const s=pageScale();return [x*s+sheet.clientWidth/2+sx,y*s+sheet.clientHeight/2+sy]}
function paperPoint(x,y){let s=pageScale();return [(x-sx-sheet.clientWidth/2)/s,(y-sy-sheet.clientHeight/2)/s]}
function paperDist(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}
function paperCross(a,b,c){return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])}
function paperIntersect(a,b,c,d){
 for(let k=0;k<2;k++)if(Math.max(a[k],b[k])<Math.min(c[k],d[k])||Math.min(a[k],b[k])>Math.max(c[k],d[k]))return false;
 return paperCross(a,b,c)*paperCross(a,b,d)<=0&&paperCross(c,d,a)*paperCross(c,d,b)<=0;
}
function paperCompute(mode,p){
 const [a,b,c]=p,mark={mode,p};
 if(mode==='pair'){
  const rings=[paperCompute('circle',p.slice(0,3)),paperCompute('circle',p.slice(3,6))];mark.rings=rings;mark.value=paperDist(rings[0].center,rings[1].center);
 }else if(mode==='angle'){
  if(paperDist(a,b)<1e-6||paperDist(b,c)<1e-6)throw Error('角度的两条边必须有长度');
  mark.value=Math.atan2(Math.abs(paperCross(b,a,c)),(a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1]))*180/Math.PI;
 }else if(mode==='circle'){
  const x=b[0]-a[0],y=b[1]-a[1],u=c[0]-a[0],v=c[1]-a[1],r=x*x+y*y,t=u*u+v*v,D=2*(x*v-y*u);
  if(Math.abs(D)<=1e-4*Math.sqrt(r*t)||paperDist(b,c)<1e-6)throw Error('三点过近或共线，请重选第三点');
  mark.center=[a[0]+(r*v-t*y)/D,a[1]+(x*t-u*r)/D];mark.value=2*paperDist(mark.center,a);
 }else if(mode==='area'){
  let sum=0;const n=p.length;if(n<3)throw Error('至少选三个顶点');
  for(let i=0;i<n;i++){const A=p[i],B=p[(i+1)%n];sum+=A[0]*B[1]-A[1]*B[0];for(let j=i+2;j<n;j++)if(!(i===0&&j===n-1)&&paperIntersect(A,B,p[j],p[(j+1)%n]))throw Error('轮廓相交，请撤销后重选')}
  mark.value=Math.abs(sum)/2;if(mark.value<1e-8)throw Error('轮廓没有有效面积');
 }else{
  mark.value=mode==='x'?Math.abs(b[0]-a[0]):mode==='y'?Math.abs(b[1]-a[1]):paperDist(a,b);
  if(mark.value<1e-6)throw Error('两点投影重合，请重新选点');
 }
 return mark;
}
function paperText(m){
 const s=pageRule.ratio||1,u=pageRule.ratio?' mm':' px',v=m.value*s;
 if(m.mode==='angle')return num(m.value)+'°';
 if(m.mode==='area')return '面积 ≈ '+num(v*s)+u+'²';
 if(m.mode==='circle')return 'Ø '+num(v)+u+' · R '+num(v/2)+u;
 return paperKinds[m.mode]+' ≈ '+num(v)+u;
}
function pageSnapshot(){const {mode,points,marks,ratio}=pageRule;return {mode,points:points.slice(),marks:marks.slice(),ratio}}
function paperKeep(){const r=pageRule;r.undo.push(pageSnapshot());if(r.undo.length>100)r.undo.shift();r.redo=[]}
function paperRecall(from,to){if(!from.length)return;to.push(pageSnapshot());Object.assign(pageRule,from.pop());$('imageMode').value=pageRule.mode;renderRule()}
function paperReference(){return [...pageRule.marks].reverse().find(m=>['dist','x','y'].includes(m.mode))}
function paperAdd(mark){const r=pageRule;if(r.marks.length===40)r.marks.shift();r.marks.push(mark);r.points=[]}
function paperPick(p){
 const r=pageRule,P=r.points;
 if(P.length>=160)return renderRule('最多 160 个顶点，请完成或撤销');
 if(P.length&&paperDist(P[P.length-1],p)<1e-6)return renderRule('两次取点重合');
 if(r.mode==='area'&&P.length>=3&&paperDist(p,P[0])*pageScale()<7)return paperFinish();
 const next=[...P,p];if(r.mode==='pair'&&next.length===3){try{paperCompute('circle',next)}catch(e){return renderRule(e.message)}}
 const need=r.mode==='pair'?6:r.mode==='area'?Infinity:['angle','circle'].includes(r.mode)?3:2;
 try{const mark=next.length===need?paperCompute(r.mode,next):null;paperKeep();if(mark)paperAdd(mark);else r.points=next;renderRule()}catch(e){renderRule(e.message)}
}
function paperFinish(){const r=pageRule;try{const m=paperCompute('area',r.points);paperKeep();paperAdd(m);renderRule()}catch(e){renderRule(e.message)}}
function renderRule(message){
 const r=pageRule;if(!r?.active||!img.naturalWidth||!img.naturalHeight||!pageScale())return;
 const P=r.points,marks=r.marks,w=sheet.clientWidth,h=sheet.clientHeight;let shapes='',labels='',boxes=[];
 const path=(p,c,dash=false)=>`<polyline points="${p.join(' ')}" stroke="${c}" fill="none" stroke-width="2" ${dash?'stroke-dasharray="4 4"':''}/>`;
 function drawItem(m,partial,latest){
  const p=m.p.map(paperScreen),[a,b]=p,col=latest?'#fa5c25':'#087eae';let q=p,mid=b?[(a[0]+b[0])/2,(a[1]+b[1])/2]:a;
  if(m.mode==='pair'&&p.length>=3){
   const rings=m.rings||[paperCompute('circle',m.p.slice(0,3))];const centers=rings.map(o=>paperScreen(o.center));
   centers.forEach(([x,y],j)=>{shapes+='<circle cx="'+x+'" cy="'+y+'" r="'+(rings[j].value*pageScale()/2)+'" stroke="'+col+'" stroke-width="2" fill="none"/>'+path([[x-5,y],[x+5,y]],col)+path([[x,y-5],[x,y+5]],col)});
   q=partial?p.slice(3):centers;if(!partial)mid=[(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2];
  }else if(!partial&&m.mode==='circle'){
   const [x,y]=paperScreen(m.center);mid=[x,y];shapes+=`<circle cx="${x}" cy="${y}" r="${m.value*pageScale()/2}" stroke="${col}" stroke-width="2" fill="none"/>`+path([[x-5,y],[x+5,y]],col)+path([[x,y-5],[x,y+5]],col);q=[[x,y],a];
  }else if(!partial&&m.mode==='area'){
   shapes+=`<polygon points="${p.join(' ')}" stroke="${col}" stroke-width="2" fill="${col}" fill-opacity=".13"/>`;mid=p.reduce((s,t)=>[s[0]+t[0]/p.length,s[1]+t[1]/p.length],[0,0]);q=[];
  }else if(!partial&&['x','y'].includes(m.mode)){
   const end=m.mode==='x'?[b[0],a[1]]:[a[0],b[1]];q=[a,end];mid=[(a[0]+end[0])/2,(a[1]+end[1])/2];shapes+=path([end,b],col,true);
  }else if(m.mode==='angle'&&b)mid=b;
  if(q.length>1)shapes+=path(q,col,partial);
  for(const [x,y] of p)shapes+=`<circle cx="${x}" cy="${y}" r="3.7" fill="${col}" stroke="white" stroke-width="1.3"/>`;
  if(partial)return;
  let [x,y]=mid;if(x<0||x>w||y<0||y>h)return;
  const text=paperText(m),width=Math.min(w-4,22+text.length*7.5);x=Math.min(w-width/2-2,Math.max(width/2+2,x));y=Math.max(13,y-22);
  for(let t=0;t<6&&boxes.some(b=>Math.abs(b.x-x)<(b.width+width)/2&&Math.abs(b.y-y)<24);t++)y=y+25<h-12?y+25:13;
  boxes.push({x,y,width});labels+=`<rect x="${x-width/2}" y="${y-11}" rx="6" width="${width}" height="22" fill="#0c1d30" opacity=".93"/><text x="${x}" y="${y+4}" fill="${latest?'#ffcb83':'#bff4ff'}" text-anchor="middle" font-size="12" font-weight="600">${text}</text>`;
 }
 marks.forEach((m,i)=>drawItem(m,false,i===marks.length-1&&!P.length));if(P.length)drawItem({p:P,mode:r.mode},true,true);
 $('imageMarks').innerHTML=shapes+labels;
 const last=marks.at(-1),prompt={pair:(P.length<3?'第一圆':'第二圆')+' · 圆周第 '+(P.length%3+1)+' 点',dist:'依次点两端',x:'点两点取水平距离',y:'点两点取垂直距离',angle:'依次点 A、顶点 B、C',circle:'同一圆周分散选三点',area:'沿边界依次选点，点完成闭合'}[r.mode];
 $('paperValue').textContent=typeof message==='string'?message:P.length?'已选 '+P.length+' 点 · '+prompt:last?.mode===r.mode?paperText(last):prompt;
 $('paperScale').textContent=r.ratio?'已校准 · 1 px ≈ '+num(r.ratio)+' mm':'未校准 · 初次请量已知长度再校准';
 $('imageFinish').hidden=r.mode!=='area';$('imageFinish').disabled=P.length<3;$('pageUndo').disabled=!r.undo.length;$('pageRedo').disabled=!r.redo.length;$('pageClear').disabled=!P.length&&!marks.length;
}
function togglePaper(){stopPaperLens();const r=pageRule;r.active=!r.active;paperTap=null;$('imageTape').classList.toggle('active',r.active);$('imageTape').textContent=r.active?'结束':'测量';$('paperTools').hidden=!r.active;if(!r.active)$('imageMarks').replaceChildren();else renderRule()}
$('imageTape').onclick=togglePaper;
$('imageMode').onchange=()=>{const r=pageRule;if(r.points.length)paperKeep();r.mode=$('imageMode').value;r.points=[];renderRule()};
$('pageUndo').onclick=()=>paperRecall(pageRule.undo,pageRule.redo);$('pageRedo').onclick=()=>paperRecall(pageRule.redo,pageRule.undo);
$('pageClear').onclick=()=>{paperKeep();pageRule.points=[];pageRule.marks=[];renderRule('已清空标注 · 比例保留，可撤销')};
$('imageFinish').onclick=paperFinish;
$('imageCal').onclick=()=>{const ref=paperReference();if(!ref||pageRule.points.length)return renderRule('请先完成一条已知长度的直线，再点校准');$('imgKnown').value='';$('calNote').textContent='按最近的'+paperKinds[ref.mode]+'线（'+num(ref.value)+' px）校准整张图，输入实际毫米数。';$('paperCal').showModal()};
$('paperApply').onclick=()=>{let x=Number($('imgKnown').value),ref=paperReference();if(!ref||!Number.isFinite(x)||x<=0||x>1e12){$('calNote').textContent='请输入大于 0 且不超过 10¹² 的毫米数';return}paperKeep();pageRule.ratio=x/ref.value;$('paperCal').close();renderRule('比例已更新 · 已重算全部标注')};
let paperHold=null,paperTimer;
function stopPaperLens(){clearTimeout(paperTimer);paperHold=null;$('paperLens').hidden=true}
function paperMagnify(x,y){
 const box=sheet.getBoundingClientRect(),lens=$('paperLens'),g=lens.getContext('2d'),[u,v]=paperPoint(x-box.left,y-box.top),d=36/pageScale();
 lens.hidden=false;lens.style.left=Math.max(0,Math.min(box.width-108,x-box.left-54))+'px';lens.style.top=Math.max(0,Math.min(box.height-108,y-box.top<130?y-box.top+26:y-box.top-134))+'px';
 g.fillStyle='white';g.fillRect(0,0,216,216);g.drawImage(img,u+img.naturalWidth/2-d/2,v+img.naturalHeight/2-d/2,d,d,0,0,216,216);
 g.strokeStyle='#ff5129';g.lineWidth=3;g.beginPath();g.moveTo(68,108);g.lineTo(148,108);g.moveTo(108,68);g.lineTo(108,148);g.stroke();
}
sheet.onpointerdown=e=>{
 stopPaperLens();paperTap=e.isPrimary&&pageRule?.active?[e.clientX,e.clientY,e.pointerId]:null;
 if(paperTap&&img.naturalWidth&&pageScale())paperTimer=setTimeout(()=>{if(paperTap&&pageRule.active){paperHold=e.pointerId;paperMagnify(e.clientX,e.clientY)}},320);
};
sheet.onpointermove=e=>{if(paperHold===e.pointerId)return paperMagnify(e.clientX,e.clientY);if(paperTap&&Math.hypot(e.clientX-paperTap[0],e.clientY-paperTap[1])>6){paperTap=null;stopPaperLens()}};
sheet.onpointercancel=()=>{paperTap=null;stopPaperLens()};
sheet.onpointerup=e=>{stopPaperLens();if(!paperTap||e.pointerId!==paperTap[2]||!img.naturalWidth||!pageScale())return;paperTap=null;const box=sheet.getBoundingClientRect(),p=paperPoint(e.clientX-box.left,e.clientY-box.top);if(Math.abs(p[0])>img.naturalWidth/2||Math.abs(p[1])>img.naturalHeight/2)return;paperPick(p)};
if(window.ResizeObserver)new ResizeObserver(()=>renderRule()).observe(sheet);
