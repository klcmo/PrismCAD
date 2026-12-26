// Imported only for NX/JT. All WASM instances live inside a disposable Web Worker.
function jtRecords(raw){
 const d=new DataView(raw.buffer,raw.byteOffset,raw.length),rows=[];
 let probes=0;
 for(let pos=0;pos+109<=raw.length&&rows.length<512;pos++){
  if(raw[pos]!==86||raw[pos+1]!==101||raw[pos+2]!==114||raw[pos+7]!==32)continue;
  if(++probes>8192)break;
  const sig=String.fromCharCode(...raw.subarray(pos,pos+32)).match(/^Version (7|8|9|10)\.(\d+)\s+JT/i);
  if(!sig||raw[pos+80]>1)continue;
  const le=!raw[pos+80],wide=sig[1]==='10',step=wide?32:28;
  const uint=i=>d.getUint32(pos+i,le),offset=i=>wide&&uint(i+(le?4:0))?Infinity:uint(i+(wide&&!le?4:0));
  const size=raw.length-pos,t=offset(85);if(t<(wide?109:105)||t>size-4)continue;
  const n=uint(t);let end=t+4+n*step;if(!n||n>50000||end>size)continue;
  let ok=true,info=false,aux=false;
  for(let j=0;j<n&&ok;j++){
   const base=t+4+j*step,s=offset(base+16),length=uint(base+step-8);
   if(s<105||length<24||s>size-length){ok=false;break}
   for(let k=0;k<16;k++)if(raw[pos+s+k]!==raw[pos+base+k]){ok=false;break}
   if(uint(s+16)===31)info=true;if(uint(s+16)===24)aux=true;
   end=Math.max(end,s+length);
  }
  if(ok){rows.push({start:pos,end:pos+end,version:sig[1]+'.'+sig[2],info,aux});pos+=end-1}
 }
 return rows;
}
function nxBox(p){let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let i=0;i<p.length;i++){let k=i%3;lo[k]=Math.min(lo[k],p[i]);hi[k]=Math.max(hi[k],p[i])}return lo.concat(hi)}
function sameEnvelope(a,b){const size=Math.max(...a.slice(3).map((v,i)=>v-a[i]));return size>0&&a.every((v,i)=>Math.abs(v-b[i])<size*.0025)}
function combineNx(groups,engine,note,mm){
 let nv=0,ni=0;for(const g of groups){nv+=g.xyz.length;ni+=g.idx.length}
 if(!ni||ni>9000000||nv>27000000)throw Error('网格为空或超过 300 万面，请拆分模型。');
 const positions=new Float32Array(nv),indices=new Uint32Array(ni),items=[];
 let i=0,j=0;
 for(const g of groups){positions.set(g.xyz,i);for(let h=0;h<g.idx.length;h++)indices[j+h]=g.idx[h]+i/3;
  const a=g.parts;let split=a.length>0&&a.length%3===0&&items.length+a.length/3<10000,used=0;
  for(let k=0;k<a.length&&split;k+=3){if(a[k]!==used||!a[k+1]||a[k+1]%3||a[k+2]>=g.xyz.length/3)split=false;used+=a[k+1]}
  if(split&&used===g.idx.length){for(let k=0;k<a.length;k+=3)items.push({name:'网格 '+(items.length+1),first:i/3+a[k+2],start:j+a[k],count:a[k+1]})}
  else items.push({name:'网格 '+(items.length+1),first:i/3,start:j,count:g.idx.length});
  i+=g.xyz.length;j+=g.idx.length;
 }
 return {positions,indices,items,parts:items.length,indexCount:ni,vertexCount:nv/3,nx:true,units:mm,nxInfo:{engine,note,tip:'已读取 '+items.length+' 个网格组 · 预览结果请复核'}};
}
async function readNxFile(raw,ext,wasm){
 const banner=String.fromCharCode(...raw.subarray(0,80)),nx=banner.startsWith('SPLMSSTR');
 const version=banner.match(/^Version (\d+\.\d+)/)?.[1];
 if(/^#UGC:|^#Creo/i.test(banner))throw Error('识别为 Creo PRT，并非 Siemens NX。请在源软件中另存 STEP。');
 if(raw.length<109)throw Error('文件过短，缺少完整的模型头。');
 if(version&&!/^(7|8|9|10)\./.test(version))throw Error('当前未支持 JT '+version+'，请另存为 JT 9.5、10.3 或 STEP。');
 const rows=jtRecords(raw),standalone=!!version&&rows[0]?.start===0;
 if(!nx&&!rows.length)throw Error(version?'JT '+version+' 的段目录不完整或已损坏。':ext==='prt'?'未找到可用的 NX 容器或内嵌 JT 数据。PRT 也可能来自 Creo，请另存 STEP。':'没有找到有效的 JT 文件头和段目录，请检查文件。');
 let mod,instance,summary='';const instantiate=()=>{
  // The raw Rust linker retains four unused wasm-bindgen descriptor stubs. Fail closed if actually called.
  const unused=()=>{throw Error('不支持的外部接口')};
  instance=new WebAssembly.Instance(mod,{env:{failure:()=>{}},__wbindgen_placeholder__:{__wbindgen_describe:unused},__wbindgen_externref_xform__:{__wbindgen_externref_statics_end:unused,__wbindgen_externref_table_grow:unused,__wbindgen_externref_table_set_null:unused}}).exports;
 };
 function unpack(bytes,native){
  if(!instance)instantiate();const w=instance,ptr=w.alloc(bytes.length);new Uint8Array(w.memory.buffer,ptr,bytes.length).set(bytes);
  const status=w.decode(native?1:0);
  if(native){const s=new TextDecoder().decode(new Uint8Array(w.memory.buffer,w.buf(6),Math.min(w.buf(7),160))),m=s.match(/bodies=(\d+) meshes=(\d+) losses=(\d+)/);if(m)summary='cadmpeg · 实体记录 '+m[1]+' · 网格 '+m[2]+' · 丢失项 '+m[3]}
 if(status===-2)throw Error('三角面超限');if(status!==1)return null;
  const read=(ctor,i)=>new ctor(w.memory.buffer,w.buf(i),w.buf(i+1)).slice();
  return {xyz:read(Float32Array,0),idx:read(Uint32Array,2),parts:read(Uint32Array,4)};
 }
 let status='';
 try{mod=await WebAssembly.compile(wasm)}catch{const e=Error('本机 WebView 无法加载新解析器，请更新系统 WebView。');e.legacy=rows.some(r=>/^[89]/.test(r.version));throw e}
 if(nx){
  try{const g=unpack(raw,true);if(g)return combineNx([g],'cadmpeg NX',summary+'\nSPLMSSTR · 仅显示原件中的可用离散网格，非精确实体。',true);status=(summary?summary+'\n':'')+'NX 内核无可用显示网格'}catch{status='NX 容器解码未完成'}finally{instance=null}
 }
 if(!rows.length)throw Error(status+'。文件可能只含外部引用或未保存 JT 网格，请导出含几何的 STEP。');
 const groups=[];let failed=0,skipped=0,count=0,points=0;
 for(const r of rows){
  let g;try{g=unpack(raw.subarray(r.start,r.end),false)}catch{instance=null}
  if(!g){failed++;continue}
  if(!standalone){for(let k=0;k<g.xyz.length;k++)g.xyz[k]*=1000;g.box=nxBox(g.xyz);g.aux=r.aux}
  const match=nx&&r.info?groups.findIndex(other=>other.aux!==g.aux&&sameEnvelope(other.box,g.box)):-1;
  if(match>=0){skipped++;if(groups[match].idx.length>=g.idx.length)continue;count-=groups[match].idx.length;points-=groups[match].xyz.length;groups.splice(match,1)}
  count+=g.idx.length;points+=g.xyz.length;if(count>9000000||points>27000000)throw Error('合并网格超过 300 万面，请拆分后打开。');groups.push(g);
 }
 if(!groups.length){let e=Error('识别到 JT '+rows[0].version+'，但 '+rows.length+' 个数据段均未得到可用三角网格。可能是外链装配、缺少 LOD 或编码不兼容。');e.legacy=raw.length<=16777216&&rows.some(r=>/^[89]/.test(r.version));throw e}
 const note=[status,'JT '+[...new Set(rows.map(r=>r.version))].join(' / ')+' · '+rows.length+' 段，显示 '+groups.length+' 段',skipped?'疑似重复精度层 '+skipped+' 组，按包围盒启发式保留较细网格':'',failed?'未解出 '+failed+' 段':'',standalone?'未核实单位，按模型单位显示。':'嵌入坐标按米转毫米；显示缓存可能并非完整装配。'].filter(Boolean).join('\n');
 return combineNx(groups,'FerroJT',note,!standalone);
}
// Last resort only. Never present a raster thumbnail as geometry.
function nxThumbnail(raw){
 let attempts=0;
 for(let i=0;i+22<raw.length;i++){
  if(raw[i]!==255||raw[i+1]!==216||raw[i+2]!==255||![224,225].includes(raw[i+3]))continue;
  if(!['JFIF','Exif'].includes(String.fromCharCode(...raw.subarray(i+6,i+10))))continue;
  if(++attempts>12)break;
  const end=Math.min(i+4194304,raw.length);let ok=false,j=i+2;
  while(j+9<end&&raw[j]===255){let marker=raw[j+1],len=raw[j+2]*256+raw[j+3];if(len<2||j+2+len>end)break;
   if(marker===192||marker===194){const w=raw[j+7]*256+raw[j+8],h=raw[j+5]*256+raw[j+6];ok=w>=16&&h>=16&&w*h<=8388608}
   j+=2+len;if(marker===218)break;
  }
  if(ok)for(;j+1<end;j++)if(raw[j]===255&&raw[j+1]===217)return raw.slice(i,j+2);
 }
 return null;
}
