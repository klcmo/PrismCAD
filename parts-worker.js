// Preserve mesh boundaries, per-face colours and the OCCT scene tree for inspection.
function assemble(result,mm){
 let n=0,k=0;for(let m of result.meshes){n+=m.attributes.position.array.length;k+=m.index.array.length}
 if(!k||k>9000000||n>27000000||result.meshes.length>10000)throw Error('模型为空、超过 300 万三角面或零件过多');
 const positions=new Float32Array(n),indices=new Uint32Array(k),items=[];let i=0,j=0;
 for(let m of result.meshes){let v=m.attributes.position.array,start=j;positions.set(v,i);for(let x of m.index.array){if(x<0||x>=v.length/3)throw Error('装配数据索引越界');indices[j++]=x+i/3}
 const faces=[],patches=[];for(let f of m.brep_faces||[])if(f.first>=0&&f.last>=f.first&&f.last<m.index.array.length/3){patches.push(f.first,f.last);if(f.color)faces.push([f.first,f.last,f.color])}
 items.push({name:m.name||'',start,count:j-start,first:i/3,color:m.color||null,patches:Uint32Array.from(patches),faces});i+=v.length}
 units=mm;source={positions,indices,vertexCount:n/3,indexCount:k,units,parts:items.length,items,tree:result.root};return source
}
async function example(){let engine=await loadSculta(Uint8Array.from(atob(binary),c=>c.charCodeAt(0)));let meshes=[];
 function part(name,color,formula){let s=engine.createSession();try{s.eval('part = '+formula);let v=s.exportIndexedTriangles();meshes.push({name,color,attributes:{position:{array:v.positions}},index:{array:v.indices}})}finally{s.free()}}
 let plate='cyl(30,6,segs=96) | cut(cyl(12,10,segs=64)) | cut(cyl(3,10,segs=32), at=[(22,0,0),(-22,0,0),(0,22,0),(0,-22,0)])';
 part('下法兰',[.28,.53,.72],plate+' | move(0,0,-4)');part('密封垫',[.14,.22,.26],'cyl(17,2,segs=64) | cut(cyl(12,4,segs=64))');part('上法兰',[.54,.76,.84],plate+' | move(0,0,4)');
 for(let [x,y] of [[22,0],[-22,0],[0,22],[0,-22]]){part('定位销 '+(meshes.length-2),[.91,.66,.28],`cyl(2.8,14,segs=32) | move(${x},${y},0)`)}
 return assemble({meshes,root:{name:'法兰组件',meshes:[],children:[{name:'法兰与密封',meshes:[0,1,2],children:[]},{name:'定位件',meshes:[3,4,5,6],children:[]}]}},true)
}
