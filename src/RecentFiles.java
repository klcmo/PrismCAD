package io.github.local.prismview;
import android.content.*;
import android.net.Uri;
import org.json.*;
import java.util.UUID;

/** The WebView sees opaque IDs, never an arbitrary content URI parameter. */
final class RecentFiles {
    static final int LIMIT=20;
    private static SharedPreferences prefs(Context c){return c.getSharedPreferences("viewer",Context.MODE_PRIVATE);}
    private static JSONArray rows(Context c){try{return new JSONArray(prefs(c).getString("recent","[]"));}catch(Exception e){return new JSONArray();}}
    static synchronized String key(Context c,Uri uri){if(uri!=null){JSONArray old=rows(c);for(int i=0;i<old.length();i++){JSONObject q=old.optJSONObject(i);if(q!=null&&uri.toString().equals(q.optString("uri")))return q.optString("id");}}return "";}
    static synchronized void star(Context c,String id){JSONArray old=rows(c);for(int i=0;i<old.length();i++){JSONObject q=old.optJSONObject(i);if(q!=null&&id.equals(q.optString("id")))try{q.put("star",!q.optBoolean("star"));}catch(Exception ignored){}}prefs(c).edit().putString("recent",old.toString()).apply();}
    static synchronized void clearLocal(Context c){c.getSharedPreferences("workspace",0).edit().clear().apply();}
    static void clearRow(Context c,String id){c.getSharedPreferences("workspace",0).edit().remove("state"+id).remove("thumb"+id).remove("page"+id).apply();}
    private static void release(Context c,JSONObject row){
        clearRow(c,row.optString("id"));
        if(!row.optBoolean("keep"))return;
        try{c.getContentResolver().releasePersistableUriPermission(Uri.parse(row.optString("uri")),Intent.FLAG_GRANT_READ_URI_PERMISSION);}catch(RuntimeException ignored){}
    }
    static synchronized void remember(Context c,Uri uri,String name){
        if(uri==null||!"content".equals(uri.getScheme())||name==null||!prefs(c).getBoolean("remember",true))return;
        try{
            String key=uri.toString(),id=UUID.randomUUID().toString();boolean kept=false,star=false;
            JSONArray old=rows(c),next=new JSONArray();
            for(int i=0;i<old.length();i++){JSONObject t=old.getJSONObject(i);if(key.equals(t.optString("uri"))){id=t.getString("id");kept=t.optBoolean("keep");star=t.optBoolean("star");}}
            try{c.getContentResolver().takePersistableUriPermission(uri,Intent.FLAG_GRANT_READ_URI_PERMISSION);kept=true;}catch(RuntimeException ignored){}
            next.put(new JSONObject().put("star",star).put("uri",key).put("id",id).put("name",name).put("time",System.currentTimeMillis()).put("keep",kept));
            for(int i=0;i<old.length();i++){JSONObject t=old.getJSONObject(i);if(key.equals(t.optString("uri")))continue;next.put(t);}
            if(next.length()>LIMIT){int k=next.length()-1;while(k>1&&next.getJSONObject(k).optBoolean("star"))k--;if(next.getJSONObject(k).optBoolean("star"))k=next.length()-1;release(c,next.getJSONObject(k));next.remove(k);}
            prefs(c).edit().putString("recent",next.toString()).apply();
        }catch(JSONException ignored){}
    }
    static synchronized String list(Context c){
        JSONArray old=rows(c),out=new JSONArray();try{for(int i=0;i<old.length();i++){JSONObject row=old.getJSONObject(i);out.put(new JSONObject().put("star",row.optBoolean("star")).put("id",row.getString("id")).put("name",row.getString("name")).put("time",row.getLong("time")).put("keep",row.optBoolean("keep")));}}catch(JSONException ignored){}return out.toString();
    }
    static synchronized Uri find(Context c,String id){JSONArray all=rows(c);for(int i=0;i<all.length();i++){JSONObject row=all.optJSONObject(i);if(row!=null&&row.optString("id").equals(id)){Uri uri=Uri.parse(row.optString("uri"));if("content".equals(uri.getScheme()))return uri;}}return null;}
    static synchronized void remove(Context c,String id){JSONArray old=rows(c),out=new JSONArray();for(int i=0;i<old.length();i++){JSONObject row=old.optJSONObject(i);if(row==null)continue;if("*".equals(id)||row.optString("id").equals(id))release(c,row);else out.put(row);}prefs(c).edit().putString("recent",out.toString()).apply();}
}
