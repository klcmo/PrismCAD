// Local copies are independent of recent provider permissions and cached thumbnails.
let savedRows=[];
function fileSize(n){return n>=1048576?(n/1048576).toFixed(1)+' MB':Math.ceil(n/1024)+' KB'}
function fileHeader(){
 $('savedTab').classList.toggle('active',inSaved);$('historyTab').classList.toggle('active',!inSaved);
 $('savedSummary').hidden=!inSaved;$('clearRec').hidden=inSaved;
 $('fileNote').textContent=inSaved?'卸载会删除本地副本，重要文件请另存。':'清空记录不删除文件。';
 $('spaceUsed').textContent=fileSize(savedRows.reduce((n,r)=>n+r.size,0))+' / 1 GB';
}
function refreshLibrary(){try{Bridge.requestSaved()}catch{}}
function receiveSaved(rows){
 savedRows=rows;const n=rows.length,enabled=$('autoFile').checked;
 $('homeSaved').textContent=(n?n+' 份 · ':'')+(enabled?'自动保存':'自动保存关闭');
 if($('recDlg').open&&inSaved)library();refreshStart();
}
function manageLibrary(enabled){
 $('recDlg').classList.toggle('managing',enabled);
 $('manageFiles').textContent=enabled?'完成':'管理';$('manageFiles').setAttribute('aria-pressed',String(enabled));
}
function switchFiles(saved){manageLibrary(false);inSaved=saved;$('libSearch').value='';$('onlyStar').checked=false;library();$('recentRows').scrollTop=0;$('recDlg').scrollTop=0}
function showFiles(saved){switchFiles(saved);if(saved)refreshLibrary()}
function confirmCopy(row){
 $('copyName').textContent=row.name+' · '+fileSize(row.size);
 $('confirmCopy').onclick=()=>{
  const ok=Bridge.removeSaved(row.id);$('removeCopy').close();
  if(ok){receiveSaved(savedRows.filter(v=>v.id!==row.id));refreshLibrary()}
  else $('fileNote').textContent='删除失败，请重新打开文件库。';
 };
 $('removeCopy').showModal();
}
function fileToggle(value){$('autoFile').checked=$('libraryAuto').checked=value;receiveSaved(savedRows)}
for(const id of ['autoFile','libraryAuto'])$(id).onchange=e=>{Bridge.setAutoFile(e.target.checked);fileToggle(e.target.checked)};
try{fileToggle(Bridge.autoFile());refreshLibrary()}catch{}
function partDockState(){
 const dock=$('partDock');dock.hidden=true;
 if(flat||!assembly||cad.tool||cad.mode==='original')return;
 const item=assembly.items[assembly.selected],many=assembly.items.length>1;
 const changed=many&&(assembly.amount>0||assembly.items.some(p=>!p.visible));
 if(!item&&!changed)return;
 dock.hidden=false;$('pickedName').textContent=item?'已选：'+item.name:'已隐藏部分零件或展开装配';
 $('dockSolo').hidden=!item||!item.visible||!many;$('dockHide').hidden=!item||!many;
 $('dockHide').textContent=item&&!item.visible?'显示':'隐藏';$('dockReset').hidden=!changed;
 $('dockInfo').hidden=$('dockClear').hidden=!item;
}
function syncTools(){
 partDockState();
 $('quickFind').hidden=!flat;
 $('partsBtn').title='选零件、隐藏、隔离与爆炸图';
 $('menuDlg').dataset.mode=flat?'2':'3';
 $('toolQuery').placeholder=flat?'搜功能：量孔径、找文字、校准比例':'搜功能：量距离、调画质、剖切';
}
function toolMatch(q,title,words=''){
 const clean=s=>s.toLowerCase().replace(/[\s，、。？?]/g,'').replace(/怎么|如何|我要|想要|帮我|一下|哪里|在哪/g,'');
 const query=clean(q),hay=clean(title+words);return !query||hay.includes(query)||[...query].every(ch=>hay.includes(ch));
}
let toolPage=0;
function toolSection(n){
 toolPage=n;$('toolQuery').value='';filterTools();
}
function filterTools(){
 const q=$('toolQuery').value.trim(),mode=flat?'2':'3';let header,count=0;
 const tabs=$('toolTabs');tabs.hidden=!!q;
 Array.from(tabs.children).forEach((tab,i)=>{tab.classList.toggle('active',i===toolPage);tab.setAttribute('aria-pressed',String(i===toolPage))});
 for(const b of $('toolGrid').children){
  if(b.tagName==='H3'){header=b;b.hidden=true;continue}
  const kind=b.dataset.kind,applicable=!kind||kind===mode||(kind==='many'&&!flat&&assembly?.items.length>1);
  b.hidden=(!q&&Number(header.dataset.section)!==toolPage)||!applicable||(b.id==='solidBtn'&&!currentDoc.canBrep)||!toolMatch(q,b.textContent,(b.dataset.words||'')+(header?.textContent||''));
  if(!b.hidden){header.hidden=false;count++}
 }
 $('toolEmpty').hidden=!!count;$('menuDlg').scrollTop=0;
}
function toolBox(){
 toolSection(0);$('menuDlg').showModal();$('menuDlg').scrollTop=0;
}
function ensurePanel(key){
 if(cad.tool!==key)panel(key);else if(!$('unfold').hidden)$('unfold').onclick();
}
function useMeasure(mode){
 $('menuDlg').close();ensurePanel('measure');const select=$('method');
 const option=Array.from(select.options).find(o=>o.value===mode&&!o.hidden&&!o.disabled);
 if(!option)return done('当前图纸不支持这种测量');
 if(select.value!==mode){select.value=mode;select.onchange()}
 $('panel').scrollTop=0;
}
function toolPanel(key,id){
 $('menuDlg').close();ensurePanel(key);
 if(key==='coords')frameAction('idle');
 const el=$(id);el.scrollIntoView({block:'nearest'});
 if(el.tagName==='SELECT'||id==='treeOpen')return el.click();
 if(id==='isolate'&&assembly.selected>=0)return el.click();
 if(id==='calibrate'&&!el.disabled)return el.click();
 el.classList.add('toolFocus');setTimeout(()=>el.classList.remove('toolFocus'),2400);
 const help={isolate:'先点选一个零件，再点「隔离」',explode:'拖动「拆开看」滑块分开零件',calibrate:'先量一段已知长度，再点「校准」',readXYZ:'点「点坐标」，再点模型表面'};
 if(help[id])done(help[id]);
}
