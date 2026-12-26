/* Lionhearts Kingdoms – the crystal dice. They are cut from the broken heart, fall on a floating
   disc over the contested land and break the light of the real map (WebGL 2, drawn by the map engine). */
(function(){
'use strict';
const W3=()=>window.LHKWorld,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,io=t=>{t=cl(t);return t*t*(3-2*t)},out=t=>1-Math.pow(1-cl(t),3),back=t=>{t=cl(t)-1;return 1+2.2*t*t*t+1.2*t*t},rnd=(a,b)=>a+Math.random()*(b-a);
const RIM=6.9,LIM=5.35,R=.24,A=1-R,FOV=.60,EL=1.06;
/* ---------- a little space maths ---------- */
const qm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const qn=q=>{const l=Math.hypot(...q)||1;return q.map(v=>v/l)},qa=(x,y,z,a)=>{const s=Math.sin(a/2);return[x*s,y*s,z*s,Math.cos(a/2)]};
const qr=(q,v)=>{const[x,y,z,w]=q,tx=2*(y*v[2]-z*v[1]),ty=2*(z*v[0]-x*v[2]),tz=2*(x*v[1]-y*v[0]);return[v[0]+w*tx+y*tz-z*ty,v[1]+w*ty+z*tx-x*tz,v[2]+w*tz+x*ty-y*tx]};
const qi=q=>[-q[0],-q[1],-q[2],q[3]],slerp=(a,b,t)=>{let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3];if(d<0){b=b.map(v=>-v);d=-d}if(d>.9995)return qn(a.map((v,i)=>lerp(v,b[i],t)));const o=Math.acos(d),s=Math.sin(o),p=Math.sin((1-t)*o)/s,q=Math.sin(t*o)/s;return a.map((v,i)=>v*p+b[i]*q)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const AX=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],VAL=[2,5,3,4,1,6]; // value on every side
/* shortest turn that brings direction a to direction b */
function turnTo(a,b){const c=cross(a,b),d=dot(a,b);if(d<-.9999){const x=Math.abs(a[0])<.8?cross(a,[1,0,0]):cross(a,[0,1,0]),l=Math.hypot(...x);return[x[0]/l,x[1]/l,x[2]/l,0]}return qn([c[0],c[1],c[2],1+d])}
/* ---------- the fall: real bodies with corners, spin and friction ---------- */
const COR=[];for(const x of[-A,A])for(const y of[-A,A])for(const z of[-A,A])COR.push([x,y,z]);
function bodies(na,nd){const o=[];for(let s=0;s<2;s++){const n=s?nd:na,d=s?1:-1;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*2.75+rnd(-.35,.35);o.push({s,p:[x,d*(10.6+rnd(0,1.6)+Math.abs(i-(n-1)/2)*.5),4.6+rnd(0,2.6)],v:[-x*.5+rnd(-2.4,2.4),-d*rnd(16,20.5),rnd(-1,5)],q:qn([rnd(-1,1),rnd(-1,1),rnd(-1,1),rnd(-1,1)]),w:[-d*-rnd(8,17),rnd(-9,9),rnd(-8,8)]})}}return o}
const sdf=p=>{const q=[Math.abs(p[0])-A,Math.abs(p[1])-A,Math.abs(p[2])-A],m=[Math.max(q[0],0),Math.max(q[1],0),Math.max(q[2],0)],l=Math.hypot(...m);if(l>1e-6)return[l-R,m.map((v,i)=>v/l*Math.sign(p[i]||1))];const k=q[0]>q[1]?q[0]>q[2]?0:2:q[1]>q[2]?1:2,n=[0,0,0];n[k]=Math.sign(p[k]||1);return[q[k]-R,n]};
const G=-74,DT=1/300,II=1.5;
function push(b,r,j){for(let k=0;k<3;k++)b.v[k]+=j[k];const t=cross(r,j);for(let k=0;k<3;k++)b.w[k]+=t[k]*II}
const velAt=(b,r)=>{const c=cross(b.w,r);return[b.v[0]+c[0],b.v[1]+c[1],b.v[2]+c[2]]};
const mass=(r,n)=>{const c=cross(r,n);return 1+II*dot(c,c)};
function simulate(na,nd){const B=bodies(na,nd),F=[],hits=[],n=B.length,last=Array(n).fill(-1);let t=0,k=0,calm=0;
  const rec=()=>{const f=new Float32Array(n*7);B.forEach((b,i)=>f.set([...b.p,...b.q],i*7));F.push(f)};rec();
  while(t<2.1){t+=DT;k++;
    for(const b of B){b.v[2]+=G*DT;const late=t>.72?3.4:.25,f=1-late*DT,g=1-(t>.72?4.6:.35)*DT;for(let i=0;i<3;i++){b.v[i]*=i<2?f:1;b.w[i]*=g;b.p[i]+=b.v[i]*DT}const[x,y,z,w]=b.q,[a,c,d]=b.w,h=DT/2;b.q=qn([x+h*(a*w+c*z-d*y),y+h*(c*w+d*x-a*z),z+h*(d*w+a*y-c*x),w+h*(-a*x-c*y-d*z)])}
    for(let i=0;i<n;i++){const b=B[i];let deep=0;
      if(b.p[2]<2)for(const c of COR){const r=qr(b.q,c),pen=R-(b.p[2]+r[2]);if(pen<=0)continue;deep=Math.max(deep,pen);const o=[r[0],r[1],r[2]-R],v=velAt(b,o);if(v[2]<0){const m=mass(o,[0,0,1]),e=v[2]<-3.2?.40:0,j=-(1+e)*v[2]/m;push(b,o,[0,0,j]);const u=velAt(b,o),l=Math.hypot(u[0],u[1]);if(l>1e-4){const d=[u[0]/l,u[1]/l,0],f=Math.min(l/mass(o,d),.42*j);push(b,o,[-d[0]*f,-d[1]*f,0])}if(v[2]<-3.4&&t-last[i]>.05){last[i]=t;hits.push({t,i,x:b.p[0]+r[0],y:b.p[1]+r[1],v:cl(-v[2]/24)})}}}
      if(deep>0)b.p[2]+=deep*.35;
      const l=Math.hypot(b.p[0],b.p[1]),x=b.p[0]/(l||1),y=b.p[1]/(l||1),vn=b.v[0]*x+b.v[1]*y;if(l>LIM&&vn>0){b.v[0]-=1.45*vn*x;b.v[1]-=1.45*vn*y}}
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=B[i],b=B[j],d=[b.p[0]-a.p[0],b.p[1]-a.p[1],b.p[2]-a.p[2]];if(dot(d,d)>11.4)continue;
      for(const[u,v,sg]of[[a,b,1],[b,a,-1]])for(const c of COR){const r=qr(u.q,c),pw=[u.p[0]+r[0],u.p[1]+r[1],u.p[2]+r[2]],rel=[pw[0]-v.p[0],pw[1]-v.p[1],pw[2]-v.p[2]];if(dot(rel,rel)>3.8)continue;const[s,nl]=sdf(qr(qi(v.q),rel));if(s>=R)continue;const nm=qr(v.q,nl),pen=R-s,ru=[r[0]-nm[0]*R,r[1]-nm[1]*R,r[2]-nm[2]*R],rv=[rel[0]-nm[0]*R,rel[1]-nm[1]*R,rel[2]-nm[2]*R],va=velAt(u,ru),vb=velAt(v,rv),vn=dot([va[0]-vb[0],va[1]-vb[1],va[2]-vb[2]],nm);
        for(let x=0;x<3;x++){u.p[x]+=nm[x]*pen*.18;v.p[x]-=nm[x]*pen*.18}if(vn<0){const m=mass(ru,nm)+mass(rv,nm),q=-1.35*vn/m;push(u,ru,nm.map(z=>z*q));push(v,rv,nm.map(z=>-z*q));if(vn<-4&&t-last[i]>.05){last[i]=t;hits.push({t,i,x:pw[0],y:pw[1],v:cl(-vn/26)*.8,c:1})}}}}
    if(k%5===0)rec();
    if(B.every(b=>Math.hypot(...b.v)<.5&&Math.hypot(...b.w)<.45)){if(++calm>18)break}else calm=0}
  /* lie flat, not on each other */
  let ok=true;const up=[];B.forEach((b,i)=>{let m=-2,u=0;AX.forEach((a,j)=>{const z=qr(b.q,a)[2];if(z>m){m=z;u=j}});up.push(u);if(m<.985||Math.abs(b.p[2]-1)>.07)ok=false;for(let j=0;j<i;j++)if(Math.hypot(b.p[0]-B[j].p[0],b.p[1]-B[j].p[1])<2.02)ok=false});
  const e=B.map((b,i)=>({p:[b.p[0],b.p[1],1],q:qm(turnTo(qr(b.q,AX[up[i]]),[0,0,1]),b.q)}));
  return{F,hits,T:t,up,end:e,ok}}
