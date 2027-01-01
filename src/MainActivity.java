package io.github.local.prismview;
import android.content.*; import android.net.Uri; import android.util.Base64; import java.io.*; import org.json.JSONObject;
import android.app.Activity;
import android.os.Bundle;
import android.os.Build;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;

public final class MainActivity extends Activity {
    private WebView page;
    private Updates updates;private File updateCopy,exportCopy;
    private boolean ready;
    private void incoming(){
        if(ready)return;ready=true;Intent i=getIntent();String action=i.getAction();
        if(!Intent.ACTION_VIEW.equals(action)&&!Intent.ACTION_SEND.equals(action)){js("refreshStart();if(typeof openTour==='function')openTour(true)");return;}
        Uri file=i.getData();
        try{
            if(Intent.ACTION_SEND.equals(action)){Object stream=i.getParcelableExtra(Intent.EXTRA_STREAM);if(stream instanceof Uri)file=(Uri)stream;}
            if(file==null&&i.getClipData()!=null&&i.getClipData().getItemCount()==1)file=i.getClipData().getItemAt(0).getUri();
        }catch(RuntimeException malformed){file=null;}
        if(file==null||!"content".equals(file.getScheme())||file.getAuthority()==null){
            js("chooseAgain('来源没有传递可读取的文档。请用系统选择器重新选取该文件。')");return;
        }
        readOrSave(1,file,i.getType());
    }
    @Override protected void onNewIntent(Intent intent){
        super.onNewIntent(intent);
        if(Intent.ACTION_SEND.equals(intent.getAction())||Intent.ACTION_VIEW.equals(intent.getAction())){setIntent(intent);recreate();}
    }
    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        SharedPreferences viewerPrefs=getSharedPreferences("viewer",0);
        // Migrate without silently opting in anyone who disabled history before upgrading.
        if(!viewerPrefs.contains("autoFile"))viewerPrefs.edit().putBoolean("autoFile",viewerPrefs.getBoolean("remember",true)).apply();
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(0xff0d0f14);
        if (Build.VERSION.SDK_INT >= 35) {
            frame.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                @Override public WindowInsets onApplyWindowInsets(View view, WindowInsets w) {
                    view.setPadding(w.getSystemWindowInsetLeft(),w.getSystemWindowInsetTop(),
                                    w.getSystemWindowInsetRight(),w.getSystemWindowInsetBottom());
                    return w.consumeSystemWindowInsets();
                }
            });
        }
        updates=new Updates(this,new Updates.Ui(){public void say(String text,String state){send("updateEdge("+JSONObject.quote(text)+","+JSONObject.quote(state)+")");}});
        page = new WebView(this);
        page.setBackgroundColor(0xff0d0f14);
        WebSettings s = page.getSettings();
        s.setJavaScriptEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setBlockNetworkLoads(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        page.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v,String url){if("file:///android_asset/index.html".equals(url)){incoming();updates.check(false);}}
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) { return true; }
        });
        page.addJavascriptInterface(new Files(),"Bridge");
        frame.addView(page, -1, -1);
        setContentView(frame);
        page.loadUrl("file:///android_asset/index.html");
    }
    @Override protected void onPause(){js("if(typeof saveDesk==='function')saveDesk()");super.onPause();}
    @Override protected void onResume(){super.onResume();if(ready)js("if(typeof refreshStart==='function')refreshStart();if(typeof refreshLibrary==='function')refreshLibrary();if(typeof syncAwake==='function')syncAwake();if(typeof draw==='function'&&typeof model!=='undefined'&&model)draw()");}
    @Override public void onTrimMemory(int level){
        super.onTrimMemory(level);
        if((level>=10&&level<20)||level>=40)js("if(typeof fieldTrim==='function')fieldTrim()");
    }
    private Uri file;
    private byte[] pending;
    private ByteArrayOutputStream out;
    private int request;private String currentId="";
    @Override public void onBackPressed(){
        if(page==null){super.onBackPressed();return;}
        page.evaluateJavascript("typeof viewerBack==='function' && viewerBack()",new ValueCallback<String>(){ public void onReceiveValue(String value){
            if(!"true".equals(value)&&!isFinishing() &&!isDestroyed())finish();
        }});
    }
    private void js(String script){if(page!=null)page.evaluateJavascript(script,null);}
    private void pick(final String name){runOnUiThread(new Runnable(){public void run(){
      if(request!=0)return;
      request=name==null?1:2;
      Intent i=new Intent(name==null?Intent.ACTION_OPEN_DOCUMENT:Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(name!=null&&name.endsWith(".png")?"image/png":"*/*");
      if(name!=null)i.putExtra(Intent.EXTRA_TITLE,name);else i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
      try{startActivityForResult(i,request);}catch(Exception e){request=0;js("done('无法打开系统文件管理器')");}
    }});}
    private FileInputStream staged;
    private DrawingLibrary.Pending pendingOriginal;
    private void discardOriginal(){if(pendingOriginal!=null)pendingOriginal.close();pendingOriginal=null;}
    private void libraryNotice(final String text){runOnUiThread(new Runnable(){public void run(){
        if(!dead&&page!=null){android.widget.Toast.makeText(MainActivity.this,text,android.widget.Toast.LENGTH_SHORT).show();js("if(typeof refreshLibrary==='function')refreshLibrary()");}
    }});}

    private java.security.MessageDigest stagedHash;private String stagedDigest="";private long stagedSize;private int streamId;private Uri stagedUri;private String stagedName;
    private volatile boolean dead;
    private final java.util.concurrent.atomic.AtomicInteger copies=new java.util.concurrent.atomic.AtomicInteger();
    private synchronized void dropInput(){if(staged!=null)try{staged.close();}catch(IOException ignored){}staged=null;}
    private synchronized void publish(File temp,String name,boolean nx,Uri source) throws IOException {
      publish(temp,name,nx,source,0);
    }
    private synchronized void publish(File temp,String name,boolean nx,Uri source,int copy) throws IOException {
      if(dead||(copy!=0&&copy!=copies.get()))return;
      dropInput();try{stagedHash=java.security.MessageDigest.getInstance("SHA-256");}catch(Exception e){throw new IOException(e);}stagedDigest="";stagedSize=temp.length();staged=new FileInputStream(temp);int key=++streamId;stagedUri=source;stagedName=name;
      if(!nx){
        discardOriginal();
        if(!DrawingLibrary.local(source)&&DrawingLibrary.enabled(this))try{pendingOriginal=new DrawingLibrary.Pending(temp,name);}catch(IOException ex){libraryNotice("无法准备本地副本");}
      }
      String call="readStaged("+JSONObject.quote(name)+","+temp.length()+","+key+","+nx+")";
      send(copy==0?call:"if(copyId==="+copy+"){copyId=0;"+call+"}else Bridge.endBlocks("+key+")");
    }
    private java.util.zip.ZipFile archive;
    private String zipName;private Uri zipUri;private int zipTicket;
    private synchronized void closeArchive(){if(archive!=null)try{archive.close();}catch(IOException ignored){}archive=null;}
    private synchronized void openArchive(File file,Uri uri,String name){
      if(dead)return;closeArchive();int ticket=++zipTicket;
      try{
        archive=new java.util.zip.ZipFile(file);zipUri=uri;zipName=name;
        java.util.List<java.util.zip.ZipEntry> list=NxArchive.models(archive);
        if(list.size()==1){chooseMember(ticket,0);return;}
        org.json.JSONArray labels=new org.json.JSONArray();
        for(java.util.zip.ZipEntry e:list){String n=e.getName();labels.put(n.substring(Math.max(0,n.length()-220))+"  ·  "+((e.getSize()+1023)/1024)+" KiB");}
        send("done('');pickNxMember("+ticket+","+labels.toString()+")");
      }catch(Exception e){zipError(e);}
    }
    private void zipError(Exception e){closeArchive();String text=e instanceof java.util.zip.ZipException?"不是可用的 ZIP，文件可能损坏或加密。":e.getMessage();send("done('');info('无法读取压缩包',"+JSONObject.quote(text==null?"请先解压再打开。":text)+")");}
    private synchronized void chooseMember(int ticket,int id){
      if(ticket!=zipTicket||archive==null||dead)return;
      try{
        if(id<0)return;
        java.util.zip.ZipEntry entry=NxArchive.models(archive).get(id);File temp=File.createTempFile("prism-member-",".bin",getCacheDir());
        try{NxArchive.unpack(archive,entry,temp);publish(temp,IncomingName.clean(entry.getName()),false,zipUri);stagedName=zipName;}finally{temp.delete();}
      }catch(Exception e){zipError(e);}finally{closeArchive();}
    }
    public final class Files {
      @JavascriptInterface public void cancelCopy(int id){copies.compareAndSet(id,id+1);}
      @JavascriptInterface public void keepAwake(final boolean value){runOnUiThread(new Runnable(){public void run(){if(page!=null)page.setKeepScreenOn(value);}});}
      @JavascriptInterface public boolean updateEnabled(){return updates.enabled();}
      @JavascriptInterface public boolean mirrorsEnabled(){return updates.mirrorEnabled();}
      @JavascriptInterface public void enableUpdates(boolean value){updates.enable(value);}
      @JavascriptInterface public void useMirrors(boolean value){updates.setMirrors(value);}
      @JavascriptInterface public void checkUpdate(){updates.check(true);}
      @JavascriptInterface public void fetchUpdate(){updates.download();}
      @JavascriptInterface public void cancelUpdate(){updates.cancel();}
      @JavascriptInterface public void saveUpdate(){runOnUiThread(new Runnable(){public void run(){
        if(request!=0)return;
        if(updates.ready==null||!updates.ready.isFile()){js("updateEdge('缓存已清理 · 重新检查','retry')");return;}
        updateCopy=updates.ready;request=3;
        Intent dst=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/vnd.android.package-archive").putExtra(Intent.EXTRA_TITLE,updateCopy.getName());
        try{startActivityForResult(dst,request);}catch(Exception ex){request=0;js("updateEdge('无法选择保存位置，请重试','save')");}
      }});}
      @JavascriptInterface public void chooseZip(final int ticket,final int id){new Thread(new Runnable(){public void run(){chooseMember(ticket,id);}}).start();}
      @JavascriptInterface public void legacyNx(final int key){new Thread(new Runnable(){public void run(){
        Uri src;String name; synchronized(MainActivity.this){if(key!=streamId||dead)return;src=stagedUri;name=stagedName;}
        try{if(src==null||IncomingName.ext(name).equals("zip"))throw new IOException();
         byte[] raw;try(InputStream in=DrawingLibrary.input(MainActivity.this,src);ByteArrayOutputStream dst=new ByteArrayOutputStream()){
          byte[] buf=new byte[65536];int n;while((n=in.read(buf))!=-1){if(dst.size()+n>16777216)throw new IOException();dst.write(buf,0,n);}raw=dst.toByteArray();}
         byte[] mesh=Nx.read(raw);File tmp=File.createTempFile("prism-legacy-",".bin",getCacheDir());try{try(OutputStream dst=new FileOutputStream(tmp)){dst.write(mesh);}synchronized(MainActivity.this){if(key==streamId)publish(tmp,name,true,src);}}finally{tmp.delete();}
        }catch(Exception|StackOverflowError e){send("legacyFailed("+key+")");}
      }}).start();}

      @JavascriptInterface public synchronized String fingerprint(int key){synchronized(MainActivity.this){if(key!=streamId||stagedHash==null)return "";if(stagedDigest.isEmpty())stagedDigest=Base64.encodeToString(stagedHash.digest(),Base64.NO_WRAP);return stagedDigest;}}
      @JavascriptInterface public String historyId(){synchronized(MainActivity.this){return currentId;}}
      @JavascriptInterface public void favorite(String id){RecentFiles.star(MainActivity.this,id);}
      @JavascriptInterface public void clearLocal(){RecentFiles.clearLocal(MainActivity.this);}
      @JavascriptInterface public String local(String field,String id){if(!(id.matches("[0-9a-f-]{36}")||DrawingStore.valid(id))||!(field.equals("thumb")||field.equals("state")))return "";return getSharedPreferences("workspace",0).getString(field+id,"");}
      @JavascriptInterface public void store(String field,String id,String json){if(!(DrawingStore.valid(id)||(id.matches("[0-9a-f-]{36}")&&RecentFiles.find(MainActivity.this,id)!=null))||!getSharedPreferences("viewer",0).getBoolean("remember",true))return;
        if(field.equals("thumb")&&json.length()<=45000&&json.startsWith("data:image/jpeg;base64,")||field.equals("state")&&json.length()<=245760)getSharedPreferences("workspace",0).edit().putString(field+id,json).apply();}
      @JavascriptInterface public void opened(int key){synchronized(MainActivity.this){
        if(key!=streamId||stagedUri==null)return;
        boolean local=DrawingLibrary.local(stagedUri);
        if(!local)RecentFiles.remember(MainActivity.this,stagedUri,stagedName);
        currentId=getSharedPreferences("viewer",0).getBoolean("remember",true)?(local?stagedUri.getSchemeSpecificPart():RecentFiles.key(MainActivity.this,stagedUri)):"";
        if(pendingOriginal!=null){
          pendingOriginal.save(getApplicationContext(),new DrawingLibrary.Notice(){public void show(String text){libraryNotice(text);}});pendingOriginal=null;
        }
        stagedUri=null;
      }}
      @JavascriptInterface public void failedOpen(int key){synchronized(MainActivity.this){if(streamId==key){discardOriginal();stagedUri=null;}}}
      @JavascriptInterface public boolean autoFile(){return DrawingLibrary.enabled(MainActivity.this);}
      @JavascriptInterface public void setAutoFile(boolean enabled){getSharedPreferences("viewer",0).edit().putBoolean("autoFile",enabled).apply();}
      @JavascriptInterface public void requestSaved(){DrawingLibrary.worker.execute(new Runnable(){public void run(){
        String data=DrawingLibrary.rows(MainActivity.this);send("if(typeof receiveSaved==='function')receiveSaved("+data+")");
      }});}
      @JavascriptInterface public void exportSaved(final String id){if(!DrawingStore.valid(id))return;
        runOnUiThread(new Runnable(){public void run(){
          if(dead||request!=0)return;
          try{
            DrawingStore db=DrawingLibrary.store(MainActivity.this);DrawingStore.Item row=db.get(id);
            exportCopy=db.data(id);request=4;
            Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE,row.name);
            startActivityForResult(i,4);
          }catch(Exception e){request=0;libraryNotice("无法另存图纸，请检查文件是否存在");}
        }});
      }
      @JavascriptInterface public void openSaved(final String id){if(!DrawingStore.valid(id))return;
        runOnUiThread(new Runnable(){public void run(){if(!dead)readOrSave(1,Uri.fromParts("tenon-local",id,null),null);}});
      }
      @JavascriptInterface public void starSaved(String id){if(DrawingStore.valid(id)){
        SharedPreferences p=getSharedPreferences("drawing-stars",0);p.edit().putBoolean(id,!p.getBoolean(id,false)).apply();}}
      @JavascriptInterface public boolean removeSaved(String id){try{
        if(!DrawingLibrary.store(MainActivity.this).remove(id))return false;
        RecentFiles.clearRow(MainActivity.this,id);getSharedPreferences("drawing-stars",0).edit().remove(id).apply();return true;
      }catch(Exception ex){return false;}}
      @JavascriptInterface public String recents(){return RecentFiles.list(MainActivity.this);}
      @JavascriptInterface public void forget(String id){RecentFiles.remove(MainActivity.this,id);}
      @JavascriptInterface public String settings(){return getSharedPreferences("viewer",MODE_PRIVATE).getString("prefs","{}");}
      @JavascriptInterface public void saveSettings(String data,boolean remember){if(data!=null&&data.length()<4096)getSharedPreferences("viewer",MODE_PRIVATE).edit().putBoolean("remember",remember).putString("prefs",data).apply();}
      @JavascriptInterface public void reopen(String id){final Uri uri=RecentFiles.find(MainActivity.this,id);runOnUiThread(new Runnable(){public void run(){if(uri==null)js("chooseAgain('记录已失效，请重新选择文件')");else readOrSave(1,uri,null);}});}
      @JavascriptInterface public String nextBlock(int key){synchronized(MainActivity.this){
        if(key!=streamId||staged==null)return "!";
        try{byte[] buf=new byte[196608];int n=staged.read(buf);if(n>0){stagedHash.update(buf,0,n);return Base64.encodeToString(buf,0,n,Base64.NO_WRAP);}}
        catch(IOException ignored){}dropInput();return "!";
      }}
      @JavascriptInterface public void endBlocks(int key){synchronized(MainActivity.this){if(key==streamId)dropInput();}}

      private InputStream nxWasm;
      @JavascriptInterface public synchronized String nxBlock(boolean reset){
        try{if(reset){if(nxWasm!=null)nxWasm.close();nxWasm=getAssets().open("nx/reader.wasm",android.content.res.AssetManager.ACCESS_STREAMING);}
          if(nxWasm==null)return "";byte[] buf=new byte[196608];int n=nxWasm.read(buf);if(n<0){nxWasm.close();nxWasm=null;return "";}return Base64.encodeToString(buf,0,n,Base64.NO_WRAP);
        }catch(IOException ex){return "!";}
      }
      private InputStream oc;
      @JavascriptInterface public synchronized String ocRead(boolean reset){
        try{if(reset){if(oc!=null)oc.close();oc=getAssets().open("occt8/core.wasm",android.content.res.AssetManager.ACCESS_STREAMING);}
          if(oc==null)return "";byte[] b=new byte[196608];int n=oc.read(b);if(n<0){oc.close();oc=null;return "";}return Base64.encodeToString(b,0,n,Base64.NO_WRAP);
        }catch(IOException e){return "!";}
      }
      @JavascriptInterface public int memoryMB(){return ((android.app.ActivityManager)getSystemService(ACTIVITY_SERVICE)).getMemoryClass();}
      @JavascriptInterface public void copyReport(final String text){if(text!=null&&text.length()<4096)runOnUiThread(new Runnable(){public void run(){((ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("TenonCAD",text));}});}
      @JavascriptInterface public void report(String json){
        if(json==null||json.length()>32768)return;
        try{org.json.JSONArray lines=new org.json.JSONArray(json);if(lines.length()>42)return;
          android.graphics.pdf.PdfDocument pdf=new android.graphics.pdf.PdfDocument();ByteArrayOutputStream bytes=new ByteArrayOutputStream();
          try{android.graphics.Paint paint=new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);paint.setTextSize(12);int i=0,pg=0;
            do{android.graphics.pdf.PdfDocument.Page page=pdf.startPage(new android.graphics.pdf.PdfDocument.PageInfo.Builder(595,842,++pg).create());
              try{android.graphics.Canvas cv=page.getCanvas();paint.setTextSize(18);cv.drawText("TenonCAD · 测量报告",36,44,paint);paint.setTextSize(12);int y=78;
                while(i<lines.length()&&y<765){String line=lines.getString(i++);if(line.length()>256)line=line.substring(0,256);float w=paint.measureText(line);paint.setTextScaleX(Math.min(1,515/Math.max(1,w)));cv.drawText(line,36,y,paint);paint.setTextScaleX(1);y+=24;}
                cv.drawText("会话记录 · 尺寸及单位需复核，不作为加工依据。   "+pg,36,805,paint);
              }finally{pdf.finishPage(page);}
            }while(i<lines.length());pdf.writeTo(bytes);
          }finally{pdf.close();}pending=bytes.toByteArray();pick("TenonCAD-measurements.pdf");
        }catch(Exception e){send("done('生成报告失败')");}
      }
      @JavascriptInterface public void open(){pick(null);}
      @JavascriptInterface public void begin(){out=new ByteArrayOutputStream();}
      @JavascriptInterface public boolean add(String s){try{out.write(Base64.decode(s,0));return out.size()<=48*1024*1024;}catch(Exception e){return false;}}
      @JavascriptInterface public void save(String name){pending=out.toByteArray();out=null;pick(name.replaceAll("[/\\\\:\\p{Cntrl}]","_"));}
    }
    protected void onActivityResult(final int id,int result,Intent data){super.onActivityResult(id,result,data);request=0;
      if(result!=RESULT_OK||data==null||data.getData()==null){pending=null;js("done('')");return;}
      final Uri uri=data.getData();if(!"content".equals(uri.getScheme())){js("done('请选择系统文档')");return;}
      if(id==4){final File copy=exportCopy;exportCopy=null;
        DrawingLibrary.worker.execute(new Runnable(){public void run(){
          try(InputStream in=new FileInputStream(copy);OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
            byte[] b=new byte[131072];int n;while((n=in.read(b))!=-1)out.write(b,0,n);
          }catch(Exception e){libraryNotice("另存失败，请检查存储空间和写入权限");return;}
          libraryNotice("已另存到你选择的位置");
        }});return;
      }
      if(id==3){js("updateEdge('正在保存 APK…','saving')");final File apk=updateCopy;new Thread(new Runnable(){public void run(){
       try(InputStream in=new FileInputStream(apk);OutputStream o=getContentResolver().openOutputStream(uri,"wt")){
        byte[] b=new byte[65536];int n;while((n=in.read(b))!=-1)o.write(b,0,n);
       }catch(Exception e){send("updateEdge('保存失败 · 点此重试','save')");return;}
       send("updateEdge('APK 已保存到所选位置','status')");
      }}).start();return;}
      readOrSave(id,uri,data.getType());
    }
    private void readOrSave(final int id,final Uri uri,final String sourceType){
      final int generation=id==1?copies.incrementAndGet():0;
      js("copyId=0;busy('正在处理文件…')");
      new Thread(new Runnable(){public void run(){try{
        if(id==2){try(OutputStream o=getContentResolver().openOutputStream(uri,"wt")){o.write(pending);}finally{pending=null;}send("done('已保存')");return;}
        String path=uri.getLastPathSegment(),display=null,provider=null;
        boolean saved=DrawingLibrary.local(uri);
        if(saved){display=DrawingLibrary.store(MainActivity.this).get(uri.getSchemeSpecificPart()).name;}
        else try(android.database.Cursor c=getContentResolver().query(uri,new String[]{"_display_name"},null,null,null)){
            if(c!=null&&c.moveToFirst()){int col=c.getColumnIndex("_display_name");if(col>=0)display=c.getString(col);}
        }catch(RuntimeException ignored){}
        if(!saved)try{provider=getContentResolver().getType(uri);}catch(RuntimeException ignored){}
        try(BufferedInputStream in=new BufferedInputStream(DrawingLibrary.input(MainActivity.this,uri))){
          byte[] header=new byte[4096];int hn=0;
          if(IncomingName.ext(IncomingName.clean(display)).isEmpty()){
            in.mark(8192);while(hn<header.length){int x=in.read(header,hn,header.length-hn);if(x<=0)break;hn+=x;}in.reset();
          }
          String name=saved?display:IncomingName.resolve(display,path,provider,sourceType,header,hn);
          if(IncomingName.ext(name).isEmpty()){
              send("chunks=[];done('');info('未识别的文件',"+JSONObject.quote("文件："+name+"\n来源类型："+IncomingName.clean(sourceType==null?"未提供":sourceType)+"\n文档类型："+IncomingName.clean(provider==null?"未提供":provider)+"\n请先保存到手机，并确认文件名带有正确后缀。")+")");return;
          }
          if("pdf".equals(IncomingName.ext(name))){runOnUiThread(new Runnable(){public void run(){js("done('')");if(page!=null)startActivity(new Intent(MainActivity.this,PaperActivity.class).putExtra("docName",name).setData(uri).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));}});return;}
          String ext=IncomingName.ext(name).toLowerCase(java.util.Locale.ROOT);
          int cap=ext.equals("stl")?144:java.util.Arrays.asList("png","jpg","jpeg","webp","svg","dwg","dxf").contains(ext)?16:48;
          // ZIP selection and legacy conversion have their own lifecycle.
          int copy=java.util.Arrays.asList("zip","prt","jt").contains(ext)?0:generation;
          if(generation!=copies.get()||dead)return;
          if(copy!=0)send("copyId="+copy+";busy('正在复制文件…',true)");
          File temp=File.createTempFile("prism-import-",".bin",getCacheDir());
          try{
            try(OutputStream out=new FileOutputStream(temp)){
              byte[] b=new byte[131072];int n,total=0;
              while((n=in.read(b))!=-1){
                if(dead||generation!=copies.get())return;
                int previous=total;total+=n;
                if(copy!=0&&total/2097152!=previous/2097152)send("if(copyId==="+copy+")busy('已复制 "+total/1048576+" MiB',true)");
                if(total>cap*1048576){send("done('该格式上限 "+cap+" MiB')");return;}out.write(b,0,n);}
            }
            if(java.util.Arrays.asList("png","jpg","jpeg","webp").contains(ext)){
              android.graphics.BitmapFactory.Options bounds=new android.graphics.BitmapFactory.Options();bounds.inJustDecodeBounds=true;android.graphics.BitmapFactory.decodeFile(temp.getAbsolutePath(),bounds);
              if(bounds.outWidth>16384||bounds.outHeight>16384||(long)bounds.outWidth*bounds.outHeight>32000000L){send("done('图片像素过多，请先缩小到 3200 万像素以内')");return;}
            }
            if(ext.equals("zip")||ext.equals("prt")||ext.equals("jt")){
              try(InputStream sig=new FileInputStream(temp)){if(sig.read()==80&&sig.read()==75){openArchive(temp,uri,name);return;}}
              if(ext.equals("zip")){send("done('');info('无法读取 ZIP','文件头不符合 ZIP 格式，请检查文件是否损坏。')");return;}
            }
            publish(temp,name,false,uri,copy);
          }finally{temp.delete();}
        }
      }catch(Exception e){if(id==1&&generation!=copies.get())return;if(id==1&&DrawingLibrary.local(uri)){send("done(\'本地副本无法打开，请检查可用空间或重新导入\')");return;}if(id==1)send("chunks=[];chooseAgain('来源未授权读取或文件已失效，请从系统文件选择器重新打开。')");else send("done('写入失败，请检查保存位置和权限')");}}}).start();
    }
    void send(final String script){runOnUiThread(new Runnable(){public void run(){js(script);}});}
    protected void onDestroy(){if(updates!=null)updates.close();synchronized(this){dead=true;discardOriginal();dropInput();closeArchive();}page.destroy();page=null;super.onDestroy();}
}
