package io.github.local.prismview;
import java.io.*;
import java.net.*;
import java.util.*;
import java.util.concurrent.*;
import javax.net.ssl.SSLException;

/** Version, digest and plain-text release notes. Neither the repository nor a download URL comes from the feed. */
final class UpdateFeed {
    static final long MAX=100L*1048576;
    static final class Item {
        String notes="";final String version,hash;final int code;final long size;
        Item(String v,int c,long n,String h){version=v;code=c;size=n;hash=h;}
    }
    static final class Problem extends IOException {
        Problem(String message){super(message);}
    }
    static String url(String repo,boolean beta,boolean domestic){
        return (domestic?"https://gitee.com/"+repo+"/raw/main/":"https://raw.githubusercontent.com/"+repo+"/main/")+"updates/"+(beta?"beta":"stable")+".properties";
    }
    static Item read(byte[] data,String repo,boolean beta)throws IOException{
        try{
            if(data.length>2048)throw new IllegalArgumentException();
            Properties p=new Properties();p.load(new InputStreamReader(new ByteArrayInputStream(data),"UTF-8"));
            String v=p.getProperty("version",""),hash=p.getProperty("sha256","");
            int code=Integer.parseInt(p.getProperty("code","0"));long n=Long.parseLong(p.getProperty("size","0"));
            if(!repo.equals(p.getProperty("repo"))||!ReleaseVersion.valid(v)||(!beta&&v.contains("-beta."))||code<1||n<1||n>MAX||!hash.matches("[0-9a-f]{64}"))throw new IllegalArgumentException();
            Item item=new Item(v,code,n,hash);
            item.notes=notes(p.getProperty("notes",""));return item;
        }catch(IllegalArgumentException e){throw new Problem("更新信息格式异常");}
    }
    static String notes(String s){
        String clean=s.replaceAll("[\\p{Cntrl}&&[^\\n]]","").trim();
        return clean.length()>600?clean.substring(0,600)+"…":clean;
    }
    static Item best(Item a,Item b)throws IOException{
        if(a==null)return b;if(b==null)return a;
        if(a.version.equals(b.version)){
            if(a.code!=b.code||a.size!=b.size||!a.hash.equals(b.hash))throw new Problem("两端文件校验信息不一致");
            return a;
        }
        return ReleaseVersion.newer(b.version,a.version)?b:a;
    }
    static boolean usable(Item item,String installed,int code){
        if(item==null)return false;
        if(installed.equals(item.version))return item.code==code;
        return item.code>code&&ReleaseVersion.accepts(item.version,item.version.contains("-beta."),installed);
    }
    static String reason(Throwable e){
        if(e instanceof Problem)return e.getMessage();
        if(e instanceof SocketTimeoutException||e instanceof TimeoutException)return "连接超时";
        if(e instanceof UnknownHostException)return "无法解析更新地址";
        if(e instanceof SSLException)return "安全连接失败";
        if(e instanceof FileNotFoundException)return "未找到更新信息";
        if(e instanceof ConnectException||e instanceof NoRouteToHostException)return "网络连接失败";
        return "更新服务暂不可用";
    }
    static IOException http(int code,String remaining){
        if(code==429||(code==403&&"0".equals(remaining)))return new Problem("请求已限流");
        if(code==404)return new FileNotFoundException();
        return new Problem((code>=500?"服务器异常":"请求失败")+" ("+code+")");
    }
}
