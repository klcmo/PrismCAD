const T=require('./assets/three.js'),fs=require('fs'),vm=require('vm'),assert=require('assert');const read=f=>fs.readFileSync('assets/'+f+'.js','utf8');
const el={};function element(){return {value:'',style:{},children:[],append(...c){this.children.push(...c)},classList:{toggle(){},add(){},remove(){}},replaceChildren(){this.children=[]},addEventListener(){},toggleAttribute(){},getContext:()=>({save(){},restore(){},moveTo(){},lineTo(){},arc(){},fill(){},measureText(){return {width:111}},fillText(){},fillRect(){},beginPath(){},stroke(){},clearRect(){},setTransform(){}}),add(){},getBoundingClientRect:()=>({width:393,height:510}),prepend(){},showModal(){this.open=true},close(){this.open=false}}}
let test=vm.createContext({THREE:{...T,WebGLRenderer:class{constructor(){this.domElement=element();this.capabilities={isWebGL2:false}}getPixelRatio(){return 1}setPixelRatio(){}setSize(){}render(s,c){s.updateMatrixWorld();c.updateMatrixWorld()}}},document:{getElementById(id){return el[id]??=element()},createTextNode:t=>t,createElement:element},URL,Blob,console,Option:class{},setTimeout,clearTimeout,window:element(),devicePixelRatio:1,engineCode:''});vm.runInContext(read('document')+'\n'+read('app')+'\n'+read('engineering')+'\n'+read('assembly')+'\n'+read('layers')+'\n'+read('precision')+'\n'+read('gltf')+'\n'+read('studio')+'\n'+read('ruler')+'\n'+read('coords'),test);let run=s=>vm.runInContext(s,test);
const readers=[];
test.factory=async ext=>{const w={ext,postMessage(d){this.sent=d},terminate(){this.dead=true}};readers.push(w);return w};
run('getWorker=factory');
const triangle=()=>({positions:new Float32Array([10,10,10,11,10,10,10,11,10]),indices:new Uint32Array([0,1,2])});
(async()=>{
 await run("load('A.step','step',new Uint8Array([88]))");let a=readers.at(-1);
 await run("load('B.stl','stl',new Uint8Array([99]))");let b=readers.at(-1);assert(a.dead);
 b.onmessage({data:triangle()});a.onmessage({data:triangle()});assert(run("title==='B.stl'&&currentDoc.source.engine==='Sculta'&&!currentDoc.canBrep"));
 await run("load('bad.obj','obj',new Uint8Array([3]))");let bad=readers.at(-1);bad.onmessage({data:{...triangle(),indices:new Uint32Array([0,1,5])}});assert(bad.dead&&!b.dead);assert(run("title==='B.stl'&&currentDoc.mesh.vertices===3"));
 run("$('fmt').value='stl';$('save').onclick()");assert.equal(b.sent.format,'stl');run("done('')");console.log('乱序结果隔离、坏索引拒绝、旧文件保留及网格导出通过');
 await run("load('C.step','step',new Uint8Array([1,2,3]))");const c=readers.at(-1);c.onmessage({data:{...triangle(),units:true,items:[{name:'件',color:[1,0,0],faces:[],start:0,count:3,first:0}]}});
 assert(b.dead);assert(run('currentDoc.canBrep&&currentDoc.kernel.input.bytes[0]===1&&currentDoc.appearance.partColors'));run("fileInfo();exportHint()");assert(!el.inspectDoc.hidden&&!el.exportExact.hidden);assert(el.docSummary.textContent.includes('可按需读取'));
 await run("load('D.dxf','dxf',new Uint8Array([1]))");readers.at(-1).onmessage({data:{positions:new Float32Array([0,0,0,30,0,0]),flat:true,layers:['0'],straight:[1]}});assert(c.dead);run("fileInfo();exportHint()");assert(el.inspectDoc.hidden&&el.exportExact.hidden);assert(run("!currentDoc.canBrep&&!currentDoc.structure&&currentDoc.sheet.lines===1&&currentDoc.marks.length===0"));console.log('实体原件与面色能力、二维切换及状态清理通过');process.exit(0)
})().catch(e=>{console.error(e.stack.slice(-660));process.exit(1)})
