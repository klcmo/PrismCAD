package io.github.local.prismview;
import java.io.*;import java.util.*;import java.util.zip.*;import java.nio.file.*;
class NxArchiveCheck {
 public static void main(String[] args)throws Exception{
 File src=File.createTempFile("prism",".zip"),dst=File.createTempFile("prism",".bin");
 try{try(ZipOutputStream z=new ZipOutputStream(new FileOutputStream(src))){for(String n:new String[]{"目录/一.prt","目录/二.JT","notes.txt"}){z.putNextEntry(new ZipEntry(n));z.write(n.getBytes("UTF-8"));z.closeEntry();}}
 try(ZipFile z=new ZipFile(src)){List<ZipEntry> items=NxArchive.models(z);if(items.size()!=2)throw new Error();NxArchive.unpack(z,items.get(1),dst);if(!new String(Files.readAllBytes(dst.toPath()),"UTF-8").equals("目录/二.JT"))throw new Error();}
 for(String s:new String[]{"Version 10.3 JT","SPLMSSTR"})if(!IncomingName.sniff(s.getBytes("US-ASCII"),s.length()).equals(s.startsWith("V")?"jt":"prt"))throw new Error();
 System.out.println("多件 ZIP 选择、CRC、中文路径和文件头识别通过");}finally{src.delete();dst.delete();}
 }}
