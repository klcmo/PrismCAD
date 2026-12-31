const fixture=require('fs').readFileSync('drawing245-check.cjs','utf8').split('(async()=>{')[0];
const {test,run,open,el,assert,element,read}=new Function('require',fixture+'\nreturn {test,run,open,el,assert,element,read}')(require);
(async()=>{
 const $=test.document.getElementById;test.TextEncoder=TextEncoder;test.document.body=element();test.Bridge={settings:()=>'{}'};
 const ctx=new Proxy({},{get:(o,k)=>o[k]||(()=>{})});ctx.measureText=()=>({width:98});$('marks').getContext=()=>ctx;
 run(read('viewer241')+'\n'+read('tour'));$('view').getBoundingClientRect=()=>({width:390,height:755,left:0,top:0});
 test.obj=await open('dxf',run('lessonDxf()'));
 run(`function setup(name){show(obj,name);syncViewer();panel('measure');$('method').value='smart';$('method').onchange()}
 function tap(x,y,z=0){rulerPick(...project(currentDoc.toView(new V(x,y,z))))}
 setup('sample.dxf');tap(50,0);tap(50,60)`);
 const last=()=>run('ruler.records.at(-1)'),close=(a,b)=>assert(Math.abs(a-b)<1e-3,`${a} != ${b}`);
 assert.equal(last().mode,'edgeGap');close(last().len*run('ruler.raw'),60);
 run('ruler.raw*=2;overlay()');assert($('result').textContent.includes('120'));run(`ruler.raw/=2;$('undoM').onclick();tap(0,30)`);assert.equal(last().mode,'edgeAngle');close(last().degrees,90);
 run('tap(20,38);tap(20,38)');assert.equal(last().mode,'cadCircle');assert.equal(run('ruler.records.length'),3);run('tap(80,38)');assert.equal(last().mode,'centers');close(last().len*run('ruler.raw'),60);
 run(`resetRuler();smartEdge({a:new V(0,0,0),b:new V(1,0,0)});smartEdge({a:new V(.8,.5,0),b:new V(.1,.5,0)})`);close(last().len,.5);
 run('smartEdge({a:new V(0,0,0),b:new V(1,0,0)});smartEdge({a:new V(2,1,0),b:new V(3,1,0)})');assert.equal(last().mode,'line');
 console.log('实图平行线距、校准重算、撤销、方向反转、夹角、孔距及重复点击通过');
 test.obj=await open('example',undefined);
 run(`setup('mesh');reset(0,Math.PI/2-1e-7);tap(12,0,7)`);
 console.log('装配内孔',last()?.mode,$('result').textContent);assert.equal(last().mode,'meshDia');close(last().radius*run('ruler.raw'),12);
 run(`resetRuler();$('method').value='autoRound';$('method').onchange();tap(24.8,0,7);tap(-24.8,0,7)`);console.log('双销',last()?.mode,$('result').textContent);assert.equal(last().mode,'centers');close(last().len*run('ruler.raw'),44);
 let copied='';test.Bridge.copyReport=v=>copied=v;run('done=()=>{}');$('copyMeasure').onclick();assert(copied.includes('44 mm'));
 run('cad.axis=0');assert.equal(run('meshRim({a:new V()})'),null);
 console.log('七件装配网格闭环、孔心距和剖切防误判通过');
})().catch(e=>{console.error(e);process.exitCode=1});
