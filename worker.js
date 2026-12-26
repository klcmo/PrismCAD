let rawDXF,source,units;
async function dwgOpen(bytes){
 const lib=await createModule({wasmBinary:wasmData(),locateFile:f=>f});lib.FS.writeFile('in.dwg',bytes);let status=lib.dwg_write_dxf('in.dwg','out.dxf');if(status!==0||!lib.FS.analyzePath('out.dxf').exists)throw Error('无法读取此 DWG 版本或内容，请从原软件另存为文本 DXF。');if(lib.FS.stat('out.dxf').size>48*1024*1024)throw Error('解码后的图纸过大');rawDXF=lib.FS.readFile('out.dxf');if(rawDXF.length>48*1024*1024)throw Error('解码后的图纸过大');return {...drawing(rawDXF),dwg:true}
}
async function cadOpen(ext,bytes){
 const lib=await occtimportjs({wasmBinary:wasmData(),locateFile:f=>f});let method=['stp','step'].includes(ext)?'ReadStepFile':ext==='brep'?'ReadBrepFile':'ReadIgesFile';let result=lib[method](bytes,{linearUnit:'millimeter',linearDeflection:bytes.length>12*1048576?.002:bytes.length>2*1048576?.001:.00055,angularDeflection:bytes.length>12*1048576?.50:bytes.length>2*1048576?.36:.26});if(!result.success||!result.meshes?.length)throw Error('未读到曲面或实体。请确认文件包含几何，而非纯线稿或外部引用。');return assemble(result,ext!=="brep");
}
function stlData(id){ let {positions:p,indices:a}=source;if(id!==undefined){if(!Number.isInteger(id)||!source.items?.[id])throw Error('请先选中要导出的零件');let part=source.items[id];a=a.subarray(part.start,part.start+part.count)}if(84+a.length/3*50>48*1048576)throw Error('STL 输出超过 48 MiB');let b=new Uint8Array(84+a.length/3*50),d=new DataView(b.buffer);d.setUint32(80,a.length/3,true);for(let i=0,t=84;i<a.length;i+=3,t+=50){let x=a[i]*3,y=a[i+1]*3,z=a[i+2]*3;let u=p[y]-p[x],v=p[y+1]-p[x+1],w=p[y+2]-p[x+2],l=p[z]-p[x],m=p[z+1]-p[x+1],n=p[z+2]-p[x+2];let A=v*n-w*m,B=w*l-u*n,C=u*m-v*l,h=Math.hypot(A,B,C)||1;d.setFloat32(t,A/h,true);d.setFloat32(t+4,B/h,true);d.setFloat32(t+8,C/h,true);for(let r=0;r<9;r++)d.setFloat32(t+12+4*r,p[3*a[i+Math.floor(r/3)]+r%3],true)}return b}
async function prepare(){const engine=await loadSculta(Uint8Array.from(atob(binary),c=>c.charCodeAt(0)));let s=engine.createSession();if(units)s.setUnit('mm');s.insertAsset('item.stl',stlData());s.eval('model = load("item.stl")',{strict:false});session=s}
let binaryOriginal;
function bigStl(bytes){
 if(bytes.byteLength<84)return false;
 const input=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),n=input.getUint32(80,true);
 if(84+n*50!==bytes.length)return false;
 if(n>3000000) throw Error('模型超过 300 万三角面');if(n<=350000)return false;
 const positions=new Float32Array(n*9);
 for(let t=0,j=0;t<n;t++)for(let k=0;k<9;k++){
  const v=input.getFloat32(96+t*50+k*4,true);if(!Number.isFinite(v))throw Error('STL 顶点无效');positions[j++]=v;
 }
 if(bytes.length<=48*1048576)binaryOriginal=bytes;
 postMessage({positions,packed:true,directStl:true,vertexCount:n*3,indexCount:n*3},[positions.buffer]);return true;
}
let session;
onmessage=async({data:{ext,bytes,format,partId,nxBinary}})=>{try{
 if(format==='stl'&&binaryOriginal){postMessage({output:binaryOriginal,format});return}
 if(ext==='stl'&&bytes&&bigStl(bytes))return;
 if(ext==='stl'&&bytes.length>48*1048576)throw Error('超过 48 MiB 时只支持标准二进制 STL');
 if(format==='dxf'){postMessage({output:rawDXF,format});return}if(format==='stl'&&source){postMessage({output:stlData(partId),format,partId});return}if(format){if(!session&&source)await prepare();let output=session.exportBytes(format,{size:1200,view:'quad'});postMessage({output,format});return}
 if(ext==='jt'||ext==='prt'){try{source=await readNxFile(bytes,ext,nxBinary);units=source.units;postMessage(source)}catch(err){postMessage({error:err.message||'无可用几何',legacy:!!err.legacy,preview:ext==='prt'?nxThumbnail(bytes):null})}return}
 if(ext==='example'){postMessage(await example());return}
 if(ext==='nxmesh'&&bytes.byteLength>350000*36){if(bytes.byteLength>3000000*36||bytes.byteLength%36)throw Error('JT 网格超限或损坏');const positions=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4);units=true;source={positions,indices:Uint32Array.from({length:positions.length/3},(_,i)=>i),units};postMessage({positions,packed:true,nx:true,units,indexCount:positions.length/3,vertexCount:positions.length/3});return}
 if(ext==='nxmesh'){let positions=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4),indices=Uint32Array.from({length:positions.length/3},(_,i)=>i);units=true;source={positions,indices,indexCount:indices.length,vertexCount:indices.length,nx:true,units};postMessage(source);return}
 if(ext==='catpart'){source=cardisReader(bytes);units=true;postMessage(source);return}
 if(ext==='dwg'){const sheet=await dwgOpen(bytes);postMessage(sheet,[sheet.positions.buffer,sheet.segmentIDs.buffer,sheet.styleIDs.buffer,sheet.straight.buffer]);return}if(['step','stp','iges','igs','brep'].includes(ext)){postMessage(await cadOpen(ext,bytes));return}
 if(ext==='dxf'){const sheet=drawing(bytes);postMessage(sheet,[sheet.positions.buffer,sheet.segmentIDs.buffer,sheet.styleIDs.buffer,sheet.straight.buffer]);return}
 const engine=await loadSculta(Uint8Array.from(atob(binary),c=>c.charCodeAt(0)));session=engine.createSession();
 if(ext){session.insertAsset('item.'+ext,bytes);session.eval(`model = load("item.${ext}")`,{strict:false})}
 else session.eval('model = cyl(2,0.6,segs=128) | cut(cyl(0.85,1,segs=96)) | cut(cyl(0.22,1,segs=64), at=[(1.45,0,0),(-1.45,0,0),(0,1.45,0),(0,-1.45,0)])');
 let mesh=session.exportIndexedTriangles();if(!mesh.indexCount||mesh.indexCount>9000000)throw Error('模型为空或超过 300 万三角面');postMessage(mesh)
 }catch(e){postMessage({error:String(e.message||e).slice(0,180)})}}
