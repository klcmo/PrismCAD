let drawing2d;
function readLayers(m,mid,r){
 const button=$('layersBtn');button.hidden=!m.flat;drawing2d=null;if(!m.flat)return;
 const names=m.layers||['0'],list=$('layerList');list.replaceChildren();const ids=m.segmentIDs||new Uint16Array(m.positions.length/6),on=names.map((_,i)=>m.layerVisible?.[i]!==false);
 const labels=(m.labels||[]).map(l=>({...l,point:new V((l.x-mid.x)/r,(l.y-mid.y)/r,0),h:l.h/r}));
 const fills=(m.fills||[]).map(f=>({id:f.id,sid:f.sid,paths:f.paths.map(ring=>ring.map(a=>[(a.x-mid.x)/r,(a.y-mid.y)/r]))}));
 const circles=(m.circles||[]).map(c=>({id:c.id,center:new V((c.x-mid.x)/r,(c.y-mid.y)/r,0),radius:c.r/r}));
 drawing2d={circles,ids,on,labels,fills,r,styles:m.styles,styleIDs:m.styleIDs};
 // Keep full line endpoints for picking. Draw dashes only on the overlay so lengths remain intact.
 model.material.visible=!m.styles;
 $('labelsOn').checked=true;$('cadColors').checked=true;$('cadFills').checked=true;
 button.textContent='图层 '+names.length;
 $('stats').textContent=`${names.length} 个图层 · ${labels.length} 条文字 · ${m.stats?.dimensions||0} 个尺寸 · ${fills.length} 个实心填充 · ${m.stats?.splines||0} 条样条`+(m.skip?' · 未展开 '+m.skip+' 项':'');
 const all=[];names.forEach((name,i)=>{const line=document.createElement('label'),box=document.createElement('input');box.type='checkbox';box.checked=on[i];box.onchange=()=>{on[i]=box.checked;filterDrawing()};all.push(box);line.append(box,document.createTextNode(name));list.append(line)});
 drawing2d.boxes=all;drawing2d.names=names;
 $('layerAll').onclick=()=>{on.fill(true);all.forEach(x=>x.checked=true);filterDrawing()};
 if(on.some(x=>!x))filterDrawing(false);
}
function filterDrawing(redraw=true){if(!drawing2d||!flat)return;if(redraw&&typeof ruler!=='undefined'&&ruler)ruler.smart=null;let {ids,on}=drawing2d,g=model.geometry;if(!g.index)g.setIndex(new T.BufferAttribute(new Uint32Array(ids.length*2),1));let p=g.index.array,k=0;for(let i=0;i<ids.length;i++)if(on[ids[i]]){p[k++]=i*2;p[k++]=i*2+1}g.index.needsUpdate=true;g.setDrawRange(0,k);if(redraw)draw()}
function labels2D(ctx){
 if(!drawing2d||!flat)return;
 const {on,ids,labels,fills,styles,styleIDs,r}=drawing2d,scale=lastW/(camera.right-camera.left),cx=lastW/2+panX,cy=lastH/2+panY,colors=$('cadColors').checked;
 const paper=document.body?.classList?.contains?.('paperTheme');
 const ink=(sid,base)=>{const original=colors&&styles?.[sid]?.color||base;return paper?'#192633':original};
 ctx.save();ctx.shadowBlur=0;if('textRendering' in ctx)ctx.textRendering='geometricPrecision';
 if(styles){
  const p=model.geometry.attributes.position.array;let last=-1,batch=0;
  ctx.lineWidth=zoom<1.5 ? 0.9 : 1.05;ctx.lineJoin='round';ctx.lineCap='round';
  for(let i=0;i<ids.length;i++){
   if(!on[ids[i]])continue;const j=i*6,sid=styleIDs[i],x=cx+p[j]*scale,y=cy-p[j+1]*scale,a=cx+p[j+3]*scale,b=cy-p[j+4]*scale;
   if((x===a&&y===b)||Math.max(x,a)<-2||Math.min(x,a)>lastW+2||Math.max(y,b)<-2||Math.min(y,b)>lastH+2)continue;
   if(sid!==last||batch>=2000){if(batch)ctx.stroke();batch=0;last=sid;ctx.beginPath();ctx.strokeStyle=ink(sid,'#b2e3ef');const pattern=styles[sid].dash;ctx.setLineDash(pattern.map(z=>Math.max(1.3,z*scale/r)))}
   ctx.moveTo(x,y);ctx.lineTo(a,b);batch++;
  }
  if(batch)ctx.stroke();ctx.setLineDash([]);
 }
 if($('cadFills').checked)for(const f of fills){if(!on[f.id])continue;ctx.beginPath();ctx.fillStyle=ink(f.sid,'#b2e3ef');for(const ring of f.paths){ring.forEach(([x,y],i)=>{if(i===0)ctx.moveTo(cx+x*scale,cy-y*scale);else ctx.lineTo(cx+x*scale,cy-y*scale)});ctx.closePath()}ctx.fill('evenodd')}
 if($('labelsOn').checked)for(const l of labels){
  if(!on[l.id])continue;const h=l.h*scale;if(h<1.4||h>4000)continue;
  let x=cx+l.point.x*scale,y=cy-l.point.y*scale,margin=h*(l.str.length+2)*Math.max(1,l.scaleX||1);if(x< -margin||x>lastW+margin||y< -margin||y>lastH+margin)continue;
  ctx.save();ctx.translate(x,y);ctx.rotate(-l.rot);ctx.fillStyle=ink(l.sid,'#ffda8e');ctx.font='20px "Noto Sans CJK SC", "WenQuanYi Zen Hei", sans-serif';ctx.textBaseline='middle';ctx.textAlign=l.ax===.5?'center':l.ax===1?'right':'left';
  const lines=l.str.split('\n'),sy=h/16;if(l.match)ctx.fillStyle= document.body?.classList?.contains?.('paperTheme')?'#b31418':l.focus?'#fff04a':'#ffae43';ctx.scale(sy*(l.scaleX||1),sy);lines.forEach((s,i)=>ctx.fillText(s,0,8-(l.ay??1)*(16+21*(lines.length-1))+i*21));ctx.restore();
 }
 ctx.restore();
}
$('layersBtn').onclick=()=>$('layers').showModal();$('cadColors').onchange=$('cadFills').onchange=$('labelsOn').onchange=()=>draw();$('layerClose').onclick=()=>$('layers').close();
