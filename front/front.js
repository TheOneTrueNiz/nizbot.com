const $=s=>document.querySelector(s),cv=$('#bot'),still=matchMedia('(prefers-reduced-motion: reduce)');
const FS=`#version 300 es
precision highp float;precision highp int;out vec4 o;uniform vec2 uR,uC;uniform float uF,uT,uD;uniform vec4 uM;uniform vec2 uE;uniform int uAA;uniform float uO;uniform sampler2D uS;float PX,TT;vec3 GG;bool NH=false;   // GG: the light of the face; NH: march past the head
//   // uO: how far the lid (or the picture) is open; PX: one screen point at distance 1   // uM: how much of eyes, game, strings, paint stands in the visor; uE: where the eyes look
float h1(vec2 p){uvec2 q=uvec2(ivec2(p)+32768);uint n=q.x*1597334677u^q.y*3812015801u;n=(n^(n>>15))*2246822519u;n=(n^(n>>13))*3266489917u;n^=n>>16;return float(n>>8)/16777216.;}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float rb(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
const vec3 HP=vec3(0.,3.52,.04);const float VW=.60,VH=.235;
mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 head(vec3 p){vec3 q=p-HP;q.xz*=rt(uE.x*.34);q.yz*=rt(uE.y*.20);return q;}
float hd(vec3 q){return rb(q,vec3(.80,.60,.64),.575);}
float vz(vec2 p){vec2 v=abs(p)-vec2(VW,VH)+.225;return length(max(v,0.))+min(max(v.x,v.y),0.)-.225;}   // the opening of the visor
float bd(vec3 p){float d=rb(p-vec3(0.,1.42,0.),vec3(1.06,1.18,.86),.84);return d;}
vec2 map(vec3 p){vec3 q=head(p);float h=NH?9.:hd(q);
  vec2 r=vec2(h,h<.02&&vz(q.xy)<.06&&q.z>0.?2.:1.);
  float nk=max(length(p.xz-vec2(0.,.02))-.27,abs(p.y-2.72)-.30);nk+=.012*smoothstep(-.2,.2,sin(p.y*62.));if(nk<r.x)r=vec2(nk,3.);
  float b=bd(p);                                   // one fine seam round the chest
  vec3 c=p-vec3(0.,1.62,.86);float bt=length(c.xy)-.085;b=max(b,-max(bt,-(b+.035)));if(b<r.x)r=vec2(b,1.);float l=max(length(c.xy)-.066,abs(bd(p)+.022)-.012);if(c.z>-.3&&l<r.x)r=vec2(l,4.);
  return r;}
#ifdef BAKE
#define MAP(p) map(p).x
#else
#define MAP(p) hd(head(p))
#endif
vec3 nor(vec3 p){vec2 e=vec2(.0012,-.0012);return normalize(e.xyy*MAP(p+e.xyy)+e.yyx*MAP(p+e.yyx)+e.yxy*MAP(p+e.yxy)+e.xxx*MAP(p+e.xxx));}
float ao(vec3 p,vec3 n){float s=0.,k=1.;for(int i=1;i<5;i++){float h=.05+.11*float(i);s+=(h-min(map(p+n*h).x,p.y+n.y*h))*k;k*=.62;}return clamp(1.-1.15*s,0.,1.);}
vec3 four(float u){u=clamp(u,0.,1.);vec3 a=vec3(.10,.80,1.),b=vec3(.42,.28,1.),c=vec3(1.,.14,.56),d=vec3(1.,.64,.18);return u<.34?mix(a,b,u/.34):u<.67?mix(b,c,(u-.34)/.33):mix(c,d,(u-.67)/.33);}
vec2 one(vec2 q,float k){vec2 h=vec2(.060,max(.088*k,.0035));float r=min(h.x,h.y);vec2 d=abs(q)-h+r;float s=length(max(d,0.))+min(max(d.x,d.y),0.)-r;vec2 g=q/vec2(.175,.092+.022*k);return vec2(s,exp(-dot(g,g)));}
vec3 eyes(vec2 p){float k=uO*(1.-.96*smoothstep(.075,.0,abs(mod(uT,5.3)-5.1)));vec2 q=p-vec2(uE.x*.09,uE.y*.05);vec3 c=vec3(0.);for(int i=0;i<2;i++){vec2 e=q-vec2(i==0?-.235:.235,0.);vec2 a=one(e,k);float in_=smoothstep(.0085,-.0085,a.x),deep=smoothstep(.0,-.050,a.x);
  c+=vec3(1.,.945,.85)*in_*(.62+.95*deep)*smoothstep(0.,.10,k)+vec3(1.,.90,.76)*a.y*.115*(.25+.75*k);}return c;}
float bit(int r,int c){int a[8]=int[8](24,60,60,24,126,24,36,66);return float((a[r]>>(7-c))&1);}
vec3 game(vec2 p){float s=.0185;vec2 g=p/s;ivec2 c=ivec2(floor(g));vec2 f=fract(g);float px=mix(1.,smoothstep(.0,.12,f.x)*smoothstep(1.,.88,f.x)*smoothstep(.0,.12,f.y)*smoothstep(1.,.88,f.y),smoothstep(5.,9.,s/(PX*TT)));float t=uT*9.;vec3 col=vec3(0.);
  int gy=-7;if(c.y==gy)col=vec3(.55,.52,.46);if(c.y==gy-2&&(int(floor(float(c.x)+t))%5)==0)col=vec3(.25,.24,.22);
  float w=mod(float(c.x)+floor(t),34.);if(c.y>gy&&c.y<=gy+4&&w>=20.&&w<24.)col=vec3(1.,.42,.16);if(c.y>gy&&c.y<=gy+2&&w>=5.&&w<8.)col=vec3(.12,.72,1.);
  float ph=mod(floor(t)+(-14.),34.),j=0.;float a=(ph-13.)/14.;if(a>0.&&a<1.)j=floor(4.*9.*a*(1.-a)*1.05);a=(ph+3.)/9.;if(a>0.&&a<1.)j=max(j,floor(4.*5.*a*(1.-a)));int y=c.y-gy-1-int(j),x=c.x+18;if(y>=0&&y<8&&x>=0&&x<8)col=mix(col,vec3(1.,.93,.80),bit(7-y,x));
  float cw=mod(float(c.x)+floor(t),17.);if(cw>=1.&&cw<3.&&float(c.x)-cw+1.>-10.&&c.y>=5&&c.y<7)col=vec3(1.,.80,.30);return col*px*1.35;}
vec3 strings(vec2 p){float n=uT/2.8,f=fract(n),u=clamp(p.x/1.16+.5,0.,1.),e=mod(floor(n),2.)<1.?u:1.-u,fx=acos(clamp(1.-2.*e,-1.,1.))/3.14159;float A=mix(exp(-(f+fx)*2.1),exp(-max(f-fx,0.)*2.1),smoothstep(0.,.13,f-fx))*smoothstep(0.,.10,u)*smoothstep(1.,.90,u);vec3 c=vec3(0.);
  for(int i=0;i<9;i++){float k=(float(i)-4.)/4.,ph=float(i)*.62;float y=k*(.030+.125*A)+A*.045*sin(p.x*13.+ph-uT*3.1)*cos(p.x*5.+ph*.6+uT*1.3);float d=abs(p.y-y);c+=(exp(-d*d/.000022)*1.0+exp(-d*70.)*.10)*(1.-.45*abs(k))*(.40+1.2*A);}return c*four(u)*1.15;}
vec3 paint(vec2 p){vec2 q=p*3.2;float t=uT*.22;for(int i=0;i<4;i++){float a=float(i)*1.7+t;q+=.42*vec2(sin(q.y*1.9+a),cos(q.x*1.7-a*1.1));}float v=.5+.5*sin(q.x*1.3+q.y*.9),w=.5+.5*sin(q.x*2.6-q.y*2.1+1.);vec3 c=four(v)*(.35+.95*w*w);return c*c*1.25;}
vec3 vis(vec2 p){vec3 c=game(p)*uM.y+strings(p)*uM.z+paint(p)*uM.w;float y=abs(p.y)-VH*1.05*uO;c*=smoothstep(.0,-.045,y)*smoothstep(0.,.12,uO);   // a picture opens from the middle line
  return c+eyes(p)*uM.x;}
vec3 glow(){return GG;}
vec3 face(){return (.30+.70*uO)*(vec3(1.,.93,.82)*.30*uM.x+vec3(.80,.62,.44)*.36*uM.y+vec3(.62,.38,.80)*.46*uM.z+vec3(.66,.40,.72)*.66*uM.w);}
vec3 env(vec3 d){vec3 c=vec3(.010,.0105,.012)*(.6+.6*max(d.y,0.));float a=smoothstep(.16,.02,abs(d.x*.5+d.z*.10+.30))*smoothstep(.25,.72,d.y)*smoothstep(1.02,.80,d.y);c+=vec3(1.,.985,.96)*a*1.15;float b=smoothstep(.10,.0,abs(d.x-.90))*smoothstep(-.35,.1,d.y)*smoothstep(.95,.3,d.y);c+=vec3(.80,.90,1.)*b*.50;return c;}
vec3 shade(vec3 p,vec3 rd,float id){vec3 n=nor(p),r=reflect(rd,n);float a=ao(p,n),fr=.045+.955*pow(1.-max(dot(n,-rd),0.),5.);vec3 q=head(p);
  vec3 vp=HP+vec3(uE.x*.2,0.,.62),L=vp-p;float d2=dot(L,L);vec3 l=L/sqrt(d2);float fc=max(dot(-l,normalize(vec3(uE.x*.34,-.30,1.))),0.);vec3 g=glow()*(max(dot(n,l),0.)*fc*.60/(d2+.25))*step(p.y,3.2);
#ifdef BAKE
  if(id>3.5){float rr=length(p.xy-vec2(0.,1.62));return (glow()*3.2+vec3(.05))*(1.-.75*smoothstep(.02,.068,rr));}
  if(id>2.5){return (vec3(.016)*(max(n.y,0.)*.8+.2)*a+env(r)*.30*a+g*.05)*smoothstep(2.97,2.80,p.y);}
#endif
  float w=PX*TT*.75,v=9.;
  if(id>1.5){v=vz(q.xy);vec2 gv=normalize(vec2(vz(q.xy+vec2(.003,0.))-vz(q.xy-vec2(.003,0.)),vz(q.xy+vec2(0.,.003))-vz(q.xy-vec2(0.,.003)))+1e-5);
    float bv=smoothstep(.034,.0,v)*smoothstep(.10,.45,dot(n,-rd));vec3 m=n-vec3(gv,0.)*bv*.85;n=normalize(m);r=reflect(rd,n);}                                       // the head rolls softly into the opening
  float kw=pow(clamp(dot(n,normalize(vec3(-.45,.85,.35)))*.62+.38,0.,1.),1.6),kf=clamp(dot(n,normalize(vec3(.85,-.10,.5)))*.6+.4,0.,1.);vec3 al=vec3(.74,.725,.70),c=al*((kw*.85+.06*max(n.y,0.)+.035)*a+vec3(.55,.72,1.)*.16*kf*kf*a);          // white (LENS 9828829b): the light wraps round him, a cool one answers from the right
  vec3 sp=env(r)*(.18+.82*fr)*.62;vec3 hf=normalize(l-rd);sp+=glow()*pow(max(dot(n,hf),0.),46.)*fc*.95/(d2+.3)*step(p.y,3.2);c+=sp*mix(.35,1.,a)+g*.30;
  if(id<1.5&&p.y>1.7&&p.y<2.4){float e=abs(p.y-1.98-.05*p.x*p.x),ww=max(.0075,PX*TT*.8);c*=1.-.80*smoothstep(ww+PX*TT,ww*.35,e);}               // one fine seam round the chest, never thinner than a point
#ifdef BAKE
  c=mix(c,vec3(.0012),smoothstep(w,-w,v));          // seen only in the floor: dark glass
#else
  if(v<w*2.){vec3 rq=head(p+rd)-q;vec3 P=q+rq*(.060/max(-rq.z,.2));float vp=vz(P.xy);                                                       // the glass lies inside: what is on it is seen a little deeper
    vec3 pic=vis(P.xy)*smoothstep(.0,-.035,vp);float lum=dot(pic,vec3(.3,.5,.2));
    vec3 gl=pic+vec3(.0012)+glow()*.030*smoothstep(.030,.0,abs(vp+.004))*smoothstep(.0,-.14,P.y);                                                 // the lower lip takes a breath of the light
    float st=smoothstep(.030,.0,abs(q.x-.425-.42*q.y))*smoothstep(-.20,-.02,q.y)*smoothstep(.21,.06,q.y);gl+=vec3(.80,.90,1.)*st*.016*(1.-smoothstep(.010,.12,lum));
    c=mix(c,gl,smoothstep(w,-w,v));}
#endif
  return c;}
#ifdef BAKE
float march(vec3 ro,vec3 rd,float tm,out float id){float t=0.;id=0.;for(int i=0;i<110;i++){vec2 m=map(ro+rd*t);if(m.x<.0011*(1.+t*.1)){id=m.y;return t;}t+=m.x*.88;if(t>tm)break;}return -1.;}
bool box(vec3 ro,vec3 rd){vec3 c=vec3(0.,2.15,0.),b=vec3(1.75,2.3,1.3),m=1./rd,n=m*(ro-c),k=abs(m)*b,a=-n-k,z=-n+k;float A=max(max(a.x,a.y),a.z),B=min(min(z.x,z.y),z.z);return A<B&&B>0.;}
vec3 back(vec3 rd){float r=1.-dot(normalize(rd),normalize(vec3(3.05,-.57,-10.6)));return vec3(.00144)+(vec3(.0046,.0046,.0050)+glow()*.010)*exp(-r*95.);}
// one way of a ray: it meets the robot, or the floor and from there the robot once more; z = without and with the light of the face
void scene(vec3 ro,vec3 rd,out vec3 z[2]){vec3 q=ro,d=rd,p=vec3(0.);float id=0.,t=-1.,tf=0.;bool fl=false;
  for(int b=0;b<2;b++){NH=b==0;t=box(q,d)?march(q,d,b==0?16.:9.,id):-1.;if(t>0.||b==1||rd.y>=-.001)break;
    tf=-ro.y/rd.y;p=ro+rd*tf;fl=true;q=p+vec3(0.,.002,0.);d=normalize(vec3(rd.x+(vn(p.xz*vec2(90.,24.))-.5)*.010,-rd.y,rd.z));}
  NH=false;TT=tf+max(t,0.);
  for(int k=0;k<2;k++){GG=vec3(float(k));vec3 c=t>0.?shade(q+d*t,d,id):back(d);
    if(fl){c*=t>0.?exp(-t*.42):.8;float R=length(p.xz),fr=.16+.84*pow(1.-abs(rd.y),5.);c*=fr*1.15;float oc=smoothstep(.55,2.3,length((p.xz)*vec2(.85,1.05)));c+=vec3(.0060,.0060,.0064)*exp(-R*R*.13)*oc;vec2 g=p.xz-vec2(uE.x*1.2,2.0);c+=glow()*.085*exp(-dot(g*vec2(.62,.9),g*vec2(.62,.9))*.55)*oc;c=mix(back(rd),c,exp(-max(R-3.,0.)*.33));}
    z[k]=c;}}
#endif
vec3 tone(vec3 x){return x*1.25/(1.+x*.42);}
float headhit(vec3 ro,vec3 rd){vec3 o=head(ro),d=head(ro+rd)-o;float b=dot(o,d),c=dot(o,o)-1.21,h=b*b-c;if(h<0.)return -1.;float t=-b-sqrt(h),e=-b+sqrt(h);for(int i=0;i<48;i++){float s=hd(o+d*t);if(s<.0008)return t;t+=s;if(t>e)break;}return -1.;}
void main(){vec2 fc=vec2(gl_FragCoord.x,uR.y-gl_FragCoord.y);PX=1./(2.9*uF);
  vec3 ro=vec3(-3.05,2.75,10.6),ta=vec3(0.,2.18,0.),f=normalize(ta-ro),r=normalize(cross(f,vec3(0.,1.,0.))),u=cross(r,f);
#ifdef BAKE
  vec4 a=vec4(0.);vec3 z[2];for(int i=0;i<uAA;i++)for(int j=0;j<uAA;j++){vec2 p=(fc+(vec2(float(i),float(j))+.5)/float(uAA)-.5-uC)/uF;scene(ro,normalize(f*2.9+r*p.x-u*p.y),z);a+=vec4(z[0],dot(z[1]-z[0],vec3(1./3.)));}o=a/float(uAA*uAA);          // once: everything but the head, and how much it takes of the light of the face
#else
  GG=face();vec4 k=texelFetch(uS,ivec2(gl_FragCoord.xy),0);vec3 bv=vec3(0.,1.62,.86)-ro;vec2 bp=2.9*vec2(dot(bv,r),-dot(bv,u))/dot(bv,f);float pulse=length((fc-uC)/uF-bp)<.030?.86+.14*cos(uT*2.24399):1.;
  vec3 b=tone(k.rgb+GG*k.a*pulse),s=b;vec3 hv=HP-ro;vec2 hp=2.9*vec2(dot(hv,r),-dot(hv,u))/dot(hv,f);
  if(length((fc-uC)/uF-hp)<.27){s=vec3(0.);for(int i=0;i<uAA;i++)for(int j=0;j<uAA;j++){vec2 p=(fc+(vec2(float(i),float(j))+.5)/float(uAA)-.5-uC)/uF;vec3 rd=normalize(f*2.9+r*p.x-u*p.y);float t=headhit(ro,rd);
      if(t>0.){TT=t;vec3 h=ro+rd*t,q=head(h);s+=tone(shade(h,rd,vz(q.xy)<.06&&q.z>0.?2.:1.));}else s+=b;}s/=float(uAA*uAA);}
  float e=smoothstep(0.,uD*150.,fc.x)*smoothstep(0.,uD*60.,uR.y-fc.y)*smoothstep(0.,uD*60.,fc.y);s=mix(vec3(.0018),s,e);s=mix(s*12.92,1.055*pow(max(s,1e-5),vec3(1./2.4))-.055,step(.0031308,s));s+=(h1(fc+vec2(11.,3.))+h1(fc+vec2(5.,91.))-1.)*1.2/255.;o=vec4(s,1.);
#endif
}`;
let gl=null,P=[],A={},raf=0,mode=0,M=[0,0,0,0],E=[-.82,-.35],O=1,L=1,shown=0,tex,fb,row=0,baked=false,Z=0,px=null,seen=true,last=0,slow=0,cnt=0;M[0]=1;
const finger=matchMedia('(hover: none)');
function still_(){gl=null;document.documentElement.classList.add('flat');cv.style.display='none';window.ready='still'}            // no 3D, too slow, or the card went away: the picture under it stays
async function init(){const g=cv.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true,powerPreference:'low-power',failIfMajorPerformanceCaveat:true});if(!g)return false;
  const N=g.getExtension('WEBGL_debug_renderer_info');if(/swiftshader|llvmpipe|softpipe|basic render|software/i.test(g.getParameter(N?N.UNMASKED_RENDERER_WEBGL:g.RENDERER)))return false;          // a computer without a graphics chip is not even tried: the picture stays. The name is looked at here and goes nowhere
  if(!(g.getExtension('EXT_color_buffer_float')||g.getExtension('EXT_color_buffer_half_float')))return false;
  const s=(t,x)=>{const h=g.createShader(t);g.shaderSource(h,x);g.compileShader(h);return h},v=s(g.VERTEX_SHADER,'#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}');
  P=['','#define BAKE\n'].map(d=>{const p=g.createProgram(),f=s(g.FRAGMENT_SHADER,FS.replace('\n','\n'+d));g.attachShader(p,v);g.attachShader(p,f);g.bindAttribLocation(p,0,'a');g.linkProgram(p);return{p,f,u:{}}});          // two small programs build far quicker than one with everything in it
  const X=g.getExtension('KHR_parallel_shader_compile');if(X)while(P.some(q=>!g.getProgramParameter(q.p,X.COMPLETION_STATUS_KHR))){if(g.isContextLost())return false;await new Promise(r=>setTimeout(r,60))}
  for(const q of P){if(!g.getProgramParameter(q.p,g.LINK_STATUS)){console.warn(g.getShaderInfoLog(q.f)||'link');return false}for(const n of['uR','uC','uF','uT','uD','uM','uE','uAA','uO','uS'])q.u[n]=g.getUniformLocation(q.p,n)}
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);tex=g.createTexture();fb=g.createFramebuffer();if(g.isContextLost())return false;gl=g;return true}
function size(){if(!gl)return;const b=cv.parentNode,w=b.clientWidth,h=b.clientHeight,ph=document.documentElement.clientWidth<=innerHeight,B=ph?{w,h,cx:w*.5,cy:h*.485,f:h*.70}:{w,h,cx:w*.5,cy:h*.475,f:Math.min(h*.78,document.documentElement.clientWidth*.60)};
  const z=Math.min(devicePixelRatio||1,1.5)*(Z||1),W=Math.round(B.w*z),H=Math.round(B.h*z);if(W===cv.width&&H===cv.height&&A.f===B.f&&baked)return;
  A=B;A.z=z;cv.width=W;cv.height=H;cv.style.transition='';cv.style.opacity=0;baked=false;row=0;gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,W,H,0,gl.RGBA,gl.HALF_FLOAT,null);for(const k of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)still_()}
