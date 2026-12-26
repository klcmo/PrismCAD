function pickNxMember(key,labels){
 const dlg=$('nxPicker'),rows=$('nxMembers');rows.replaceChildren();let used=false;
 dlg.onclose=()=>{if(!used)Bridge.chooseZip(key,-1)};
 labels.forEach((text,id)=>{let row=document.createElement('button');row.textContent=text;row.style.cssText='width:100%;height:auto;min-height:46px;margin:3px 0;text-align:left;overflow-wrap:anywhere';row.onclick=()=>{used=true;dlg.close();busy('正在解压所选模型…');Bridge.chooseZip(key,id)};rows.append(row)});dlg.showModal();
}
let nxError='';
function tryLegacy(key,reason){nxError=reason;busy('正在尝试兼容读取 JT 8 / 9…');Bridge.legacyNx(key)}
function legacyFailed(key){if(key!==blockKey)return;done('');info('无法读取模型',nxError+'\n兼容读取也未获得可用网格。')}
