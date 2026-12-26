/* Lionhearts Kingdoms – the big moments over the map: a king steps forward. Battles live in duel.js and dice.js.
   Pictures and words are normal page elements, light and fire come from one WebGL layer. */
(function(){
'use strict';
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,io=t=>{t=cl(t);return t*t*(3-2*t)},out=t=>1-Math.pow(1-cl(t),3),rnd=(a,b)=>a+Math.random()*(b-a);
const clk=()=>window.LHK_CLOCK?window.LHK_CLOCK():performance.now(),rgb=(c,k)=>`rgb(${c.map(v=>Math.round(cl(v*(k||1))*255)).join()})`;
/* number of the backdrop, two colours, where the face is in the cut-out, size, sparks in the air */
const KING={
  nyxar:{i:0,c:[.60,.32,1],c2:[1,.62,1],f:[.57,.33],s:.96,p:'star'},aurelius:{i:1,c:[1,.74,.22],c2:[1,.95,.7],f:[.42,.27],s:1,p:'dust'},sylvarion:{i:2,c:[.24,.95,.44],c2:[.8,1,.5],f:[.56,.30],s:1,p:'leaf'},
  ignarok:{i:3,c:[1,.38,.10],c2:[1,.86,.4],f:[.57,.24],s:1.05,p:'ember'},maremor:{i:4,c:[.18,.60,1],c2:[.7,.96,1],f:[.50,.24],s:1.04,p:'bubble'},glacior:{i:5,c:[.55,.85,1],c2:[1,1,1],f:[.60,.22],s:1.03,p:'snow'},
  auron:{i:6,c:[.22,.95,.80],c2:[.75,.5,1],f:[.70,.24],s:.92,p:'glow'},adamantis:{i:7,c:[.74,.87,1],c2:[1,.85,1],f:[.66,.27],s:1.04,p:'splinter'},zeravex:{i:8,c:[.82,.40,1],c2:[.6,.75,1],f:[.58,.23],s:1.03,p:'spark'},amorin:{i:9,c:[1,.45,.74],c2:[1,.88,.94],f:[.70,.26],s:1.06,p:'petal'}};
let root=null,cv=null,gl=null,ok=false,q=1,W=1,H=1,cur=null,last=0,cut={},P={},quad=null,pbuf=null,pvao=null,base='',slow=0;
const $=s=>root.querySelector(s);
/* ---------- shaders ---------- */
const HEAD=`#version 300 es
precision highp float;precision highp int;
uniform vec2 uR;uniform float uT;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return .53*ns(p)+.27*ns(p*2.03+7.1)+.14*ns(p*4.1+3.7)+.06*ns(p*8.3+1.3);}
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 vo(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,k=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=vec2(h1(i+g),h1(i+g+17.3)),r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;k=h1(i+g+5.7);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),k);}
`;
const V_FULL=`#version 300 es
in vec2 aQ;void main(){gl_Position=vec4(aQ*2.-1.,0,1);}`;
const F_BACK=HEAD+`out vec4 o;uniform int uK;uniform vec3 uC,uC2;uniform vec4 uB;uniform vec2 uF;uniform vec2 uV; // band: middle, half height, slope, open / face / veil, progress
vec3 k0(vec2 q){float r=length(q*vec2(1.,1.1));vec2 w=ro(2.1*log(r+.05)-uT*1.7)*q;float s=fb(w*6.)*.85+fb(w*14.+3.)*.4,di=smoothstep(1.25,.42,r)*smoothstep(.30,.42,r);
  vec3 c=mix(vec3(.13,.04,.40),vec3(.66,.26,1.),smoothstep(.32,.8,s))*di*1.75+vec3(1.,.8,1.)*pow(max(0.,s-.46),2.)*di*6.+vec3(1.,.72,1.)*exp(-abs(r-.385)*60.)*1.25+vec3(.045,.018,.13);
  vec2 g=ro(1.4*log(r+.05)-uT*.3)*q*34.;float h=h1(floor(g));c+=vec3(.9,.8,1.)*step(.93,h)*smoothstep(.22,.0,length(fract(g)-.5))*smoothstep(.45,.9,r)*1.6;return c*smoothstep(.27,.37,r)+vec3(.02,.0,.05);}
vec3 k1(vec2 q){float r=length(q),a=atan(q.x,q.y+.02),ra=ns(vec2(a*7.,uT*.7))*.6+ns(vec2(a*21.,-uT*1.1+4.))*.4;ra=smoothstep(.34,.82,ra);
  vec3 c=mix(vec3(.17,.07,.01),vec3(.62,.34,.05),smoothstep(1.3,.0,r))+vec3(1.,.70,.20)*ra*exp(-r*1.05)*1.5+vec3(1.,.94,.68)*exp(-r*r*7.)*.9;float v=fb(q*4.6+vec2(0,-uT*.18));return c+vec3(1.,.82,.4)*smoothstep(.022,.0,abs(v-.5))*.5;}
vec3 k2(vec2 q){float x=q.x+q.y*.38,sh=ns(vec2(x*4.4,uT*.35))*ns(vec2(x*11.+3.,-uT*.4));vec3 c=mix(vec3(.004,.05,.03),vec3(.02,.24,.11),smoothstep(-.6,.8,q.y))+vec3(.40,1.,.42)*smoothstep(.16,.62,sh)*(.3+.7*smoothstep(-.7,.7,q.y))*.95;
  c+=vec3(.04,.32,.18)*fb(q*vec2(2.2,3.4)+vec2(uT*.2,0.))*.7;for(int i=0;i<4;i++){float f=float(i),y=(q.x+.5)*(.55+.33*f)+.10*sin(q.x*8.+f*2.+uT*1.1)-.62+f*.12;c+=vec3(.4,1.,.55)*(exp(-abs(q.y-y)*95.)*.95+exp(-abs(q.y-y)*22.)*.22)*smoothstep(-.05,.25,uV.y*2.6-abs(q.x));}return c;}
vec3 k3(vec2 q){vec2 p=vec2(q.x*2.5,q.y*1.8-uT*1.7);float f=fb(p+vec2(fb(p*1.7+uT*.2),fb(p*1.3-uT*.35))*1.15),b=f*1.75-(q.y+.42)*.50-.16;return vec3(1.05,.17,.015)*smoothstep(.36,.80,b)+vec3(.95,.52,.09)*smoothstep(.66,1.02,b)+vec3(.8,.75,.5)*smoothstep(1.0,1.3,b)+vec3(.10,.012,.008);}
vec3 k4(vec2 q){vec3 v=vo(q*3.9+vec2(sin(uT*.7+q.y*4.),uT*.6)*.4),z=vo(q*6.2-vec2(uT*.4,.2*sin(uT+q.x*5.)));float ca=pow(cl01(1.-(v.y-v.x)*1.35),7.)+.6*pow(cl01(1.-(z.y-z.x)*1.5),8.);
  vec3 c=mix(vec3(.0,.05,.20),vec3(.02,.30,.62),smoothstep(-.7,.9,q.y))+vec3(.35,.85,1.)*ca*(.22+.6*smoothstep(-.4,.8,q.y));float w=q.y+.36-.12*uV.y+.05*sin(q.x*6.+uT*3.2)+.03*sin(q.x*15.-uT*4.1);
  c=mix(c,vec3(.03,.34,.78)+vec3(.55,.85,.95)*fb(vec2(q.x*8.+uT*1.8,w*15.))*.55,smoothstep(.01,-.02,w)*.9);return c+vec3(.8,1.,1.)*exp(-abs(w)*42.);}
vec3 k5(vec2 q){vec2 p=ro(.5)*q;vec3 v=vo(p*vec2(2.7,4.8)+vec2(0.,uT*.08)),w=vo(p*vec2(6.4,10.)+3.);float e=v.y-v.x;vec3 c=mix(vec3(.03,.12,.32),vec3(.42,.76,1.),v.z*.8+.08)*(.5+.65*w.z)+vec3(.85,.97,1.)*(smoothstep(.10,.0,e)*.9+smoothstep(.05,.0,w.y-w.x)*.3);
  return (c+vec3(1.)*pow(max(0.,sin(v.z*40.+uT*2.4)),20.)*.45*v.z)*(.5+.65*smoothstep(-.9,.7,q.y));}
vec3 k6(vec2 q){vec3 c=mix(vec3(.01,.03,.10),vec3(.03,.06,.22),smoothstep(-.6,.8,q.y));vec2 g=q*30.;c+=vec3(.9,1.,1.)*step(.95,h1(floor(g)))*smoothstep(.2,.0,length(fract(g)-.5));
  for(int i=0;i<4;i++){float f=float(i),x=q.x+f*.37,y=-.48+f*.24+.15*sin(x*2.6+uT*.8+f*1.9)+.06*sin(x*6.1-uT*1.1+f),d=q.y-y,b=smoothstep(-.015,.02,d)*exp(-d*(2.5-f*.3))*(.4+.95*ns(vec2(x*15.+f*9.,uT*1.3+f)));c+=mix(vec3(.08,1.,.66),vec3(.64,.28,1.),cl01(d*1.9+f*.13))*b*.95;}return c;}
vec3 k7(vec2 q){vec3 c=vec3(0);vec2 p=ro(-.35)*q*vec2(2.7,3.4);for(int j=0;j<3;j++){vec3 v=vo(p*(1.+(float(j)-1.)*.022)+vec2(uT*.09,0.)),w=vo(p*2.6+4.);float f=.5+.5*sin(v.z*41.+uT*2.2);c[j]=.06+.40*v.z*f+.20*w.z*v.z+.62*smoothstep(.10,.0,v.y-v.x)*(.25+.75*f)+.10*smoothstep(.06,.0,w.y-w.x)+.85*pow(f,16.)*step(.55,v.z);}
  return mix(vec3(.03,.06,.22),vec3(.84,.93,1.),c)*(.42+.58*exp(-dot(q,q)*.9));}
vec3 k8(vec2 q){float r=length(q*vec2(1.,1.12)),a=atan(q.x,q.y),fi=ns(vec2(a*15.,r*2.2-uT*2.2))*.6+ns(vec2(a*39.,r*4.-uT*3.2))*.4;vec3 c=mix(vec3(.09,.015,.26),vec3(.66,.16,1.),smoothstep(.38,.86,fi)*smoothstep(1.5,.2,r));
  c+=vec3(1.,.55,1.)*exp(-abs(r-.40)*32.)*.9+vec3(.5,.62,1.)*exp(-abs(r-.80-.03*sin(uT*4.))*24.)*.7+vec3(.9,.6,1.)*exp(-r*4.6)*.7;return c;}
vec3 k9(vec2 q){vec3 c=mix(vec3(.40,.06,.27),vec3(1.,.56,.76),smoothstep(-.8,.8,q.y+.12*sin(q.x*3.+uT*.5)));for(int i=0;i<2;i++){vec2 p=q*(2.2+float(i)*1.7)+vec2(uT*.14*(float(i)+1.),-uT*.16),g=floor(p),f=fract(p)-.5;float h=h1(g+float(i)*31.);vec2 z=(vec2(h,h1(g+7.))-.5)*.42;float ra=.10+.24*h1(g+3.),d=length(f-z);
  c+=vec3(1.,.82,.90)*(smoothstep(ra,ra-.04,d)*.20+smoothstep(.022,.0,abs(d-ra+.015))*.30)*step(.35,h);}return c+vec3(1.,.9,.85)*exp(-dot(q,q)*2.6)*.4;}
void main(){vec2 p=gl_FragCoord.xy;float m=min(uR.x,uR.y),y=(p.y-uB.x)-uB.z*(p.x-uR.x*.5),h=uB.y*uB.w,e=h-abs(y);vec2 q=(p-uF)/m;vec3 c=vec3(0);
  if(e>-2.){if(uK==0)c=k0(q);else if(uK==1)c=k1(q);else if(uK==2)c=k2(q);else if(uK==3)c=k3(q);else if(uK==4)c=k4(q);else if(uK==5)c=k5(q);else if(uK==6)c=k6(q);else if(uK==7)c=k7(q);else if(uK==8)c=k8(q);else c=k9(q);
    float sl=ns(vec2(p.x/m*1.3-uT*7.,y/m*38.));c+=uC2*smoothstep(.70,.96,sl)*.30;c*=.50+.50*smoothstep(0.,.20*m,e);
    float si=smoothstep(.5,-.1,p.x/uR.x)*.55;c*=1.-si;c=c/(1.+max(0.,max(c.r,max(c.g,c.b))-.85)*.5);}
  float a=smoothstep(-1.,1.,e);vec3 col=c*a;col+=(uC*(exp(-abs(e)/(m*.007))*1.2+exp(-abs(e)/(m*.045))*.5)+vec3(1.,.98,.92)*exp(-abs(e)/(m*.0028)))*step(.004,uB.w);o=vec4(col,mix(uV.x,1.,a));}`.replace(/cl01/g,'cz');
const F_BACK2=F_BACK.replace('vec3 k0','float cz(float x){return clamp(x,0.,1.);}\nvec3 k0');
const V_CUT=`#version 300 es
in vec2 aQ;uniform vec2 uR;uniform vec4 uP;out vec2 vQ;void main(){vQ=aQ;gl_Position=vec4((uP.xy+aQ*uP.zw)/uR*2.-1.,0,1);}`;
const F_CUT=HEAD+`in vec2 vQ;out vec4 o;uniform sampler2D uS;uniform vec3 uC;uniform vec4 uB,uM;uniform int uK; // uM: ghost, opacity, sweep, flash
void main(){vec2 p=gl_FragCoord.xy,q=vec2(vQ.x,1.-vQ.y);float m=min(uR.x,uR.y);if(uK==3)q.x+=(ns(vec2(q.x*9.,q.y*14.+uT*3.))-.5)*.005*q.y;if(uK==4)q.x+=sin(q.y*16.+uT*3.)*.0016;
  vec4 c=texture(uS,q);float low=smoothstep(0.,m*.09,(p.y-uB.x)-uB.z*(p.x-uR.x*.5)+uB.y*uB.w);if(uM.x>.5){o=vec4(uC*c.a*uM.y*low,0.);return;}
  vec2 px=1./vec2(textureSize(uS,0));float g=0.,g2=0.;for(int i=0;i<8;i++){vec2 d=vec2(cos(float(i)*.7854),sin(float(i)*.7854));g+=texture(uS,q+d*px*7.).a;g2+=texture(uS,q+d*px*20.).a;}g/=8.;g2/=8.;
  vec3 r=c.rgb;float sw=smoothstep(.20,.0,abs(q.x+q.y*.5-uM.z));r+=c.a*sw*(uC*.35+.25);float rim=c.a*(1.-g);r+=uC*rim*1.5;r=mix(r,vec3(1.)*c.a,uM.w);
  vec3 ha=uC*(g*.85+g2*.55)*(1.-c.a);o=vec4((r+ha)*uM.y*low,(c.a+(1.-c.a)*g2*.35)*uM.y*low);}`;
const F_SEAM=HEAD+`out vec4 o;uniform vec4 uL;uniform vec3 uA,uD;uniform vec4 uI; // a point of the line and the direction to the defender / strength of the storm, blow (time), side of the winner, opacity
float fil(float s,float t,float k,float sp,float am){float n=(ns(vec2(t*k+uT*sp,uT*2.3+k))-.5)*am+(ns(vec2(t*k*3.1-uT*sp*1.6,uT*3.7))-.5)*am*.38;return s+n;}
void main(){vec2 p=gl_FragCoord.xy-uL.xy;float m=min(uR.x,uR.y),s=dot(p,uL.zw)/m,t=dot(p,vec2(-uL.w,uL.z))/m,I=uI.x;
  float d=fil(s,t,2.6,1.4,.11*I),d2=fil(s,t+3.,4.4,-2.2,.20*I),d3=fil(s,t+9.,3.4,2.7,.26*I);vec3 c=mix(uA,uD,smoothstep(-.012,.012,d));
  float f=fb(vec2(t*3.4,s*4.2-sign(s)*uT*2.6)),fl=smoothstep(.34,.80,f)*exp(-abs(d)*(8.-3.2*I));
  vec3 l=c*(exp(-abs(d)*13.)*1.15*I+fl*1.5*I)+mix(c,vec3(1),.75)*exp(-abs(d)*85.)*(.6+1.1*I)+vec3(1.)*exp(-abs(d)*300.)*1.1;
  l+=mix(uA,vec3(1),.45)*(exp(-abs(d2)*210.)*1.1+exp(-abs(d2)*36.)*.30)*I*smoothstep(.35,.6,ns(vec2(t*2.+uT*3.,1.)));l+=mix(uD,vec3(1),.45)*(exp(-abs(d3)*210.)*1.1+exp(-abs(d3)*36.)*.30)*I*smoothstep(.35,.6,ns(vec2(t*2.-uT*2.6,7.)));
  /* the air is torn along */
  float st=smoothstep(.74,.97,ns(vec2(t*34.,s*1.7-sign(s)*uT*5.5)));l+=c*st*.34*I*smoothstep(.02,.2,abs(s))*exp(-abs(s)*1.3);
  if(uI.y>0.){float h=uI.y,r=length(vec2(t,s)*vec2(.85,1.)),fr=h*2.6;vec3 w=uI.z>0.?uA:uD;l+=mix(w,vec3(1),.5)*exp(-abs(r-fr)*(11.+h*10.))*1.5*exp(-h*3.);l+=vec3(1.)*exp(-h*13.)*.9;l+=w*exp(-r*2.)*exp(-h*4.5)*1.3;}
  float mx=max(l.r,max(l.g,l.b));if(mx>.92)l=mix(l/mx*.96,vec3(1.),1.-exp(-(mx-.92)*.30));float a=cl1(mx);o=vec4(l*uI.w,a*.42*uI.w);}`.replace('float fil','float cl1(float x){return clamp(x,0.,1.);}\nfloat fil');
const V_PT=`#version 300 es
in vec4 aP;in vec4 aC;in vec2 aK;uniform vec2 uR;out vec4 vC;out vec2 vK;void main(){vC=aC;vK=aK;gl_Position=vec4(aP.xy/uR*2.-1.,0,1);gl_PointSize=clamp(aP.z,1.,256.);}`;
const F_PT=HEAD+`in vec4 vC;in vec2 vK;out vec4 o;void main(){vec2 q=gl_PointCoord-.5;q=ro(vK.y)*q;float d=length(q),a;int k=int(vK.x);
  if(k==0)a=exp(-d*d*15.)*1.15-.03;else if(k==1)a=smoothstep(.09,.0,abs(q.y))*smoothstep(.5,.02,abs(q.x));else if(k==2)a=smoothstep(.5,.1,d+(ns(q*5.+vK.y*3.)-.5)*.5)*.5;else if(k==3)a=smoothstep(.03,.0,abs(q.x)*1.9+abs(q.y)-.44);
  else if(k==4)a=smoothstep(.5,.40,length(q*vec2(1.,2.1)));else if(k==6)a=smoothstep(.5,.46,d)*(.16+.9*smoothstep(.34,.48,d))+smoothstep(.09,.0,length(q-vec2(-.17,-.17)))*.8;else a=smoothstep(.5,.0,d)*.5+smoothstep(.05,.0,min(abs(q.x),abs(q.y)))*smoothstep(.5,.05,d);
  a=clamp(a,0.,1.)*vC.a;vec3 c=vC.rgb;if(k==3)c*=.55+1.2*smoothstep(-.3,.3,q.x+q.y);if(k==4)c*=.75+.5*smoothstep(-.3,.4,q.x-q.y);bool so=k==2||k==4;o=vec4(c*a,so?a:a*.12);}`;
function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);gl.attachShader(p,x)}
  gl.bindAttribLocation(p,0,'aQ');gl.linkProgram(p);return p}
