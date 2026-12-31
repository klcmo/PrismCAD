// Render-only crease normals. Keep the export session and positions unchanged.
const V=T.Vector3;
function finishMesh(g,items=[{first:0,start:0,count:g.index.count,closed:true}]){
 const p=g.attributes.position.array, idx=g.index.array,n=idx.length, normals=new Float32Array(n*3),face=new Float32Array(n),ids=new Uint32Array(n),rep=new Map(),head=new Int32Array(p.length/3).fill(-1),next=new Int32Array(n),groups=new Int32Array(n),sum=new Float32Array(n*3);
 const a=new V(),b=new V(),c=new V(),u=new V(),v=new V(),z=new V(),q=new V();
 let part=0;for(let i=0;i<p.length;i+=3){let key;while(part+1<items.length&&items[part+1].first<=i/3){part++;rep.clear()}
 key=Math.round(p[i]*500000)+','+Math.round(p[i+1]*500000)+','+Math.round(p[i+2]*500000);let h=rep.get(key);if(h===undefined){h=i/3;rep.set(key,h)}head[i/3]=h}
 for(let i=0;i<n;i++)ids[i]=head[idx[i]];rep.clear();head.fill(-1);
 function add(i,A,B,C){let k=ids[i],j=head[k];while(j!==-1&&z.dot(q.fromArray(face,j-j%3))<.766044)j=next[j];if(j<0){j=i;next[j]=head[k];head[k]=j}groups[i]=j;u.subVectors(B,A);v.subVectors(C,A);let w=u.angleTo(v);sum[j*3]+=z.x*w;sum[j*3+1]+=z.y*w;sum[j*3+2]+=z.z*w}
 for(let i=0;i<n;i+=3){a.fromArray(p,3*idx[i]);b.fromArray(p,3*idx[i+1]);c.fromArray(p,3*idx[i+2]);z.crossVectors(u.subVectors(b,a),v.subVectors(c,a)).normalize().toArray(face,i);add(i,a,b,c);add(i+1,b,c,a);add(i+2,c,a,b)}
 for(let i=0;i<n;i++)q.fromArray(sum,groups[i]*3).normalize().toArray(normals,3*i);
 let size=1;while(size<1.6*n)size*=2;const slots=new Uint32Array(size),ends=new Uint32Array(n*2);let used=0;
 function end(i){return i%3===2?i-2:i+1}
 function edge(i){ends[used++]=i;ends[used++]=end(i)}
 part=0;
 for(let i=0;i<n;i++){while(part+1<items.length&&items[part+1].start<=i)part++;let x=ids[i],y=ids[end(i)];if(x===y){items[part].closed=false;continue}let s=(Math.imul(Math.min(x,y),73856093)^Math.imul(Math.max(x,y),19349663))&(size-1);while(slots[s]){let j=(slots[s]&2147483647)-1;if((ids[j]===x&&ids[end(j)]===y)||(ids[j]===y&&ids[end(j)]===x)){if(slots[s]>=2147483648||ids[j]===x)items[part].closed=false;if(slots[s]<2147483648&&u.fromArray(face,i-i%3).dot(v.fromArray(face,j-j%3))<.766044)edge(i);slots[s]|=2147483648;break}s=(s+1)&(size-1)}if(!slots[s])slots[s]=i+1}
 for(let s of slots)if(s&&s<2147483648){edge(s-1);let l=0,h=items.length;while(l+1<h){let m=(l+h)>>1;if(items[m].start<=s-1)l=m;else h=m}items[l].closed=false}
 const outline=new T.BufferGeometry();outline.setAttribute('position',g.attributes.position);outline.setIndex(new T.BufferAttribute(ends.slice(0,used),1));const surface=g.toNonIndexed();outline.setAttribute("position",surface.attributes.position);surface.setAttribute('normal',new T.BufferAttribute(normals,3));return {surface,outline}
}
// Large meshes: avoid point-string maps, per-corner normal accumulators and edge hashes.
function lightMesh(g,items){
 for(const item of items)item.closed=false;
 const surface=g.index?g.toNonIndexed():g,outline=new T.BufferGeometry();
 outline.setAttribute('position',new T.BufferAttribute(new Float32Array(0),3));outline.setIndex([]);
 return {surface,outline};
}
// Cluster positions for a transient navigation-only proxy. Never use it for picking, analysis or export.
function motionProxy(g){
 const p=g.attributes.position.array,keys=new Int32Array(64**3),v=new Float32Array(3*keys.length),ix=new Uint32Array(720000);let n=0,k=0;
 const q=x=>Math.max(0,Math.min(63,Math.floor((x+1)*32)));
 function id(i){let j=q(p[i])+64*q(p[i+1])+4096*q(p[i+2]);if(!keys[j]){v[3*n]=p[i];v[3*n+1]=p[i+1];v[3*n+2]=p[i+2];keys[j]=++n}return keys[j]-1}
 for(let i=0;i<p.length;i+=9){let a=id(i),b=id(i+3),c=id(i+6);if(a===b||a===c||b===c)continue;if(k+3>ix.length)return null;ix[k++]=a;ix[k++]=b;ix[k++]=c}
 if(k<36||k*6>p.length)return null;
 const out=new T.BufferGeometry();out.setAttribute('position',new T.BufferAttribute(v.slice(0,n*3),3));out.setIndex(new T.BufferAttribute(ix.slice(0,k),1));return out;
}
let proxyFrame=false,proxyTimer;
function movingDraw(){
 if(!cad.proxy||cad.axis>=0||cad.tool||cad.mode==='original'||assembly.selected>=0||$('quality').value==='high')return draw();
 proxyFrame=true;try{draw()}finally{proxyFrame=false}clearTimeout(proxyTimer);proxyTimer=setTimeout(draw,125);
}
const cad={mode:'edges',scale:1,unit:'',tool:'',pts:[],snap:true,axis:-1,sign:1,edges:null,section:null,plane:new T.Plane(),ao:renderer.capabilities.isWebGL2,smooth:true};
renderer.localClippingEnabled=true;
let pickedPatch=null;
function clearPatch(){if(pickedPatch){scene.remove(pickedPatch);pickedPatch.geometry.dispose();pickedPatch.material.dispose();pickedPatch=null}}
function showPatch(p){clearPatch();if(!p){draw();return}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p.positions,3));g.setIndex(new T.BufferAttribute(p.indices,1));const {mid,r}=currentDoc.mesh;g.translate(-mid.x,-mid.y,-mid.z);g.scale(1/r,1/r,1/r);
 pickedPatch=new T.Mesh(g,new T.MeshBasicMaterial({color:0xffac38,transparent:true,opacity:.63,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));pickedPatch.renderOrder=3;scene.add(pickedPatch);draw()}
