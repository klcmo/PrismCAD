// The inspector works on view copies. The export worker owns the original mesh.
let assembly=null;
function rangesFor(m){return (m.items||[{start:0,count:m.indexCount,first:0,name:title}]).map((e,id)=>({...e,id,name:e.name||'零件 '+(id+1),visible:true,closed:true,box:new T.Box3()}))}
function partBoxes(items,p){for(let a of items){let v=new V();for(let i=a.start*3;i<(a.start+a.count)*3;i+=3)a.box.expandByPoint(v.fromArray(p,i));let center=a.box.getCenter(new V());a.shift=center.lengthSq()<1e-10?new V():center.normalize().multiplyScalar(.42+.58*Math.min(1,a.box.getCenter(new V()).length()));}
 // Separate concentric components even if all centres coincide.
 let bins=new Map();for(let a of items){let k=a.box.getCenter(new V()).toArray().map(x=>x.toFixed(5)).join(',');if(!bins.has(k))bins.set(k,[]);bins.get(k).push(a)}for(let bin of bins.values())if(bin.length>1)bin.forEach((a,i)=>{a.shift.z+=(i/(bin.length-1)-.5)*1.45})}
function meshMetrics(a,p,scale){if(a.metrics)return a.metrics;let A=new V(),B=new V(),C=new V(),o=a.box.getCenter(new V()),u=new V(),v=new V(),cross=new V(),area=0,volume=0;
 for(let i=a.start*3;i<(a.start+a.count)*3;i+=9){A.fromArray(p,i);B.fromArray(p,i+3);C.fromArray(p,i+6);cross.crossVectors(u.subVectors(B,A),v.subVectors(C,A));area+=cross.length()/2;volume+=cross.dot(A.sub(o))/6}
 return a.metrics={size:a.box.getSize(new V()).multiplyScalar(scale).toArray(),area:area*scale*scale,volume:a.closed&&Math.abs(volume)>1e-16?Math.abs(volume)*scale**3:null}}
function beginAssembly(m,items){let g=model.geometry,original=g.attributes.position.array;partBoxes(items,original);assembly={items,tree:m.tree,original:items.length>1?original.slice():original,selected:-1,amount:0,colors:null,mm:m.units,limited:m.nx||m.partPreview};
 if(!(cad.large&&items.length===1&&!items[0].color&&!items[0].faces?.length)){
 let colors=new Uint8Array(original.length),tint=new T.Color();function fill(from,to,rgb){if(rgb)tint.setRGB(+rgb[0],+rgb[1],+rgb[2],T.SRGBColorSpace);else tint.setHex(0x98cbe0);let r=Math.round(tint.r*255),g=Math.round(tint.g*255),b=Math.round(tint.b*255);for(let i=from*3;i<to*3;i+=3){colors[i]=r;colors[i+1]=g;colors[i+2]=b}}
 for(let a of items){fill(a.start,a.start+a.count,a.color);for(let [lo,hi,rgb] of a.faces||[])fill(a.start+lo*3,a.start+(hi+1)*3,rgb)}assembly.colors=colors;g.setAttribute('color',new T.BufferAttribute(colors.slice(),3,true))}$('explode').value=0;$('spreadRow').hidden=items.length<2;$('partActions').hidden=items.length<2;$('spreadValue').textContent='0%';$('partsBtn').classList.remove('live');$('partsBtn').textContent=items.length>1?'装配':'属性';$('partSearch').value='';summary()}
