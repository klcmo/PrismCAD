// Reuse the drawing worker and viewer fixtures; exercise real DXF geometry and picking.
const fixture=require('fs').readFileSync('drawing245-check.cjs','utf8').split('(async()=>{')[0];
const {test,run,open,el,assert,element,read}=new Function('require',fixture+'\nreturn {test,run,open,el,assert,element,read}')(require);
(async()=>{
 const $=test.document.getElementById, handlers={};
 test.done=()=>{};test.TextEncoder=TextEncoder;test.homeVisible=()=>true;test.goStart=()=>{};
 const smart=element();smart.click=()=>run(`$('method').value='smart';$('method').onchange()`);
 test.document.querySelector=q=>q==='dialog[open]'?null:smart;test.document.addEventListener=test.document.removeEventListener=test.window.removeEventListener=()=>{};
 test.document.body=element();test.Bridge={settings:()=>'{}',saveSettings:s=>test.saved=JSON.parse(s)};
 const pad=$('lessonPad');pad.addEventListener=(k,f)=>handlers[k]=f;pad.removeEventListener=k=>delete handlers[k];$('tourSpot').dataset={};
 $('view').getBoundingClientRect=()=>({left:0,top:0,width:360,height:706});
 const ctx=new Proxy({},{get:(o,k)=>o[k]||(()=>{})});ctx.measureText=()=>({width:98});$('marks').getContext=()=>ctx;
 run(read('viewer241')+'\n'+read('tour'));run('done=()=>{}');$('reduceMotion').checked=true;
 for(const k of ['fit','flatMeasure','fold','partsBtn','isolate','allParts'])$(k).click=()=>$(k).onclick();
 const step=()=>$('tourNext').onclick();const kind=()=>$('tourSpot').dataset.action;
 function gesture(start,finish){for(const [type,ps] of [['touchstart',start],['touchmove',finish],['touchend',[]]])handlers[type]({type,touches:ps.map(([clientX,clientY])=>({clientX,clientY}))})}
 const drag=()=>gesture([[110,300]],[[146,306]]),zoom=()=>gesture([[100,300],[200,300]],[[80,300],[220,300]]);
 test.obj=await open('dxf',run('lessonDxf()'));assert.equal(test.obj.ins,4);
 run(`show(obj,'lesson.dxf');beginLesson(currentDoc)`);assert.equal(kind(),'pan');
 gesture([[100,300]],[[102,300]]);assert.equal(kind(),'pan');drag();assert.equal(kind(),'zoom');zoom();assert.equal(kind(),'fit');
 step();step();step();step();assert.equal(kind(),'line');pad.onclick({clientX:2,clientY:2});assert.equal(kind(),'line');
 const hit=()=>pad.onclick({clientX:parseFloat($('tourSpot').style.left),clientY:parseFloat($('tourSpot').style.top)});
 hit();assert.equal(kind(),'left');assert.equal(run('Math.round(ruler.records[0].len*ruler.raw)'),90);
 hit();assert.equal(run('Math.round(ruler.records[1].radius*2*ruler.raw)'),16);hit();assert.equal(run('Math.round(ruler.records[2].len*ruler.raw)'),60);
 assert($('tourBody').textContent.includes('60'));step();assert.equal(run('ruler.records.length'),0);assert.equal(run('activeLesson'),null);
 console.log('2D：拖动、缩放、错点不推进、直线 90、直径 16、孔距 60 通过');
 test.obj=await open('example',undefined);run(`show(obj,'example');beginLesson(currentDoc)`);assert.equal(kind(),'rotate');drag();assert.equal(kind(),'zoom');zoom();assert.equal(kind(),'move');
 gesture([[100,300],[200,300]],[[134,301],[234,301]]);assert.equal(kind(),'fit');step();assert.equal(kind(),'select');
 pad.onclick({clientX:2,clientY:2});assert.equal(kind(),'select');hit();assert(run('assembly.selected>=0'));hit();assert.equal(run('assembly.selected'),-1);hit();assert.equal(kind(),'partsBtn');step();step();assert.equal(run('assembly.items.filter(a=>a.visible).length'),1);step();assert.equal(run('assembly.items.filter(a=>a.visible).length'),7);step();assert.equal(run('activeLesson'),null);
 run('beginLesson(currentDoc);viewerBack()');assert.equal(run('activeLesson'),null);assert.equal(Object.keys(handlers).length,0);
 console.log('3D：真实七件装配、旋转、缩放、双指平移、选件与取消、隔离还原、退出清理通过');
})().catch(e=>{console.error(e);process.exitCode=1});
