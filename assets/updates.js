// Only Android fetches release data. No network access for document scripts.
let updateTimeout,updateState='hide';
function updateEdge(text,state){
 clearTimeout(updateTimeout);updateState=state;
 $('updateRibbon').hidden=state==='hide';$('updateAction').textContent=text;
 $('updateDismiss').hidden=state==='busy';
 if(state==='status')updateTimeout=setTimeout(()=>updateEdge('','hide'),5200);
}
$('updateAction').onclick=()=>{
 if(updateState==='retry')Bridge.checkUpdate();
 else if(updateState==='offer')Bridge.fetchUpdate();
 else if(updateState==='busy')Bridge.cancelUpdate();
 else if(updateState==='save')Bridge.saveUpdate();
};
$('updateDismiss').onclick=()=>updateEdge('','hide');
$('checkUpdate').onclick=()=>{$('prefsDlg').close();Bridge.checkUpdate()};
if(typeof Bridge!=='undefined'&&Bridge.updateEnabled){$('autoUpdate').checked=Bridge.updateEnabled();$('mirrorUpdate').checked=Bridge.mirrorsEnabled();}
$('autoUpdate').onchange=()=>Bridge.enableUpdates($('autoUpdate').checked); 
$('mirrorUpdate').onchange=()=>Bridge.useMirrors($('mirrorUpdate').checked);