function fall(na,nd){let s;for(let i=0;i<30;i++){s=simulate(na,nd);if(s.ok)break}return s}
/* the numbering is turned so that the wanted value lies on side u: columns of a rotation */
function numbering(u,v){const a=AX[u],b=AX[VAL.indexOf(v)],q=turnTo(a,b),z=qa(b[0],b[1],b[2],Math.floor(Math.random()*4)*Math.PI/2);return qm(z,q)}
const mat3=q=>{const x=qr(q,[1,0,0]),y=qr(q,[0,1,0]),z=qr(q,[0,0,1]);return new Float32Array([...x,...y,...z])};
/* ---------- drawing ---------- */
const HEAD=`#version 300 es
precision highp float;precision highp int;
uniform float uT;uniform vec3 uE,uX,uY,uZ;uniform vec4 uV; // eye, the axes of the picture, shift and size
uniform vec3 uCA,uCD;uniform vec4 uSide;uniform vec4 uDi[6];uniform vec3 uDc[6];uniform vec4 uIm[10];uniform vec3 uIc[10];uniform vec4 uO; // open, final blow (radius), its side, dim
uniform sampler2D uM;uniform vec2 uR;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h3(vec3 p){p=fract(p*vec3(.1031,.1130,.0973)+.13);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 ray(vec2 px){vec2 n=(px/uR*2.-1.-uV.xy)*uV.zw;return normalize(uZ+uX*n.x+uY*n.y);}
vec3 rain(float t){return .5+.5*cos(6.2832*(t+vec3(0.,.33,.67)));}
vec3 blur(vec2 u,float l){vec3 c=vec3(0);float r=exp2(l)*1.1;for(int i=0;i<8;i++){float a=float(i)*2.4,d=sqrt(float(i)+.5)*.42;c+=textureLod(uM,u+vec2(cos(a),sin(a))*d*r/uR,l).rgb;}return c/8.;}
vec4 hex(vec2 p){const vec2 s=vec2(1.,1.7320508);vec4 c=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5,h=vec4(p-c.xy*s,p-(c.zw+.5)*s);return dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,p-h.xy):vec4(h.zw,p-h.zw);}
const float RIM=${RIM};
/* the floor of the disc at f; a: how much it covers. Light of the falling dice, glowing cells, the line between both sides */
vec3 stage(vec2 f,float fw,out float a){
  float r=length(f);vec4 h=hex(f*.86);vec2 q=abs(h.xy);float e=(.5-max(dot(q,vec2(.5,.8660254)),q.x))/.86;vec2 ce=h.zw/.86;float k=dot(ce,uSide.xy),kk=dot(f,uSide.xy);
  float op=smoothstep(0.,1.6,uO.x*(RIM+3.)-length(ce)-h1(floor(ce*3.1))*1.3),nw=op*(1.-op)*4.;vec3 sd=mix(uCD,uCA,smoothstep(-.35,.35,k));
  float flow=ns(ce*.9+vec2(uT*.22,-uT*.17));vec3 c=mix(vec3(.012,.018,.052),sd*.11,.55)*(.6+.8*flow);c+=sd*exp(-e*7.)*.10;
  float li=smoothstep(.055+fw,.012,e);c=mix(c,sd*.42+vec3(.05,.16,.24),li*.75);float fl=0.;
  for(int i=0;i<10;i++){float d=uIm[i].z;if(d<0.||d>1.6)continue;float x=length(ce-uIm[i].xy)-d*13.,w=exp(-x*x*.55)*exp(-d*3.6)*uIm[i].w;c+=uIc[i]*w*(.34+.95*li);fl+=w;}
  float n=(ns(vec2(dot(f,uSide.zw)*1.3+uT*1.7,uT*1.9))-.5)*.34+(ns(vec2(dot(f,uSide.zw)*3.7-uT*2.6,uT*3.1))-.5)*.16,y=kk+n;c+=mix(mix(uCD,uCA,smoothstep(-.15,.15,y)),vec3(1.),.35)*(exp(-abs(y)*22.)*1.5+exp(-abs(y)*3.6)*.26)*(1.-uO.w);
  for(int i=0;i<6;i++){vec4 d=uDi[i];if(d.w<=0.)continue;float z=max(0.,d.z-1.),s=1.+z*.34;vec2 o=f-d.xy-vec2(.32,-.22)*d.z*.62;float g=dot(o,o);c*=1.-.62*d.w*exp(-g/(1.5*s*s))/(1.+z*.35);vec2 p2=f-d.xy-vec2(.5,-.34)*d.z*.9;float wa=ns(p2*2.3+vec2(uT*.4,-uT*.3)+float(i)*7.),ca=exp(-dot(p2,p2)*.95/(s*s))*(.62+.75*smoothstep(.11,.0,abs(wa-.5)))+.35*exp(-pow(length(p2)-.8*s,2.)*9.);c+=uDc[i]*ca*d.w*.62/(1.+z*.75);}
  float g=RIM-r;vec3 go=mix(vec3(.24,.13,.03),vec3(1.,.80,.42),smoothstep(.0,.23,g)*smoothstep(.50,.26,g));float an=atan(f.y,f.x);go*=.55+.75*pow(.5+.5*sin(an*2.+uT*.55),3.)+.25*sin(an*3.-1.);
  float m=smoothstep(.10,.05,abs(fract(an/6.2832*10.)-.5)*6.2832/10.*r*.5),gm=smoothstep(.21,.15,max(abs((fract(an/6.2832*10.)-.5)*.62832*RIM)*.62+abs(g-.25),abs(g-.25)*1.25));vec3 gc=rain(floor(an/6.2832*10.)*.1+.05);go=mix(go,gc*1.25+.15,gm);
  float rm=smoothstep(.52+fw,.52,g);c=mix(c,go,rm);c+=vec3(1.,.8,.45)*exp(-abs(g-.54)*26.)*.35;c+=sd*nw*1.6*(1.-rm);
  if(uO.y>0.){float x=(kk*uO.z*-1.)+uO.y-RIM;vec3 wc=uO.z>0.?uCA:uCD;c+=mix(wc,vec3(1.),.4)*exp(-abs(x)*2.6)*1.6*smoothstep(1.,.6,uO.y/(RIM*2.6));c=mix(c,c*.6+wc*.30,smoothstep(0.,1.4,x));}
  a=smoothstep(0.,fw*1.5+.01,g)*mix(.80,1.,max(rm,min(1.,fl)))*mix(op,1.,rm*smoothstep(.0,.25,uO.x));return c;}
/* light around the dice */
vec3 env(vec3 d){vec3 c=mix(vec3(.012,.018,.05),vec3(.09,.12,.30),smoothstep(-.3,1.,d.z));c+=vec3(1.,.93,.80)*smoothstep(.80,.93,dot(d,vec3(-.482,-.375,.791)))*1.9;c+=vec3(.55,.82,1.)*smoothstep(.90,.965,dot(d,vec3(.780,.260,.569)))*1.7;
  float b=abs(d.z-.30);c+=mix(uCD,uCA,smoothstep(-.4,.4,dot(d.xy,uSide.xy)))*exp(-b*b*16.)*.62;c+=rain(d.x*.8+d.y*.5+uT*.05)*smoothstep(.55,.95,ns(d.xy*3.2+vec2(d.z*3.,uT*.2)))*.36;return c;}
`;
const V_FULL=`#version 300 es
in vec2 aQ;void main(){gl_Position=vec4(aQ*2.-1.,0,1);}`;
const F_STAGE=HEAD+`out vec4 o;uniform float uB;
void main(){vec2 px=gl_FragCoord.xy,u=px/uR;vec3 d=ray(px),bg=mix(textureLod(uM,u,0.).rgb,blur(u,2.6),uB);float l=dot(bg,vec3(.3,.6,.1));bg=mix(bg,mix(vec3(l),bg,.95)*.86,uB);
  vec2 v=(u-.5-uV.xy*.5)*vec2(uR.x/uR.y,1.);bg*=1.-.55*uB*smoothstep(.22,.80,length(v));
  float t=-uE.z/d.z;vec2 f=uE.xy+d.xy*t;float fw=t*uV.w*2./uR.y/max(.25,-d.z)*1.2,a=0.;vec3 c=vec3(0);
  /* soft light under the disc */
  float r=length(f);bg+=mix(uCD,uCA,smoothstep(-6.,6.,dot(f,uSide.xy)))*exp(-abs(r-RIM)*.75)*.20*uO.x;bg*=1.-.55*uO.x*smoothstep(RIM+2.4,RIM-.4,length(f+uSide.xy*-1.1));
  if(r<RIM+.1)c=stage(f,fw,a);
  if(r>RIM-.05){ /* the golden edge */
    float A=dot(d.xy,d.xy),B=dot(uE.xy,d.xy),C=dot(uE.xy,uE.xy)-RIM*RIM,D=B*B-A*C;if(D>0.){float s=(-B-sqrt(D))/A;vec3 p=uE+d*s;if(p.z<0.&&p.z>-.85){float an=atan(p.y,p.x);vec3 g=mix(vec3(.10,.055,.02),vec3(.92,.68,.30),smoothstep(-.85,-.02,p.z))*(.42+.65*pow(.5+.5*sin(an*2.+uT*.55),3.));g*=.72+.35*step(.5,fract(an*19.));g+=mix(uCD,uCA,smoothstep(-2.,2.,dot(p.xy,uSide.xy)))*smoothstep(-.3,-.85,p.z)*.35;float k=smoothstep(.0,.3,uO.x);c=mix(c*a,g,k);a=max(a,k);c=a>0.?c/a:c;}}}
  o=vec4(mix(bg,c,a),1.);}`;