function done(p){if(!gl.getProgramParameter(p,gl.LINK_STATUS)){const s=gl.getAttachedShaders(p).map(x=>gl.getShaderInfoLog(x)).join('\n');throw new Error('scenes: '+(s||gl.getProgramInfoLog(p)))}const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}return{p,u}}
const MAX=900,pd=new Float32Array(MAX*10);let parts=[];
function setup(){
  gl=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:!!window.LHK_SHOT});if(!gl)return false;
  const r={back:prog(V_FULL,F_BACK2),cut:prog(V_CUT,F_CUT),seam:prog(V_FULL,F_SEAM),pt:prog(V_PT,F_PT)};for(const k in r)P[k]=done(r[k]);
  quad=gl.createVertexArray();gl.bindVertexArray(quad);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  pvao=gl.createVertexArray();gl.bindVertexArray(pvao);pbuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,pbuf);gl.bufferData(gl.ARRAY_BUFFER,pd.byteLength,gl.DYNAMIC_DRAW);[['aP',4,0],['aC',4,16],['aK',2,32]].forEach(([n,s,o])=>{const l=gl.getAttribLocation(P.pt.p,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,s,gl.FLOAT,false,40,o)});gl.bindVertexArray(null);
  for(const k in cut)cut[k].t=null;return true}
