package io.github.local.prismview;
import java.util.Locale;
import java.nio.charset.StandardCharsets;
/** Resolve a display name without interpreting a provider URI as a filesystem path. */
public final class IncomingName {
    static final String EXT=" step stp iges igs brep catpart prt jt zip dwg dxf stl obj glb gltf ply off 3mf usdz usda dae amf x3d wrl pdf svg png jpg jpeg webp ";
    static String clean(String s){if(s==null)return "";s=s.replace('\\','/');s=s.substring(s.lastIndexOf('/')+1).replaceAll("[\\p{Cc}\\p{Cf}\\p{Zl}\\p{Zp}]","").trim();if(s.length()>220)s=s.substring(s.length()-220);return s;}
    static String ext(String name){int i=name.lastIndexOf('.');String e=i<0?"":name.substring(i+1).toLowerCase(Locale.ROOT);return known(e)?e:"";}
    static boolean known(String e){return e.length()>0&&e.indexOf(' ')<0&&EXT.contains(" "+e+" ");}
    static String mime(String type){if(type==null)return "";String m=type.toLowerCase(Locale.ROOT).split(";",2)[0].trim();String sub=m.substring(m.indexOf('/')+1).replaceFirst("^x-","");if(known(sub))return sub;
        if(sub.equals("gltf-binary"))return "glb";if(sub.equals("gltf+json"))return "gltf";if(sub.equals("svg+xml"))return "svg";
        if(sub.equals("sla"))return "stl";if(sub.equals("wavefront-obj"))return "obj";if(sub.equals("vrml"))return "wrl";if(sub.equals("vnd.collada+xml"))return "dae";
        if(sub.equals("acad")||sub.endsWith(".dwg")||sub.equals("autocad_dwg"))return "dwg";if(sub.endsWith(".dxf"))return "dxf";
        if(sub.contains("3mf")||sub.contains("3dmanufacturing"))return "3mf";if(sub.equals("zip-compressed"))return "zip";if(sub.equals("vnd.usdz+zip"))return "usdz";
        if(sub.endsWith(".prt"))return "prt";if(sub.endsWith(".jt"))return "jt";if(sub.endsWith(".catpart"))return "catpart";return "";
    }
    static String sniff(byte[] buf,int n){if(n<=0)return "";String s=new String(buf,0,n,StandardCharsets.ISO_8859_1);if(s.startsWith("%PDF-"))return "pdf";if(s.startsWith("glTF"))return "glb";if(s.startsWith("AC10")&&s.length()>5&&Character.isDigit(s.charAt(4))&&Character.isDigit(s.charAt(5)))return "dwg";
        if(s.startsWith("V5_CFV2"))return "catpart";if(s.startsWith("Version 9.")||s.startsWith("Version 8.")||s.startsWith("Version 10.")||s.startsWith("Version 7."))return "jt";if(s.startsWith("SPLMSSTR")||s.startsWith("#UGC:"))return "prt";
        if(s.startsWith("\u0089PNG\r\n"))return "png";if(s.startsWith("\u00ff\u00d8\u00ff"))return "jpg";if(s.startsWith("RIFF")&&s.startsWith("WEBP",8))return "webp";
        s=s.replaceFirst("^\u00ef\u00bb\u00bf","").trim();if(s.startsWith("ISO-10303-21;"))return "step";if(s.startsWith("DBRep_DrawableShape")||s.startsWith("CASCADE Topology"))return "brep";
        if(s.startsWith("ply\n")||s.startsWith("ply\r"))return "ply";if(s.startsWith("#usda"))return "usda";if(s.startsWith("#VRML"))return "wrl";
        if(s.startsWith("<svg")||s.startsWith("<?xml")&&s.contains("<svg"))return "svg";if(s.startsWith("{")&&s.contains("\"asset\"")&&s.contains("\"version\"")&&s.contains("\"meshes\""))return "gltf";
        if(s.matches("(?is)^(?:999\\s*[^\\r\\n]*[\\r\\n]+\\s*)?0\\s+SECTION\\b.*"))return "dxf";if(s.startsWith("solid")&&s.contains("facet normal"))return "stl";
        if(s.matches("(?s)^(?:#[^\\r\\n]*[\\r\\n]+)*v[ \\t]+[-+.0-9].*"))return "obj";return "";
    }
    static String resolve(String display,String path,String providerType,String sourceType,byte[] head,int n){String name=clean(display),other=clean(path);if(name.isEmpty())name=other;if(name.isEmpty())name="共享文件";if(!ext(name).isEmpty())return name;
        String e=sniff(head,n);if(e.isEmpty())e=ext(other);if(e.isEmpty())e=mime(providerType);if(e.isEmpty())e=mime(sourceType);return e.isEmpty()?name:name+"."+e;}
}