const V_DIE=`#version 300 es
in vec2 aQ;uniform vec4 uBx;void main(){gl_Position=vec4(uBx.xy+(aQ*2.-1.)*uBx.zw,0,1);}`;
const F_DIE=HEAD+`out vec4 o;uniform vec3 uC,uCol,uHot;uniform mat3 uRo,uNu;uniform vec4 uK; // centre, colour, turn, numbering / size, visible, flash, light inside
const float R=${R},A=${A};
float sd(vec3 p){vec3 q=abs(p)-A;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-R;}
vec3 nr(vec3 p){vec3 q=max(abs(p)-A,0.);return sign(p)*normalize(q+1e-5);}
vec3 ni(vec3 p){vec3 q=pow(abs(p),vec3(16.));return sign(p)*normalize(q+1e-6);}
float pip(vec3 p,out float big){vec3 a=abs(p);int v;vec2 q;if(a.z>=a.x&&a.z>=a.y){q=p.xy;v=p.z>0.?1:6;}else if(a.x>=a.y){q=p.yz;v=p.x>0.?2:5;}else{q=p.xz;v=p.y>0.?3:4;}
  const float s=.47;float d=9.;big=v==1?.27:.185;if(v==1||v==3||v==5)d=length(q);if(v>1)d=min(d,min(length(q-s),length(q+s)));if(v>3)d=min(d,min(length(q-vec2(s,-s)),length(q+vec2(s,-s))));if(v==6)d=min(d,min(length(q-vec2(s,0.)),length(q+vec2(s,0.))));return d;}
vec3 world(vec3 p,vec3 d,vec2 u){if(d.z>-.03)return env(d);float t=-p.z/d.z;vec2 f=p.xy+d.xy*t;float a;if(length(f)<RIM){vec3 c=stage(f,.03,a);return c*1.25+.02;}return textureLod(uM,u+d.xy*.10,3.).rgb*.55;}
void main(){vec2 px=gl_FragCoord.xy,u=px/uR;vec3 rw=ray(px),ro=transpose(uRo)*(uE-uC)/uK.x,rd=transpose(uRo)*rw;
  float tc=-dot(ro,rd),t=tc-1.85,mn=9.,w=uV.w*2./uR.y;bool hit=false;for(int i=0;i<34;i++){float d=sd(ro+rd*t);mn=min(mn,d/(t*w));if(d<.0018){hit=true;break;}t+=d;if(t>tc+1.9)break;}
  float cov=hit?1.:clamp(1.-mn*.85,0.,1.);if(cov<=0.)discard;vec3 p=ro+rd*t;if(!hit)p*=1./max(1.,1.+sd(p));
  vec3 n=nr(p);float ct=clamp(dot(-rd,n),.0,1.),F=.05+.95*pow(1.-ct,5.);vec3 wn=uRo*n,rf=reflect(rw,wn);
  vec3 sig=(1.06-uCol)*(.62+.25*(1.-max(uCol.r,max(uCol.g,uCol.b)))),c=vec3(0);vec3 dd=refract(rd,n,1./1.50),x=p;float L=0.,ww=1.-F,co=0.,ip=0.,big;
  for(int b=0;b<3;b++){vec3 m=1./dd,tt=(sign(dd)*.995-x)*m;float te=max(.0,min(tt.x,min(tt.y,tt.z)));vec3 q=x+dd*te;
    float s0=clamp(-dot(x,dd),0.,te);float cd=length(x+dd*s0);co+=ww*exp(-cd*cd*7.5)*exp(-L*.35);
    /* dust of stars in the crystal */
    if(b<2)for(int i=1;i<4;i++){vec3 g=(x+dd*te*float(i)*.25)*3.4,id=floor(g),fr=fract(g)-.5;float hh=h3(id+7.);if(hh>.62){float tw=pow(max(0.,sin(hh*91.+uT*3.+dot(uRo*vec3(hh-.5,.5-hh,.7),rw)*26.)),10.);c+=mix(uHot,vec3(1.),.4)*smoothstep(.16,.0,length(fr-(vec3(h3(id),h3(id+3.),hh)-.5)*.6))*tw*ww*1.5;}}
    L+=te;vec3 tr=exp(-L*sig);float pd=pip(uNu*q,big);ip=smoothstep(big,big-.06,pd);c+=uHot*ip*tr*ww*.55;
    vec3 nn=-ni(q);float ci=clamp(dot(-dd,nn),0.,1.);vec3 ou=refract(dd,nn,1.50);
    if(dot(ou,ou)>.001){float Fi=.05+.95*pow(1.-ci,4.);vec3 wq=uC+uRo*q*uK.x;c+=ww*(1.-Fi)*tr*world(wq,uRo*ou,u)*(1.-ip*.7);ww*=Fi;if(ww<.05)break;}
    dd=reflect(dd,nn);x=q+dd*.002;}
  c+=ww*exp(-L*sig)*env(uRo*dd)*.75;
  c+=mix(uCol,uHot,.35)*co*uK.w*(.34+.12*sin(uT*3.+uC.x));
  /* the surface: reflections, the play of colours, bright edges */
  vec3 ir=rain(ct*1.25+dot(p,vec3(.21,.17,.13))+uT*.06);F=min(F,.62);c+=env(rf)*(F+.05)*1.15+ir*pow(1.-ct,2.)*.26*smoothstep(.0,.3,ct);
  float ed=smoothstep(.0,R*.9,length(max(abs(p)-A,0.)-vec3(0.))-R*.02),cr=step(.001,min(max(abs(p.x)-A,0.)+max(abs(p.y)-A,0.),min(max(abs(p.y)-A,0.)+max(abs(p.z)-A,0.),max(abs(p.x)-A,0.)+max(abs(p.z)-A,0.))));vec3 qe=max(abs(p)-A,0.);float be=clamp((qe.x*qe.y+qe.y*qe.z+qe.x*qe.z)/(R*R)*2.,0.,1.);
  c+=mix(uCol,uHot,.65)*be*(.16+.62*pow(max(0.,dot(wn,vec3(-.482,-.375,.791))),2.));c=mix(uCol*.62+env(rf)*.35,c,smoothstep(.02,.24,ct));c=min(c,vec3(1.35));
  /* pips: cut into the face, full of light */
  float pd=pip(uNu*p,big),aw=t*w*1.2/max(.25,ct),on=smoothstep(big+aw,big-aw,pd)*step(length(qe),R*.98+.02);vec3 pc=mix(uHot,vec3(1.),.62);float top=smoothstep(.2,.8,wn.z);
  c*=1.-.55*smoothstep(big+.13,big,pd);c+=uCol*exp(-max(0.,pd-big)*9.)*.30*(.4+.6*top);c=mix(c,pc*(.80+.38*smoothstep(big,0.,pd))*mix(.62,1.12,top),on);c+=vec3(1.)*smoothstep(.05,.0,abs(pd-big+.02))*max(0.,dot(wn,vec3(-.482,-.375,.791)))*.12;
  c=mix(c,uHot*1.25,uK.z);o=vec4(c*cov*uK.y,cov*uK.y);}`;
