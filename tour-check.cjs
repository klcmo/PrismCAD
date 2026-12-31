// Reuse the drawing worker and viewer fixtures; exercise real DXF geometry and picking.
const fixture=require('fs').readFileSync('drawing245-check.cjs','utf8').split('(async()=>{')[0];
const {test,run,open,el,assert,element,read}=new Function('require',fixture+'\nreturn {test,run,open,el,assert,element,read}')(require);
(async()=>{
 const $=test.document.getElementById;
 test.TextEncoder=TextEncoder;test.settings241={quality:'high'};test.homeVisible=()=>true;test.goStart=()=>{};
 test.document.querySelector=q=>q==='dialog[open]'?null:element();test.document.addEventListener=test.document.removeEventListener=test.window.removeEventListener=()=>{};
 $("tourSpot").setAttribute=()=>{};
 const base=$('view');base.getBoundingClientRect=()=>({left:0,top:0,width:360,height:706});
 const ctx=new Proxy({},{get:(o,k)=>o[k]||(()=>{})});ctx.measureText=()=>({width:98});$('marks').getContext=()=>ctx;
 $('tour').close=function(){this.open=false;this.onclose?.()};$('reduceMotion').checked=true;
 test.Bridge={saveSettings:s=>test.saved=JSON.parse(s)};
 run(read('tour'));const bytes=run('lessonDxf()');const m=test.obj=await open('dxf',bytes);
 assert.equal(m.ins,4);assert.equal(m.circles.length,2);
 run(`show(obj,'lesson.dxf');beginLesson(currentDoc)`);
 assert($('tour').open);assert(test.saved.liveLesson===1&&test.saved.quality==='high');
 const step=()=>$('tourNext').onclick();step();assert(run('zoom>2'));step();assert.equal(run('zoom'),1);
 step();assert.equal(run('cad.tool'),'measure');step();assert.equal(run('ruler.mode'),'cadCircle');
 step();assert(Math.abs(run('ruler.records[0].radius*2*ruler.raw')-16)<1e-5);
 step();assert(Math.abs(run('ruler.records[1].len*ruler.raw')-60)<1e-5);assert($('tourBody').textContent.includes('60'));
 step();assert(!$('tour').open);assert.equal(run('ruler.records.length'),0);assert.equal(run('cad.tool'),'measure');
 run('openTour(true)');assert(!$('tour').open);assert(!$('tourConfirm').open);
 run('openTour()');assert($('tourConfirm').open);
 console.log('实图教程：DXF 解析、放大、复位、直径 16 mm、孔距 60 mm、清空练习和换图确认通过');
})().catch(e=>{console.error(e);process.exitCode=1});
