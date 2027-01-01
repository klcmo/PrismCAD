const fs=require('fs'),vm=require('vm'),assert=require('assert');
const read=f=>fs.readFileSync('assets/'+f,'utf8'),js=read('app.js');
assert(!read('index.html').includes('src="kernel.js"'));
const seen=[],srcs=[],ctx=vm.createContext({window:{},Blob,URL,setTimeout:f=>f(),Worker:class{},document:{createElement:()=>({}),head:{append(s){seen.push(s.src);queueMicrotask(()=>{vm.runInContext(read(s.src),ctx);s.onload()})}}}});
vm.runInContext(read('routes.js')+'\n'+js.slice(js.indexOf('const pendingModules'),js.indexOf('function load(')),ctx);
(async()=>{
 assert.equal(seen.length,0);await Promise.all([ctx.getWorker('stl'),ctx.getWorker('stl')]);assert.deepEqual(seen,['kernel.js']);await ctx.getWorker('dwg');assert.deepEqual(seen,['kernel.js','dwg.js']);
 const scale=vm.runInNewContext(js.slice(js.indexOf('function pixelScale'),js.indexOf("$('quality').onchange"))+';pixelScale',{window:{},$:()=>({value:'auto'}),smallHeap:false,flat:true,model:{},renderer:{capabilities:{}},devicePixelRatio:3});assert(scale(360,800)>3);console.log('按需加载、并发去重、图纸采样通过');
})().catch(e=>{console.error(e);process.exit(1)});
