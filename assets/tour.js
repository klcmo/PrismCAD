// Invoked by Android only on ordinary launches. An incoming document takes priority.
const tourSteps=[
 ['打开你的第一张图','点首页「打开文件」，选择模型、CAD 图纸、PDF 或图片。没有文件？先试试首页的「四孔法兰」。',`<path d="M41 36V23h49l11 10h57v14M42 45h132l-15 52H29z" fill="currentColor" fill-opacity=".09"/><path d="M101 60v23M89 72h24" stroke-width="3"/>`],
 ['转一转，放大看细节','看模型时单指拖动旋转；看二维图纸时单指平移。双指捏合缩放，找不到图形就点「复位」。',`<path d="M100 15l36 19v41l-36 20-36-20V34z M64 34l36 20 36-20M100 54v41" fill="currentColor" fill-opacity=".08"/><path d="M55 45L32 22m0 16V22h16M145 68l23 23m0-16v16h-16"/><path d="M49 56Q13 92 110 80l-10-6m10 6-8 9"/>`],
 ['量一段距离','点「测量」→「距离」，依次点两个位置。选错了就点「撤销」。图片和 PDF 要先用已知长度校准。',`<path d="M42 58h116v36H42zM42 46V18m116 28V18M42 32h38m40 0h38m-107-6-9 6 9 6m98-12 9 6-9 6"/><g fill="currentColor" stroke="none"><circle cx="42" cy="58" r="5"/><circle cx="158" cy="58" r="5"/><text x="100" y="37" text-anchor="middle" font-size="15">L</text></g>`],
 ['保存视图或导出文件','模型和 CAD 看图页顶部的「截图」保存当前画面，「导出」选择文件格式。批注和测量报告在「工具」里。',`<rect x="37" y="19" width="126" height="78" rx="10"/><path d="M38 39h124M49 29h2m8 0h2m8 0h2M100 52v25m-10-10 10 10 10-10M81 76v9h38v-9"/>`]
];
function openTour(auto=false){
 const dlg=$('tour');
 if(dlg.open||!homeVisible()||document.querySelector('dialog[open]')||(auto&&settings241.tourSeen))return;
 let index=0;
 function paintStep(){
  const [title,body,art]=tourSteps[index],last=index===tourSteps.length-1;
  $('tourCount').textContent=`快速上手   ${index+1} / ${tourSteps.length}`;
  $('tourTitle').textContent=title;$('tourBody').textContent=body;
  $('tourArt').innerHTML=art;$('tourPrev').disabled=index===0;
  $('tourNext').textContent=last?'开始使用':'下一步';
  $('tourTrack').style.width=(100*(index+1)/tourSteps.length)+'%';
 }
 $('tourPrev').onclick=()=>{if(index>0){index--;paintStep()}};
 $('tourNext').onclick=()=>{if(index===tourSteps.length-1)dlg.close();else{index++;paintStep()}};
 $('tourSkip').onclick=()=>dlg.close();
 dlg.onclose=()=>{if(!settings241.tourSeen){settings241.tourSeen=true;try{Bridge.saveSettings(JSON.stringify(settings241),$('rememberFiles').checked)}catch{}}};
 paintStep();dlg.showModal();
}
