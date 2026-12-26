// Mark up a frozen view, never the source CAD file.
const board=$('reviewCanvas');let reviewBase,activeInk;
function startReview(){
 if(!model)return;stopSpin();stopFlight();draw();const w=renderer.domElement.width,h=renderer.domElement.height;
 const k=Math.min(1,Math.sqrt(4200000/(w*h)));board.width=Math.max(1,Math.round(w*k));board.height=Math.max(1,Math.round(h*k));
 reviewBase=document.createElement('canvas');reviewBase.width=board.width;reviewBase.height=board.height;
 const g=reviewBase.getContext('2d');g.fillStyle=document.body.classList.contains('paperTheme')?'#fff':'#111c28';g.fillRect(0,0,board.width,board.height);for(const v of [renderer.domElement,$('marks')])g.drawImage(v,0,0,board.width,board.height);
 inkLines=[];activeInk=null;$('review').showModal();reviewPaint();
}
function reviewPaint(){const g=board.getContext('2d');g.drawImage(reviewBase,0,0);g.lineCap='round';g.lineJoin='round';const k=Math.max(1,board.width/400);g.lineWidth=k*2.5;
 for(const l of inkLines){let a=l.p[0],b=l.p.at(-1),dx=b[0]-a[0],dy=b[1]-a[1];g.strokeStyle=g.fillStyle=l.color;g.beginPath();g.moveTo(...a);
  if(l.type==='note'){g.font=`bold ${14*k}px sans-serif`;g.fillText(l.text,...a);continue}
  if(l.type==='rect')g.rect(a[0],a[1],dx,dy);
  else if(l.type==='circle'){g.beginPath();g.ellipse(a[0]+dx/2,a[1]+dy/2,Math.abs(dx)/2,Math.abs(dy)/2,0,0,Math.PI*2)}
  else if(l.type==='arrow'){g.lineTo(...b);const t=Math.atan2(dy,dx);for(const s of [-.5,.5]){g.moveTo(...b);g.lineTo(b[0]-k*12*Math.cos(t+s),b[1]-k*12*Math.sin(t+s))}}
  else for(const p of l.p)g.lineTo(...p);g.stroke();
 }
}
function reviewPoint(e){const r=board.getBoundingClientRect();return [(e.clientX-r.left)*board.width/r.width,(e.clientY-r.top)*board.height/r.height]}
board.onpointerdown=e=>{if(!e.isPrimary||inkLines.length>=150)return;const type=$('penTool').value,text=$('noteText').value.trim();if(type==='note'&&!text){$('noteText').focus();return}board.setPointerCapture(e.pointerId);activeInk={type,text,color:$('penColor').value,p:[reviewPoint(e)]};inkLines.push(activeInk);reviewPaint()};
board.onpointermove=e=>{if(!activeInk||!e.isPrimary||activeInk.type==='note')return;if(activeInk.type!=='pen')activeInk.p.length=1;if(activeInk.p.length<3000)activeInk.p.push(reviewPoint(e));reviewPaint()};
board.onpointerup=board.onpointercancel=e=>{if(e.isPrimary)activeInk=null};
$('inkUndo').onclick=()=>{inkLines.pop();reviewPaint()};$('review').onclose=()=>{activeInk=reviewBase=null;inkLines=[];board.width=board.height=1;$('noteText').value=''};
$('inkSave').onclick=()=>{board.toBlob(async blob=>{if(!blob)return;const bytes=new Uint8Array(await blob.arrayBuffer());$('review').close();busy('保存批注图…');write(bytes,'png')},'image/png')};
