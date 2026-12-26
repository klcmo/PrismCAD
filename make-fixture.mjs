import fs from 'node:fs';
import {OcctKernel} from './precision/dist/index.js';
const k=await OcctKernel.init();
fs.mkdirSync('tests/fixtures',{recursive:true});
const box=k.makeBox(10,10,10);
fs.writeFileSync('tests/fixtures/cube-10x10mm.step',k.exportStep(box));
k.release(box);