function disposeAux(){clearCap();cad.ghostMaterial?.dispose();cad.ghostMaterial=null;clearTimeout(proxyTimer);cad.proxy?.dispose();cad.proxy=null;clearPatch();for(let obj  of [cad.edges,cad.section])if(obj){scene.remove(obj);obj.geometry.dispose();obj.material.dispose()}cad.edges=cad.section=null}
function setupCad(m,r){disposeAux(); assembly=null;for(let k of ["look","measure","slice","parts"])$(k+"Btn").classList.remove("active","live");$("flip").disabled=$("cutat").disabled=true;$("cutlabel").textContent="仅改变显示，不修改模型";Object.assign(cad,{scale:r,unit:currentDoc.unit,tool:'',pts:[],axis:-1,sign:1,mode:'edges',smooth:true});$('unfold').hidden=true;$('panel').hidden=true;$('compass').toggleAttribute('hidden',flat);$('marks').replaceChildren();$('tab').hidden=flat;$('style').value='edges';$('method').value='dist';$('cutaxis').value='-1';$('cutat').value=50;$('flip').textContent='反向';$('smooth').checked=true;$('shade').checked=cad.ao;$('shade').disabled=!renderer.capabilities.isWebGL2;$('snap').checked=cad.snap;
 cad.large=!!currentDoc.mesh.large;$('smooth').disabled=cad.large;
 if(flat)return;let old=model.geometry,items=rangesFor(m),{surface,outline}=(cad.large?lightMesh:finishMesh)(old,items);model.geometry=surface;if(old!==surface)old.dispose();
 if(cad.large){$('smooth').checked=false;$('style').value='solid';$('shade').checked=false; $('tag').textContent+=' · 轻量';if(items.length===1)cad.proxy=motionProxy(surface)}
 surface.computeBoundingBox();surface.computeBoundingSphere();cad.extent=surface.boundingBox.max.clone();cad.edges=new T.LineSegments(outline,new T.LineBasicMaterial({color:0x122633}));scene.add(cad.edges);beginAssembly(m,items);setStyle(false)}
