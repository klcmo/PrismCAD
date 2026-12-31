package io.github.local.prismview;
import java.io.*;import java.util.*;
public class DrawingStoreCheck {
 static void check(boolean v){if(!v)throw new AssertionError();}
 public static void main(String[] args)throws Exception{
  File base=java.nio.file.Files.createTempDirectory("drawing-test").toFile();DrawingStore s=new DrawingStore(base);
  byte[] a={1,2,3,4};String id=s.save(new ByteArrayInputStream(a),4,"../../测试.dxf");
  check(s.get(id).name.equals("测试.dxf"));check(Arrays.equals(a,java.nio.file.Files.readAllBytes(new DrawingStore(base).data(id).toPath())));
  check(id.equals(s.save(new ByteArrayInputStream(a),4,"其他.dxf"))&&s.list().size()==1);
  a[0]=8;String id2=s.save(new ByteArrayInputStream(a),4,"测试.dxf");check(!id2.equals(id)&&s.list().size()==2);
  try{s.save(new ByteArrayInputStream(a),8,"坏文件");throw new AssertionError();}catch(IOException expected){}
  try{s.remove("../");throw new AssertionError();}catch(IOException expected){}
  check(s.root.list().length==2);check(s.remove(id)&&s.data(id2).isFile());check(s.remove(id2));s.root.delete();base.delete();
  System.out.println("副本重开、去重、同名新版本、异常中断与单独删除通过");
 }
}