const V_SHARD=`#version 300 es
in vec3 aP;in vec4 aA;in vec4 aB;in vec4 aC;uniform mat4 uVP;out vec3 vW;out vec4 vC;
void main(){vec3 k=aB.xyz;float c=cos(aB.w),s=sin(aB.w);vec3 p=aP*aA.w;p=p*c+cross(k,p)*s+k*dot(k,p)*(1.-c);vW=aA.xyz+p;vC=aC;gl_Position=uVP*vec4(vW,1.);}`;
const F_SHARD=HEAD+`in vec3 vW;in vec4 vC;out vec4 o;void main(){vec3 n=normalize(cross(dFdx(vW),dFdy(vW))),v=normalize(uE-vW);if(dot(n,v)<0.)n=-n;float f=pow(1.-max(0.,dot(n,v)),2.);vec3 r=reflect(-v,n),c=vC.rgb*(.22+.55*abs(dot(n,vec3(-.482,-.375,.791))))+env(r)*(.35+f)*mix(vC.rgb,vec3(1.),.5)*1.3+rain(dot(n,vec3(.7,.3,.5))+uT*.2)*f*.35;float a=vC.a;o=vec4(c*a,a*.72);}`;
const V_DOT=`#version 300 es
in vec4 aP;in vec4 aC;uniform mat4 uVP;uniform float uS;out vec4 vC;void main(){vC=aC;vec4 q=uVP*vec4(aP.xyz,1.);gl_Position=q;gl_PointSize=clamp(aP.w*uS/q.w,1.,200.);}`;
const F_DOT=`#version 300 es
precision highp float;in vec4 vC;out vec4 o;void main(){vec2 q=gl_PointCoord-.5;float d=length(q),a=exp(-d*d*16.)*1.1-.02+smoothstep(.045,.0,min(abs(q.x),abs(q.y)))*smoothstep(.5,.0,d)*.6;a=clamp(a,0.,1.)*vC.a;o=vec4(vC.rgb*a,0.);}`;
let gl=null,P=null,V={},SB=null,DB=null;const MS=260,MD=420,sd=new Float32Array(MS*12),dd=new Float32Array(MD*8);
/* the programs are ordered early, so that the first battle does not have to wait for them */
let ord=null;function order(g){gl=g;ord={n:W3().gen,l:{}};for(const[k,v,f]of[['stage',V_FULL,F_STAGE],['die',V_DIE,F_DIE],['shard',V_SHARD,F_SHARD],['dot',V_DOT,F_DOT]]){const p=gl.createProgram();for(const[t,c]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const x=gl.createShader(t);gl.shaderSource(x,c);gl.compileShader(x);gl.attachShader(p,x)}gl.bindAttribLocation(p,0,k==='shard'||k==='dot'?'aP':'aQ');gl.linkProgram(p);ord.l[k]=p}}
function setup(g){if(!ord||ord.n!==W3().gen)order(g);const mk=k=>{const p=ord.l[k];if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw new Error('dice '+k+' '+(gl.getAttachedShaders(p)||[]).map(x=>gl.getShaderInfoLog(x)).join(' ')+gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace('[0]','')]=gl.getUniformLocation(p,a.name)}return{p,u,a:q=>gl.getAttribLocation(p,q)}};
  P={n:W3().gen,stage:mk('stage'),die:mk('die'),shard:mk('shard'),dot:mk('dot')};
  const buf=(d,u)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,d,u||gl.STATIC_DRAW);return b},at=(p,k,n,st,of,dv)=>{const a=p.a(k);if(a<0)return;gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,gl.FLOAT,false,st,of);if(dv)gl.vertexAttribDivisor(a,1)};
  V.q=gl.createVertexArray();gl.bindVertexArray(V.q);buf(new Float32Array([0,0,1,0,0,1,1,1]));at(P.die,'aQ',2,0,0);
  /* a splinter: long, uneven, eight sides */
  const t=[.25,.1,1.25],b=[-.1,-.2,-.95],r=[[.62,.05,.1],[.05,.48,-.12],[-.55,.12,.2],[-.02,-.5,.02]],s=[];for(let i=0;i<4;i++){s.push(...r[i],...r[(i+1)%4],...t,...r[(i+1)%4],...r[i],...b)}V.sn=s.length/3;V.s=gl.createVertexArray();gl.bindVertexArray(V.s);buf(new Float32Array(s));at(P.shard,'aP',3,0,0);SB=buf(sd.byteLength,gl.DYNAMIC_DRAW);at(P.shard,'aA',4,48,0,1);at(P.shard,'aB',4,48,16,1);at(P.shard,'aC',4,48,32,1);
  V.d=gl.createVertexArray();gl.bindVertexArray(V.d);DB=buf(dd.byteLength,gl.DYNAMIC_DRAW);at(P.dot,'aP',4,32,0);at(P.dot,'aC',4,32,16);gl.bindVertexArray(null)}
