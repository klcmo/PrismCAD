package io.github.local.prismview;
import android.app.Activity;import android.os.*;import android.graphics.*;import android.graphics.pdf.PdfRenderer;import android.view.*;import android.widget.*;import java.io.*;import java.util.concurrent.*;
/** Offline PDF viewer. Only a single page raster is kept on screen. */
public final class PaperActivity extends Activity {
 final ExecutorService render=Executors.newSingleThreadExecutor();PdfRenderer doc;File local;Sheet canvas;TextView status;Button prev,next;int current,count;volatile boolean finished;
 String pageId="",stamp="";
 int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
 Button button(LinearLayout bar,String name,View.OnClickListener listener){Button b=new Button(this);b.setText(name);b.setPadding(0,0,0,0);b.setTextSize(13);b.setTextColor(0xff8aefd5);b.setBackgroundColor(0xff151e29);b.setOnClickListener(listener);bar.addView(b,new LinearLayout.LayoutParams(0,dp(52),1));return b;}
 public void onCreate(Bundle b){super.onCreate(b);LinearLayout root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setFitsSystemWindows(true);root.setBackgroundColor(0xff101721);status=new TextView(this);status.setTextColor(Color.WHITE);status.setGravity(Gravity.CENTER);status.setOnClickListener(new View.OnClickListener(){public void onClick(View v){pageOptions();}});status.setText("正在读取 PDF…");root.addView(status,-1,dp(49));canvas=new Sheet();root.addView(canvas,new LinearLayout.LayoutParams(-1,0,1));LinearLayout bar=new LinearLayout(this);root.addView(bar,-1,-2);button(bar,"返回",new View.OnClickListener(){public void onClick(View v){finish();}});prev=button(bar,"上一页",new View.OnClickListener(){public void onClick(View v){show(current-1);}});next=button(bar,"下一页",new View.OnClickListener(){public void onClick(View v){show(current+1);}});button(bar,"适配",new View.OnClickListener(){public void onClick(View v){canvas.reset();}});canvas.mode=button(bar,"测距",new View.OnClickListener(){public void onClick(View v){if(canvas.bitmap!=null){canvas.measuring=!canvas.measuring;canvas.mode.setText(canvas.measuring?"结束":"测距");canvas.caption();}}});button(bar,"校准",new View.OnClickListener(){public void onClick(View v){canvas.calibrate();}});setContentView(root);prev.setEnabled(false);next.setEnabled(false);
 render.execute(new Runnable(){public void run(){try{local=File.createTempFile("drawing-",".pdf",getCacheDir());java.security.MessageDigest md=java.security.MessageDigest.getInstance("SHA-256");try(InputStream in=DrawingLibrary.input(PaperActivity.this,getIntent().getData());OutputStream out=new FileOutputStream(local)){int total=0,n;byte[] buf=new byte[65536];while((n=in.read(buf))!=-1){if(finished)return;total+=n;if(total>64*1024*1024)throw new IOException();md.update(buf,0,n);out.write(buf,0,n);}}ParcelFileDescriptor fd=ParcelFileDescriptor.open(local,ParcelFileDescriptor.MODE_READ_ONLY);try{doc=new PdfRenderer(fd);}catch(Exception e){fd.close();throw e;}count=doc.getPageCount();if(count<1)throw new IOException();RecentFiles.remember(PaperActivity.this,getIntent().getData(),getIntent().getStringExtra("docName"));runOnUiThread(new Runnable(){public void run(){if(!finished){stamp=android.util.Base64.encodeToString(md.digest(),android.util.Base64.NO_WRAP);if(getSharedPreferences("viewer",0).getBoolean("remember",true))pageId=DrawingLibrary.local(getIntent().getData())?getIntent().getData().getSchemeSpecificPart():RecentFiles.key(PaperActivity.this,getIntent().getData());String saved=getSharedPreferences("workspace",0).getString("page"+pageId,"");int n=0;if(!pageId.isEmpty()&&saved.startsWith(stamp+":"))try{n=Integer.parseInt(saved.substring(stamp.length()+1));}catch(Exception ignored){}show(n>=0&&n<count?n:0);}}});}catch(Exception e){error();}}});}
 void pageOptions(){
  if(finished||!status.isEnabled()||canvas.bitmap==null)return;
  LinearLayout options=new LinearLayout(this);options.setOrientation(LinearLayout.VERTICAL);options.setPadding(dp(20),0,dp(20),0);
  EditText number=new EditText(this);number.setInputType(android.text.InputType.TYPE_CLASS_NUMBER);number.setText(String.valueOf(current+1));number.selectAll();options.addView(number);
  CheckBox awake=new CheckBox(this);awake.setText("阅读此 PDF 时保持亮屏");awake.setChecked(canvas.getKeepScreenOn());options.addView(awake);
  android.app.AlertDialog dialog=new android.app.AlertDialog.Builder(this).setTitle("跳转页码 · 1 至 "+count).setView(options).setNegativeButton("取消",null).setPositiveButton("应用",null).show();
  dialog.getButton(-1).setOnClickListener(new View.OnClickListener(){public void onClick(View v){
    int n=0;try{n=Integer.parseInt(number.getText().toString());}catch(NumberFormatException ignored){}
    if(n<1||n>count){number.setError("请输入有效页码");return;}
    canvas.setKeepScreenOn(awake.isChecked());dialog.dismiss();if(n-1!=current)show(n-1);
  }});
 }
 void error(){runOnUiThread(new Runnable(){public void run(){if(!finished){status.setEnabled(true);status.setText("无法显示 PDF · 请检查文件、加密或容量（64 MiB）");prev.setEnabled(current>0);next.setEnabled(current+1<count);}}});}
 private Bitmap renderPage(PdfRenderer.Page p){
  int w=p.getWidth(),h=p.getHeight();
  long heap=Runtime.getRuntime().maxMemory();
  double pixels=Math.min(10000000d,heap/32d);
  double scale=Math.min(4096d/Math.max(w,h),Math.sqrt(pixels/((double)w*h)));
  for(int attempt=0;;attempt++){
   Bitmap b=null;
   try{
    b=Bitmap.createBitmap(Math.max(1,(int)Math.round(scale*w)),Math.max(1,(int)Math.round(scale*h)),Bitmap.Config.ARGB_8888);
    b.eraseColor(Color.WHITE);p.render(b,null,null,PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);return b;
   }catch(OutOfMemoryError oom){if(b!=null)b.recycle();if(attempt>0)throw oom;scale*=.5;}
  }
 }
 private boolean libraryHandled;
 private void keepOriginal(){
  if(libraryHandled||finished)return;libraryHandled=true;
  if(DrawingLibrary.local(getIntent().getData())||!DrawingLibrary.enabled(this))return;
  try{new DrawingLibrary.Pending(local,getIntent().getStringExtra("docName")).save(getApplicationContext(),new DrawingLibrary.Notice(){
    public void show(final String text){runOnUiThread(new Runnable(){public void run(){if(!finished)Toast.makeText(PaperActivity.this,text,Toast.LENGTH_SHORT).show();}});}
  });}catch(IOException ignored){Toast.makeText(this,"未能保存 PDF 副本",Toast.LENGTH_SHORT).show();}
 }
 void show(final int index){if(index<0||index>=count||finished)return;prev.setEnabled(false);next.setEnabled(false);status.setEnabled(false);status.setText("正在绘制第 "+(index+1)+" 页…");render.execute(new Runnable(){public void run(){try(PdfRenderer.Page p=doc.openPage(index)){final Bitmap image=renderPage(p);runOnUiThread(new Runnable(){public void run(){if(finished){image.recycle();return;}keepOriginal();status.setEnabled(true);current=index;if(!pageId.isEmpty())getSharedPreferences("workspace",0).edit().putString("page"+pageId,stamp+":"+index).apply();canvas.bitmap=image;canvas.resetMeasure();canvas.reset();status.setText("PDF     "+(index+1)+" / "+count+"     ·     点此跳页 / 亮屏");prev.setEnabled(index>0);next.setEnabled(index+1<count);}});}catch(Exception|OutOfMemoryError e){error();}}});}
 protected void onDestroy(){finished=true;render.execute(new Runnable(){public void run(){if(doc!=null)doc.close();if(local!=null)local.delete();}});render.shutdown();super.onDestroy();}
 final class Sheet extends View{
  Bitmap bitmap;float zoom=1,x,y,lastX,lastY,lastD,downX,downY;int fingers;Paint paint=new Paint(Paint.FILTER_BITMAP_FLAG),mark=new Paint(Paint.ANTI_ALIAS_FLAG);boolean measuring,tap;double factor=0;PointF a,b;Button mode;
  Sheet(){super(PaperActivity.this);}
  float scale(){return zoom*Math.min((float)getWidth()/bitmap.getWidth(),(float)getHeight()/bitmap.getHeight());}
  void reset(){zoom=1;x=y=0;invalidate();}
  void resetMeasure(){a=b=null;factor=0;measuring=false;mode.setText("测距");caption();}
  void caption(){String s="PDF  "+(current+1)+"/"+count+" · ";if(!measuring)s+="点此跳页 / 亮屏";else if(a==null||b==null)s+=a==null?"点击两点，量已知线段":"请点终点";else s+=factor>0?String.format(java.util.Locale.ROOT,"≈ %.3f mm",distance()*factor):"已取两点，请点校准";status.setText(s);invalidate();}
  double distance(){return Math.hypot(a.x-b.x,a.y-b.y);}
  void calibrate(){if(!measuring||a==null||b==null||distance()<.0001){Toast.makeText(PaperActivity.this,"先点测距，再取已知距离的两个端点",Toast.LENGTH_SHORT).show();return;}final EditText box=new EditText(PaperActivity.this);box.setHint("线段实际长度（mm）");box.setInputType(8194);new android.app.AlertDialog.Builder(PaperActivity.this).setTitle("校准当前页").setView(box).setNegativeButton("取消",null).setPositiveButton("应用",new android.content.DialogInterface.OnClickListener(){public void onClick(android.content.DialogInterface d,int which){try{double mm=Double.parseDouble(box.getText().toString().trim());if(mm>0&&mm<1e12){factor=mm/distance();caption();}}catch(Exception ignored){}}}).show();}
  protected void onDraw(Canvas c){if(bitmap==null)return;float s=scale();c.save();c.translate(getWidth()/2f+x,getHeight()/2f+y);c.scale(s,s);c.drawBitmap(bitmap,-bitmap.getWidth()/2f,-bitmap.getHeight()/2f,paint);if(measuring&&a!=null){mark.setStrokeWidth(dp(2)/s);mark.setColor(0xffed5234);c.drawCircle(a.x,a.y,dp(4)/s,mark);if(b!=null){c.drawLine(a.x,a.y,b.x,b.y,mark);c.drawCircle(b.x,b.y,dp(4)/s,mark);}}c.restore();}
  public boolean onTouchEvent(MotionEvent e){int n=e.getPointerCount(),kind=e.getActionMasked();float u=e.getX(),v=e.getY(),d=0;if(kind==MotionEvent.ACTION_DOWN){tap=measuring;downX=u;downY=v;}if(n>1||Math.hypot(u-downX,v-downY)>dp(6))tap=false;if(n==2){d=(float)Math.hypot(u-e.getX(1),v-e.getY(1));u=(u+e.getX(1))/2;v=(v+e.getY(1))/2;}if(kind==MotionEvent.ACTION_MOVE&&n==fingers&&!tap){float z=n==2&&lastD>0?Math.max(.3f,Math.min(16f,zoom*d/lastD)):zoom;x+=u-lastX+(lastX-getWidth()/2f-x)*(1-z/zoom);y+=v-lastY+(lastY-getHeight()/2f-y)*(1-z/zoom);zoom=z;invalidate();}if(kind==MotionEvent.ACTION_UP&&tap&&bitmap!=null){PointF p=new PointF((u-getWidth()/2f-x)/scale(),(v-getHeight()/2f-y)/scale());if(Math.abs(p.x)<=bitmap.getWidth()/2f&&Math.abs(p.y)<=bitmap.getHeight()/2f){if(a==null||b!=null){a=p;b=null;}else b=p;caption();}}lastX=u;lastY=v;lastD=d;fingers=n;return true;}
 }
}
