package geom;
public final class Color {public static final Color WHITE=new Color(1,1,1,1); final float[] rgb;public Color(float r,float g,float b,float a){rgb=new float[]{r,g,b};}public float[] getColorComponents(float[] unused){return rgb;}}