function setStyle(redraw=true){if(flat||!model)return;let mode=cad.mode=$('style').value,mat=model.material;cad.smooth=$('smooth').checked;cad.ao=$('shade').checked;mat.flatShading=!cad.smooth;mat.wireframe=mode==='wire';mat.transparent=mode==='glass';mat.opacity=mat.transparent?.31:1;mat.depthWrite=!mat.transparent;mat.vertexColors=mode!=='hide'&&!!model.geometry.attributes.color;mat.color.setHex(mode==='hide'?0x0f1824:mat.vertexColors?0xffffff:assembly.selected>=0?0xff7b12:0x98cbe0);mat.emissive.setHex(mode==='hide'?0x101924:0x000000);mat.metalness=.08;mat.roughness=.56;mat.polygonOffset=cad.edges.visible=['edges','hide','glass'].includes(mode);mat.polygonOffsetFactor=1;mat.polygonOffsetUnits=2;cad.edges.material.color.setHex(mode==='hide'?0xe0f6ff:mode==='glass'?0x65ebdd:0x132d41);cad.edges.material.depthWrite=mode!=='glass';mat.needsUpdate=true;if(redraw)draw()}
// Orthographic ambient occlusion and view-dependent contours, evaluated in screen space.
let effects,postFailed=false;
function post(w,h){let mode=cad.mode,line=mode==='edges'||mode==='hide';if(postFailed||flat||!renderer.capabilities.isWebGL2||['wire','glass'].includes(mode)||(!cad.ao&&!line)){renderer.render(scene,camera);return}
 if(!effects){let target=new T.WebGLRenderTarget(1,1,{depthTexture:new T.DepthTexture(1,1),samples:0});let pass=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,2),uniforms={img:{value:target.texture},depthMap:{value:target.depthTexture},px:{value:new T.Vector2()},gain:{value:1},style:{value:0},ao:{value:1}};
 let material=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader:`varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`varying vec2 uv0;uniform sampler2D img,depthMap;uniform vec2 px;uniform float gain,style,ao;
 float dz(vec2 offset,float d){return (d-texture2D(depthMap,uv0+offset*px).x)*gain;}
 void main(){vec4 col=texture2D(img,uv0);float d=texture2D(depthMap,uv0).x;
 vec2 h=vec2(px.x,0.),v=vec2(0.,px.y);
 vec4 neighbors=.25*(texture2D(img,uv0-h)+texture2D(img,uv0+h)+texture2D(img,uv0-v)+texture2D(img,uv0+v));
 if(d>=.99999&&col.a>.001){gl_FragColor=col;
 #include <colorspace_fragment>
 return;}
 if(d>=.99999){gl_FragColor=vec4((style>1.5?vec3(.84,.95,1.):style>.5?vec3(.08,.16,.21):vec3(.56,.78,.87))*neighbors.a*.58,neighbors.a*.58);return;}
 float occ=0.,border=0.;
 for(int i=0;i<4;i++){float a=float(i)*.785398;vec2 dir=vec2(cos(a),sin(a));float l=dz(dir*1.55,d),r=dz(-dir*1.55,d);border=max(border,smoothstep(4.,16.,-min(l,r)-abs(max(l,r))*.65));if(ao>.5){for(int j=0;j<3;j++){float radius=3.+float(j*j)*3.;vec2 v=dir*radius;float x=dz(v,d)/radius,y=dz(-v,d)/radius;occ+=clamp((x+y)*.65-.045,0.,1.)*(1.-smoothstep(3.,9.,max(abs(x),abs(y))));}}}
 float contrast=length(neighbors.rgb-col.rgb);if(neighbors.a>.99)col.rgb=mix(col.rgb,neighbors.rgb,.16*smoothstep(.04,.35,contrast));col.rgb*=1.-.58*occ/12.;if(style>.5)col.rgb=mix(col.rgb,style>1.5?vec3(.72,.91,1.):vec3(.005,.021,.046),border);gl_FragColor=col;
 #include <colorspace_fragment>
 gl_FragColor*=.42+.58*neighbors.a;
 }`});pass.add(new T.Mesh(new T.PlaneGeometry(2,2),material));effects={target,pass,cam,uniforms}}
 let {target,pass,cam,uniforms:s}=effects;let W=renderer.domElement.width,H=renderer.domElement.height;if(target.width!==W||target.height!==H)target.setSize(W,H);s.px.value.set(1/W,1/H);s.gain.value=(camera.far-camera.near)*W/(camera.right-camera.left);s.style.value=mode==='hide'?2:line?1:0;s.ao.value=cad.ao&&mode!=='hide'?1:0;renderer.setRenderTarget(target);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(pass,cam)}
// Assemble only simple closed contours. Nested loops become cut-outs, not solid disks.
function capGeometry(seg,axis,d){
 if(!seg.length||seg.length>90000)return null;
 const u=(axis+1)%3,v=(axis+2)%3,map=new Map();
 function at(i){const a=seg[i+u],b=seg[i+v],key=Math.round(a*1e6)+':'+Math.round(b*1e6);let p=map.get(key);if(!p){p={xy:new T.Vector2(a,b),next:[]};map.set(key,p)}return p}
 for(let i=0;i<seg.length;i+=6){let a=at(i),b=at(i+3);if(a===b)continue;a.next.push(b);b.next.push(a)}
 const loops=[];
 for(let start of map.values()){
  if(start.seen||!start.next.length)continue;let p=start,prev=null,pts=[];
  do{if(p.next.length!==2||p.seen)return null;pts.push(p.xy);p.seen=true;let q=p.next[0]===prev?p.next[1]:p.next[0];prev=p;p=q}while(p!==start);
  const area=Math.abs(T.ShapeUtils.area(pts));if(pts.length>2&&area>1e-12)loops.push({pts,area,parent:null,depth:0});if(loops.length>256)return null;
 }
 function inside(p,a){let inLoop=false;for(let i=0,j=a.length-1;i<a.length;j=i++){let s=a[i],t=a[j];if((s.y>p.y)!==(t.y>p.y)&&p.x<(t.x-s.x)*(p.y-s.y)/(t.y-s.y)+s.x)inLoop=!inLoop}return inLoop}
 loops.sort((a,b)=>b.area-a.area);
 for(let i=0;i<loops.length;i++){let a=loops[i];for(let j=i-1;j>=0;j--)if(inside(a.pts[0],loops[j].pts)){a.parent=loops[j];a.depth=a.parent.depth+1;break}}
 const out=[];for(let a of loops){if(a.depth%2)continue;const holes=loops.filter(b=>b.parent===a).map(b=>b.pts),all=a.pts.concat(...holes);const fillFaces=T.ShapeUtils.triangulateShape(a.pts,holes);
  for(const tri of fillFaces)for(const i of tri){let p=all[i],q=[0,0,0];q[axis]=d;q[u]=p.x;q[v]=p.y;out.push(...q)}}
 if(!out.length)return null;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(out,3));return g;
}
function clearCap(){if(cad.cap){scene.remove(cad.cap);cad.cap.geometry.dispose();cad.cap.material.dispose();cad.cap=null}}
$('capFill').onchange=()=>{if(cad.axis>=0)section()};
function section(){if(!model||flat)return;clearCap();let axis=cad.axis=+$('cutaxis').value;let active=axis>=0;$('sliceBtn').hidden=!active&&$('firstTool').value!=='sliceBtn';$("sliceBtn").classList.toggle("live",active);for(let id of ['cutat','flip'])$(id).disabled=!active;let mark=$('cutlabel');if(cad.section){scene.remove(cad.section);cad.section.geometry.dispose();cad.section.material.dispose();cad.section=null}
 let clips=active?[cad.plane]:[];for(let m of [model.material,cad.edges.material]){m.clippingPlanes=clips;m.needsUpdate=true}
 if(active){let t=+$('cutat').value/100,d=cad.extent.getComponent(axis)*(2*t-1);mark.textContent='距最小端 '+num((cad.extent.getComponent(axis)+d)*cad.scale)+cad.unit+' · '+Math.round(t*100)+'%';cad.plane.normal.set(0,0,0).setComponent(axis,cad.sign);cad.plane.constant=-d*cad.sign;
 let p=model.geometry.attributes.position.array,seg=[];function cross(i,j){if(seg.length>=1200000)return;let x=p[i+axis]-d,y=p[j+axis]-d;if((x<0)===(y<0))return;let t=x/(x-y);seg.push(p[i]+(p[j]-p[i])*t,p[i+1]+(p[j+1]-p[i+1])*t,p[i+2]+(p[j+2]-p[i+2])*t)}
 for(let i=0;i<p.length;i+=9){cross(i,i+3);cross(i+3,i+6);cross(i+6,i)}if(seg.length>=1200000){seg=[];mark.textContent='交线过多，仅裁切显示'}let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(seg,3));cad.section=new T.LineSegments(geo,new T.LineBasicMaterial({color:0xffac47,depthWrite:false}));cad.section.renderOrder=4;scene.add(cad.section);if($('capFill').checked&&seg.length){const cap=capGeometry(seg,axis,d);if(cap){cad.cap=new T.Mesh(cap,new T.MeshBasicMaterial({color:0xf1a14b,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));scene.add(cad.cap)}else mark.textContent+=' · 仅轮廓'}
 }else mark.textContent='仅改变显示，不修改模型';clearPoints();draw()}
const num=n=>String(+n.toPrecision(5));
function solve(mode,P,scale,unit){let [a,b,c]=P;if(mode==='dist')return {text:'距离 ≈ '+num(a.distanceTo(b)*scale)+unit};let x=a.clone().sub(b),y=c.clone().sub(b);if(Math.min(x.lengthSq(),y.lengthSq())<1e-15)return {text:'选点重合，请重新取点'};if(mode==='angle')return {text:'∠ABC ≈ '+num(x.angleTo(y)*180/Math.PI)+'°'};
 let normal=x.clone().cross(y),n=normal.lengthSq();if(n<1e-7*x.lengthSq()*y.lengthSq())return {text:'三点接近共线，请重新取点'};let center=y.clone().cross(normal).multiplyScalar(x.lengthSq()).add(normal.clone().cross(x).multiplyScalar(y.lengthSq())).multiplyScalar(.5/n).add(b);let rad=center.distanceTo(a);let u=a.clone().sub(center),v=normal.normalize().cross(u),ring=[];for(let i=0;i<=96;i++){let s=i*Math.PI/48;ring.push(center.clone().addScaledVector(u,Math.cos(s)).addScaledVector(v,Math.sin(s)))}return {text:'Ø ≈ '+num(2*rad*scale)+' · R ≈ '+num(rad*scale)+unit,ring,center}}
const ray=new T.Raycaster(),pointer=new T.Vector2();
function project(p){let v=p.clone().project(camera);return [(v.x+1)*lastW*.5,(1-v.y)*lastH*.5]}
function cast(x,y){pointer.set(2*x/lastW-1,1-2*y/lastH);ray.setFromCamera(pointer,camera);return ray.intersectObject(model,false).find(h=>cad.axis<0||cad.plane.distanceToPoint(h.point)>=-1e-6)}
function hint(t){if($('result').textContent!==t)$('result').textContent=t;if(!$('unfold').hidden)compactLabel()}
function clearPoints(){if(typeof resetRuler==='function')resetRuler();cad.pts=[];cad.lastKind='';overlay()}
function overlay(){let canvas=$('marks'),ctx=canvas.getContext('2d');let ratio=renderer.getPixelRatio();if(canvas.width!==renderer.domElement.width||canvas.height!==renderer.domElement.height){canvas.width=renderer.domElement.width;canvas.height=renderer.domElement.height}ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,lastW,lastH);if(typeof plotFrame==='function')plotFrame();if(flat&&typeof labels2D==='function')labels2D(ctx);if(typeof rulerOverlay==='function')rulerOverlay(ctx)}
const faces=[['右',0,1,Math.PI/2,0],['左',0,-1,-Math.PI/2,0],['后',1,1,Math.PI,0],['前',1,-1,0,0],['上',2,1,0,Math.PI/2-1e-7],['下',2,-1,0,-Math.PI/2+1e-7]];
function cube(){
 const eye=camera.position.clone().normalize(),inv=camera.quaternion.clone().invert();let shapes='',labels='';
 const proj=v=>{const p=v.clone().applyQuaternion(inv);return [42+p.x*21,42-p.y*21]};
 faces.forEach(([text,i,s],j)=>{const n=new V().setComponent(i,s),factor=eye.dot(n);if(factor<.02)return;
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>proj(n.clone().setComponent((i+1)%3,a).setComponent((i+2)%3,b)));
 shapes+=`<polygon data-face="${j}" points="${corners.join(' ')}" stroke="#a4e7db" fill="${['#265267','#20364c','#267165'][i]}"/>`;
 const [cx,cy]=proj(n),font=Math.min(12,Math.max(9,42*factor-1));let x=cx,y=cy;
 if(factor<.20)return;if(factor<.25){x+=Math.sign(cx-42)*Math.max(0,6-21*factor);y+=Math.sign(cy-42)*Math.max(0,6-21*factor)}
 labels+=`<text x="${x}" y="${y+font*.34}" fill="#fff" stroke="#112635" paint-order="stroke" stroke-width="1.35" font-weight="600" text-anchor="middle" font-size="${font}" pointer-events="none">${text}</text>`});$('compass').innerHTML=shapes+labels
}
// Keep pointer capture on the SVG root: its faces are redrawn on every frame.
(function bindViewCube(el){
 let press=null,hold,slot=null,frame=0;
 const clamp=(x,max)=>Math.max(0,Math.min(max,x));
 function bounds(){const r=view.getBoundingClientRect(),q=el.getBoundingClientRect(),panel=$('panel');let bottom=r.height-60;if(!panel.hidden)bottom=Math.min(bottom,panel.getBoundingClientRect().top-r.top-4);return {x:Math.max(0,r.width-q.width-6),y:Math.max(0,bottom-q.height-4)}}
 function place(){if(!slot||flat||!model)return;let b=bounds();el.style.right='auto';el.style.left=(3+b.x*slot.x)+'px';el.style.top=(2+b.y*slot.y)+'px'}
 function paintLater(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw()})}
 function clear(){clearTimeout(hold);press=null;el.classList.remove('moving')}
 el.oncontextmenu=e=>e.preventDefault();el.onclick=e=>{e.preventDefault();e.stopPropagation()};
 el.onpointerdown=e=>{
  if(!model||flat||press||e.button!==0||e.isPrimary===false)return;e.preventDefault();e.stopPropagation();
  const r=view.getBoundingClientRect(),q=el.getBoundingClientRect();press={id:e.pointerId,x:e.clientX,y:e.clientY,dx:q.left-r.left-3,dy:q.top-r.top-2,face:e.target.dataset.face,mode:'tap',a:yaw,b:pitch};
  el.setPointerCapture(e.pointerId);hold=setTimeout(()=>{if(press&&press.mode==='tap'){press.mode='move';el.classList.add('moving')}},420)
 };
 el.onpointermove=e=>{
  if(!press||press.id!==e.pointerId)return;e.preventDefault();let dx=e.clientX-press.x,dy=e.clientY-press.y;
  if(press.mode==='tap'){if(Math.hypot(dx,dy)<5)return;clearTimeout(hold);press.mode='rotate'}
  if(press.mode==='move'){let b=bounds();slot={x:clamp(press.dx+dx,b.x)/(b.x||1),y:clamp(press.dy+dy,b.y)/(b.y||1)};place();return}
  yaw=press.a-dx*.016;pitch=Math.max(-1.5707962,Math.min(1.5707962,press.b+dy*.016));paintLater()
 };
 el.onpointerup=e=>{if(!press||press.id!==e.pointerId)return;let p=press;clear();if(p.mode==='tap'){let f=faces[p.face];flyTo(f?f[3]:.58,f?f[4]:.68,zoom,panX,panY,300)}};
 el.onpointercancel=el.onlostpointercapture=e=>{if(press&&press.id===e.pointerId)clear()};
 if(window.ResizeObserver){let observer=new ResizeObserver(place);observer.observe(view);observer.observe($('panel'));observer.observe(el)}window.addEventListener('resize',place);
 $('cubeHome').onclick=()=>{clear();slot=null;el.style.left=el.style.top=el.style.right='';$('dlg').close()};
})($('compass'));

function compactLabel(){
 const name={coords:'坐标',look:'显示',parts:'装配',measure:'测量',slice:'剖切'}[cad.tool];
 $('unfold').textContent='⌃ '+name+(cad.tool==='measure'?' · '+$('result').textContent:cad.tool==='coords'?' · '+$('frameTip').textContent:'');
}
$('fold').onclick=()=>{compactLabel();$('panel').hidden=true;$('unfold').hidden=false};
$('unfold').onclick=()=>{$('unfold').hidden=true;$('panel').hidden=false;$('panel').scrollTop=0};
function panel(key){if(typeof stopSpin==='function')stopSpin();if(typeof resetDrawer==='function')resetDrawer();if(key==='measure'&&assembly?.ghost!=null){assembly.ghost=null;summary();draw()}if(pickedPatch){clearPatch();draw()}if(key&&key===cad.tool&&!$('unfold').hidden)return $('unfold').onclick();$('unfold').hidden=true;$('panel').scrollTop=0;if(key&&key!=='look'&&typeof engineeringMode==='function')engineeringMode();if((key==='measure'||key==='coords'||key==='slice')&&assembly?.amount)spread(0);if(key==='parts'&&cad.mode==='hide'){$('style').value='edges';setStyle()}cad.tool=cad.tool===key?'':key;$('coords').hidden=cad.tool!=='coords';for(let name of ['look','measure','slice','parts']){$(name).hidden=name!==cad.tool;$(name+'Btn').classList.toggle('active',name===cad.tool||(name==='look'&&cad.tool==='coords'))}$('toolName').textContent=({coords:'坐标系',look:'视图',parts:'装配',slice:'剖切',measure:'测量'})[cad.tool]||'';$('panel').hidden=!cad.tool;if(typeof partDockState==='function')partDockState();overlay()}
for(let k of ['look','measure','slice','parts'])$(k+'Btn').onclick=()=>panel(k);$('dismiss').onclick=()=>panel('');$('style').onchange=$('smooth').onchange=$('shade').onchange=()=>setStyle();$('method').onchange=$('erase').onclick=clearPoints;$('snap').onchange=()=>cad.snap=$('snap').checked;$('cutaxis').onchange=section;$('flip').onclick=()=>{cad.sign*=-1;$('flip').textContent=cad.sign<0?'正向':'反向';section()};let cutFrame;$('cutat').oninput=()=>{cancelAnimationFrame(cutFrame);cutFrame=requestAnimationFrame(section)};
let tapStart;const surface=renderer.domElement;

$('views').onchange=()=>{let id=$('views').value;if(id!=='')fitSmooth(faces[+id][3],faces[+id][4]);$('views').value='';panel('')};
renderer.domElement.addEventListener('webglcontextrestored',()=>{effects=null;postFailed=true;cad.ao=false;$('shade').checked=false;$('shade').disabled=true;requestAnimationFrame(draw)});
function paint(w,h){if(proxyFrame&&cad.proxy){const g=model.geometry;model.geometry=cad.proxy;try{renderer.render(scene,camera)}finally{model.geometry=g}return}
 if(typeof guide==='function'){guide();if(studioScene&&cad.mode==='original'){renderer.render(studioScene,camera);return}}try{if(assembly?.ghost!=null)paintGhost(()=>renderer.render(scene,camera));else post(w,h)}catch(e){postFailed=true;renderer.setRenderTarget(null);renderer.render(scene,camera);$('shade').checked=false;$('shade').disabled=true;console.warn(e)}}
