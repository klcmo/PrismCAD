package io.github.local.prismview;
import android.content.*;
import android.net.Uri;
import java.io.*;
import org.json.*;
import java.util.concurrent.*;

final class DrawingLibrary {
    static final ExecutorService worker=Executors.newSingleThreadExecutor();
    static DrawingStore store(Context c){return new DrawingStore(c.getFilesDir());}
    static boolean enabled(Context c){SharedPreferences p=c.getSharedPreferences("viewer",0);return p.getBoolean("autoFile",p.getBoolean("remember",true));}
    static boolean local(Uri u){return u!=null&&"tenon-local".equals(u.getScheme())&&DrawingStore.valid(u.getSchemeSpecificPart());}
    static InputStream input(Context c,Uri u)throws IOException{
        if(local(u))return new FileInputStream(store(c).data(u.getSchemeSpecificPart()));
        if(u==null||!"content".equals(u.getScheme()))throw new IOException();
        InputStream in=c.getContentResolver().openInputStream(u);if(in==null)throw new IOException();return in;
    }
    static String rows(Context c){
        JSONArray all=new JSONArray();SharedPreferences stars=c.getSharedPreferences("drawing-stars",0);
        for(DrawingStore.Item i:store(c).list())try{all.put(new JSONObject().put("id",i.id).put("name",i.name).put("size",i.size).put("time",i.time).put("star",stars.getBoolean(i.id,false)));}catch(JSONException ignored){}
        return all.toString();
    }
    // Hold a separate descriptor to the staged original, not the display mesh or provider URI.
    static final class Pending {
        final long size;final String name;final FileInputStream in;
        Pending(File f,String n)throws IOException{size=f.length();name=n;in=new FileInputStream(f);}
        void close(){try{in.close();}catch(IOException ignored){}}
        void save(final Context c,final Notice notice){worker.execute(new Runnable(){public void run(){
            try{if(!enabled(c))return;store(c).save(in,size,name);notice.show("已存入「我的图纸」");}
            catch(Exception e){notice.show("副本未保存："+(e.getMessage()!=null&&e.getMessage().startsWith("图纸库已满")?"图纸库已满":"请检查可用空间"));}
            finally{close();}
        }});}
    }
    interface Notice{void show(String message);}
}
