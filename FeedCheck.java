package io.github.local.prismview;
import java.io.*;
import java.net.*;
import java.util.*;
class FeedCheck {
 static void check(boolean ok){if(!ok)throw new AssertionError();}
 static final String repo="klcmo/TenonCAD";
 static UpdateFeed.Item parse(String s)throws Exception{return UpdateFeed.read(s.getBytes("UTF-8"),repo,true);}
 static void reject(String s)throws Exception{try{parse(s);throw new AssertionError();}catch(IOException expected){}}
 public static void main(String[] args)throws Exception{
  String hash=String.format("%064x",15),data="repo="+repo+"\nversion=1.1.0-beta.2\ncode=37\nsize=22600000\nsha256="+hash+"\n";
  UpdateFeed.Item item=parse(data),old=parse(data.replace("beta.2","beta.1").replace("code=37","code=36"));
  check(parse(data+"notes=• 启动优化\\n• 更新日志\n").notes.equals("• 启动优化\n• 更新日志"));
  check(item.notes.isEmpty());
  check(UpdateFeed.usable(item,"1.1.0-beta.1",36));check(UpdateFeed.usable(item,item.version,37));
  check(!UpdateFeed.usable(old,item.version,37));check(!UpdateFeed.usable(item,"1.1.0",38));
  check(UpdateFeed.best(old,item)==item&&UpdateFeed.best(item,old)==item&&UpdateFeed.best(null,item)==item);
  try{UpdateFeed.best(item,parse(data.replace(hash,hash.replace('f','a'))));throw new AssertionError();}catch(UpdateFeed.Problem e){}
  reject(data.replace(repo,"wrong/repo"));reject(data.replace(hash,"bad"));reject(data.replace("22600000","123456789"));reject("<html>access denied</html>");
  check(UpdateFeed.reason(UpdateFeed.http(403,"0")).contains("限流"));check(UpdateFeed.reason(UpdateFeed.http(429,null)).contains("限流"));
  check(UpdateFeed.reason(new SocketTimeoutException()).contains("超时"));check(UpdateFeed.reason(UpdateFeed.http(503,null)).contains("服务器"));
  for(boolean domestic:new boolean[]{true,false})check(ReleaseVersion.allowed(new URL(UpdateFeed.url(repo,true,domestic)),false,Collections.<String>emptyList()));
  check(ReleaseVersion.allowed(new URL("https://foruda.gitee.com/d"),true,Collections.<String>emptyList()));
  check(!ReleaseVersion.allowed(new URL("https://gitee.com.example.org/a"),true,Collections.<String>emptyList()));
  for(String f:args){UpdateFeed.Item r=UpdateFeed.read(java.nio.file.Files.readAllBytes(new File(f).toPath()),repo,true);check(r.version.equals("1.1.0-beta.2")&&r.code==37);System.out.println(f+" : "+r.version+" / "+r.size);}
  System.out.println("双端选择、旧版本过滤、摘要冲突拒绝、服务器及限流提示通过");
 }
}
