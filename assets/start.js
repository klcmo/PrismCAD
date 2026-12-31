// Home owns no document. Returning to it keeps the active model and camera alive.
let homeCopies=false;
function homeVisible(){return !$('startPage').hidden}
function refreshStart(){
 if(!homeVisible())return;
 let list=[];try{const raw=JSON.parse(Bridge.recents());if(Array.isArray(raw))list=raw.slice(0,3)}catch{}
 homeCopies=typeof savedRows!=='undefined'&&savedRows.length>0;
 if(homeCopies)list=savedRows.slice(0,3);
 $('shelfTitle').textContent=homeCopies?'已存图纸':'最近打开';
 const root=$('startRows');root.replaceChildren();root.hidden=!list.length;$('startEmpty').hidden=!!list.length;$('allRecent').hidden=!list.length;
 const remember=$('rememberFiles').checked;
 $('emptyLabel').textContent=remember?'暂无最近文件':'最近记录已关闭';
 $('emptyInfo').textContent=remember?'打开一张图，或先试试新手练习。':'可在右上角的看图设置中开启。';
 $('resumeDoc').hidden=!model;$('resumeName').textContent=model?title:'';
 for(const row of list){
  const el=document.createElement('button'),chip=document.createElement('span'),txt=document.createElement('span'),file=document.createElement('strong'),info=document.createElement('small'),arrow=document.createElement('span');
  el.className='docLink';chip.className='docType';txt.className='docCaption';arrow.className='nextIcon';arrow.textContent='›';
  const ext=(/\.([a-z0-9]{1,8})$/i.exec(row.name)||[])[1]?.toUpperCase()||'文件';
  chip.textContent=ext==='CATPART'?'CAT':ext.slice(0,3);chip.dataset.kind=/^(STEP|STP|IGS|IGES|BREP|CATPART|JT|PRT)$/.test(ext)?'cad':/^(DWG|DXF)$/.test(ext)?'draw':/^(PDF|SVG|PNG|WEBP|JPG|JPEG)$/.test(ext)?'page':'mesh';
  file.textContent=row.name;info.textContent=new Date(row.time).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})+(homeCopies||row.keep?'':' · 临时授权');
  if(typeof previewChip==='function')previewChip(chip,row.id);if(row.star)file.textContent='★ '+row.name;txt.append(file,info);el.append(chip,txt,arrow);el.onclick=homeCopies?()=>Bridge.openSaved(row.id):()=>Bridge.reopen(row.id);root.append(el);
 }
}
function goStart(){if(typeof stopSpin==='function')stopSpin();if(typeof saveDesk==='function')saveDesk();
 stopFlight();clearTimeout(delayedClick);quickTap=null;hideLens();
 if(immersive)compactView(false);
 $('docHeader').hidden=true;view.hidden=true;$('startPage').hidden=false;if(typeof syncAwake==='function')syncAwake();refreshStart();
}
function enterDrawing(){
 if(!model)return;
 if(typeof syncTools==='function')syncTools();$('startPage').hidden=true;$('docHeader').hidden=false;view.hidden=false;if(typeof syncAwake==='function')syncAwake();draw();
}
for(const id of ['recDlg','paper','prefsDlg'])$(id).addEventListener('close',refreshStart);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshStart()});
refreshStart();
