package io.github.local.prismview;
import java.net.URL;
import java.util.List;
import java.util.ArrayList;
public final class ReleaseVersion {
 static boolean valid(String v){return v!=null&&v.matches("[0-9]{1,6}(\\.[0-9]{1,6}){1,2}(-beta\\.[1-9][0-9]{0,5})?");}
 static boolean accepts(String tag,boolean pre,String installed){return valid(tag)&&pre==tag.contains("-beta.")&&(!pre||installed.contains("-beta."))&&newer(tag,installed);}
 public static boolean newer(String candidate,String installed){
  if(!valid(candidate)||!valid(installed))return false;
  String[] left=candidate.split("-beta\\."),right=installed.split("-beta\\."),a=left[0].split("\\."),b=right[0].split("\\.");
  for(int i=0;i<3;i++){int d=(i<a.length?Integer.parseInt(a[i]):0)-(i<b.length?Integer.parseInt(b[i]):0);if(d!=0)return d>0;}
  return right.length==2&&(left.length==1||Integer.parseInt(left[1])>Integer.parseInt(right[1]));
 }
 static boolean allowed(URL u,boolean apk,List<String> mirrors){
  if(!"https".equals(u.getProtocol())||u.getUserInfo()!=null||(u.getPort()!=-1&&u.getPort()!=443))return false;
  String host=u.getHost();
  if(!apk)return host.equals("api.github.com")||host.equals("raw.githubusercontent.com")||host.equals("gitee.com")||host.equals("foruda.gitee.com");
  return host.equals("gitee.com")||host.equals("foruda.gitee.com")||host.equals("github.com")||host.equals("api.github.com")||host.equals("release-assets.githubusercontent.com")||host.equals("objects.githubusercontent.com")||host.equals("github-releases.githubusercontent.com")||mirrors.contains("https://"+host+"/");
 }
 static List<String> routes(String link,List<String> mirrors,boolean use){
  if(!link.matches("https://github\\.com/[A-Za-z0-9-]+/[A-Za-z0-9_.-]+/releases/download/v?[0-9.]+(-beta[.][0-9]+)?/TenonCAD-[0-9.]+(-beta[.][0-9]+)?\\.apk"))throw new IllegalArgumentException();
  List<String> urls=new ArrayList<>();urls.add(link);
  if(use)for(String base:mirrors)if(base.matches("https://[a-z0-9.-]+/")&&!urls.contains(base+link))urls.add(base+link);
  return urls;
 }
}
