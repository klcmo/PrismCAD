use std::{cell::RefCell,io::Cursor,path::Path};
use cadmpeg_ir::codec::{DecodeOptions,Codec};
use cadmpeg_codec_nx::NxCodec;
use ferrojt::jt::JtFile;
#[derive(Default)]
struct Buffers {data:Vec<u8>, xyz:Vec<f32>, idx:Vec<u32>, parts:Vec<u32>, note:String}
thread_local! {static B:RefCell<Buffers>=RefCell::new(Buffers::default());}
#[no_mangle] pub extern "C" fn alloc(n:usize)->*mut u8{B.with(|s|{let mut b=s.borrow_mut();b.data.resize(n,0);b.data.as_mut_ptr()})}
fn read_jt(b:&mut Buffers)->Result<(),String>{
 let file=JtFile::read(Path::new("model.jt"),&b.data).map_err(|e|e.to_string())?;
 let model=file.to_model();let m=model.flatten();
 b.note=format!("nodes={} meshes={}",model.nodes.len(),model.meshes.len());
 b.xyz=m.vertices;b.idx=m.indices;
 for group in m.groups{if group.index_count>0{b.parts.extend([group.first_index as u32,group.index_count as u32,group.first_vertex as u32])}}
 Ok(())
}
fn read_nx(b:&mut Buffers)->Result<(),String>{
 let mut f=Cursor::new(&b.data);
 let opt=DecodeOptions::default();let arena=cadmpeg_core::decode::DecodeArena::new();
 let (ctx,root)=cadmpeg_core::decode::DecodeContext::read_root(&mut f,&arena,&opt.policy,opt.demand).map_err(|e|e.to_string())?;
 let result=NxCodec.decode_with_context(&ctx,root,&opt.strictness,cadmpeg_ir::codec::ContentDigest::Omit).map_err(|e|e.to_string())?;
 ctx.finish_session().map_err(|e|e.to_string())?;
 let ir=result.ir();b.note=format!("bodies={} meshes={} losses={}",ir.geometry.bodies.len(),ir.model.tessellations.len(),result.report().losses.len());
 for m in &ir.model.tessellations {
  if m.triangle_count()==0 {continue}
  let base=b.xyz.len()/3;let start=b.idx.len();if m.triangle_count()>(9000000-start)/3||m.vertex_count()>9000000-base{return Err("mesh limit".into())}
  let points=m.vertices();for p in points{let v=p.get();b.xyz.extend([v.x as f32,v.y as f32,v.z as f32])}
  for tri in m.triangles(){for i in tri{b.idx.push(base as u32+i)}}
  b.parts.extend([start as u32,(b.idx.len()-start) as u32,base as u32]);
 }
 Ok(())
}
#[no_mangle] pub extern "C" fn decode(nx:bool)->i32{B.with(|s|{let mut b=s.borrow_mut();b.xyz.clear();b.idx.clear();b.parts.clear();std::panic::set_hook(Box::new(|s|{let msg=s.to_string();unsafe{failure(msg.as_ptr(),msg.len());}}));let result=if nx{cadmpeg_core::parallelism::serially(|| read_nx(&mut b))}else{read_jt(&mut b)};if let Err(e)=result{b.note=e;return -1}if b.idx.len()>9000000||b.xyz.len()>27000000{return -2}if b.idx.is_empty()||b.idx.len()%3!=0||b.xyz.len()%3!=0||b.xyz.iter().any(|v|!v.is_finite())||b.idx.iter().any(|i|*i as usize>=b.xyz.len()/3){return 0}1})}
#[no_mangle] pub extern "C" fn buf(n:u32)->usize{B.with(|s|{let b=s.borrow();match n{0=>b.xyz.as_ptr() as usize,1=>b.xyz.len(),2=>b.idx.as_ptr() as usize,3=>b.idx.len(),4=>b.parts.as_ptr() as usize,5=>b.parts.len(),6=>b.note.as_ptr() as usize,_=>b.note.len()}})}

extern "C" { fn failure(p:*const u8,n:usize); }
