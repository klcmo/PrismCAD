package io.github.local.prismview;
import java.io.*;
import java.security.MessageDigest;
import java.util.*;

/** Private, content-addressed snapshots. User-provided names never become paths. */
final class DrawingStore {
    static final long LIMIT=1024L*1024*1024, RESERVE=128L*1024*1024;
    final File root;
    DrawingStore(File base){root=new File(base,"drawings-v1");}
    static boolean valid(String id){return id!=null&&id.matches("[a-f0-9]{64}");}
    static final class Item {
        final String id,name;final long size,time;
        Item(String i,String n,File f){id=i;name=n;size=f.length();time=f.lastModified();}
    }
    private File path(String id)throws IOException{
        if(!valid(id))throw new IOException("无效的图纸编号");return new File(root,id);
    }
    File data(String id)throws IOException{return new File(path(id),"source");}
    Item get(String id)throws IOException{
        File f=data(id);if(!f.isFile())throw new IOException("本地副本不存在");
        try(DataInputStream in=new DataInputStream(new FileInputStream(new File(path(id),"name")))){return new Item(id,in.readUTF(),f);}
    }
    List<Item> list(){
        List<Item> result=new ArrayList<>();String[] names=root.list();
        if(names!=null)for(String id:names)if(valid(id))try{result.add(get(id));}catch(IOException ignored){}
        Collections.sort(result,new Comparator<Item>(){public int compare(Item a,Item b){return Long.compare(b.time,a.time);}});return result;
    }
    private static void discard(File dir){new File(dir,"source").delete();new File(dir,"name").delete();dir.delete();}
    boolean remove(String id)throws IOException{
        synchronized(DrawingStore.class){File dir=path(id);if(!data(id).delete())return false;discard(dir);return true;}
    }
    static String hex(byte[] bytes){StringBuilder out=new StringBuilder();for(byte b:bytes)out.append(Integer.toHexString(256+(b&255)).substring(1));return out.toString();}
    // Serialize writers across the main viewer and PDF activity. Publish only complete files.
    String save(InputStream input,long size,String display)throws IOException{
        synchronized(DrawingStore.class){
            if(size<1||size>144L*1024*1024)throw new IOException("文件大小异常");
            if(!root.isDirectory()&&!root.mkdirs())throw new IOException("无法创建图纸库");
            String[] old=root.list();if(old!=null)for(String n:old)if(n.startsWith(".import-"))discard(new File(root,n));
            if(root.getUsableSpace()<size+RESERVE)throw new IOException("手机剩余空间不足");
            File tmp=new File(root,".import-"+UUID.randomUUID());if(!tmp.mkdir())throw new IOException("无法创建副本");
            try{
                MessageDigest md;try{md=MessageDigest.getInstance("SHA-256");}catch(Exception e){throw new IOException(e);}
                try(FileOutputStream out=new FileOutputStream(new File(tmp,"source"))){
                    byte[] buf=new byte[131072];long total=0;int n;
                    while((n=input.read(buf))!=-1){total+=n;if(total>size)throw new IOException("文件长度变化");md.update(buf,0,n);out.write(buf,0,n);}
                    if(total!=size)throw new IOException("文件读取不完整");out.getFD().sync();
                }
                String id=hex(md.digest());File dst=path(id);
                if(dst.exists()){Item item=get(id);if(item.size!=size)throw new IOException("已有副本异常");data(id).setLastModified(System.currentTimeMillis());return id;}
                long used=0;for(Item it:list())used+=it.size;
                if(used+size>LIMIT)throw new IOException("图纸库已满，请移除不需要的副本");
                try(FileOutputStream raw=new FileOutputStream(new File(tmp,"name"));DataOutputStream out=new DataOutputStream(raw)){
                    out.writeUTF(IncomingName.clean(display));out.flush();raw.getFD().sync();
                }
                if(!tmp.renameTo(dst))throw new IOException("无法写入图纸库");return id;
            }finally{discard(tmp);}
        }
    }
}
