#!/bin/bash
set -eu
cd "$(dirname "$0")"
(cd nx-wasm/bridge && cargo rustc --locked --release --target wasm32-unknown-unknown --lib -- -C link-arg=--max-memory=536870912)
node nx-pack.cjs nx-wasm/bridge/target/wasm32-unknown-unknown/release/prism_nx.wasm
node pack.cjs
