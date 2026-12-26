function readPart(bytes){
 initSync({module:Uint8Array.from(atob(partBinary),c=>c.charCodeAt(0))});
 let result;try{result=decode_export(bytes)}catch(e){throw Error('无法解析此 CATPart。请确认是 CATIA V5 单零件；不兼容的版本请先转 STEP。')}
 let {vertices:positions,triangles:indices,summary}=result;
 if(!positions?.length||!indices?.length)throw Error('没有可显示的三角面。可能是纯线框、外部引用或不兼容的零件。');
 if(indices.length>9000000||positions.length>27000000)throw Error('CATPart 网格过大，请拆分零件。');
 if(positions.length%3||indices.length%3||indices.some(i=>i>=positions.length/3)||!positions.every(Number.isFinite))throw Error('CATPart 包含无效网格');
 return {positions,indices,vertexCount:positions.length/3,indexCount:indices.length,units:true,partPreview:true,warnings:summary?.warnings?.length||0}
}
