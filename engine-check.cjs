const fs=require('fs'),vm=require('vm'),assert=require('assert');
const pkgs=require('./docs/engine-packages.json');
const read=f=>fs.readFileSync('assets/'+f,'utf8');
for(const dir of ['dwg','precision','package']){
 const {name,version}=require('./'+dir+'/package.json');assert.equal(version,pkgs[name].version);
}
const ctx=vm.createContext({console,TextDecoder,TextEncoder,URL,Blob});ctx.window=ctx;ctx.self=ctx;
vm.runInContext(read('three.js'),ctx);vm.runInContext(read('gltf.js'),ctx);
assert.equal(ctx.THREE.REVISION,pkgs.three.version.split('.')[1]);
assert.equal(typeof ctx.THREE.WebGL1Renderer,'function');assert.equal(typeof ctx.LocalGltf,'function');
assert.equal(require('./assets/three.js').REVISION,ctx.THREE.REVISION);
const wasm=fs.readFileSync('assets/occt8/core.wasm');
assert(wasm.equals(fs.readFileSync('precision/dist/occt-wasm.wasm')));
assert(read('precision.js').includes('const binary=new Uint8Array('+wasm.length+')'));
for(const [code,wasm] of [['dwg.js','dwg/wasm/libredwg-web.wasm'],['kernel.js','package/wasm/sculta.wasm']])assert(read(code).includes(fs.readFileSync(wasm).toString('base64')));
assert(read('nxreader.js').includes('window.nxBinLength='+fs.statSync('assets/nx/reader.wasm').size+';'));
console.log('渲染器全局入口、glTF、WASM 源件、内嵌内容与读取长度一致');