function summary(){if(typeof partDockState==='function')partDockState();$('ghost').textContent=assembly.ghost==null?'单件透明':'撤销透明';$('ghost').hidden=assembly.items.length<2;$('focusPart').disabled=assembly.selected<0;let {items,selected,amount}=assembly,a=items[selected],visible=items.filter(x=>x.visible).length;$('partName').textContent=a?(a.visible?'':'已隐藏 · ')+a.name:items.length>1?'轻点模型选件 · '+visible+'/'+items.length+' 可见':items[0].name;$('partName').title=$('partName').textContent;$('treeOpen').textContent='结构树 '+items.length;$('treeOpen').hidden=items.length===1;$('partToggle').disabled=$('isolate').disabled=!a;$('partToggle').textContent=a&&!a.visible?'显示':'隐藏';$('partsBtn').classList.toggle('live',!!amount||visible<items.length||selected>=0);$('spreadValue').textContent=Math.round(amount*100)+'%';$('sample').hidden=items.length>1;$('singleStl').hidden=items.length<2;$('singleStl').disabled=!a;$('partProp').textContent=a?'零件属性':'模型属性'}
function selectPart(id){if(!assembly)return;let s=assembly,attr=model.geometry.attributes.color;if(!attr){s.selected=id;summary();setStyle();return}let old=s.items[s.selected];if(old)attr.array.set(s.colors.subarray(old.start*3,(old.start+old.count)*3),old.start*3);s.selected=id;let a=s.items[id];if(a){for(let i=a.start*3;i<(a.start+a.count)*3;i+=3){attr.array[i]=255;attr.array[i+1]=123;attr.array[i+2]=18}}
 attr.needsUpdate=true;summary();draw()}
function choosePart(x,y){let hit=cast(x,y),id=hit?assembly.items.findIndex(a=>a.visible&&hit.faceIndex*3>=a.start&&hit.faceIndex*3<a.start+a.count):-1;selectPart(id===assembly.selected?-1:id)}
function layoutParts(){let s=assembly;if(!s)return;let g=model.geometry,attr=g.attributes.position,p=attr.array;for(let a of s.items){let start=a.start*3,end=(a.start+a.count)*3;if(!a.visible){p.fill(0,start,end);continue}let {x,y,z}=a.shift,amount=s.amount;for(let i=start;i<end;i+=3){p[i]=s.original[i]+amount*x;p[i+1]=s.original[i+1]+amount*y;p[i+2]=s.original[i+2]+amount*z}}
 attr.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();cad.edges.geometry.boundingSphere=g.boundingSphere.clone();summary();if(cad.axis>=0)section();else{clearPoints();draw()}}