function put(t,b){const u=P[b].u;gl.useProgram(P[b].p);gl.viewport(0,0,cv.width,cv.height);gl.uniform2f(u.uR,cv.width,cv.height);gl.uniform2f(u.uC,A.cx*A.z,A.cy*A.z);gl.uniform1f(u.uF,A.f*A.z*1.02);gl.uniform1f(u.uT,t);gl.uniform1f(u.uD,A.z);gl.uniform4fv(u.uM,M);gl.uniform2fv(u.uE,b?[0,0]:E);gl.uniform1f(u.uO,O);gl.uniform1i(u.uS,0);gl.uniform1i(u.uAA,!b&&A.z<1.4?3:2);gl.bindTexture(gl.TEXTURE_2D,b?null:tex);gl.bindFramebuffer(gl.FRAMEBUFFER,b?fb:null);gl.drawArrays(gl.TRIANGLES,0,3)}
const STRIPS=20;
function bake(){const H=cv.height,a=Math.floor(H*row/STRIPS),b=Math.floor(H*(row+1)/STRIPS);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,a,cv.width,b-a);put(0,1);gl.disable(gl.SCISSOR_TEST);if(++row>=STRIPS)baked=true}                                     // the body, a strip at a time, so nothing stutters
function draw(t){if(gl&&baked)put(t,0)}
function show(){cv.style.transition=still.matches?'':'opacity .7s';cv.style.opacity=1;window.ready=true}
// the doors: every link in the first picture he may look at. data-m (1 game, 2 strings, 3 paint) puts a picture into his visor, without it he keeps his eyes and turns them to the door
const D=[...document.querySelectorAll('.first .made a,.first [data-look]')],pic=a=>+(a&&a.dataset.m)||0,cut=v=>Math.max(-1,Math.min(1,v));let at=null,had=null,since=0;const YOU=[-.82,-.35];                 // -.82: the camera stands 16 degrees to his left, so that is straight at the visitor; left and right door lie evenly beside it
function to(a){if(!a||!A.w)return null;const b=cv.getBoundingClientRect(),r=a.getBoundingClientRect();return[-.82+1.13*cut((r.left+r.width/2-b.left-A.cx)/innerWidth*3),cut(-(r.top+r.height/2-b.top-A.cy+A.f*.36)/innerHeight*1.5)]}
function line(){D.forEach(x=>x.classList.toggle('on',x===at))}
function choose(a){at=a;mode=pic(a);line();if(still.matches&&gl&&baked){M=[0,0,0,0];M[shown=mode]=1;O=L=1;E=!mode&&(a&&a.dataset.look==='you'?YOU:to(a))||[-.45,0];draw(1.9)}}
D.forEach(a=>{a.addEventListener('pointerenter',e=>e.pointerType==='mouse'&&choose(a));a.addEventListener('focus',()=>a.matches(':focus-visible')&&choose(a));a.addEventListener('blur',()=>choose(null))});new Set(D.map(a=>a.parentNode)).forEach(b=>b.addEventListener('pointerleave',()=>choose(null)));
// his four notes: only after a tap on him. The lid shuts on the third note and opens on the last, read off the sound itself, so it fits on a slow line too
const sing=$('#notes');let au=null,tap=0,mute=!sing.dataset.src;
sing.addEventListener('click',()=>{tap=performance.now();was=0;go();if(!sing.dataset.src)return;mute=false;if(!au){au=new Audio(sing.dataset.src);au.addEventListener('playing',()=>{was=0;go()})}au.currentTime=0;au.play().catch(()=>{mute=true;tap=performance.now();was=0;go()})});
function lid(){const on=!mute&&au&&!au.paused,s=on?au.currentTime-(+sing.dataset.first||0):tap?(performance.now()-tap)/1000+(mute?.6:0):9,r=(a,b)=>Math.max(0,Math.min(1,(s-a)/(b-a)));return 1-r(.70,.76)+r(.93,1.03)}      // with the sound: on its third note; without: right after the tap
addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&A.w){const b=cv.getBoundingClientRect();px=[(e.clientX-b.left-A.cx)/innerWidth*2,-(e.clientY-b.top-A.cy*.45)/innerHeight*2]}});
function step(dt,t){
  if(finger.matches&&D.length){const c=[null,...D.filter(a=>a.offsetParent)],a=c[Math.floor(t/4.2)%c.length];if(a!==at){at=a;mode=pic(a);line()}}          // a finger cannot point: he looks from door to door by himself
  if(at!==had){had=at;since=t}          // data-look="you": first a glance at the door, then he looks at you
  const m=mode,a=m?[-.10,0]:at&&at.dataset.look==='you'&&t-since>1.1?YOU:to(at)||(px?px.map(cut):[-.45*(Math.sin(t*.37)>.2),.12*Math.sin(t*.29)]);
  if(m!==shown){L=Math.max(0,L-dt/.16);if(!L){M=[0,0,0,0];M[shown=m]=1}}else L=Math.min(1,L+dt/.34);O=L*L*(3-2*L)*lid();   // first the lid closes, then the next thing opens
  const q=1-Math.exp(-dt*3.4);for(let i=0;i<2;i++)E[i]+=(a[i]-E[i])*q}