const loadImg=s=>new Promise((r,x)=>{const i=new Image();i.decoding='async';i.onload=()=>r(i);i.onerror=x;i.src=s});
/* pictures of the kings are fetched when they may be needed soon */
function want(k){if(!KING[k])return Promise.resolve(null);if(!cut[k]){cut[k]={t:null,i:null};cut[k].p=loadImg(base+'c-'+k+'.webp').then(i=>{cut[k].i=i;return i}).catch(()=>{delete cut[k];return null})}return cut[k].p}
function tex(k){const c=cut[k];if(!c||!c.i)return null;if(!c.t){c.t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,c.t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c.i);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}return c.t}
function size(){const b=root.getBoundingClientRect();W=Math.max(1,b.width);H=Math.max(1,b.height);const k=Math.min(1.5,window.devicePixelRatio||1)*q,w=Math.round(W*k),h=Math.round(H*k);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}
/* ---------- drawing ---------- */
const K=()=>cv.width/W; // picture points per page point
function clear(){gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
function use(p,t){gl.useProgram(p.p);gl.uniform2f(p.u.uR,cv.width,cv.height);if(p.u.uT)gl.uniform1f(p.u.uT,t)}
function add(x,y,n,o){if(calm)n=Math.ceil(n*.3);for(let i=0;i<n&&parts.length<MAX;i++){const a=o.a0===undefined?rnd(0,6.283):o.a0+rnd(-1,1)*(o.aw||0),v=rnd(o.v0||0,o.v||60),c=o.c[Math.floor(Math.random()*o.c.length)];parts.push({x:x+rnd(-1,1)*(o.w||0),y:y+rnd(-1,1)*(o.h||0),vx:Math.cos(a)*v+(o.wx||0),vy:Math.sin(a)*v+(o.wy||0),g:o.g||0,dr:o.dr||0,l:0,t:rnd(.6,1.2)*(o.t||1),s:rnd(.5,1.4)*(o.s||6),c,al:o.al||1,k:o.k||0,r:o.dir?-a:rnd(0,6.28),vr:rnd(-1,1)*(o.sp||0),sw:o.sw||0,ph:rnd(0,9)})}}
function dots(dt){let n=0;const k=K();for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.l+=dt;if(p.l>=p.t){parts[i]=parts[parts.length-1];parts.pop();continue}const f=Math.pow(1-(p.dr||0)*.5,dt*4);p.vx*=f;p.vy=p.vy*f+p.g*dt;p.x+=(p.vx+Math.sin(p.l*3+p.ph)*p.sw)*dt;p.y+=p.vy*dt;p.r+=p.vr*dt}
  for(const p of parts){if(n>=MAX)break;const l=p.l/p.t,a=p.al*Math.min(1,l*9)*(1-l*l);pd.set([p.x*k,(H-p.y)*k,p.s*k*2,0,p.c[0],p.c[1],p.c[2],a,p.k,p.r],n*10);n++}
  if(!n)return;use(P.pt,0);gl.bindVertexArray(pvao);gl.bindBuffer(gl.ARRAY_BUFFER,pbuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,pd.subarray(0,n*10));gl.drawArrays(gl.POINTS,0,n)}