/* ---------- the scene ---------- */
const S={on:false,wide:false,box:{x:0,y:0,w:1,h:1},dice:[],shards:[],dots:[],imp:[],open:0,blur:0,blow:null,t:0,run:null,rate:1,ca:[1,.76,.24],cd:[.9,.3,.2],shake:0,still:false,az:0};
const cam={e:[0,0,1],x:[1,0,0],y:[0,1,0],z:[0,0,-1],sx:0,sy:0,tx:1,ty:1,vp:new Float32Array(16),px:1};
function view(){const w=W3().css,b=S.box,asp=w.w/w.h,ty=Math.tan(FOV/2),span=14.6,fit=Math.min(b.w,b.h*(S.wide?1.12:1.02)),dist=span*w.w/fit/(2*ty*asp),az=(S.wide?0:-Math.PI/2)+S.az,el=EL+(S.wide?-.04:0),d=[Math.cos(az)*Math.cos(el),Math.sin(az)*Math.cos(el),Math.sin(el)],j=S.shake>0?S.shake*.28:0,T=[rnd(-j,j),rnd(-j,j),.55];
  const e=d.map((v,i)=>v*dist+T[i]),z=d.map(v=>-v),x=(()=>{const c=cross(z,[0,0,1]),l=Math.hypot(...c);return c.map(v=>v/l)})(),y=cross(x,z);cam.e=e;cam.x=x;cam.y=y;cam.z=z;cam.tx=ty*asp;cam.ty=ty;cam.sx=(b.x+b.w/2)/w.w*2-1;cam.sy=1-(b.y+b.h*.51)/w.h*2;cam.px=w.h/(2*ty);
  const n=dist*.2,f=dist*3,p=[1/cam.tx,1/ty,(f+n)/(n-f),2*f*n/(n-f)],m=(q)=>[dot(x,q),dot(y,q),-dot(z,q)],o=cam.vp;for(let c=0;c<4;c++){const q=c<3?[c===0?1:0,c===1?1:0,c===2?1:0]:null,v=q?m(q):m(e).map(a=>-a);const vx=v[0],vy=v[1],vz=v[2],wd=-vz;o[c*4]=vx*p[0]+wd*cam.sx;o[c*4+1]=vy*p[1]+wd*cam.sy;o[c*4+2]=vz*p[2]+(c===3?p[3]:0);o[c*4+3]=wd}}
