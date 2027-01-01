#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d);trap 'rm -rf "$tmp"' EXIT
javac -encoding UTF-8 -d "$tmp" src/{IncomingName,NxArchive,ReleaseVersion,UpdateFeed,DrawingStore}.java DrawingStoreCheck.java TestNames.java NxArchiveCheck.java UpdateCheck.java FeedCheck.java
for c in DrawingStoreCheck TestNames NxArchiveCheck UpdateCheck FeedCheck;do java -cp "$tmp" io.github.local.prismview.$c;done
node tests/update-progress.cjs
node tests/startup.cjs
node_args=()
if [[ $(node -p 'process.versions.node.split(".")[0]') -lt 20 ]];then node_args+=(--experimental-wasm-return-call);fi
for t in smart-check simple-check tour-check engine-check choices-check quick-modes-check field-check release-check home-check document-check cube-check engineering-check drawing-check drawing245-check paper244-check art-check assembly-check test21 viewer241-check ui24-check kernel24-check core-ui-check precise-check;do
  echo "→ $t";node "${node_args[@]}" "$t.cjs"
done