/* what floats around each king */
const AIR={
  ember:(K2,w,h,y)=>add(w/2,y+h*.5,2,{w:w/2,h:h*.1,c:[[1,.6,.15],[1,.3,.05],[1,.9,.5]],v:20,wy:-190,s:5,t:1.3,sw:60}),
  dust:(K2,w,h,y)=>add(w/2,y+h*.2,2,{w:w/2,h:h*.5,c:[[1,.85,.4],[1,.96,.8]],k:5,v:24,wy:-46,s:9,t:1.1,sw:18}),
  leaf:(K2,w,h,y)=>add(w*.5,y-h*.4,1.4,{w:w*.6,h:h*.4,c:[[.35,.95,.35],[.6,1,.4],[.15,.7,.35]],k:4,v:40,wx:-120,wy:80,s:11,t:1.4,sp:5,sw:90}),
  bubble:(K2,w,h,y)=>add(w/2,y+h*.4,1.2,{w:w/2,h:h*.2,c:[[.6,.92,1],[.85,1,1]],k:6,v:14,wy:-150,s:9,t:1.3,sw:44}),
  snow:(K2,w,h,y)=>add(w*.6,y-h*.4,3,{w:w*.7,h:h*.5,c:[[1,1,1],[.8,.94,1]],v:30,wx:-210,wy:110,s:4,t:1.2,sw:50}),
  glow:(K2,w,h,y)=>add(w/2,y,2,{w:w/2,h:h*.5,c:[[.3,1,.8],[.75,.5,1],[.6,1,.95]],v:26,wy:-30,s:6,t:1.2,sw:40}),
  splinter:(K2,w,h,y)=>add(w/2,y,1.5,{w:w/2,h:h*.5,c:[[.85,.94,1],[1,.9,1],[.7,.85,1]],k:3,v:50,wy:-20,s:10,t:1,sp:4}),
  spark:(K2,w,h,y)=>add(w/2,y,2.4,{w:w/2,h:h*.5,c:[[1,.6,1],[.7,.8,1]],k:1,v0:120,v:330,s:16,t:.4,dir:true}),
  petal:(K2,w,h,y)=>add(w*.6,y-h*.4,1.8,{w:w*.7,h:h*.5,c:[[1,.72,.86],[1,.86,.93],[1,.5,.72]],k:4,v:40,wx:-150,wy:90,s:11,t:1.5,sp:4,sw:80}),
  star:(K2,w,h,y,fx,fy)=>{for(let i=0;i<2;i++){const a=rnd(0,6.283),r=rnd(.5,1)*Math.min(w,h)*.7;parts.length<MAX&&parts.push({x:fx+Math.cos(a)*r,y:fy+Math.sin(a)*r,vx:-Math.cos(a)*r*1.1-Math.sin(a)*r*.9,vy:-Math.sin(a)*r*1.1+Math.cos(a)*r*.9,g:0,dr:0,l:0,t:.8,s:rnd(3,8),c:[.86,.66,1],al:1,k:5,r:0,vr:2,sw:0,ph:0})}}};
