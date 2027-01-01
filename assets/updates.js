let updateFullState='hide',updateState='hide',updateFolded=false,updateConfirm=false,updateText='';
function updateEdge(text,state){
 const dlg=$('updateDlg'),action=$('updateAction'),side=$('updateDismiss'),meter=$('updateMeter');
 const [phase,pct]=state.split(':');
 if(phase!=='busy')updateConfirm=false;
 if(!['busy','verify','checking','saving'].includes(phase))updateFolded=false;
 updateFullState=state;updateState=phase;updateText=text;
 if(phase==='hide'){if(dlg.open)dlg.close();return;}
 const [headline,...lines]=text.split('\n');
 const local=phase==='log'||(phase==='status'&&text.includes('未发现新版'));
 const notes=local?$('installedChanges').content.textContent:phase==='offer'?lines.join('\n'):'';
 $('updateLog').hidden=!(local||phase==='offer');
 $('changeText').textContent=notes||'此版本未提供更新日志。';
 const downloaded=phase==='save'&&text.startsWith('下载完成');
 const offered=phase==='offer'&&text.startsWith('可更新');
 const title={log:'榫迹 1.1 Beta 4',busy:pct==null?'准备下载':`下载中　${pct}%`,verify:'正在校验',save:downloaded?'下载完成':'保存未完成',offer:offered?'发现新版本':'下载未完成',checking:'检查更新',retry:'检查未完成',saving:'正在保存',status:text.startsWith('APK 已保存')?'保存成功':'检查结果'};
 $('updateTitle').textContent=updateConfirm?'取消下载？':title[phase];
 $('updateDetail').textContent=updateConfirm?'取消后，下次需要重新下载。':downloaded?'安装包已通过校验，请选择保存位置。':phase==='offer'?headline.split(' · ')[0]:pct!=null?text.replace(/^.*? · /,'').replace('\n','　'):text;
 meter.hidden=!['busy','verify','checking','saving'].includes(phase)||updateConfirm;
 if(pct==null)meter.removeAttribute('value');else meter.value=Number(pct);
 const label={offer:offered?'立即下载':'重新下载',retry:'重新检查',save:downloaded?'保存 APK':'重试保存',busy:updateConfirm?'继续下载':'收起'}[phase];
 action.hidden=!label;action.textContent=label||'';
 side.textContent=phase==='busy'?(updateConfirm?'确认取消':'取消下载'):label?'稍后再说':meter.hidden?'关闭':'收起';
 if(!dlg.open&&!updateFolded)dlg.showModal();
}
function foldUpdate(){
 updateFolded=['busy','verify','checking','saving'].includes(updateState);
 updateConfirm=false;$('updateDlg').close();
}
$('updateDlg').oncancel=e=>{e.preventDefault();foldUpdate()};
$('updateAction').onclick=()=>{
 if(updateState==='retry')Bridge.checkUpdate();
 else if(updateState==='offer')Bridge.fetchUpdate();
 else if(updateState==='save')Bridge.saveUpdate();
 else if(updateState==='busy'){
   if(!updateConfirm)return foldUpdate();
   updateConfirm=false;updateEdge(updateText,updateFullState);
 }
};
$('updateDismiss').onclick=()=>{
 if(updateState!=='busy')return foldUpdate();
 if(updateConfirm){Bridge.cancelUpdate();return;}
 updateConfirm=true;updateEdge(updateText,updateFullState);
};
$('checkUpdate').onclick=()=>{
 $('prefsDlg').close();
 if(updateFolded){updateFolded=false;updateEdge(updateText,updateFullState)}else Bridge.checkUpdate();
};
if(typeof Bridge!=='undefined'&&Bridge.updateEnabled){$('autoUpdate').checked=Bridge.updateEnabled();$('mirrorUpdate').checked=Bridge.mirrorsEnabled();}
$('autoUpdate').onchange=()=>Bridge.enableUpdates($('autoUpdate').checked); 
$('mirrorUpdate').onchange=()=>Bridge.useMirrors($('mirrorUpdate').checked);

$('localChanges').onclick=()=>{$('prefsDlg').close();if(updateFolded){updateFolded=false;updateEdge(updateText,updateFullState);return}updateEdge('当前版本','log')};