function spread(value){if(!assembly||assembly.items.length<2)return;if(value&&cad.axis>=0){$('cutaxis').value='-1';section()}assembly.amount=value;$('explode').value=Math.round(value*100);layoutParts()}
function visibility(action,id=assembly.selected){let s=assembly,chosen=s.items[id];if(action==='showAll'){s.items.forEach(a=>a.visible=true);layoutParts();return}if(action==='reset'){s.ghost=null;s.items.forEach(a=>a.visible=true);selectPart(-1);spread(0);return}if(!chosen)return;if(action==='solo'){for(let a of s.items)a.visible=a===chosen}else{if(chosen.visible&&s.items.filter(a=>a.visible).length===1){done('至少保留一个可见零件');return}chosen.visible=!chosen.visible}layoutParts()}
function properties(){let s=assembly,a=s.items[s.selected],arr=a?[a]:s.items,area=0,vol=0,ok=true,faces=0,box=new T.Box3();for(let part of arr){let m=meshMetrics(part,s.original,cad.scale);area+=m.area;faces+=part.count/3;if(m.volume===null)ok=false;else vol+=m.volume;box.union(part.box)}let u=s.mm?' mm':' 模型单位';let text='包围盒  '+box.getSize(new V()).multiplyScalar(cad.scale).toArray().map(num).join(' × ')+u+'\n三角面  '+faces.toLocaleString()+'\n表面积 ≈ '+num(area)+u+'²\n体积  '+(ok?'≈ '+num(vol)+u+'³':'无法可靠估算（开口、接缝或朝向不一致）')+'\n\n';if(!a&&arr.length>1)text+='按原始位置统计全部 '+arr.length+' 件，含隐藏件。各件数值相加，未扣除重叠或接触面。\n';if(s.limited)text+='来自显示网格，请复核完整性和单位。\n';text+='网格近似值，不是精确实体测量。剖切与爆炸不改变统计。';info(a?a.name:'模型属性',text);if(ok&&s.mm){$('weight').hidden=false;$('density').value='';$('density').oninput=()=>{let density=Number($('density').value.trim().replace(',','.'));$('mass').textContent=density>0&&isFinite(density)?'质量 ≈ '+num(density*vol/1000)+' g（假设均质实心）':'输入密度估算质量，全部零件按同一材料计算'};$('density').oninput()}}
function listParts(){const s=assembly,root=$('partList'),filter=$('partSearch').value.trim().toLowerCase(),seen=new Set();root.replaceChildren();let children=0;
 const switches=[];
 function refreshTree(){
  const count=s.items.filter(a=>a.visible).length;
  $('treeCount').textContent=`可见 ${count} / ${s.items.length}`;
  $('treeShowAll').disabled=count===s.items.length;
  for(const [a,btn] of switches){
   btn.textContent=a.visible?'隐藏':'显示';
   btn.title=btn.textContent+' '+a.name;
   btn.disabled=a.visible&&count===1;
   btn.classList.toggle('restorePart',!a.visible);
  }
 }
 $('treeShowAll').onclick=()=>{visibility('showAll');refreshTree()};
 function add(id,where,match){
  let a=s.items[id];if(!a||seen.has(id))return;seen.add(id);
  if(!match&&!a.name.toLowerCase().includes(filter))return;
  const row=document.createElement('div'),el=document.createElement('button'),toggle=document.createElement('button');
  row.className='treePiece';el.textContent=(id+1)+' · '+a.name;
  el.classList.toggle('active',s.selected===id);
  el.onclick=()=>{$('hierarchy').close();selectPart(id)};
  toggle.onclick=()=>{visibility('toggle',id);refreshTree()};
  switches.push([a,toggle]);row.append(el,toggle);where.append(row);children++
 }
 function walk(node,where,match,depth){if(!node||depth>50)return;let name=String(node.name||''),box=where,pass=match||name.toLowerCase().includes(filter);if(name){box=document.createElement('details');box.open=!!filter||depth<3;let h=document.createElement('summary');h.textContent=name;box.append(h)}let old=children;for(let id of node.meshes||[])add(id,box,pass);for(let c of node.children||[])walk(c,box,pass,depth+1);if(name&&children>old)where.append(box)}walk(s.tree,root,false,0);s.items.forEach(a=>add(a.id,root,false));refreshTree();if(!children)root.textContent='没有匹配的零件'}
$('treeOpen').onclick=()=>{listParts();$('hierarchy').showModal()};$('partSearch').oninput=listParts;$('treeClose').onclick=()=>$('hierarchy').close();$('partToggle').onclick=()=>visibility('toggle');$('isolate').onclick=()=>visibility('solo');$('allParts').onclick=()=>visibility('reset');$('partProp').onclick=properties;$('explode').oninput=()=>spread(+$('explode').value/100);$('sample').onclick=()=>load('示例 · 七件法兰组件','example');