function project(q){const m=cam.vp,w=m[3]*q[0]+m[7]*q[1]+m[11]*q[2]+m[15],c=W3().css;return{x:((m[0]*q[0]+m[4]*q[1]+m[8]*q[2]+m[12])/w*.5+.5)*c.w,y:(.5-(m[1]*q[0]+m[5]*q[1]+m[9]*q[2]+m[13])/w*.5)*c.h,w,k:cam.px/w}}
const HOT=[[[1,.74,.2],[1,.93,.66]],[[.95,.25,.2],[1,.66,.42]],[[.24,.55,1],[.66,.93,1]],[[.7,.4,1],[.96,.74,1]],[[.7,.74,.86],[1,1,1]]],hot=c=>{let b=null,m=9;for(const[a,h]of HOT){const d=Math.hypot(a[0]-c[0],a[1]-c[1],a[2]-c[2]);if(d<m){m=d;b=h}}return m<.35?b:c.map(v=>lerp(v,1,.6))},deep=c=>{const m=Math.max(...c);return c.map((v,i)=>Math.pow(v/m,i===1&&c[0]>c[2]?1.75:1.4)*m)};
const lift=(c,k)=>c.map(v=>cl(v*k)),pale=(c,k)=>c.map(v=>lerp(v,1,k));
function impact(x,y,v,c){S.imp.push({x,y,t:0,v,c:deep(c)});if(S.imp.length>10)S.imp.shift()}
function spark(p,n,c,v,o){o=o||{};for(let i=0;i<n&&S.dots.length<MD;i++){const a=rnd(0,6.283),e=rnd(o.up===undefined?-.2:o.up,1),k=rnd(.2,1)*v,h=Math.sqrt(Math.max(0,1-e*e));S.dots.push({p:p.slice(),v:[Math.cos(a)*h*k,Math.sin(a)*h*k,e*k],g:o.g===undefined?-20:o.g,s:rnd(.4,1)*(o.s||.5),l:0,t:rnd(.5,1)*(o.t||.7),c:Math.random()<.4?pale(c,.6):c})}}
function shatter(d,dir){for(let i=0;i<46&&S.shards.length<MS;i++){const o=qr(d.q,[rnd(-1,1),rnd(-1,1),rnd(-1,1)]),l=Math.hypot(...o)||1,k=rnd(3,12);S.shards.push({p:o.map((v,j)=>d.p[j]+v*.85),v:[o[0]/l*k+dir[0]*rnd(2,13),o[1]/l*k+dir[1]*rnd(2,13),Math.abs(o[2]/l)*k*.8+rnd(2,11)],x:qn([rnd(-1,1),rnd(-1,1),rnd(-1,1),0]).slice(0,3),a:rnd(0,6),w:rnd(-16,16),s:rnd(.12,.44)*(i<9?1.35:1),l:0,t:rnd(.7,1.5),c:Math.random()<.25?pale(d.c,.55):d.c})}spark(d.p,46,d.c,17,{s:.75,t:.7});impact(d.p[0],d.p[1],1.5,d.c)}
/* where a die is at the time u of its throw */
const NEUT=[0,0,0,1];
function tiltq(){const az=S.wide?0:-Math.PI/2,c=[Math.cos(az),Math.sin(az)];return qa(-c[1],c[0],0,.40)}
function step(dt){
  S.t+=dt;S.shake=Math.max(0,S.shake-dt*3.2*Math.max(.3,S.shake));for(let i=S.imp.length-1;i>=0;i--){S.imp[i].t+=dt;if(S.imp[i].t>1.6)S.imp.splice(i,1)}
  if(S.blow){S.blow.r+=dt*17;if(S.blow.r>RIM*3)S.blow.r=RIM*3}
  for(let i=S.shards.length-1;i>=0;i--){const s=S.shards[i];s.l+=dt;if(s.l>s.t){S.shards.splice(i,1);continue}s.v[2]-=30*dt;for(let j=0;j<3;j++)s.p[j]+=s.v[j]*dt;s.a+=s.w*dt;if(s.p[2]<.12&&s.v[2]<0&&Math.hypot(s.p[0],s.p[1])<RIM){s.p[2]=.12;s.v[2]*=-.34;s.v[0]*=.6;s.v[1]*=.6;s.w*=.5}}
  for(let i=S.dots.length-1;i>=0;i--){const s=S.dots[i];s.l+=dt;if(s.l>s.t){S.dots.splice(i,1);continue}s.v[2]+=s.g*dt;const f=1-1.6*dt;for(let j=0;j<3;j++){s.v[j]*=f;s.p[j]+=s.v[j]*dt}}
  if(S.run)S.run.f(dt*S.rate)}
