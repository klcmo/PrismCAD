// Field reading controls. Bookmarks hold camera coordinates only, never geometry.
function fieldHint(d,r){
 if(d.sheet){
  const unit=({1:'英寸',2:'英尺',5:'厘米',6:'米',7:'千米',14:'分米'})[d.sheet.ins];
  if(r.unit!==' mm')return (unit?'原图声明'+unit:'单位未指定')+' · 按图纸单位读数，请用已知长度校准';
  return d.sheet.nativeMM&&r.raw===d.mesh.r?'图纸毫米 · 请核对绘图比例':'已校准为毫米 · 仅适用于相同比例区域';
 }
 return (d.preview?'试读，可能缺件 · ':'')+(r.unit!==' mm'?'模型单位未确认':d.assumed?'毫米需复核':d.canBrep?'实体工具读取原件，取点为近似值':'网格近似，不作加工依据');
}
function validSpot(s){return s&&typeof s.name==='string'&&s.name.length<=24&&Array.isArray(s.cam)&&s.cam.length===5&&s.cam.every(Number.isFinite)&&s.cam[2]>=.1&&s.cam[2]<=500&&Math.abs(s.cam[3])<2000&&Math.abs(s.cam[4])<2000}
function fieldMenu(){
 const d=currentDoc,spots=d.spots||(d.spots=[]),list=$('spotList');list.replaceChildren();
 $('spotNote').textContent=fieldHint(d,ruler)+(d.sheet?.skip?' · 未展开 '+d.sheet.skip+' 项，点文件名查看':'');
 $('spotKeep').textContent=d.localId&&$('saveDesk').checked&&$('rememberFiles').checked?'随工作状态保存，仅恢复位置与缩放方向。':'仅本次打开有效，未启用工作状态保存。';
 $('spotAdd').disabled=spots.length>=8;
 spots.forEach((s,i)=>{
  const row=document.createElement('div'),go=document.createElement('button'),remove=document.createElement('button');
  row.className='row';go.style.cssText='flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis';go.textContent=s.name;
  go.onclick=()=>{if(d!==currentDoc)return;stopSpin();stopFlight();orbitAnchor=null;detailView=null;
   const [a,b,z,x,y]=s.cam,k=Math.min(lastW,lastH);yaw=a;pitch=b;zoom=z;panX=x*k;panY=y*k;$('fieldDlg').close();draw();saveDesk()};
  remove.textContent='移除';remove.onclick=()=>{spots.splice(i,1);saveDesk();fieldMenu()};row.append(go,remove);list.append(row);
 });
 if(!$('fieldDlg').open)$('fieldDlg').showModal();
}
$('spotAdd').onclick=()=>{
 const d=currentDoc,k=Math.min(lastW,lastH);if(!k||d.spots.length>=8)return;
 const input=$('spotName');d.spots.push({name:input.value.trim().slice(0,24)||'视图 '+(d.spots.length+1),cam:[yaw,pitch,zoom,panX/k,panY/k]});input.value='';saveDesk();fieldMenu();
};
function syncAwake(){try{Bridge.keepAwake(!!model&&!homeVisible()&&!document.hidden&&$('fieldAwake').checked)}catch{}}
$('fieldAwake').onchange=syncAwake;
document.addEventListener('visibilitychange',syncAwake);
window.prismLite=false;window.prismLost=false;
function fieldTrim(){window.prismLite=true;stopSpin();saveDesk();renderer.renderLists?.dispose();if(!document.hidden)draw()}
renderer.domElement.addEventListener('webglcontextlost',event=>{
 event.preventDefault();window.prismLost=true;stopFlight();stopSpin();saveDesk();$('fieldLost').hidden=false;
});
renderer.domElement.addEventListener('webglcontextrestored',()=>{
 window.prismLost=false;window.prismLite=true;lastW=lastH=0;$('fieldLost').hidden=true;draw();done('图形已恢复 · 本次使用省显存显示');
});
