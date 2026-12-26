#!/bin/bash
set -eu
cd "$(dirname "$0")"
mkdir -p assets/occt8
cp precision/dist/occt-wasm.wasm assets/occt8/core.wasm
cp precision/{LICENSE*,OCCT*,SOURCE*} assets/occt8/
"${ESBUILD:-esbuild}" precise.mjs --bundle --platform=browser --format=iife --target=chrome114 --external:node:* --define:import.meta.url='"https://localhost.invalid/core.js"' --minify --outfile=precision-bundle.js
node -e 'let fs=require("fs");let js=fs.readFileSync("precision-bundle.js","utf8");new Function(js);fs.writeFileSync("assets/occt8/entry.js","window.ocEntry="+JSON.stringify(js))'

node -e 'const fs=require("fs"),p="assets/precision.js";fs.writeFileSync(p,fs.readFileSync(p,"utf8").replace(/const binary=new Uint8Array\(\d+\)/,"const binary=new Uint8Array("+fs.statSync("assets/occt8/core.wasm").size+")"))'