function draw(g,a,b,now){
  if(!P||P.n!==W3().gen)setup(g);const w=W3().css,W=b.w,H=b.h;view();
  const com=p=>{gl.useProgram(p.p);const u=p.u;if(u.uT)gl.uniform1f(u.uT,now);if(u.uE)gl.uniform3fv(u.uE,cam.e);if(u.uX)gl.uniform3fv(u.uX,cam.x);if(u.uY)gl.uniform3fv(u.uY,cam.y);if(u.uZ)gl.uniform3fv(u.uZ,cam.z);if(u.uV)gl.uniform4f(u.uV,cam.sx,cam.sy,cam.tx,cam.ty);if(u.uCA)gl.uniform3fv(u.uCA,S.ca);if(u.uCD)gl.uniform3fv(u.uCD,S.cd);if(u.uSide)gl.uniform4f(u.uSide,0,-1,1,0);if(u.uR)gl.uniform2f(u.uR,W,H);if(u.uO)gl.uniform4f(u.uO,S.open,S.blow?S.blow.r:0,S.blow?S.blow.s:1,0);
    if(u.uDi){const x=new Float32Array(24),y=new Float32Array(18);S.dice.filter(d=>d.a>.02).slice(0,6).forEach((d,i)=>{x.set([d.p[0],d.p[1],d.p[2],d.a*d.k],i*4);y.set(d.c,i*3)});gl.uniform4fv(u.uDi,x);gl.uniform3fv(u.uDc,y)}
    if(u.uIm){const x=new Float32Array(40).fill(-1),y=new Float32Array(30);S.imp.forEach((q,i)=>{x.set([q.x,q.y,q.t,q.v],i*4);y.set(q.c,i*3)});gl.uniform4fv(u.uIm,x);gl.uniform3fv(u.uIc,y)}
    if(u.uM){gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,a.t);gl.uniform1i(u.uM,7)}if(u.uVP)gl.uniformMatrix4fv(u.uVP,false,cam.vp);return u};
  gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,W,H);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(V.q);let u=com(P.stage);gl.uniform1f(u.uB,S.blur);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  /* splinters behind and dice, far ones first */
  const D=S.dice.filter(d=>d.a>.01&&d.k>.02).map(d=>({d,z:Math.hypot(d.p[0]-cam.e[0],d.p[1]-cam.e[1],d.p[2]-cam.e[2])})).sort((x,y)=>y.z-x.z);
  if(D.length){u=com(P.die);for(const{d}of D){const q=project(d.p),r=1.72*d.k*q.k*1.10+2;gl.uniform4f(u.uBx,q.x/w.w*2-1,1-q.y/w.h*2,r/w.w*2,r/w.h*2);gl.uniform3fv(u.uC,d.p);gl.uniform3fv(u.uCol,d.c);gl.uniform3fv(u.uHot,d.h||(d.h=hot(d.c)));gl.uniformMatrix3fv(u.uRo,false,mat3(d.q));gl.uniformMatrix3fv(u.uNu,false,d.nu);gl.uniform4f(u.uK,d.k,d.a,d.f||0,d.g===undefined?1:d.g);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}}
  if(S.shards.length){let n=0;for(const s of S.shards){sd.set([...s.p,s.s,...s.x,s.a,...s.c,Math.min(1,(s.t-s.l)*3)],n*12);if(++n>=MS)break}com(P.shard);gl.bindVertexArray(V.s);gl.bindBuffer(gl.ARRAY_BUFFER,SB);gl.bufferSubData(gl.ARRAY_BUFFER,0,sd.subarray(0,n*12));gl.drawArraysInstanced(gl.TRIANGLES,0,V.sn,n)}
  if(S.dots.length){let n=0;for(const s of S.dots){const l=s.l/s.t;dd.set([...s.p,s.s,...s.c,(1-l*l)*Math.min(1,s.l*20)],n*8);if(++n>=MD)break}u=com(P.dot);gl.uniform1f(u.uS,cam.px*W/w.w);gl.bindVertexArray(V.d);gl.bindBuffer(gl.ARRAY_BUFFER,DB);gl.bufferSubData(gl.ARRAY_BUFFER,0,dd.subarray(0,n*8));gl.drawArrays(gl.POINTS,0,n)}
  gl.bindVertexArray(null)}