let was=0,t0=0,bad=0;
function frame(n){raf=0;const t=n/1000;if(!gl)return;
  if(!baked){if(row<2)t0=n;else if(n-t0>4000){still_();return}bake();if(baked){draw(t);show();last=t;was=0;if(still.matches){draw(1.9);return}}return go()}
  if(was){const d=n-was;if(d>250&&d<3000&&++bad>5){still_();return}if(d<400){slow+=d;if(++cnt===50){if(slow/cnt>36){if(Z===.5||cv.width<300){still_();return}Z=Z?.5:.7;size()}slow=cnt=bad=0}}}was=n;        // under about 28 a second: fewer points; still slow: the picture
  if(t-last>=.031){step(Math.min(.1,t-last),t);last=t;draw(t)}go()}
function go(){if(!raf&&gl&&seen&&!document.hidden&&(!baked||!still.matches))raf=requestAnimationFrame(frame)}
new IntersectionObserver(e=>{seen=e[0].isIntersecting;was=0;go()}).observe(cv);document.addEventListener('visibilitychange',()=>{was=0;go()});still.addEventListener('change',go);
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();still_()});
addEventListener('hashchange',()=>{at=null;mode=0;line();size();go()});      // a door opened or closed: his place may be another size
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{size();go()},160)});
const start=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(async()=>{if(await init()){size();go()}else still_()})));document.readyState==='complete'?start():addEventListener('load',start);          // first the page stands there, then he learns to move