/* ---------- clock ---------- */
function loop(){
  if(!cur)return;const c=cur,t=(clk()-c.t0)/1000,dt=cl(t-last,0,.09);last=t;if(resized){resized=false;size()}
  try{c.f(Math.min(t,c.d),dt,t>=c.d)}catch(e){console.error(e);c.d=0}
  if(ok&&!window.LHK_CLOCK){if(t>0&&dt>.045)slow++;else slow=Math.max(0,slow-.4);if(slow>9&&q>.55){q=Math.max(.55,q-.2);slow=0;resized=true}}
  if(t>=c.d){cur=null;c.r();return}requestAnimationFrame(loop)}
function run(d,f,mark){return new Promise(r=>{size();last=0;cur={t0:clk(),d,f,r,mark:mark||0};loop()})}
/* one tap jumps to the blow, the next one to the end */
function skip(){if(!cur)return;const c=cur,t=(clk()-c.t0)/1000;if(t<c.mark)c.t0-=(c.mark-t)*1000;else if(t<c.d-.22)c.t0-=(c.d-.22-t)*1000}
const world=()=>window.LHKWorld&&window.LHKWorld.ok?window.LHKWorld:null;
let chain=Promise.resolve(),stopped=0,resized=false;
const line=f=>{const id=stopped,p=chain.then(()=>id===stopped?f():null).catch(e=>console.error(e));chain=p;return p};
function open(kind){root.dataset.k=kind;root.hidden=false;parts=[];const w=world();if(w)w.hold(true)}
function close(){root.hidden=true;root.dataset.k='';parts=[];const w=world();if(w)w.hold(false)}

