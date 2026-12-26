package io.github.local.prismview;
import de.raida.jcadlib.cadimport.jt.JTImporter;
import java.io.*;import java.util.*;import java.util.zip.*;import java.nio.*;import java.nio.charset.Charset;
public class Nx {
 public static boolean matches(String name){return name.toLowerCase(Locale.ROOT).matches(".*\\.(prt|jt|zip)$");}
 static byte[] single(byte[] buf)throws IOException{
  ByteBuffer v=ByteBuffer.wrap(buf).order(ByteOrder.LITTLE_ENDIAN);int e=buf.length-22;while(e>=0&&v.getInt(e)!=0x06054b50)e--;if(e<0)throw new IOException();int n=v.getShort(e+10)&65535,p=v.getInt(e+16);if(n>512)throw new IOException();byte[] result=null;
  for(int j=0;j<n;j++){
   if(v.getInt(p)!=0x02014b50)throw new IOException();int len=v.getShort(p+28)&65535;String name=new String(buf,p+46,len,"ISO-8859-1");
   if(name.toLowerCase(Locale.ROOT).matches(".*\\.(prt|jt)$")){
    int method=v.getShort(p+10),c=v.getInt(p+20),size=v.getInt(p+24),h=v.getInt(p+42);if(result!=null||size<109||size>16777216||c<1||v.getInt(h)!=0x04034b50||(v.getShort(p+8)&1)!=0)throw new IOException();int start=h+30+(v.getShort(h+26)&65535)+(v.getShort(h+28)&65535);if(start<0||start>buf.length-c)throw new IOException();
    if(method==0&&c==size)result=Arrays.copyOfRange(buf,start,start+c);else if(method==8){Inflater inf=new Inflater(true);try{inf.setInput(buf,start,c);result=new byte[size];int k=0;while(k<size){int r=inf.inflate(result,k,size-k);if(r==0)throw new IOException();k+=r;}}catch(DataFormatException bad){throw new IOException(bad);}finally{inf.end();}}else throw new IOException();CRC32 crc=new CRC32();crc.update(result);if((int)crc.getValue()!=v.getInt(p+16))throw new IOException();
   }p+=46+len+(v.getShort(p+30)&65535)+(v.getShort(p+32)&65535);
  }if(result==null)throw new IOException();return result;
 }
 static byte[] embedded(byte[] b)throws IOException{
  ByteBuffer v=ByteBuffer.wrap(b);byte[] sig="Version ".getBytes("US-ASCII");
  outer:for(int i=0;i<=b.length-109;i++){
   for(int j=0;j<8;j++)if(b[i+j]!=sig[j])continue outer;
   if((b[i+8]!='8'&&b[i+8]!='9')||b[i+9]!='.'||(b[i+80]&254)!=0)continue;
   v.order(b[i+80]==0?ByteOrder.LITTLE_ENDIAN:ByteOrder.BIG_ENDIAN);int t=v.getInt(i+85);if(t<105||t>b.length-i-4)continue;t+=i;int n=v.getInt(t);if(n<1||n>20000||n>(b.length-t-4)/28)continue;int end=t+4+28*n;
   for(int j=0;j<n;j++){int p=t+4+j*28,o=v.getInt(p+16),l=v.getInt(p+20);if(o<105||l<24||o>b.length-i-l)continue outer;for(int k=0;k<16;k++)if(b[p+k]!=b[i+o+k])continue outer;end=Math.max(end,i+o+l);}
   return Arrays.copyOfRange(b,i,end);
  }throw new IOException("无连续 JT 8/9 显示数据");
 }
 public static synchronized byte[] read(byte[] b)throws Exception{
  if(b.length<4||b.length>16777216)throw new IOException();if(b[0]=='P'&&b[1]=='K')b=single(b);JTImporter lib=new JTImporter();lib.readBytes(embedded(b));int count=0;
  for(ArrayList<Object[]> list:lib.getFaces().values())for(Object[] mesh:list){int n=((int[])mesh[1]).length;if(n%3!=0||n>9000000-count)throw new IOException();count+=n;}
  if(count==0)throw new IOException();ByteBuffer out=ByteBuffer.allocate(count*12).order(ByteOrder.LITTLE_ENDIAN);
  for(ArrayList<Object[]> list:lib.getFaces().values())for(Object[] mesh:list){double[] pts=(double[])mesh[0];for(int id:(int[])mesh[1]){if(id<0||id>=pts.length/3)throw new IOException();for(int d=0;d<3;d++){float x=(float)(pts[id*3+d]*1000);if(Float.isInfinite(x)||Float.isNaN(x))throw new IOException();out.putFloat(x);}}}return out.array();
 }
}
