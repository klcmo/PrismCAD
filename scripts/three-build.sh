#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
# Use the official three@0.162.0 npm package, unpacked outside the repo.
: "${THREE_DIR:?Set THREE_DIR to the absolute path of the unpacked three package}"
test "$(node -p 'require(process.env.THREE_DIR+"/package.json").version')" = 0.162.0
for f in LICENSE examples/jsm/loaders/GLTFLoader.js examples/jsm/utils/BufferGeometryUtils.js; do cp "$THREE_DIR/$f" "artlib/$f"; done
cp artlib/LICENSE assets/three-license
"${ESBUILD:-esbuild}" "$THREE_DIR/build/three.cjs" --bundle --platform=browser --format=iife --global-name=THREE --target=chrome90 --supported:template-literal=false --minify --footer:js='if(typeof module!=="undefined" && module.exports)module.exports=THREE;' --outfile=assets/three.js
node art-build.cjs