/* ---------- a king steps forward ---------- */
/* o: name, text, quote, ms, gold (he follows you) */
function king(who,o){return line(async()=>{
  const k=KING[who];if(!k)return;await want(who);const D=calm?1.1:(o.ms||1450)/1000,b=$('.kt b'),s=$('.kt span'),kt=$('.kt');b.textContent=o.name;s.innerHTML='';for(const[t,v]of[['i',o.text],['q',o.quote]])if(v){const e=document.createElement(t);e.textContent=v;s.append(e)}
  kt.style.setProperty('--c',rgb(k.c));kt.classList.toggle('long',o.name.length>9);open('king');const im=cut[who]&&cut[who].i;let boom=false;
  await run(D,(t,dt,end)=>{
    const tall=H>W*1.05,m=Math.min(W,H),go=out(t/.24),bye=io((t-(D-.24))/.24),hh=H*(tall?.215:.30)*(1-bye),mid=H*(tall?.50:.52),sl=tall?.16:.13,e=out((t-.05)/.42),e2=cl((t-.05)/D),mane=tall?Math.min(W*.66,H*.31):Math.min(H*.345,W*.28),sc=mane/400*k.s*(1.14-.14*e+.05*e2),iw=im?im.width*sc:0,ih=im?im.height*sc:0;
    const fx=W*(tall?.63:.66)+(1-e)*W*.75-e2*W*.03+bye*-W*.25,low=mid+H*(tall?.215:.30)*.98-(fx-W/2)*sl,top=low-ih,fy=top+ih*k.f[1];
    kt.style.opacity=cl((t-.14)/.16)*(1-bye);kt.style.transform=`translateX(${(1-out((t-.14)/.34))*-46-e2*-10}px)`;kt.style.top=(mid+(tall?hh*.98-14:hh*.30))+'px';
    if(!boom&&t>.34){boom=true;add(fx,fy,46,{c:[k.c,k.c2],k:1,v0:160,v:620,s:20,t:.55,dr:1.2,dir:true});add(fx,fy,20,{c:[k.c,k.c2],v:260,s:16,t:.7,dr:1.2});if(o.onhit)o.onhit()}
    if(!ok)return;if(!end&&Math.random()<dt*60)AIR[k.p](k,W,hh*2,mid,fx,fy);
    const x=K();clear();gl.bindVertexArray(quad);use(P.back,t+k.i*3);let u=P.back.u;gl.uniform1i(u.uK,k.i);gl.uniform3fv(u.uC,k.c);gl.uniform3fv(u.uC2,k.c2);gl.uniform4f(u.uB,(H-mid)*x,Math.max(1,hh*x),sl,go);gl.uniform2f(u.uF,fx*x,(H-fy)*x);gl.uniform2f(u.uV,.66*Math.min(1,t/.16)*(1-bye),cl(t/.9));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    const tx=im&&tex(who);if(tx){use(P.cut,t);u=P.cut.u;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tx);gl.uniform1i(u.uS,0);gl.uniform1i(u.uK,k.i);gl.uniform3fv(u.uC,k.c);gl.uniform4f(u.uB,(H-mid)*x,Math.max(1,H*(tall?.215:.30)*x),sl,go);const X=fx-iw*k.f[0],put=(dx,g,al)=>{gl.uniform4f(u.uP,(X+dx)*x,(H-top-ih)*x,iw*x,ih*x);gl.uniform4f(u.uM,g,al,-.3+cl((t-.3)/.5)*2.4,cl(1-(t-.05)/.22)*.85);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
      if(e<.98){put((1-e)*W*.34+10,1,.30*(1-e)+.04);put((1-e)*W*.17+5,1,.40*(1-e)+.05)}put(0,0,1-bye);
      /* the ray of the Ultimate Eye */
      if(who==='zeravex'&&t>.42){use(P.seam,t);u=P.seam.u;const ex=X+iw*.665,ey=top+ih*.225;gl.enable(gl.SCISSOR_TEST);gl.scissor(ex*x,0,cv.width,cv.height);gl.uniform4f(u.uL,ex*x,(H-ey)*x,-.06,.998);gl.uniform3f(u.uA,1,.35,.95);gl.uniform3f(u.uD,.8,.45,1);gl.uniform4f(u.uI,.34,0,1,cl((t-.42)/.08)*(1-bye));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disable(gl.SCISSOR_TEST);if(Math.random()<dt*50)add(rnd(ex,W),ey,1,{h:10,c:[[1,.6,1]],k:1,v0:60,v:260,s:12,t:.3,dir:true})}}
    dots(dt)});
  close()})}
