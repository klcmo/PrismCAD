package io.github.local.prismview;
import java.net.*;import java.util.*;
class UpdateCheck{
 static void check(boolean b){if(!b)throw new AssertionError();}
 public static void main(String[] a)throws Exception{
  List<String> mirrors=Arrays.asList("https://gh-proxy.org/","https://ghproxy.net/");String src="https://github.com/klcmo/TenonCAD/releases/download/v1.0.1/TenonCAD-1.0.1.apk";
  check(ReleaseVersion.newer("1.10","1.9"));check(!ReleaseVersion.newer("1.0.0","1.0"));check(!ReleaseVersion.newer("1.2-rc","1.0"));check(!ReleaseVersion.newer("1.1","2.4.6"));
  check(ReleaseVersion.routes(src,mirrors,true).size()==3);check(ReleaseVersion.routes(src,mirrors,false).size()==1);
  for(String url:ReleaseVersion.routes(src,mirrors,true)){check(ReleaseVersion.allowed(new URL(url),true,mirrors));check(!ReleaseVersion.allowed(new URL(url),false,mirrors));}
  for(String bad:new String[]{"http://github.com/a","https://github.com.example.org/a","https://x@github.com/a","https://ghproxy.net:8080/a"})check(!ReleaseVersion.allowed(new URL(bad),true,mirrors));
  check(ReleaseVersion.accepts("1.0.0-beta.10",true,"1.0.0-beta.2"));check(!ReleaseVersion.accepts("1.0.0-beta.2",true,"1.0.0-beta.10"));
  check(ReleaseVersion.accepts("1.0.0",false,"1.0.0-beta.1"));check(!ReleaseVersion.accepts("2.0.0-beta.1",true,"1.0.0"));
  check(!ReleaseVersion.accepts("1.2.0-beta.2",false,"1.0.0-beta.1"));check(ReleaseVersion.routes(src.replace("1.0.1","1.0.0-beta.2"),mirrors,true).size()==3);
  for(String old:Arrays.asList("1.0.0-beta.5","1.0.0-beta.9"))check(ReleaseVersion.accepts("1.1.0-beta.1",true,old));
  check(!ReleaseVersion.accepts("1.1.0-beta.1",true,"1.1.0-beta.1"));
  check(!ReleaseVersion.accepts("1.1.0-beta.1",true,"1.0.0"));
  check(ReleaseVersion.routes(src.replace("1.0.1","1.1.0-beta.1"),mirrors,false).size()==1);
  System.out.println("version, metadata isolation, direct mode, two mirror routes and redirect validation OK");
 }
}