$('singleStl').onclick=()=>{if(!currentDoc.exporter||!assembly||assembly.selected<0)return done('请重新打开装配并选中零件');busy('正在导出选中的原位置零件…');timeout=setTimeout(()=>done('导出超时，请重新打开文件'),45000);currentDoc.exporter.postMessage({format:'stl',partId:assembly.selected})};
// Assembly actions do not modify export geometry or part names.
function bomRows(){
 const s=assembly;return s.items.map((a,i)=>{
  const m=meshMetrics(a,s.original,cad.scale);
  return [i+1,a.name,a.visible?'显示':'隐藏',...m.size.map(num),a.count/3,num(m.area),m.volume==null?'':num(m.volume)];
 });
}
function csvField(x){let t=String(x);if(/^[\s\uFEFF]*[=+@-]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'}
$('bom').onclick=()=>{
 const rows=bomRows(),unit=assembly.mm?'mm':'模型单位';
 $('bomList').textContent='按原位置网格组列出 · '+unit+' · 含隐藏件\n'+rows.slice(0,300).map(r=>r[0]+'. '+r[1]+' · '+r[2]+'\n'+r.slice(3,6).join(' × ')+' · '+r[6]+' 面').join('\n')+(rows.length>300?'\n仅显示前 300 项，CSV 包含全部':'');
 $('bomCsv').onclick=()=>{let csv=[['序号','网格组','状态','X '+unit,'Y '+unit,'Z '+unit,'三角面','面积 '+unit+'²','体积 '+unit+'³'],...rows].map(r=>r.map(csvField).join(',')).join('\r\n');$('bomDlg').close();busy('导出清单…');write(new TextEncoder().encode('\uFEFF'+csv),'csv')};$('bomDlg').showModal();
};
$('focusPart').onclick=()=>{
 const a=assembly.items[assembly.selected];if(!a?.visible)return done('先选择可见零件');
 const center=a.box.getCenter(new V()).addScaledVector(a.shift,assembly.amount),d=Math.max(.0001,a.box.getSize(new V()).length());
 const z=Math.min(500,1.86*(1+assembly.amount*.85)/d),[x,y]=project(center);
 detailView=null;panel('');flyTo(yaw,pitch,z,(panX+lastW/2-x)*z/zoom,(panY+lastH/2-y)*z/zoom,310);
};
$('ghost').onclick=()=>{if(assembly.ghost==null&&assembly.selected<0)return done('请先选中零件');assembly.ghost=assembly.ghost==null?assembly.selected:null;summary();draw()};
function paintGhost(fn){
 const a=assembly?.items[assembly?.ghost];if(!a?.visible||cad.mode==='original')return fn();
 const mat=model.material,g=model.geometry,end=a.start+a.count;
 const ghost=cad.ghostMaterial||(cad.ghostMaterial=new T.MeshBasicMaterial({color:0x8bdfef,side:T.DoubleSide,transparent:true,opacity:.22,depthWrite:false}));ghost.clippingPlanes=mat.clippingPlanes;
 g.clearGroups();if(a.start)g.addGroup(0,a.start,0);g.addGroup(a.start,a.count,1);if(end<g.attributes.position.count)g.addGroup(end,g.attributes.position.count-end,0);
 model.material=[mat,ghost];const edges=cad.edges.visible;cad.edges.visible=false;
 try{return fn()}finally{model.material=mat;g.clearGroups();cad.edges.visible=edges}
}
// Search a bounded set of orientations. The final enclosure uses every vertex, not just samples.
function orientedBox(p,first,count,scale){
 const o=new V().fromArray(p,first*3),stride=Math.max(1,Math.floor(count/2500));
 function extent(q,step){const m=new T.Matrix4().makeRotationFromQuaternion(q).elements;let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=first*3;i<(first+count)*3;i+=step*3){let x=p[i]-o.x,y=p[i+1]-o.y,z=p[i+2]-o.z;for(let j=0;j<3;j++){let t=x*m[j]+y*m[j+4]+z*m[j+8];lo[j]=Math.min(lo[j],t);hi[j]=Math.max(hi[j],t)}}return hi.map((v,i)=>v-lo[i])}
 const vol=s=>s[0]*s[1]*s[2];let best=new T.Quaternion(),base=extent(best,1),score=vol(extent(best,stride));
 for(let degrees of [45,22.5,11.25,5.625,2.8125,1.40625,.703125])for(let pass=0;pass<3;pass++)for(let i=0;i<3;i++)for(let sign of [-1,1]){
  const q=new T.Quaternion().setFromAxisAngle(new V().setComponent(i,1),sign*degrees*Math.PI/180).multiply(best),value=vol(extent(q,stride));if(value<score){best=q;score=value}
 }
 const fit=extent(best,1);return (vol(fit)<vol(base)?fit:base).map(x=>x*scale)
}
$('tightBox').onclick=()=>{const a=assembly.items[assembly.selected],p=assembly.original,box=orientedBox(p,a?.start||0,a?.count||p.length/3,cad.scale);info('紧凑包围盒 · 近似',(a?a.name:'全部网格 · 含隐藏件')+'\n'+box.map(num).join(' × ')+(assembly.mm?' mm':' 模型单位')+'\n\n按原位置网格估算，非全局最小解。')};
