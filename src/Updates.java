package io.github.local.prismview;
import android.app.Activity;
import android.content.*;
import android.content.pm.*;
import android.os.SystemClock;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.*;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

/** Public Gitee and GitHub metadata only. No WebView URL, account, document, or token is accepted. */
final class Updates {
    interface Ui {void say(String text,String state);}
    static final long CAP=UpdateFeed.MAX;
    private final Activity app; private final Ui ui; private final SharedPreferences prefs;
    private final ExecutorService io=Executors.newSingleThreadExecutor();
    private volatile boolean stopped,cancelled;private volatile HttpsURLConnection active;
    private String repo;private final List<String> mirrors=new ArrayList<>();private volatile Release release;private boolean doing;
    static class Release {String tag,link,hash,notes="";long length;}
    Updates(Activity a,Ui u){app=a;ui=u;prefs=a.getSharedPreferences("updates",0);
        try(InputStream in=a.getAssets().open("releases.json")){
            JSONObject cfg=new JSONObject(new String(read(in,4096),"UTF-8"));repo=cfg.optString("repo","");JSONArray list=cfg.getJSONArray("mirrors");for(int i=0;i<Math.min(list.length(),3);i++){String base=list.getString(i);if(base.matches("https://[a-z0-9.-]+/"))mirrors.add(base);}
        }catch(Exception ignored){repo="";mirrors.clear();}
    }
    private static byte[] read(InputStream in,int max)throws IOException{ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] b=new byte[8192];int n;while((n=in.read(b))!=-1){if(n+out.size()>max)throw new IOException();out.write(b,0,n);}return out.toByteArray();}
    private void say(String text,String state){if(!stopped&&(!cancelled||state.equals("hide")))ui.say(text,state);}
    synchronized void check(final boolean manual){
        if(doing||stopped)return;cancelled=false;
        if(!repo.matches("[A-Za-z0-9-]{1,39}/[A-Za-z0-9_.-]{1,100}")){if(manual)say("尚未配置公开仓库","status");return;}
        if(!manual){if(!enabled())return; long age=System.currentTimeMillis()-prefs.getLong("checked",0);if(age>=0&&age<12*3600000L){if(release!=null)showRelease(release);return;}}
        doing=true;cancelled=false;release=null;if(manual)say("正在检查更新…","checking");
        io.execute(new Runnable(){public void run(){try{
            PackageInfo installed=app.getPackageManager().getPackageInfo(app.getPackageName(),0);
            boolean beta=installed.versionName.contains("-beta.");
            Release found=null;String source="";String firstError=null;
            UpdateFeed.Item best=null;int available=0;
            ExecutorService workers=Executors.newFixedThreadPool(2);
            CompletionService<UpdateFeed.Item> results=new ExecutorCompletionService<>(workers);
            try{
                for(final boolean domestic:new boolean[]{true,false}){
                    final String url=UpdateFeed.url(repo,beta,domestic);
                    results.submit(new Callable<UpdateFeed.Item>(){public UpdateFeed.Item call()throws Exception{
                        HttpsURLConnection c=open(url,false,false);
                        try(InputStream in=c.getInputStream()){return UpdateFeed.read(read(in,2048),repo,beta);}
                        finally{c.disconnect();}
                    }});
                }
                long until=SystemClock.elapsedRealtime()+6500;
                for(int i=0;i<2;i++){
                    Future<UpdateFeed.Item> f=results.poll(Math.max(1,until-SystemClock.elapsedRealtime()),TimeUnit.MILLISECONDS);
                    if(f==null){firstError="连接超时";break;}
                    if(cancelled||stopped)return;
                    try{
                        UpdateFeed.Item item=f.get();
                        if(!UpdateFeed.usable(item,installed.versionName,installed.versionCode)){firstError="版本源尚未同步";continue;}
                        best=UpdateFeed.best(best,item);available++;
                    }catch(ExecutionException e){firstError=UpdateFeed.reason(e.getCause());}
                }
            }finally{workers.shutdownNow();}
            if(cancelled||stopped)return;
            if(best==null){
                if(manual)say("正在切换更新线路…","checking");
                try{found=fromApi(installed.versionName,beta);source="GitHub";}
                catch(Exception e){
                    String why=UpdateFeed.reason(e);
                    if(firstError!=null&&!firstError.equals(why))why=firstError+" · GitHub "+why;
                    throw new UpdateFeed.Problem(why);
                }
            }else if(!best.version.equals(installed.versionName)){
                found=new Release();found.tag="v"+best.version;found.hash=best.hash;found.notes=best.notes;found.length=best.size;
                found.link="https://github.com/"+repo+"/releases/download/"+found.tag+"/TenonCAD-"+best.version+".apk";
            }else source=available==2?"双源":"单源";
            if(cancelled||stopped)return;
            release=found;
            if(found!=null){prefs.edit().remove("checked").apply();showRelease(found);}
            else {prefs.edit().putLong("checked",System.currentTimeMillis()).apply();if(manual)say(source+"检查完成 · 未发现新版","status");}
        }catch(Exception e){if(manual&&!cancelled)say(UpdateFeed.reason(e)+" · 重试","retry");}finally{finish();}}});
    }
    private Release fromApi(String installed,boolean beta)throws Exception{
        String api="https://api.github.com/repos/"+repo+(beta?"/releases?per_page=20":"/releases/latest");
        HttpsURLConnection c=open(api,false,false);String response;
        try(InputStream in=c.getInputStream()){response=new String(read(in,2097152),"UTF-8");}finally{c.disconnect();}
        JSONArray releases=beta?new JSONArray(response):new JSONArray().put(new JSONObject(response));Release r=null;boolean missing=false;
        for(int i=0;i<releases.length();i++)try{
            Release item=parse(releases.getJSONObject(i),installed);
            if(item!=null&&(r==null||ReleaseVersion.newer(item.tag.replaceFirst("^v",""),r.tag.replaceFirst("^v",""))))r=item;
        }catch(IOException invalid){missing=true;}
        if(r==null&&missing)throw new UpdateFeed.Problem("新版附件尚未就绪");return r;
    }
    boolean mirrorEnabled(){return prefs.getBoolean("mirrors",true);}
    void setMirrors(boolean value){prefs.edit().putBoolean("mirrors",value).apply();if(!value)cancel();}
    boolean enabled(){return prefs.getBoolean("enabled",false);}
    void enable(boolean yes){prefs.edit().putBoolean("enabled",yes).apply();if(yes)check(false);else cancel();}
    synchronized void finish(){doing=false;active=null;}
    void cancel(){cancelled=true;final HttpsURLConnection c=active;if(c!=null)new Thread(new Runnable(){public void run(){c.disconnect();}}).start();say("","hide");}
    synchronized void close(){stopped=true;cancel();io.shutdownNow();}
    private Release parse(JSONObject j,String installed)throws Exception{
        if(j.optBoolean("draft"))return null;
        String tag=j.getString("tag_name"),ver=tag.replaceFirst("^v","");
        if(!ReleaseVersion.accepts(ver,j.optBoolean("prerelease"),installed))return null;
        JSONArray assets=j.getJSONArray("assets");String base="https://github.com/"+repo+"/releases/download/"+tag+"/";
        for(int i=0;i<assets.length();i++){
            JSONObject a=assets.getJSONObject(i);String name=a.optString("name"),digest=a.optString("digest");long size=a.optLong("size");
            if(!name.equals("TenonCAD-"+ver+".apk")||!digest.matches("sha256:[a-f0-9]{64}")||size<1||size>CAP||!a.optString("browser_download_url").equals(base+name))continue;
            Release r=new Release();r.tag=tag;r.notes=UpdateFeed.notes(j.optString("body",""));r.hash=digest.substring(7);r.length=size;r.link=base+name;return r;
        }throw new IOException("No authenticated asset");
    }
    private HttpsURLConnection open(String src,boolean test,boolean apk)throws Exception{
        URL u=new URL(src);for(int redirect=0;redirect<5;redirect++){
            if(stopped||cancelled||Thread.interrupted())throw new IOException();
            if(!ReleaseVersion.allowed(u,apk,mirrorEnabled()?mirrors:Collections.<String>emptyList()))throw new IOException();
            boolean feed=!apk&&!u.getHost().equals("api.github.com");
            HttpsURLConnection c=(HttpsURLConnection)u.openConnection();if(!test&&!feed)active=c;
            c.setConnectTimeout(test||feed?3500:apk?9000:4500);c.setReadTimeout(test||feed?3500:apk?15000:5500);c.setUseCaches(false);c.setInstanceFollowRedirects(false);
            c.setRequestProperty("User-Agent","TenonCAD-Android");c.setRequestProperty("Accept",apk?"application/octet-stream":feed?"*/*":"application/vnd.github+json");c.setRequestProperty("Accept-Encoding","identity");if(test)c.setRequestProperty("Range","bytes=0-65535");
            try{int status=c.getResponseCode();if(status==404&&!apk)throw new FileNotFoundException();if(status==200)return c;if(test&&status==206&&c.getHeaderField("Content-Range")!=null&&c.getHeaderField("Content-Range").startsWith("bytes 0-"))return c;
                if(status<300||status>=400||c.getHeaderField("Location")==null)throw UpdateFeed.http(status,c.getHeaderField("X-RateLimit-Remaining"));u=new URL(u,c.getHeaderField("Location"));
            }catch(Exception e){c.disconnect();throw e;}c.disconnect();
        }throw new IOException();
    }
    private List<String> choices(final Release r)throws Exception{
        List<String> urls=ReleaseVersion.routes(r.link,mirrors,mirrorEnabled());urls.add(0,r.link.replace("https://github.com/","https://gitee.com/"));
        if(!mirrorEnabled())return urls;
        ExecutorService pool=Executors.newFixedThreadPool(urls.size());CompletionService<String> probes=new ExecutorCompletionService<>(pool);
        final int threshold=(int)Math.min(r.length,65536);
        for(final String src:urls)probes.submit(new Callable<String>(){public String call()throws Exception{
            HttpsURLConnection c=open(src,true,true);try(InputStream in=c.getInputStream()){
                if(in.read()!='P'||in.read()!='K')throw new IOException();int sum=2;byte[] b=new byte[8192];while(sum<threshold&&!cancelled){int n=in.read(b,0,Math.min(b.length,threshold-sum));if(n<0)throw new IOException();sum+=n;}return src;
            }finally{c.disconnect();}
        }});
        try{long deadline=SystemClock.elapsedRealtime()+5600;
            for(int i=0;i<urls.size();i++){if(cancelled)throw new IOException();Future<String> f=probes.poll(Math.max(1,deadline-SystemClock.elapsedRealtime()),TimeUnit.MILLISECONDS);if(f==null)break;
                try{String best=f.get();urls.remove(best);urls.add(0,best);break;}catch(ExecutionException ignored){} }
        }finally{pool.shutdownNow();}return urls;
    }
    synchronized void download(){
        final Release r=release;if(stopped||doing||r==null)return;doing=true;cancelled=false;
        io.execute(new Runnable(){public void run(){File tmp=null;try{
            say("准备下载 · 正在选择线路…","busy");List<String> urls=choices(r);
            File dir=new File(app.getCacheDir(),"verified-updates");if(!dir.isDirectory()&&!dir.mkdirs())throw new IOException();
            File[] old=dir.listFiles();if(old!=null)for(File f:old)if(f.isFile()&&!f.equals(ready))f.delete();tmp=File.createTempFile("prism-",".apk",dir);
            int attempt=0;for(String src:urls){if(cancelled||stopped)return;
                attempt++;say((attempt==1?"正在连接":"重新下载 · 正在连接")+route(src,r)+"…","busy");
                try{fetch(src,r,tmp);if(cancelled||stopped)return;
                File out=new File(dir,"TenonCAD-"+r.tag+".apk");if(!tmp.renameTo(out))throw new IOException();
                readyHash=r.hash;ready=out;showRelease(r);return;
            }catch(Exception retry){/* Next route starts from zero. */}}
            throw new IOException();
        }catch(Exception e){if(!cancelled)say("下载或验证失败 · 重试\n"+r.notes,"offer");}finally{if(tmp!=null)tmp.delete();finish();}}});
    }
    volatile File ready;
    private volatile String readyHash;
    private void showRelease(Release r){
        if(ready!=null && ready.isFile() && ready.length()==r.length && r.hash.equals(readyHash))
            say("下载完成 · 已校验\n点击另存 APK","save");
        else say("可更新 "+r.tag+" · 下载\n"+r.notes,"offer");
    }
    private String route(String src,Release r){
        return src.startsWith("https://gitee.com/")?"Gitee":src.equals(r.link)?"GitHub":"镜像";
    }
    private void fetch(String src,Release r,File tmp)throws Exception{
        MessageDigest md=MessageDigest.getInstance("SHA-256");HttpsURLConnection c=open(src,false,true);long total=0;int last=-1;long next=0;
        try(InputStream in=c.getInputStream();OutputStream out=new FileOutputStream(tmp)){
            int n;byte[] b=new byte[65536];while((n=in.read(b))!=-1){total+=n;if(cancelled||stopped||total>r.length)throw new IOException();out.write(b,0,n);md.update(b,0,n);
                int pct=(int)Math.min(99,total*100/r.length);
                long now=SystemClock.elapsedRealtime();
                if(pct!=last && now>=next){
                    say(String.format(Locale.US,"下载中 %d%% · %s\n%.1f / %.1f MiB",pct,route(src,r),total/1048576d,r.length/1048576d),"busy:"+pct);
                    last=pct;next=now+180;
                }
            }
        }finally{c.disconnect();active=null;}
        if(total!=r.length)throw new IOException();
        say("正在校验安装包…","verify");
        StringBuilder hash=new StringBuilder();for(byte b:md.digest())hash.append(String.format(Locale.US,"%02x",b&255));
        if(total!=r.length||!r.hash.equals(hash.toString()))throw new IOException();
        PackageManager pm=app.getPackageManager();PackageInfo now=pm.getPackageInfo(app.getPackageName(),PackageManager.GET_SIGNATURES),apk=pm.getPackageArchiveInfo(tmp.getAbsolutePath(),PackageManager.GET_SIGNATURES);
        if(apk==null||!now.packageName.equals(apk.packageName)||apk.versionCode<=now.versionCode||!r.tag.replaceFirst("^v","").equals(apk.versionName)||now.signatures==null||now.signatures.length==0||!Arrays.equals(now.signatures,apk.signatures))throw new IOException();
    }
}
