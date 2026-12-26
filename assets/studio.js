// Local glTF scene for display only. Keep the independent engineering mesh for tools.
let studioScene=null,artTicket=0;
function cleanupScene(root){if(!root)return;root.traverse(n=>{n.geometry?.dispose();for(let m of [].concat(n.material||[])){for(let v of Object.values(m))if(v?.isTexture){v.image?.close?.();v.dispose()}m.dispose()}})}
function studioInit(buf){const doc=currentDoc;doc.appearance.scene=null;let ticket=++artTicket;cleanupScene(studioScene);studioScene=null;$('artMode').disabled=true;if(!buf)return;
 let manager=new T.LoadingManager();manager.setURLModifier(uri=>{if(!/^(blob:|data:)/i.test(uri))throw Error('只允许内嵌资源');return uri});let loader=new window.LocalGltf(manager);
 loader.parseAsync(buf.buffer,'').then(g=>{if(ticket!==artTicket){cleanupScene(g.scene);return}let obj=g.scene,group=new T.Group();group.rotation.x=Math.PI/2;group.add(obj);group.updateMatrixWorld(true);let box=new T.Box3().setFromObject(group),scale=2/box.getSize(new V()).length();if(!(scale>0&&isFinite(scale))){cleanupScene(obj);return}group.scale.setScalar(scale);group.position.copy(box.getCenter(new V())).multiplyScalar(-scale);studioScene=new T.Scene();studioScene.add(group,new T.HemisphereLight(0xffffff,0xc0dfff,1.5));for(let [x,y,z,p] of [[3,-4,5,2.1],[-1,3,1,1.3]]){let l=new T.DirectionalLight(0xfffaf4,p);l.position.set(x,y,z);studioScene.add(l)}doc.appearance.scene=studioScene;$('artMode').disabled=false;if(!doc.restored&&!cad.tool&&cad.axis<0&&cad.mode==='edges'){$('style').value='original';setStyle()}}).catch(()=>{if(ticket===artTicket)done('原材质不兼容，已使用工程网格')})}
function engineeringMode(){if(cad.mode==='original'){$('style').value='edges';setStyle()}}
let floorGrid,lastTriad='';
// Screen-space orientation widget. Positive basis vectors use the view rotation only.
function drawTriad(on){
 const svg=$('triad');svg.toggleAttribute('hidden',!on); if(!on)return;
 const inv=camera.quaternion.clone().invert(),key=inv.toArray().join(',');if(key===lastTriad)return;lastTriad=key;
 const axes=['X','Y','Z'].map((text,i)=>{
  const p=new V().setComponent(i,1).applyQuaternion(inv);
  return {text,c:['#ff7776','#6af1aa','#6eb4ff'][i],x:p.x*41,y:-p.y*41,z:p.z};
 }).sort((a,b)=>a.z-b.z);
 let lines='',labels='',centers=[];
 for(const a of axes){
  const {x,y,c,z}=a,mag=Math.hypot(x,y),end=mag<11;
  lines+='<path d="M56 56 l'+(-x*.77)+' '+(-y*.77)+'" stroke="'+c+'" opacity=".54" stroke-width="2" stroke-dasharray="3 3"/>';
  let X=56+x,Y=56+y;
  if(end){X=56;Y=56}
  for(const b of centers){
   const dx=X-b.x,dy=Y-b.y,n=Math.hypot(dx,dy);if(n>=26)continue;
   const midX=(X+b.x)/2,midY=(Y+b.y)/2;
   const mx=midX-56,my=midY-56,len=Math.hypot(mx,my)||1,dir=dx*my-dy*mx>0?1:-1;
   const ux=dir*13*my/len,uy=-dir*13*mx/len;
   b.x=midX-ux;b.y=midY-uy;X=midX+ux;Y=midY+uy;
  }
  centers.push({...a,x:X,y:Y,end});
 }
 for(const {x,y,c,end,text,z} of centers){
  if(!end)lines+='<line x1="56" y1="56" x2="'+x+'" y2="'+y+'" stroke="'+c+'" stroke-width="3.2"/>';
  labels+='<circle cx="'+x+'" cy="'+y+'" r="'+(end?15:11.6)+'" fill="'+c+'" stroke="#101a26" stroke-width="1.5"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" font-size="'+(end?13:15)+'" font-weight="800" fill="#081627">'+text+(end?(z>0?'⊙':'⊗'):'')+'</text>';
 }
 svg.innerHTML=lines+'<circle cx="56" cy="56" r="3.5" fill="#eaf5ff"/>'+labels;
}
function guide(){
 drawTriad($('axisGuide').checked&&!flat);
 if(!$('grid').checked||flat){floorGrid?.removeFromParent();return}
 if(!floorGrid){
  floorGrid=new T.GridHelper(160,160,0xaadce9,0x7193ab);floorGrid.rotation.x=Math.PI/2;
  const colors=floorGrid.geometry.attributes.color;
  for(let j=0;j<colors.count;j++)if(Math.floor(j/4)%5===0)colors.setXYZ(j,.49,.72,.86);
  floorGrid.material.transparent=true;floorGrid.material.depthWrite=false;
  // Draw only on empty depth, including when the eye is below the grid plane.
  floorGrid.material.depthFunc=T.EqualDepth;
  floorGrid.material.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n gl_Position.z=gl_Position.w;')};
 }
 const root=cad.mode==='original'&&studioScene?studioScene:scene;
 const step=2**Math.floor(Math.log2((camera.right-camera.left)*51/lastW));
 const center=new V(0,0,(6-camera.near)/(camera.far-camera.near)*2-1).unproject(camera);
 floorGrid.material.opacity=.24+.22*Math.abs(Math.sin(pitch));
 floorGrid.scale.setScalar(step);floorGrid.position.set(Math.round(center.x/(5*step))*5*step,Math.round(center.y/(5*step))*5*step,-cad.extent.z-.002);
 if(floorGrid.parent!==root)root.add(floorGrid);
}
$('grid').onchange=$('axisGuide').onchange=draw;