/* ---------- a band for the start of a turn ---------- */
let rb=0;function ribbon(o){const e=document.getElementById('ribbon');if(!e)return;clearTimeout(rb);e.style.setProperty('--c',o.col);e.innerHTML='';e.className=o.cls||'';e.style.animationDuration=(o.ms||1300)+'ms';const i=new Image();i.src=o.img;i.alt='';const d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span');b.textContent=o.title;s.textContent=o.sub||'';d.append(b,s);e.append(i,d);void e.offsetWidth;e.classList.add('on');rb=setTimeout(()=>e.classList.remove('on'),o.ms||1300)}

window.LHKScene={KING,ribbon,king,skip,want,
  init(el,b){root=el;base=b||'';root.innerHTML='<canvas></canvas><div class="kt"><b></b><span></span></div>';
    cv=$('canvas');root.addEventListener('pointerdown',e=>{e.preventDefault();skip()});try{ok=setup()}catch(e){console.error(e);ok=false}
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();ok=false});cv.addEventListener('webglcontextrestored',()=>{try{ok=setup()}catch(e){ok=false}});addEventListener('resize',()=>{if(cur)size()});return ok},
  /* end everything at once (new game, match left, fast forward) */
  stop(){stopped++;chain=Promise.resolve();if(cur){const c=cur;cur=null;c.r()}if(root)close()},
  get on(){return!!cur},get ok(){return ok}};
})();
