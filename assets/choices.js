// Keep original selects as the source of truth, including dynamically added formats.
(()=>{
 const sheet=document.createElement('dialog');
 if(!sheet.showModal)return;
 sheet.id='choiceVeil';const card=document.createElement('section');card.id='choices';sheet.append(card);sheet.setAttribute('aria-labelledby','choiceTitle');
 card.innerHTML='<div class="choiceHead"><strong id="choiceTitle"></strong><button type="button" aria-label="关闭选择面板">取消</button></div><div class="choiceList"></div>';
 document.body.append(sheet);
 const list=card.lastElementChild;
 const titles={finishPreset:'材质预设',libSort:'文件排序',uiTheme:'界面主题',firstTool:'常用工具置前',secAxis:'截面方向',draftView:'工程图视角',penTool:'批注工具',penColor:'批注颜色'};
 const hints={original:'使用文件自带的材质',edges:'同时显示实体和轮廓边线',solid:'只显示着色表面',hide:'隐藏被遮挡的边线',glass:'透过外壳查看内部结构',wire:'查看三角网格'};
 const paths={edges:'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10',solid:'M3 7l9-5 9 5v10l-9 5-9-5z',hide:'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10',glass:'M2 3h14v14H2z M8 8h14v14H8z',wire:'M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10 M3 7l9 15 9-15H3',original:'M12 2l10 6-10 6L2 8z M2 12l10 6 10-6 M2 16l10 6 10-6'};
 function open(select){
  if(sheet.open||select.disabled)return;
  const title=select.getAttribute('aria-label')||titles[select.id]||'选择';
  sheet.querySelector('strong').textContent=title;
  list.replaceChildren();let current;
  for(const option of select.options){
   if(option.hidden||option.disabled||(select.id==='views'&&!option.value))continue;
   const row=document.createElement('button'),label=document.createElement('span');
   row.type='button';label.textContent=option.label;
   if(select.id==='style'&&Object.prototype.hasOwnProperty.call(paths,option.value)){
    const icon=document.createElementNS('http://www.w3.org/2000/svg','svg'),line=document.createElementNS(icon.namespaceURI,'path');
    icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');line.setAttribute('d',paths[option.value]);
    if(option.value==='solid')line.setAttribute('fill','currentColor');
    if(option.value==='hide')line.setAttribute('stroke-dasharray','3 2');
    icon.append(line);row.append(icon);
    const hint=document.createElement('small');hint.textContent=hints[option.value];label.append(hint);
   }
   row.append(label);
   if(select.id!=='views')row.setAttribute('aria-pressed',String(option.selected));
   if(option.selected)current=row;
   row.onclick=()=>{
    sheet.close();
    if(option.selected||option.disabled||option.hidden||select.disabled||!select.contains(option))return;
    select.selectedIndex=option.index;
    for(const type of ['input','change'])select.dispatchEvent(new Event(type,{bubbles:true}));
   };
   list.append(row);
  }
  if(!list.childElementCount)return;
  sheet.showModal();list.scrollTop=0;
  const active=current||list.firstElementChild;
  active.focus({preventScroll:true});list.scrollTop=Math.max(0,active.offsetTop-(list.clientHeight-active.offsetHeight)/2);
 }
 sheet.querySelector('button').onclick=()=>sheet.close();
 // The full-screen transparent dialog receives backdrop taps even on older WebViews.
 // Only dismiss a tap which started and ended on empty space. Never click through.
 function outside(dialog){
  let start=null,drag=false;
  function blank(e){
   if(dialog===sheet)return e.target===dialog||e.target===card||e.target===list||e.target===card.firstElementChild;
   if(e.target!==dialog)return false;
   const r=dialog.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;
  }
  dialog.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY];drag=e.isPrimary===false||!blank(e)},true);
  dialog.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>9)drag=true},true);
  dialog.addEventListener('pointercancel',()=>{drag=true},true);
  dialog.addEventListener('click',e=>{
   if(!dialog.open||drag||!blank(e))return;
   if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>9)return;
   e.preventDefault();e.stopPropagation();dialog.close();
  },true);
  dialog.addEventListener('close',()=>{drag=false;start=null});
 }
 outside(sheet);
 for(const dialog of document.querySelectorAll('dialog.pop,dialog#lessonMenu,dialog#nxPicker,dialog#hierarchy,dialog#layers,dialog#dlg')){
  if(dialog.tagName==='DIALOG'&&!['removeCopy','clearDlg'].includes(dialog.id))outside(dialog);
 }
 for(const select of document.querySelectorAll('select:not([multiple])')){
  if(titles[select.id])select.setAttribute('aria-label',titles[select.id]);
  select.setAttribute('aria-haspopup','dialog');
  select.addEventListener('mousedown',e=>e.preventDefault());
  select.addEventListener('click',e=>{e.preventDefault();open(select)});
  select.addEventListener('keydown',e=>{if(['Enter',' ','ArrowDown','ArrowUp','F4'].includes(e.key)){e.preventDefault();open(select)}});
  // Cancel Android's native tap action but leave drags free to scroll the parent.
  let tap;
  select.addEventListener('touchstart',e=>{tap=e.touches.length===1?e.touches[0]:null},{passive:true});
  select.addEventListener('touchmove',e=>{const t=e.touches[0];if(tap&&Math.hypot(t.clientX-tap.clientX,t.clientY-tap.clientY)>8)tap=null},{passive:true});
  select.addEventListener('touchcancel',()=>tap=null);
  select.addEventListener('touchend',e=>{if(!tap||!e.cancelable)return;tap=null;e.preventDefault();open(select)},{passive:false});
 }
})();
