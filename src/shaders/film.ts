export const vertex = `#version 300 es
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`;
export const fragment = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
uniform sampler2D photo;
uniform sampler3D colors;
uniform vec2 origin, extent;
uniform float strength, grain, vignette, sharpen, halation, bloom, radius;
out vec4 result;
vec4 pixel(ivec2 p){return texelFetch(photo,clamp(p,ivec2(0),textureSize(photo,0)-1),0);}
float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float noise(uvec2 p){
 uint h=p.x*1597334677u ^ p.y*3812015801u;
 h=(h^(h>>16))*2246822519u;
 return float(h^(h>>13))/4294967295.-.5;
}
void main(){
 ivec2 p=ivec2(int(gl_FragCoord.x),textureSize(photo,0).y-1-int(gl_FragCoord.y));
 vec4 src=pixel(p);vec3 c=texture(colors,(src.rgb*32.+.5)/33.).rgb;
 vec3 nearSum=vec3(0);float glow=0.;
 for(int i=0;i<4;i++){
   ivec2 d=ivec2(i==0?1:i==1?-1:0,i==2?1:i==3?-1:0);
   nearSum+=pixel(p+d).rgb;
   glow+=max(luma(pixel(p+d*int(radius)).rgb)-.68,0.);
 }
 float edge=max(0.,glow*.25-max(luma(src.rgb)-.68,0.));
 c+=luma(src.rgb-nearSum*.25)*sharpen+edge*(halation*vec3(1.,.19,.06)+bloom);
 vec2 pos=(vec2(p)+origin+.5)/extent;
 c*=1.-vignette*min(1.,dot(pos-.5,pos-.5)*2.);
 c+=noise(uvec2(floor(pos*extent/max(1.,max(extent.x,extent.y)/2000.))))*grain*(.35+.65*(1.-abs(2.*luma(src.rgb)-1.)));
 result=vec4(mix(src.rgb,clamp(c,0.,1.),strength),src.a);
}`;
