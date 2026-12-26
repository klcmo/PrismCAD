const fs=require('fs');const file='assets/nx/reader.wasm';if(process.argv[2])fs.copyFileSync(process.argv[2],file);
const bin=fs.readFileSync(file),mod=new WebAssembly.Module(bin);
const code=fs.readFileSync('nx-reader.js','utf8')+'\n';new Function(code);
fs.writeFileSync('assets/nxreader.js','window.nxreaderLib='+JSON.stringify(code)+';window.nxBinLength='+bin.length+';');