/* ---------- one throw ---------- */
/* r: {a:[..],d:[..],w:[..]}  o: rate, calm, on(what, data)   ends when the pairs are compared */
const BIG=1.24,home=(i,n,s)=>S.wide?[(i-(n-1)/2)*4.15+1.3,s?2.75:-2.75,2.1]:[(i-(n-1)/2)*3.5,(s?2.5:-2.5)-1.15,2.3];
function throwDice(r,o){
  o=o||{};const on=o.on||(()=>{}),na=r.a.length,nd=r.d.length,m=Math.min(na,nd),n=Math.max(na,nd),old=S.dice.filter(d=>d.a>0),sim=fall(na,nd),T0=sim.T,TR=.44,TP=o.bonus?.62:.16,TC=.56;S.blow=null;S.rate=o.rate||1;
  /* the highest value goes to the first place: any die may carry it, the nearest one takes it */
  const D=[],tq=tiltq();[[0,na,r.a,S.da],[na,nd,r.d,S.dd]].forEach(([b,c,vals,col],s)=>{const ord=Array.from({length:c},(_,i)=>b+i).sort((x,y)=>sim.end[x].p[0]-sim.end[y].p[0]);ord.forEach((k,j)=>{const e=sim.end[k],v=vals[j],ax=qr(e.q,AX[(Math.floor(sim.up[k]/2)*2+2)%6]),ya=Math.atan2(ax[1],ax[0]),sn=Math.round(ya/(Math.PI/2))*Math.PI/2;D[k]={k:1,a:1,p:e.p.slice(),q:e.q,c:col,s,j,v,nu:mat3(numbering(sim.up[k],v)),e,to:{p:home(j,n,s),q:qm(tq,qm(qa(0,0,1,sn-ya),e.q))},g:1,ph:rnd(0,6),dead:false}})});
  let t=0,hi=0,cp=0,ph=0,done=null;const tC=T0+TR+TP,end=tC+m*TC+.16;
  const say={rise:false,bonus:false};
  return new Promise(ok=>{S.run={f(dt){t+=dt;
      if(old.length){const f=1-t/.16;old.forEach(d=>{d.a=cl(f);d.k=cl(f)});if(f<=0)old.length=0}
      S.dice=old.concat(D);
      while(hi<sim.hits.length&&sim.hits[hi].t<=t){const h=sim.hits[hi++],d=D[h.i];impact(h.x,h.y,h.v*1.25,d.c);if(h.v>.18)spark([h.x,h.y,.15],Math.ceil(h.v*14),d.c,9*h.v+2,{up:.25,s:.42,t:.45});if(h.v>.5)S.shake=Math.max(S.shake,h.v*.35);on('hit',h)}
      for(let k=0;k<D.length;k++){const d=D[k];if(d.dead)continue;
        if(t<T0){const x=t*60,i=Math.min(sim.F.length-1,Math.floor(x)),j=Math.min(sim.F.length-1,i+1),f=x-i,a=sim.F[i],b=sim.F[j],q=k*7,near=cl((t-(T0-.14))/.14);if(t<T0*.75){d.tr=(d.tr||0)+dt*70;const o=d.p;while(d.tr>1){d.tr--;const z=f*Math.random();spark([lerp(o[0],b[q],z)+rnd(-.8,.8),lerp(o[1],b[q+1],z)+rnd(-.8,.8),lerp(o[2],b[q+2],z)+rnd(-.8,.8)],1,d.c,1.6,{s:.42,g:-5,t:.75})}}d.p=[0,1,2].map(z=>lerp(a[q+z],b[q+z],f));d.q=slerp([...a.subarray(q+3,q+7)],[...b.subarray(q+3,q+7)],f);if(near>0){d.p=d.p.map((v,z)=>lerp(v,d.e.p[z],near));d.q=slerp(d.q,d.e.q,near)}}
        else{const u=io((t-T0-.03*d.j)/TR),bob=Math.sin(S.t*2.1+d.ph)*.07*u;d.p=d.e.p.map((v,z)=>lerp(v,d.to.p[z],u));d.p[2]+=Math.sin(u*Math.PI)*1.5+bob;d.q=slerp(d.e.q,d.to.q,u);d.g=1+u*.5;d.k=lerp(1,BIG,u);
          if(d.j>=m){const z=io((t-T0-TR)/.3);d.k=BIG-.40*z;d.p[2]-=1.2*z;d.a=1-.5*z;d.g=1.5-1.2*z}
          if(d.push){const z=cl((t-d.push.t)/.42),e=d.push.kind==='win'?(z<.32?Math.pow(z/.32,2.2):1-io((z-.32)/.68)):Math.sin(z*Math.PI)*.22;d.p[1]+=(d.s?-1:1)*e*(d.push.kind==='win'?2.9:-1);d.p[2]+=e*.5;d.f=Math.max(0,.42-Math.abs(z-.32)*4)}else d.f=Math.max(0,(d.f||0)-dt*4)}}
      if(!say.rise&&t>=T0){say.rise=true;on('rise')}
      if(!say.bonus&&t>=T0+TR){say.bonus=true;on('ready');if(o.bonus){D.filter(d=>d.j===0&&(d.s?r.bd:r.ba)).forEach(d=>{spark(d.p,26,[1,.86,.45],8,{s:.6,g:4,t:.8});d.f=.45});on('bonus')}}
      if(cp<m&&t>=tC+cp*TC){const w=r.w[cp],a=D.find(d=>!d.s&&d.j===cp),b=D.find(d=>d.s&&d.j===cp),x=w?a:b,y=w?b:a;x.push={t,kind:'win'};a.cmp=b.cmp=1;const safe=o.safe&&o.safe[cp];on('pair',{i:cp,w});const c=cp++;S.run.hits=(S.run.hits||[]).concat({t:t+.13,x,y,c,w,safe})}
      const H=S.run.hits;while(H&&H.length&&H[0].t<=t){const{x,y,c,w,safe}=H.shift(),dir=[0,y.s?1:-1];S.shake=Math.max(S.shake,.85);if(safe){y.push={t,kind:'save'};y.f=1;spark(y.p,40,[.85,.94,1],14,{s:.7});impact(y.p[0],y.p[1],1.2,[.8,.92,1])}else{y.dead=true;y.a=0;shatter(y,dir)}const z=project(y.p);W3().warp(z.x,z.y,{s:true,r:.20,a:.020,ms:420});on('clash',{i:c,w,safe,x:z.x,y:z.y})}
      if(t>=end&&!done){done=true;ok()}}}})}
/* reduced motion: the dice simply stand there */
function place(r){const tq=tiltq(),n=Math.max(r.a.length,r.d.length);S.dice=[];S.run=null;[[r.a,S.da],[r.d,S.dd]].forEach(([v,c],s)=>v.forEach((x,j)=>S.dice.push({k:BIG,a:j>=Math.min(r.a.length,r.d.length)||(s?r.w[j]:!r.w[j])?.35:1,p:home(j,n,s),q:tq,c,s,j,v:x,nu:mat3(numbering(4,x)),g:1.4})))}
window.LHKDice={S,warm(){const g=W3().gl();if(g&&(!ord||ord.n!==W3().gen))try{order(g)}catch(e){console.error(e)}},project,throw:throwDice,place,step,draw,view,impact,spark,fall,
  /* o: ca, cd (colours), box (free part of the screen), wide */
  open(o){S.on=true;S.da=o.ca;S.dd=o.cd;S.ca=deep(o.ca);S.cd=deep(o.cd);S.box=o.box;S.wide=!!o.wide;S.dice=[];S.shards=[];S.dots=[];S.imp=[];S.open=0;S.blur=0;S.blow=null;S.run=null;S.shake=0;S.still=false;W3().stage={draw(g,a,b,now){draw(g,a,b,now)},still:()=>S.still,step};},
  close(){S.on=false;S.run=null;S.dice=[];W3().stage=null},
  blow(side){S.blow={r:.01,s:side};S.shake=1}};
})();
