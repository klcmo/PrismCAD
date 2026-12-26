// Flat CAD preview. DIMENSION uses the authored anonymous block, never an inferred numeric label.
function readCadText(bytes){
 let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{
  const header=new TextDecoder('latin1').decode(bytes.subarray(0,12000));const cp=header.match(/\$DWGCODEPAGE\s+3\s+ANSI_(\d+)/i)?.[1];
  const enc=({936:'gb18030',950:'big5',932:'shift_jis',949:'euc-kr',1251:'windows-1251',1252:'windows-1252'})[cp]||'gb18030';text=new TextDecoder(enc).decode(bytes);
 }
 text=text.replace(/^(?:\s*999\s*[^\r\n]*[\r\n]+)+/i,'');if(!/^\s*0\s+SECTION/i.test(text))throw Error('只支持文本 DXF');return text;
}
function cleanCadText(s){return s.slice(0,1500).replace(/\\\\(?=[A-Za-z])/g,'\\').replace(/\\U\+([a-f0-9]{4})/gi,(_,x)=>String.fromCharCode(parseInt(x,16))).replace(/\\P/g,'\n').replace(/\\~/g,' ').replace(/\\S([^;]+);/g,(_,x)=>x.replace(/[\^#]/g,'/')).replace(/\\[ACTFHQUWpfcthqw][^;\n]*;/g,'').replace(/\\[LlOoKk]/g,'').replace(/[{}]/g,'').replace(/%%d/gi,'°').replace(/%%c/gi,'Ø').replace(/%%p/gi,'±')}
class CadHatch {
 constructor(){this.ForEntityName='HATCH'}
 parseEntity(scanner){
  const e={type:'HATCH',rings:[]};let loop=null,kind=0,px,py,edge=0,reading=false;
  while(!scanner.isEOF()){
   const {code:k,value:v}=scanner.next();if(k===0)break;
   if(k===8)e.layer=v;if(k===62)e.colorIndex=v;if(k===70)e.solid=v===1;
   if(k===92){kind=v;loop=[];e.rings.push(loop);reading=true;edge=0;continue}
   if(!reading)continue;
   if(k===97||k===75){reading=false;continue}
   if(k===72&&!(kind&2)){edge=v;if(v!==1)e.bad=true}
   if(k===42&&v)e.bad=true;
   if(k===10)px=v;
   if(k===20){py=v;if((kind&2)||edge===1)loop.push({x:px,y:py})}
  }
  return e;
 }
}
function sampleSpline(e){
 const pts=e.controlPoints||[],kn=e.knotValues||[],d=e.degreeOfSplineCurve,N=pts.length;
 if(!Number.isInteger(d)||d<1||d>12||N<=d||kn.length!==N+d+1||!(kn[N]>kn[d]))return [];
 const n=Math.min(4096,Math.max(32,N*7)),out=[];let span=d;
 for(let i=0;i<=n;i++){
  const t=kn[d]+(kn[N]-kn[d])*i/n;while(span<N-1&&kn[span+1]<=t)span++;
  const row=[];for(let a=0;a<=d;a++){let j=span-d+a,q=pts[j],w=e.weights?.[j]??1;row.push([q.x*w,q.y*w,w])}
  for(let k=1;k<=d;k++)for(let a=d;a>=k;a--){const j=span-d+a,den=kn[j+d-k+1]-kn[j],alpha=den?(t-kn[j])/den:0;for(let h=0;h<3;h++)row[a][h]=(1-alpha)*row[a-1][h]+alpha*row[a][h]}
  const [x,y,w]=row[d];if(!w||!Number.isFinite((x+y)/w))return [];out.push({x:x/w,y:y/w});
 }return out;
}
// Attached attribute coordinates are already in the parent coordinate system.
class FieldEntity {
 constructor(type){this.ForEntityName=type}
 parseEntity(scanner){
  const attr=this.ForEntityName==='ATTRIB',e={type:attr?'TEXT':'LEADER',vertices:[],attribute:attr};let x,ex;
  while(!scanner.isEOF()){
   const {code:k,value:v}=scanner.next();if(k===0)break;
   if(k===8)e.layer=v;if(k===62)e.colorIndex=v;if(k===60&&v)e.visible=false;
   if(k===10)x=v;if(k===20){const p={x,y:v};if(attr)e.startPoint=p;else e.vertices.push(p)}
   if(!attr){if(k===72&&v)e.curved=true;continue}
   if(k===11)ex=v;if(k===21)e.endPoint={x:ex,y:v};
   if(k===70&&(v&1))e.visible=false;
   const key=({1:'text',40:'textHeight',41:'xScale',50:'rotation',72:'halign',74:'valign'})[k];if(key)e[key]=v;
  }
  return e;
 }
}
function drawing(data){
 const text=readCadText(data),parser=new DxfParser();parser.registerEntityHandler(CadHatch);for(const t of ['ATTRIB','LEADER'])parser.registerEntityHandler(class extends FieldEntity{constructor(){super(t)}});
 const doc=parser.parseSync(text),tables=doc.tables||{},layerTable=tables.layer?.layers||{},lineTable=tables.lineType?.lineTypes||{};
 const circles=[],p=[],names=new Map(),layers=[],segmentIDs=[],straight=[],labels=[],fills=[],styles=[],styleMap=new Map(),styleIDs=[],layerVisible=[],layerType=new Map(),missing={},stats={dimensions:0,splines:0,ellipses:0,blocks:0};
 let budget=300000,fillBudget=300000,skip=0;
 function omit(kind){skip++;missing[kind]=(missing[kind]||0)+1}
 // dxf-parser does not retain layer linetypes or rational spline weights.
 const group=/^\s*(\d+)\s*\r?\n([^\r\n]*)/gm;let part='',name='',handle='',weights=new Map(),row;
 while((row=group.exec(text))){const k=+row[1],v=row[2].trim();if(!k){if(['MULTILEADER','MLEADER','ACAD_PROXY_ENTITY','IMAGE','PDFUNDERLAY','WIPEOUT','REGION','3DSOLID','ACAD_TABLE','TOLERANCE'].includes(v))omit(v);part=v;name='';handle=''}else if(part==='LAYER'){if(k===2)name=v;if(k===6&&name)layerType.set(name,v)}else if(part==='SPLINE'){if(k===5)handle=v;if(k===41&&handle){if(!weights.has(handle))weights.set(handle,[]);weights.get(handle).push(+v)}}}
 function layerID(layer){if(names.has(layer))return names.get(layer);if(layers.length>=3000)throw Error('图层过多');let id=layers.length;names.set(layer,id);layers.push(layer);let l=layerTable[layer];layerVisible.push(l?.visible!==false&&!l?.frozen);return id}
 for(const l of Object.keys(layerTable))layerID(l);
 function styleOf(e,layer,base){
  const aci=e.colorIndex===0&&base?base.aci:e.colorIndex&&e.colorIndex!==256?e.colorIndex:layerTable[layer]?.colorIndex||7;
  const color=({1:'#ff6068',2:'#ffe376',3:'#6aeea7',4:'#5ce7ff',5:'#638fff',6:'#ff83de',7:'#e5edf5',8:'#a6b5c3',9:'#bac9dc',155:'#7eb5ed'})[aci]||('#'+((e.colorIndex===0?base?.rgb:e.color)||layerTable[layer]?.color||0xcfe7fb).toString(16).padStart(6,'0'));
  let lt=e.lineType;if(!lt||/^bylayer$/i.test(lt))lt=layerType.get(layer);if(/^byblock$/i.test(lt))lt=base?.lt;
  const scale=(doc.header?.$LTSCALE||1)*(e.lineTypeScale||1),key=[color,lt,scale].join('|');let sid=styleMap.get(key);
  if(sid===undefined){sid=styles.length;if(sid>=16000)throw Error('图纸样式过多');styleMap.set(key,sid);const pattern=lineTable[lt]?.pattern||[];styles.push({color,lt,aci,rgb:parseInt(color.slice(1),16),dash:pattern.slice(0,24).map(x=>Math.abs(x*scale))})}return sid;
 }
 function segment(a,b,id,sid,isLine){if(p.length>=3000000)throw Error('线段过多');if(![a.x,a.y,b.x,b.y].every(Number.isFinite))return;p.push(a.x,a.y,0,b.x,b.y,0);segmentIDs.push(id);styleIDs.push(sid);straight.push(isLine?1:0)}
 function visit(list,xf,depth,parent='0',base=null){for(let e of list){
  if(--budget<0)throw Error('图元过多');if(e.visible===false)continue;
  const layer=e.layer&&e.layer!=='0'?String(e.layer):parent,id=layerID(layer),sid=styleOf(e,layer,base),style=styles[sid];
  if(e.type==='DIMENSION'||e.type==='INSERT'){
   const dim=e.type==='DIMENSION',b=doc.blocks?.[dim?e.block:e.name];if(!b?.entities?.length||depth>=12||(!dim&&!e.position)){omit(e.type);continue}
   if(dim){stats.dimensions++;visit(b.entities,xf,depth+1,layer,style);continue}
   stats.blocks++;const origin=b.position||{x:0,y:0},ang=(e.rotation||0)*Math.PI/180,c=Math.cos(ang),s=Math.sin(ang);
   for(let row=0;row<(e.rowCount||1);row++)for(let col=0;col<(e.columnCount||1);col++){
    if(--budget<0)throw Error('块阵列过大');visit(b.entities,q=>{let x=(q.x-origin.x)*(e.xScale??1)+col*(e.columnSpacing||0),y=(q.y-origin.y)*(e.yScale??1)+row*(e.rowSpacing||0);return xf({x:e.position.x+x*c-y*s,y:e.position.y+x*s+y*c})},depth+1,layer,style);
   }continue;
  }
  if(e.type==='TEXT'||e.type==='MTEXT'){
   const mt=e.type==='MTEXT',a=mt?e.position:(e.halign||e.valign)&&e.endPoint?e.endPoint:e.startPoint,h=e.textHeight||e.height||1,dir=e.directionVector,ang=dir&&(dir.x||dir.y)?Math.atan2(dir.y,dir.x):(e.rotation||0)*Math.PI/180;
   if(!a||!e.text||labels.length>=20000){omit(e.type);continue}
   const at=xf(a),along=xf({x:a.x+h*Math.cos(ang),y:a.y+h*Math.sin(ang)}),size=Math.hypot(along.y-at.y,along.x-at.x),rot=Math.atan2(along.y-at.y,along.x-at.x),str=cleanCadText(e.text);
   if(!Number.isFinite(at.x+at.y+size+rot)||size<=0||!str){omit(e.type);continue}
   const attach=(e.attachmentPoint||1)-1,ax=mt?(attach%3)*.5:e.halign===2?1:e.halign===1||e.halign===4?.5:0,ay=mt?Math.floor(attach/3)*.5:e.valign===3?0:e.valign===2?.5:1;
   const scaleX=Math.max(.2,Math.min(4,e.xScale||Number(e.text.match(/\\[TW]([\d.]+);/)?.[1])||1));
   if(e.attribute)stats.attributes=(stats.attributes||0)+1;labels.push({x:at.x,y:at.y,h:size,rot,str,id,sid,ax,ay,scaleX});
   const w=size*Math.max(1,str.length*.72)*scaleX;for(const off of [-ax*w,(1-ax)*w]){const q={x:at.x+off*Math.cos(rot),y:at.y+off*Math.sin(rot)};segment(q,q,id,sid,false)}continue;
  }
  if(e.type==='HATCH'||e.type==='SOLID'||e.type==='3DFACE'){
   if(e.bad){omit('HATCH');continue}
   const rings=e.type==='HATCH'?e.rings:[e.points?[e.points[0],e.points[1],e.points[3],e.points[2]].filter(Boolean):e.vertices||[]];
   const paths=[];for(const loop of rings){if(loop.length<3)continue;if((fillBudget-=loop.length)<0)throw Error('填充边界过多');let pts=loop.map(xf);if(!pts.every(q=>Number.isFinite(q.x+q.y)))continue;paths.push(pts);for(let k=0;k<pts.length;k++)segment(pts[k],pts[(k+1)%pts.length],id,sid,false)}
   if(!paths.length)omit(e.type);else if(e.solid||e.type==='SOLID')fills.push({paths,id,sid});else if(e.type==='HATCH')omit('图案填充');continue;
  }
  if(e.type==='LEADER'){
   if(e.curved){omit('曲线引线');continue}
   stats.leaders=(stats.leaders||0)+1;
  }
  let v=e.vertices?.slice()||[],isLine=['LEADER','LINE','POLYLINE','LWPOLYLINE'].includes(e.type);
  if(e.type==='SPLINE'){v=sampleSpline({...e,weights:weights.get(e.handle)});if(v.length)stats.splines++}
  else if(['CIRCLE','ARC','ELLIPSE'].includes(e.type)&&e.center){
   let a=e.startAngle||0,b=e.endAngle??Math.PI*2;if(b<=a)b+=2*Math.PI;let A=e.majorAxisEndPoint||{x:e.radius,y:0},ratio=e.axisRatio??1;if(e.type==='ELLIPSE')stats.ellipses++;
   // Use the original analytic geometry, not a chord from the preview. Reject elliptical block transforms.
   if(e.type==='CIRCLE'&&e.radius>0){
    const o=xf(e.center),a=xf({x:e.center.x+e.radius,y:e.center.y}),b=xf({x:e.center.x,y:e.center.y+e.radius});
    const dx=a.x-o.x,dy=a.y-o.y,ex=b.x-o.x,ey=b.y-o.y,R=Math.hypot(dx,dy);
    if(Number.isFinite(R)&&R>0&&Math.abs(R-Math.hypot(ex,ey))<=R*1e-6&&Math.abs(dx*ex+dy*ey)<=R*R*1e-6)circles.push({x:o.x,y:o.y,r:R,id});
   }
   const N=Math.max(12,Math.ceil(144*Math.min(1,(b-a)/(2*Math.PI))));v=Array.from({length:N+1},(_,i)=>{const t=a+(b-a)*i/N,c=Math.cos(t),s=Math.sin(t)*ratio;return {x:e.center.x+A.x*c-A.y*s,y:e.center.y+A.y*c+A.x*s}});
  }else if(!isLine){omit(e.type);continue}
  if(v.length<2){omit(e.type);continue}if(e.shape)v.push(v[0]);for(let i=1;i<v.length;i++){
   let a=v[i-1],b=v[i],u=xf(a),bulge=a.bulge||0;
   function line(q){segment(u,q,id,sid,!bulge&&isLine);u=q}
   if(Math.abs(bulge)>1e-7){let r=(1-bulge*bulge)/(4*bulge),cx=(a.x+b.x)/2-(b.y-a.y)*r,cy=(a.y+b.y)/2+(b.x-a.x)*r,angle=4*Math.atan(bulge),N=Math.ceil(Math.abs(angle)*24);for(let j=1;j<N;j++){let c=Math.cos(angle*j/N),s=Math.sin(angle*j/N);line(xf({x:cx+(a.x-cx)*c-(a.y-cy)*s,y:cy+(a.x-cx)*s+(a.y-cy)*c}))}}line(xf(b));
  }
 }}
 visit(doc.entities||[],q=>q,0);if(!p.length)throw Error('没有可显示的图元');
 const ins=+doc.header?.$INSUNITS||0;return {positions:new Float64Array(p),flat:true,circles,units:ins===4,ins,stats,skip,missing,layers,layerVisible,labels,fills,styles,styleIDs:Uint16Array.from(styleIDs),straight:Uint8Array.from(straight),segmentIDs:Uint16Array.from(segmentIDs)};
}
