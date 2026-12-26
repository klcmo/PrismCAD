package io.github.local.prismview;
import java.util.*;
import java.util.zip.*;
import java.io.*;
/** Indexed access only: member paths are never used as filesystem paths. */
final class NxArchive {
 static final int MAX=48*1024*1024;
 static List<ZipEntry> models(ZipFile z)throws IOException{
  if(z.size()>1024)throw new IOException("压缩包条目超过 1024，请先解压。");
  ArrayList<ZipEntry> out=new ArrayList<>();HashSet<String> names=new HashSet<>();
  Enumeration<? extends ZipEntry> e=z.entries();
  while(e.hasMoreElements()){
   ZipEntry t=e.nextElement();String n=t.getName();String suffix=IncomingName.ext(n);
   if(t.isDirectory()||n.startsWith("__MACOSX/")||IncomingName.clean(n).startsWith("._")||!(suffix.equals("prt")||suffix.equals("jt")))continue;
   if(!names.add(n))throw new IOException("压缩包内有重名路径，请解压后选择文件。");out.add(t);
   if(out.size()>128)throw new IOException("候选模型超过 128 个，请解压后选择文件。");
  }
  if(out.isEmpty())throw new IOException("ZIP 内没有 PRT 或 JT 文件。其他格式请先解压后打开。");return out;
 }
 static void unpack(ZipFile z,ZipEntry e,File dst)throws IOException{
  if(e.getSize()>MAX||e.getSize()<=0)throw new IOException("选中的文件为空或解压后超过 48 MiB。");
  CRC32 crc=new CRC32();int sum=0;
  try(InputStream in=z.getInputStream(e);OutputStream out=new FileOutputStream(dst)){
   byte[] data=new byte[65536];int n;while((n=in.read(data))!=-1){sum+=n;if(sum>MAX)throw new IOException("选中的文件解压后超过 48 MiB。");out.write(data,0,n);crc.update(data,0,n);}
  }
  if(sum!=e.getSize()||crc.getValue()!=e.getCrc())throw new IOException("压缩包内容校验失败，请重新获取原文件。");
 }
}
