/* Lionhearts Kingdoms – the living map (WebGL 2, no library).
   The painted map becomes a relief with light, water, lava and weather. The game only says what is where. */
(function(){
'use strict';
const W=1536,H=1024,HZ=80,STEP=6;let FOV=.5;
const PAL=[[.98,.76,.24],[.93,.27,.22],[.24,.55,1],[.70,.40,1],[.62,.66,.78]]; // you, rivals, free
const lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=t=>1-Math.pow(1-cl(t),3),io=t=>{t=cl(t);return t*t*(3-2*t)};
const hexc=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
let gl=null,cv=null,D=null,css={w:1,h:1},dpr=1,scale=1,t0=performance.now(),now=0,dt=.016,run=false,lost=false,idle=0,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let held=false,drift=0,shields={},sea=1,seaTo=1;const T0=20; // the moment at which the pictures of the first view were taken (start-*.webp)
let ids=null,standA=null,hgt=null,glow=null,bdist=null,coast=null,kdist=null; // read from the pictures
const P={},T={},VAO={},img={};
const S={owner:[],n:[],tired:[],crown:[],lift:[],liftTo:[],dim:[],dimTo:[],hl:[],hlc:[],hlTo:[],ice:[],iceTo:[],burn:[],flash:[],flc:[],wave:[],light:[],lightTo:[],quiet:[],quietTo:[],quiet0:[]};
/* ---------- shaders ---------- */
const NOISE=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .5*ns(p)+.25*ns(p*2.03+7.1)+.125*ns(p*4.1+3.7)+.0625*ns(p*8.2);}
vec2 vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=vec2(h21(i+g),h21(i+g+17.3));vec2 r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(vec2(a,b));}
vec3 deep(vec2 m,float t){vec3 c=vec3(.020,.034,.088)+vec3(.018,.042,.092)*fbm(m*.0018+t*.004);float g=ns(m*.071+vec2(t*.3,-t*.2))*ns(m*.063-vec2(t*.22,t*.1));c+=vec3(.12,.2,.34)*smoothstep(.45,.95,g)*.35;float d=length((m-vec2(768.,512.))/vec2(1500.,1150.));return c*(1.-.8*smoothstep(.5,1.35,d));}`;
const HEAD='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp usampler2D;\n';
const V_LAND=HEAD+`in vec2 aP;uniform mat4 uVP;uniform sampler2D uAux;uniform float uUp;out vec3 vM;
void main(){float h=textureLod(uAux,aP/vec2(${W}.,${H}.),0.).r*${HZ}.;vM=vec3(aP,h);gl_Position=uVP*vec4(aP.x-${W/2}.,${H/2}.-aP.y,h+uUp,1.);}`;
const F_LAND=HEAD+`in vec3 vM;out vec4 o;
uniform sampler2D uMap,uAux,uFront;uniform usampler2D uId;uniform float uT,uFx;uniform int uOnly;uniform vec3 uEye;
uniform vec4 uCol[43];   // owner colour, light (0 twilight .. 1 awake)
uniform vec4 uSt[43];    // dim, highlight, lifted + 2 if somebody owns the land, ice
uniform vec4 uHl[43];    // highlight colour, burn
uniform vec4 uFl[43];    // flash colour, amount
uniform vec4 uWv[3];uniform vec4 uWc[3]; // conquest: land, x, y, radius / old colour, old light
uniform vec4 uLp[4];uniform vec3 uLc[4];uniform float uSea;uniform vec2 uSh,uBw; // the sea lies calm and darker during a match, sharpness, fine grain when close / width of the border of a realm, size of a pixel, both in units of the map
${NOISE}
void main(){
  vec2 uv=vM.xy/vec2(${W}.,${H}.);ivec2 px=ivec2(vM.xy);px=clamp(px,ivec2(0),ivec2(${W-1},${H-1}));uint u=texelFetch(uId,px,0).r;int i=u>41u?42:int(u);
  if(uOnly>=0&&i!=uOnly)discard;
  vec4 ax=texture(uAux,uv);float bd=ax.g*32.,cd=ax.a*96.;vec4 fr=texture(uFront,uv);
  vec2 e=vec2(2.2/${W}.,2.2/${H}.);float hx=texture(uAux,uv+vec2(e.x,0)).r-texture(uAux,uv-vec2(e.x,0)).r,hy=texture(uAux,uv+vec2(0,e.y)).r-texture(uAux,uv-vec2(0,e.y)).r;
  vec3 n=normalize(vec3(-hx*${HZ}./4.4,hy*${HZ}./4.4,1.));
  vec3 c;float a=1.;
  if(i==42){ // sea
    float w=smoothstep(1.,10.,cd);vec2 q=vM.xy*.011;float n1=ns(q*3.+vec2(uT*.22,-uT*.1)),n2=ns(q*3.4+vec2(-uT*.16,uT*.2)+9.);
    vec2 d=(vec2(n1,n2)-.5)*w*(1.-smoothstep(.02,.12,ax.r));c=texture(uMap,uv+d*vec2(.0046,.0062)).rgb;
    float ring=sin(cd*.62-uT*1.15+n1*4.);c+=vec3(.42,.72,.78)*smoothstep(.72,1.,ring)*exp(-cd*.075)*smoothstep(.5,4.,cd)*.34;
    float g=ns(q*17.+vec2(uT*.55,-uT*.3))*ns(q*13.-vec2(uT*.4,uT*.2));c+=vec3(.45,.68,1.)*smoothstep(.5,.95,g)*.22*w;
    c*=vec3(.82,.9,1.02)*(.86+.3*n.y*.0+.14*n.z);float sl=dot(c,vec3(.3,.59,.11));c=mix(mix(vec3(sl),c,.80)*mix(vec3(.72,.76,.86),vec3(.46,.52,.62),smoothstep(.16,.62,sl)),c,uSea);
  }else{
    vec4 co=uCol[i],st=uSt[i];c=texture(uMap,uv).rgb;c=max(vec3(0.),c+(c-textureLod(uMap,uv,2.6).rgb)*uSh.x);if(uSh.y>.01)c*=1.+(ns(vM.xy*.95+3.)*.5+ns(vM.xy*2.3)*.5-.5)*.30*uSh.y;float L=dot(c,vec3(.3,.59,.11));
    vec3 ow=co.rgb;float lit=co.a;
    for(int k=0;k<3;k++)if(int(uWv[k].x)==i){float r=distance(vM.xy,uWv[k].yz)+(ns(vM.xy*.06)-.5)*26.,f=smoothstep(uWv[k].w,uWv[k].w-26.,r);ow=mix(uWc[k].rgb,ow,f);lit=mix(uWc[k].a,lit,f);c+=(ow*.9+.25)*exp(-abs(r-uWv[k].w)*.09)*1.25;}
    float sh=dot(n,normalize(vec3(-.5,.45,.74)));c*=.62+.52*sh;
    float pulse=.5+.5*sin(uT*1.7+ns(vM.xy*.02)*9.+vM.x*.01),flow=ns(vM.xy*.05+vec2(uT*.35,-uT*.25));c+=c*ax.b*(.35+1.1*pulse*flow)*mix(.7,1.25,lit);
    c*=1.-.2*smoothstep(.45,.8,ns(vM.xy*.0032+vec2(uT*.014,uT*.004)));
    float owd=step(1.5,st.z),fd=mix(fr.r,fr.g,uFx)*48.,li=smoothstep(0.,.02,lit),own=li*owd,aw=li-own;st.z-=2.*owd;
    vec3 tw=mix(vec3(L),c,.42)*vec3(.47,.53,.73)+vec3(.011,.016,.043);c=mix(tw,c*1.08,lit);c=mix(c,c*.62+ow*(.16+.62*L),.26*aw);
    c=mix(c,c*.56+ow*(.12+.72*L),.40*own);                      // the whole realm takes the colour of its pack
    /* ice, fire */
    if(st.w>0.){vec2 wq=vM.xy+(vec2(ns(vM.xy*.05),ns(vM.xy*.05+9.))-.5)*16.;vec2 v1=vor(wq*.030),v2=vor(wq*.085+4.);float ck=smoothstep(.09,.0,v1.y-v1.x)+.45*smoothstep(.10,.0,v2.y-v2.x);vec3 ic=mix(vec3(.30,.55,.86),vec3(.86,.96,1.),.25+.75*L)*(.72+.35*L)+ck*vec3(.42,.5,.55)*(.6+.4*v1.x)+smoothstep(.94,1.,h21(floor(vM.xy*.6)+floor(uT*1.3)))*.55;c=mix(c,ic,st.w*.86);}
    /* its border: a broad band with a light core and a dark edge. Between two lands of a realm a thin line, around a kingdom a light one */
    float bw=uBw.x,kb=1.-smoothstep(4.,8.,fr.b*48.),lw=max(1.25,uBw.y*.62),cw=max(1.1,bw*.20),band=(1.-smoothstep(bw-uBw.y*.6-.4,bw+uBw.y*.6+.4,fd+1.5))*own;
    c=mix(c,ow*(.34+.74*L),exp(-max(0.,fd-bw)/(bw*2.1))*.52*own);
    vec3 seam=mix(mix(c*.35,vec3(.80,.80,.86),.16*aw),mix(mix(vec3(.66,.74,.92),mix(ow,vec3(1.),.42),own),vec3(.93,.76,.42),aw),kb*.72);
    c=mix(c,seam,smoothstep(lw+.5,lw-.5,bd)*mix(.62,.92,kb)*(1.-band));
    vec3 bc=mix(ow*.92,mix(ow,vec3(1.),.62),(1.-smoothstep(bw*.10,bw*.30,abs(fd+1.5-bw*.60)))*.85);c=mix(c,mix(bc,vec3(.022,.016,.036),smoothstep(cw+.7,cw-.5,bd)*.92),band*.96);
    if(uHl[i].a>0.){vec2 wq=vM.xy+(vec2(ns(vM.xy*.045),ns(vM.xy*.045+5.))-.5)*22.;vec2 v1=vor(wq*.036);float k=smoothstep(.12,.0,v1.y-v1.x)*(.55+.45*sin(uT*2.+v1.x*9.));c=mix(c,c*.22+vec3(1.,.34,.06)*k*1.5+vec3(.5,.1,.0)*smoothstep(.4,.0,v1.y-v1.x)*.5,uHl[i].a);}
    c*=mix(1.,.30,st.x);c=mix(c,vec3(dot(c,vec3(.33))),st.x*.35);
    c=mix(c,uHl[i].rgb*(.18+1.05*L),st.y*.34);c+=uHl[i].rgb*st.y*exp(-bd*.17)*(.62+.33*sin(uT*4.2));
    c+=uFl[i].rgb*uFl[i].a*(.35+.75*L);
    if(uOnly>=0){a=smoothstep(0.,1.5,bd);c*=1.06;c+=mix(ow,vec3(1.),.45)*smoothstep(3.2,1.,bd)*.55;}
    else if(st.z>0.){float k=smoothstep(0.,.35,st.z);vec3 ho=vec3(.018,.02,.05)+uHl[i].rgb*exp(-bd*.11)*.75;c=mix(c,ho,k);}
  }
  for(int k=0;k<4;k++){float d=distance(vM.xy,uLp[k].xy);if(uLp[k].w>0.)c+=uLc[k]*exp(-d*d/(uLp[k].w*uLp[k].w))*(.10+c*1.7)*(.5+.6*max(0.,dot(n,normalize(vec3(uLp[k].x-vM.x,vM.y-uLp[k].y,uLp[k].z-vM.z)))));}
  vec2 ed=min(vM.xy,vec2(${W}.,${H}.)-vM.xy);float f=smoothstep(4.,95.,min(ed.x,ed.y)+(ns(vM.xy*.012)-.5)*50.);
  c=mix(deep(vM.xy,uT),c,mix(f,1.,i<42?1.:0.));
  o=vec4(c*a,a);}`;
const V_OCEAN=HEAD+`in vec2 aP;uniform mat4 uVP;out vec2 vM;void main(){vM=aP;gl_Position=uVP*vec4(aP.x-${W/2}.,${H/2}.-aP.y,-1.5,1.);}`;
const F_OCEAN=HEAD+`in vec2 vM;out vec4 o;uniform float uT;${NOISE}
void main(){o=vec4(deep(vM,uT),1);}`;
const V_SKIRT=HEAD+`in vec4 aP;uniform mat4 uVP;uniform sampler2D uAux;uniform float uUp;out vec3 vS;out vec2 vM; // x, y, top 1 / foot 0, way along the edge
void main(){float h=textureLod(uAux,aP.xy/vec2(${W}.,${H}.),0.).r*${HZ}.;float z=mix(uUp-26.-uUp*.25,h+uUp-.6,aP.z);vS=vec3(aP.w,aP.z,z);vM=aP.xy;gl_Position=uVP*vec4(aP.x-${W/2}.,${H/2}.-aP.y,z,1.);}`;
const F_SKIRT=HEAD+`in vec3 vS;in vec2 vM;out vec4 o;uniform vec4 uC;uniform float uT;${NOISE}
void main(){float r=ns(vec2(vS.x*.16,vS.z*.07))*.6+ns(vec2(vS.x*.5,vS.z*.3))*.4;vec3 c=mix(vec3(.10,.075,.07),vec3(.34,.27,.22),r)*(.35+.75*vS.y);c+=uC.rgb*(pow(vS.y,7.)*.8+pow(1.-vS.y,2.)*.55*uC.a);float a=smoothstep(0.,.22,vS.y);o=vec4(c*a,a);}`;
/* castles and the ship: every wall and every tower stands on its own line on the ground, whatever the camera does */
const V_STAND=HEAD+`in vec4 aG;in vec3 aT;uniform mat4 uVP;uniform vec4 uB;uniform vec2 uR;out vec2 vT,vM; // aG: ground x, y, sideways, height  aT: height of the ground, picture  uB: lifted by, stretch of the height, swaying
void main(){float h=aG.w*uB.y;vec2 g=vec2(aG.x-${W/2}.,${H/2}.-aG.y)+uR*(aG.z+h*uB.z);vT=aT.yz;vM=vec2(aG.x+aG.z,aG.y-aG.w*.6);gl_Position=uVP*vec4(g,aT.x+uB.x+h,1.);}`;
const F_STAND=HEAD+`in vec2 vT,vM;out vec4 o;uniform sampler2D uPic;uniform int uI;uniform float uT;uniform vec4 uC,uS,uH,uF;uniform vec4 uWv[3],uWc[3],uLp[4];uniform vec3 uLc[4];
void main(){vec4 q=texture(uPic,vT);if(q.a<.05)discard;vec3 c=q.rgb/q.a;if(uI==17)c=pow(c,vec3(1.34,1.27,1.12))*vec3(.84,.87,.95);float L=dot(c,vec3(.3,.59,.11));
  if(uI>=0){vec3 ow=uC.rgb;float lit=uC.a,ed=0.;for(int k=0;k<3;k++)if(int(uWv[k].x)==uI){float r=distance(vM,uWv[k].yz),f=smoothstep(uWv[k].w,uWv[k].w-26.,r);ow=mix(uWc[k].rgb,ow,f);lit=mix(uWc[k].a,lit,f);ed+=exp(-abs(r-uWv[k].w)*.09);}
    vec3 tw=mix(vec3(L),c,.5)*vec3(.50,.58,.82)+vec3(.012,.018,.05);c=mix(tw,c*1.02,lit);c=mix(c,c*.66+ow*(.14+.60*L),.16*smoothstep(0.,.02,lit));c+=(ow*.9+.25)*ed*.8;
    c=mix(c,mix(vec3(.20,.42,.78),vec3(.66,.84,.98),L)*(.62+.40*L),uS.w*.80);c=mix(c,c*.40+vec3(1.,.36,.08)*(.25+.35*L)*(.8+.2*sin(uT*5.+vM.y*.2)),uH.a);
    c*=mix(1.,.30,uS.x);c=mix(c,vec3(dot(c,vec3(.33))),uS.x*.35);c=mix(c,uH.rgb*(.18+1.05*L),uS.y*.30);c+=uF.rgb*uF.a*(.30+.62*L);
  }else c*=vec3(.86,.93,1.02);
  for(int k=0;k<4;k++){float d=distance(vM,uLp[k].xy);if(uLp[k].w>0.)c+=uLc[k]*exp(-d*d/(uLp[k].w*uLp[k].w))*(.06+c*.8)*.60;}
  o=vec4(c*q.a,q.a);}`;
/* left and right edge of the ten crystals in 32 heights */
let cryE=null;function edges(a){const o=new Uint8Array(640);for(let k=0;k<10;k++)for(let i=0;i<32;i++){const y=Math.floor(k/5)*256+i*8+4,x0=k%5*176;let l=-1,r=-1;for(let x=0;x<176;x++)if(a[(y*880+x0+x)*4+3]>110){if(l<0)l=x;r=x+1}if(l<0)l=r=88;o[(k*32+i)*2]=l/176*255;o[(k*32+i)*2+1]=r/176*255}return o}
/* objects: land, place on the map, front of the picture. parts, from the back to the front: object, kind (0 wall, 1 round, 2 flat), place in the sheet, left edge, width, height, line on the ground. 3 points of the picture are 1 unit of the map */
const STAND={size:[1024,832],obj:[[17,228.33,391.0,612.0],[37,1247.67,436.33,264.0],[-1,884.33,666.0,192.0]],parts:[[0,2,0,0,555,310,-14,771,431,203],[1,2,0,651,120,72,-26,240,144,150],[2,2,795,637,102,73,-26,254,182,40],[0,0,194,718,651,57,72,651,57,72,350,78,347,147,313,178,288,212,269,246,253,284,241,328,230,384,223,514,219,552,222,578,229,592,237,622,243,656,263,700,298,720,322,723,322],[0,1,850,715,27,52,105,27,52,117,351],[0,1,962,498,44,81,39,44,81,61,356],[0,1,506,315,30,102,713,30,102,731,358],[0,1,962,588,34,78,633,34,78,649,264],[0,1,882,715,32,48,637,32,48,652,300],[0,1,836,419,39,102,186,39,102,207,308],[0,1,952,213,55,163,573,55,163,604,322],[0,1,952,385,50,104,282,50,104,314,272],[0,1,560,311,48,134,446,48,134,469,262],[0,1,637,225,63,159,325,63,159,355,296],[0,1,748,637,42,72,209,42,72,230,318],[0,1,926,0,46,204,242,46,204,265,308],[0,1,560,0,72,302,381,72,302,417,302],[0,0,242,315,75,118,445,75,118,445,318,447,318,517,298,520,298],[0,1,977,0,36,172,511,36,172,528,276],[0,1,950,675,55,56,541,55,56,566,284],[0,1,125,723,47,41,505,47,41,528,301],[0,0,494,454,112,90,259,112,90,259,322,261,322,346,360,369,346,371,346],[0,0,637,0,103,216,364,103,216,364,370,366,370,396,372,464,332,467,332],[0,0,322,315,179,117,173,179,117,173,364,175,364,262,414,323,450,352,450],[0,0,613,419,218,114,399,218,114,399,380,401,380,454,417,514,387,592,350,615,338,617,338],[0,1,193,315,44,134,138,44,134,160,356],[0,0,242,442,247,99,406,247,99,406,518,408,518,500,480,565,450,612,416,625,403,647,374,651,366,653,366],[0,0,748,542,209,86,116,209,86,116,386,118,386,140,396,172,414,198,434,228,455,262,478,322,510,325,510],[0,0,902,637,43,69,22,43,69,22,454.9,62,354,65,354],[0,1,125,651,64,63,71,64,63,103,441],[0,1,880,419,53,89,653,53,89,680,389],[0,1,0,728,31,30,638,31,30,656,420],[0,0,745,0,110,215,311,110,215,311,514,313,514,365,547,418,514,421,514],[0,0,0,553,743,89,0,743,89,0,473,24,473,100,534,109,541,118,541,208,600,222,603,238,603,298,608,308,614,318,610,374,609,388,618,402,608,548,526,559,536,570,524,714,430,728,432,743,425],[1,1,860,0,61,214,62,61,214,91,214],[1,0,0,315,188,158,0,188,158,0,227,3,227,30,235,45,243,82,258,92,264,100,264,112,252,145,235,180,229,188,229],[2,0,745,224,202,186,0,202,186,0,91,8,104,20,120,30,148,40,160,60,167,80,173,110,184,135,190,165,193,178,187,188,172,200,140,202,140]]},DEPTH=1.25,sx=(o,u)=>STAND.obj[o][1]+u/3,sy=(o,v)=>STAND.obj[o][2]+(STAND.obj[o][3]-(STAND.obj[o][3]-v)*DEPTH)/3,tall=()=>1/Math.sin(cl(cam.tilt,.44,.80));let standN=[];
/* tokens: banners and kings, sized for the screen, standing on a point of the map */
/* a sign over a land: aA x, y, z, size  aB picture (0 to 3 pennant, 4 to 7 with a crown, 8 free land, 9 and more a king), number, state (1 rests, 2 frozen, 4 may move), phase  aC visible, quiet */
const V_FLAG=HEAD+`in vec2 aQ;in vec4 aA;in vec4 aB;in vec2 aC;uniform mat4 uVP;uniform vec2 uPx;uniform float uT,uK;out vec2 vQ;out float vL;flat out vec4 vB;flat out vec2 vC;
void main(){vec4 p=uVP*vec4(aA.x-${W/2}.,${H/2}.-aA.y,aA.z,1.);float s=aA.w*uK;vec2 q;vQ=aQ;vB=aB;vC=aC;vL=1.;
  if(aB.x>8.5)q=vec2((aQ.x-.5)*41.,aQ.y*51.25-18.);
  else if(aB.x>7.5)q=vec2((aQ.x-.5)*34.,(aQ.y-.5)*34.+8.);
  else{float w=mod(floor(aB.z*.25+.01),2.)*(1.-aQ.y);q=vec2((aQ.x-.5)*38.+sin(uT*2.4+aB.w+aQ.y*3.)*w*1.5,aQ.y*44.-12.);vL=1.+cos(uT*2.4+aB.w+aQ.y*3.+aQ.x*3.)*.10*w;}
  gl_Position=vec4(p.xy+q*s*uPx*p.w,p.zw);}`;
const F_FLAG=HEAD+`in vec2 vQ;in float vL;flat in vec4 vB;flat in vec2 vC;out vec4 o;uniform sampler2D uAt,uKi;uniform float uT;
vec4 num(vec2 q){if(q.x<.05||q.x>.95||q.y<.05||q.y>.95)return vec4(0.);return texture(uAt,vec2((mod(vB.y,12.)+q.x)/12.,(300.+(floor(vB.y/12.)+1.-q.y)*60.)/1024.));}
void main(){if(vC.x<.01)discard;vec4 c,n;float a=vC.x;
  if(vB.x>8.5){float i=vB.x-9.,py=(1.-vQ.y)*320.;bool ba=vB.y>142.5;if(ba&&py>255.)discard;c=texture(uKi,vec2((mod(i,5.)+vQ.x)*256.,ba?640.+floor(i/5.)*256.+py:floor(i/5.)*320.+py)/vec2(1280.,1152.));n=num((vQ-vec2(.5,.152))/vec2(.80,.45)+.5);c=n+c*(1.-n.a);}
  else if(vB.x>7.5){float z=mix(1.,.74,vC.y);c=texture(uAt,(vec2(520.+vQ.x*112.,158.+(1.-vQ.y)*112.))/1024.)*(1.-vC.y);n=num((vQ-.5)/(vec2(1.10,.774)*z)+.5)*mix(1.,.62,vC.y);c=n+c*(1.-n.a);}
  else{float st=vB.z,ti=mod(st,2.),fz=mod(floor(st*.5+.01),2.);vec2 u=vec2((vB.x+vQ.x)*128.,(1.-vQ.y)*148.)/1024.;c=texture(uAt,u);c.rgb*=vL;float l=dot(c.rgb,vec3(.33));
    c.rgb=mix(c.rgb,vec3(l)*vec3(.86,.82,.80),ti*.22)*(1.-.30*ti);
    if(fz>.5){c.rgb=mix(c.rgb,mix(vec3(.16,.40,.82)*c.a,vec3(.80,.93,1.)*c.a,clamp(l*1.2,0.,1.)),.40);vec4 f=texture(uAt,vec2(648.+vQ.x*128.,152.+(1.-vQ.y)*148.)/1024.);c=f+c*(1.-f.a);}
    n=num((vQ-vec2(.5,.462))/vec2(.952,.578)+.5);n.rgb*=1.-.14*ti;c=n+c*(1.-n.a);}
  o=c*a;}`;
/* heart shards on the thrones */
/* a crystal over its throne, from the picture of the story: it lies around a body that swings. aA: x, y, z, place beside the point in pixels (1000 x (right + 100) + up)  aB: colour, 2 x number in the sheet + light */
const CELL={golden:0,molten:1,lagoon:2,aurora:3,wonder:4,diamond:5,dark:6,blocked:7,polar:8,iceland:9};
const V_GEM=HEAD+`in vec2 aQ;in vec4 aA;in vec4 aB;uniform mat4 uVP;uniform vec2 uPx;uniform float uT,uK;out vec2 vQ;flat out vec3 vR;void main(){vec4 c=uVP*vec4(aA.x-${W/2}.,${H/2}.-aA.y,aA.z,1.);float k=floor(aB.w*.5+.001);vR=vec3(k,aB.w-2.*k,.75*sin(uT*.8+aA.x*.7));vQ=aQ;float h=floor(aA.w*.001);vec2 q=((aQ*2.-1.)*vec2(15.5,-22.5)+vec2(h-100.,aA.w-h*1000.+sin(uT*1.6+aA.x)*1.6))*uK;gl_Position=vec4(c.xy+q*uPx*c.w,c.zw);}`;
const V_HALO=HEAD+`in vec2 aQ;in vec4 aA;in vec4 aB;uniform mat4 uVP;uniform vec2 uPx;uniform float uT,uK;out vec2 vQ;out vec4 vC;void main(){vec4 c=uVP*vec4(aA.x-${W/2}.,${H/2}.-aA.y,aA.z,1.);vQ=aQ*2.-1.;float h=floor(aA.w*.001);vC=vec4(aB.rgb,aB.w-2.*floor(aB.w*.5+.001));gl_Position=vec4(c.xy+(vQ*(27.+3.*sin(uT*2.+aA.x))+vec2(h-100.,aA.w-h*1000.+2.))*uK*uPx*c.w,c.zw);}`;
const F_HALO=HEAD+`in vec2 vQ;in vec4 vC;out vec4 o;void main(){float r=length(vQ),q=length(vQ*vec2(1.35,1.)),e=smoothstep(1.,.7,r);o=vec4(vC.rgb*exp(-r*r*3.6)*(.30+.50*vC.a)*e,exp(-q*q*4.2)*.74*e);}`;
const F_GEM=HEAD+`in vec2 vQ;flat in vec3 vR;out vec4 o;uniform sampler2D uCr,uEd;uniform float uT;
void main(){vec2 e=texture(uEd,vec2(vQ.y,(vR.x+.5)/10.)).rg;float m=(e.x+e.y)*.5,h=max(.004,(e.y-e.x)*.5),s=clamp((vQ.x-m)/h,-1.,1.);vec2 g=vec2(.2,.5),cl=vec2(mod(vR.x,5.),floor(vR.x/5.+.001)),u0=(cl+vQ)*g,u1=(cl+vec2(m+h*sin(asin(s)+vR.z)*.97,vQ.y))*g,dx=dFdx(u0)*.8,dy=dFdy(u0)*.8;
  float a=textureGrad(uCr,u0,dx,dy).a;if(a<.02)discard;vec4 t=textureGrad(uCr,u1,dx,dy);vec3 c=t.a>.3?t.rgb/t.a:vec3(1.);c=mix(c,vec3(1.),smoothstep(.78,1.,abs(s))*.45);c+=c*.10+vec3(1.)*exp(-pow((vQ.y-.45+s*.3-sin(uT*.9+vR.x)*1.6)*6.,2.))*.30;c*=mix(.82,1.,vR.y);o=vec4(c*a,a);}`;
/* points: ambient life (computed from a seed) and effects (sent every frame) */
const V_AMB=HEAD+`in vec4 aS;in vec3 aK;uniform mat4 uVP;uniform float uT,uDpr;out vec4 vC;flat out int vK; // seed / x, y, kind
void main(){int k=int(aK.z);float l=fract(uT*(.05+.09*aS.x)+aS.y),A=6.2832*aS.z;vec3 p=vec3(aK.xy,0);float sz=2.,al=sin(l*3.1416);vec3 c=vec3(1);
  if(k==0){p+=vec3(cos(A)*22.*aS.w+sin(uT*.8+A)*9.*l,sin(A)*12.*aS.w-l*16.,46.+l*95.);c=mix(vec3(1.,.72,.25),vec3(1.,.22,.05),l);sz=2.6*(1.-l*.6);}        // embers
  else if(k==1){p+=vec3((aS.x-.5)*290.+sin(uT*.5+A)*14.,(aS.w-.5)*170.,95.*(1.-l));c=vec3(.88,.95,1.);sz=1.9;al*=.8;}                                       // snow
  else if(k==2){p+=vec3((aS.x-.5)*330.+sin(uT*.31+A)*26.,(aS.w-.5)*170.+cos(uT*.27+A*2.)*18.,26.+12.*sin(uT*.5+A));c=mix(vec3(.55,1.,.45),vec3(.3,.95,.9),aS.z);sz=2.3;al=.25+.75*pow(.5+.5*sin(uT*1.6+A*3.),3.);} // fireflies
  else if(k==3){p+=vec3((aS.x-.5)*260.+l*40.,(aS.w-.5)*190.+sin(uT*.6+A)*12.,58.*(1.-l)+4.);c=mix(vec3(1.,.55,.78),vec3(1.,.8,.9),aS.z);sz=2.7;}             // petals
  else if(k==4){p+=vec3((aS.x-.5)*230.,(aS.w-.5)*170.,34.+30.*aS.z);c=mix(vec3(.85,.45,1.),vec3(1.),aS.z*.6);sz=2.8;al=pow(max(0.,sin(uT*(.9+aS.x)+A)),14.);} // sparkle
  else if(k==5){p+=vec3((aS.x-.5)*300.,(aS.w-.5)*150.,20.+l*46.);c=mix(vec3(.5,.42,1.),vec3(.8,.75,1.),aS.z);sz=2.;al*=.8;}                                    // star dust
  else{float a2=uT*(.5+aS.x*.5)+A,r=(1.-l)*30.*aS.w;p+=vec3(r*cos(a2),r*sin(a2),40.*l+8.);c=vec3(1.,.85,.5);sz=2.;}
  vC=vec4(c,al);vK=k;vec4 q=uVP*vec4(p.x-${W/2}.,${H/2}.-p.y,p.z,1.);gl_Position=q;gl_PointSize=clamp(sz*uDpr*1500./q.w,1.,26.);}`;
const F_AMB=HEAD+`in vec4 vC;flat in int vK;out vec4 o;void main(){vec2 q=gl_PointCoord-.5;float d=length(q),a;if(vK==3)a=smoothstep(.5,.35,length(q*vec2(1.,1.9)));else if(vK==4)a=smoothstep(.5,.0,d)*.6+smoothstep(.06,.0,min(abs(q.x),abs(q.y)))*smoothstep(.5,.1,d);else a=exp(-d*d*13.)*1.1-.04;a=clamp(a,0.,1.)*vC.a;o=vec4(vC.rgb*a,vK==3?a:a*.15);}`;
const V_FX=HEAD+`in vec4 aP;in vec4 aC;in vec2 aK;uniform mat4 uVP;uniform float uDpr;out vec4 vC;out vec2 vK;void main(){vC=aC;vK=aK;vec4 q=uVP*vec4(aP.x-${W/2}.,${H/2}.-aP.y,aP.z,1.);gl_Position=q;gl_PointSize=clamp(aP.w*uDpr*1500./q.w,1.,220.);}`;
const F_FX=HEAD+`in vec4 vC;in vec2 vK;out vec4 o;${NOISE}
void main(){vec2 q=gl_PointCoord-.5;float ca=cos(vK.y),sa=sin(vK.y);q=mat2(ca,sa,-sa,ca)*q;float d=length(q),a;int k=int(vK.x);
  if(k==0)a=exp(-d*d*15.)*1.15-.03;                                     // glow
  else if(k==1)a=smoothstep(.10,.0,abs(q.y))*smoothstep(.5,.05,abs(q.x)); // spark
  else if(k==2)a=smoothstep(.5,.1,d+(ns(q*5.+vK.y*3.)-.5)*.5)*.55;         // smoke
  else if(k==3)a=smoothstep(.03,.0,abs(q.x)*1.9+abs(q.y)-.44);              // splinter
  else if(k==4)a=smoothstep(.5,.36,length(q*vec2(1.,2.)));                  // petal, leaf
  else a=smoothstep(.5,.0,d)*.55+smoothstep(.05,.0,min(abs(q.x),abs(q.y)))*smoothstep(.5,.05,d); // star
  a=clamp(a,0.,1.)*vC.a;vec3 c=vC.rgb;if(k==3)c*=.6+1.1*smoothstep(-.3,.3,q.x+q.y);bool so=k==2||k==4;o=vec4(c*a,so?a:a*.12);}`;
/* flat shapes on the ground: shock waves, black hole, light */
const V_DISC=HEAD+`in vec2 aQ;uniform mat4 uVP;uniform vec4 uA;out vec2 vQ;void main(){vQ=aQ*2.-1.;gl_Position=uVP*vec4(uA.x+vQ.x*uA.w-${W/2}.,${H/2}.-uA.y-vQ.y*uA.w,uA.z,1.);}`;
const F_DISC=HEAD+`in vec2 vQ;out vec4 o;uniform vec4 uC;uniform vec3 uK;uniform float uT;${NOISE}
void main(){float r=length(vQ),a=atan(vQ.y,vQ.x);int k=int(uK.x);if(r>1.)discard;
  if(k==0){float w=uK.z,e=exp(-pow((r-uK.y)/w,2.))*step(r,1.);o=vec4(uC.rgb*e*uC.a,e*uC.a*.1);}                                            // ring
  else if(k==1){float s=ns(vec2(a*2.6+3.*log(r+.05)+uT*2.6,r*5.-uT*.7))*.65+ns(vec2(a*5.+5.*log(r+.05)+uT*4.,r*9.))*.35,di=smoothstep(1.,.45,r)*smoothstep(.20,.34,r),ho=smoothstep(.36,.22,r);vec3 c=mix(uC.rgb,vec3(1.,.86,1.),smoothstep(.55,.9,s))*di*s*2.2+vec3(1.,.8,1.)*smoothstep(.06,.0,abs(r-.3))*.8;float al=max(ho,di*.75);o=vec4(c*uC.a,al*uC.a);} // black hole
  else{float e=exp(-r*r*4.);float ray=.7+.3*ns(vec2(a*5.,uT*.8));o=vec4(uC.rgb*e*ray*uC.a,0.);}}`;
/* ribbons: arrows, beams, lightning, trails (built on the processor, already in clip space) */
const V_RIB=HEAD+`in vec4 aP;in vec4 aC;in vec3 aU;out vec4 vC;out vec3 vU;void main(){vC=aC;vU=aU;gl_Position=aP;}`;
const F_RIB=HEAD+`in vec4 vC;in vec3 vU;out vec4 o;uniform float uT;void main(){float v=abs(vU.y),a;vec3 c=vC.rgb;int k=int(vU.z);
  if(k==0){float s=fract(vU.x*.055-uT*1.5-v*.35);a=smoothstep(1.,.72,v)*(.42+.58*smoothstep(.45,.6,s)*smoothstep(1.,.85,s));c=mix(c,vec3(1),smoothstep(.45,.6,s)*.35);}
  else if(k==1){a=exp(-v*v*7.);c=mix(c,vec3(1),smoothstep(.35,.0,v));}
  else a=(1.-v*v);
  a*=vC.a;o=vec4(c*a,k==0?a*.85:a*.1);}`;
const V_DOME=HEAD+`in vec3 aP;uniform mat4 uVP;uniform vec4 uA;out vec3 vN;void main(){vN=aP;gl_Position=uVP*vec4(uA.x+aP.x*uA.w-${W/2}.,${H/2}.-uA.y+aP.y*uA.w,uA.z+aP.z*uA.w*.72,1.);}`;
const F_DOME=HEAD+`in vec3 vN;out vec4 o;uniform vec4 uC;uniform float uT;${NOISE}
float hex(vec2 p){vec2 s=vec2(1.,1.7320508);vec4 c=floor(vec4(p,p-vec2(.5,.8660254))/s.xyxy)+.5,h=vec4(p-c.xy*s,p-(c.zw+.5)*s);vec2 g=abs(dot(h.xy,h.xy)<dot(h.zw,h.zw)?h.xy:h.zw);return .5-max(dot(g,s*.5),g.x);}
void main(){vec3 n=normalize(vN);float f=1.-abs(dot(n,normalize(vec3(0,-.52,.85)))),b=ns(vec2(atan(vN.y,vN.x)*3.+uT*.35,vN.z*3.-uT*.5)),l=smoothstep(.075,.015,hex(vN.xy/(1.+vN.z)*4.2)),sw=smoothstep(.10,.0,abs(fract(vN.z*.8-uT*.16)-.5)),e=smoothstep(.20,.0,vN.z);
  vec3 c=mix(uC.rgb,uC.rgb*.4+vec3(.42,.32,.72),b*.45);c=mix(c,vec3(1.),l*.30+sw*.20);float a=(f*f*.70+l*(.05+.30*f+.28*sw)+smoothstep(.55,.85,b)*.08+e*.40+.03)*uC.a*smoothstep(-.02,.03,vN.z);a=min(a,1.);o=vec4(c*a,a*.42);}`;
const V_CURT=HEAD+`in vec3 aP;uniform mat4 uVP;uniform float uT;out vec2 vU;void main(){float x=aP.x;float w=sin(x*.021+uT*.33)*26.+sin(x*.05-uT*.21)*9.;vec3 p=vec3(1000.+x,aP.y+w,52.+aP.z*88.);vU=vec2(x,aP.z);gl_Position=uVP*vec4(p.x-${W/2}.,${H/2}.-p.y,p.z,1.);}`;
const F_CURT=HEAD+`in vec2 vU;out vec4 o;uniform float uT;${NOISE}
void main(){float r=ns(vec2(vU.x*.055+uT*.12,uT*.18))*.6+ns(vec2(vU.x*.19-uT*.2,3.))*.4,a=smoothstep(0.,.1,vU.y)*pow(1.-vU.y,1.35)*smoothstep(.22,.85,r)*smoothstep(0.,50.,vU.x)*smoothstep(290.,220.,vU.x);vec3 c=mix(vec3(.15,.98,.62),vec3(.5,.35,1.),vU.y*1.15);o=vec4(c*a*.52,0.);}`;
/* clouds drift over the sea and the edge of the world */
const V_CLOUD=HEAD+`in vec2 aP;uniform mat4 uVP;uniform float uZ;out vec2 vM;void main(){vM=aP;gl_Position=uVP*vec4(aP.x-${W/2}.,${H/2}.-aP.y,uZ,1.);}`;
const F_CLOUD=HEAD+`in vec2 vM;out vec4 o;uniform float uT,uA;uniform vec4 uL;${NOISE}
float bl(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){float n=ns(p);s+=a*(1.-abs(2.*n-1.))*(.55+.45*n);p=mat2(1.62,1.18,-1.18,1.62)*p+vec2(3.7,1.9);a*=.5;}return s;}
float den(vec2 q){return bl(q)*.75+.55*fbm(q*.55+9.);}
void main(){vec2 q=vM*.0024+vec2(uT*.0060,uT*.0022);q+=.16*vec2(fbm(q*2.2),fbm(q*2.2+7.));float d=den(q),dl=den(q+vec2(-.085,-.10));
  vec2 e=min(vM,vec2(${W}.,${H}.)-vM);float in_=smoothstep(-40.,230.,min(e.x,e.y)),out_=smoothstep(-960.,-500.,min(e.x,e.y)),a=smoothstep(.46,.80,d+(1.-in_)*.30-in_*.20)*out_;
  float li=clamp((d-dl)*2.6+.42,0.,1.),th=smoothstep(.5,1.05,d);vec3 c=mix(vec3(.050,.070,.165),vec3(.42,.49,.78),li*(.45+.55*th));c+=vec3(1.,.80,.55)*pow(li,4.)*th*.38;c+=vec3(.70,.78,1.)*uL.w*exp(-pow(distance(vM,uL.xy)/uL.z,2.)*3.)*(.45+1.3*th);
  a*=uA*mix(.86,.26,in_);o=vec4(c*a,a);}`;
/* the finished picture: light spills over, a shock bends the air, colours get their depth */
const V_FULL=HEAD+`in vec2 aQ;out vec2 vU;void main(){vU=aQ;gl_Position=vec4(aQ*2.-1.,0.,1.);}`;
const F_PRE=HEAD+`in vec2 vU;out vec4 o;uniform sampler2D uS;uniform vec2 uD;vec4 f(vec2 d){vec3 c=textureLod(uS,vU+uD*d,0.).rgb;float m=max(c.r,max(c.g,c.b)),l=min(c.r,min(c.g,c.b)),k=clamp((m-.60)/.40,0.,1.);k=k*k*(.45+.75*(m-l)/max(m,.01));return vec4(c*k,1.)/(1.+m*k);}
void main(){vec4 c=f(vec2(-1,-1))+f(vec2(1,-1))+f(vec2(-1,1))+f(vec2(1,1));o=vec4(c.rgb/c.a,1.);}`;
const F_DOWN=HEAD+`in vec2 vU;out vec4 o;uniform sampler2D uS;uniform vec2 uD;void main(){vec3 c=texture(uS,vU).rgb*4.;c+=texture(uS,vU+uD).rgb+texture(uS,vU-uD).rgb+texture(uS,vU+vec2(uD.x,-uD.y)).rgb+texture(uS,vU-vec2(uD.x,-uD.y)).rgb;o=vec4(c/8.,1.);}`;
const F_UP=HEAD+`in vec2 vU;out vec4 o;uniform sampler2D uS;uniform vec2 uD;uniform float uK;void main(){vec3 c=texture(uS,vU+vec2(-uD.x*2.,0.)).rgb+texture(uS,vU+vec2(uD.x*2.,0.)).rgb+texture(uS,vU+vec2(0.,uD.y*2.)).rgb+texture(uS,vU+vec2(0.,-uD.y*2.)).rgb;
  c+=2.*(texture(uS,vU+uD).rgb+texture(uS,vU-uD).rgb+texture(uS,vU+vec2(uD.x,-uD.y)).rgb+texture(uS,vU-vec2(uD.x,-uD.y)).rgb);o=vec4(c/12.*uK,1.);}`;
const F_POST=HEAD+`in vec2 vU;out vec4 o;uniform sampler2D uS,uB;uniform vec4 uW[2];uniform vec3 uK,uTi;uniform vec4 uMo;uniform float uT;${NOISE} // uW: x, y, radius, strength in heights / uK: light, rays, width : height
void main(){vec2 u=vU;for(int i=0;i<2;i++)if(uW[i].w>0.){vec2 d=(vU-uW[i].xy)*vec2(uK.z,1.);float r=length(d),x=(r-uW[i].z)/.055;u-=d/max(r,.001)*exp(-x*x)*uW[i].w*vec2(1./uK.z,1.);}
  vec3 c=textureLod(uS,u,0.).rgb;if(uK.x>0.)c+=texture(uB,u).rgb*uK.x;
  if(uK.y>0.){vec2 q=(vU-vec2(-.10,1.22))*vec2(uK.z,1.);float a=atan(q.x,-q.y),r=ns(vec2(a*9.+uT*.05,uT*.06))*.6+ns(vec2(a*23.-uT*.07,4.))*.4;c+=vec3(1.,.84,.58)*smoothstep(.52,.95,r)*exp(-length(q)*1.05)*(uK.z<1.?.16:.30)*uK.y*smoothstep(.30,.95,vU.y);}
  c=max(c,0.);c=mix(c,c*c*(3.-2.*c),.30*step(max(c.r,max(c.g,c.b)),1.));float l=dot(c,vec3(.25,.65,.10));c=mix(vec3(l),c,1.13);c+=mix(vec3(-.004,.001,.016),vec3(.014,.006,-.012),smoothstep(0.,.7,l));
  float m=max(c.r,max(c.g,c.b));if(m>.93)c=mix(c/m*.97,vec3(1.),1.-exp(-(m-.93)*.55));
  c*=uTi;vec2 v=(vU-.5)*vec2(min(uK.z,1.25),1.1);float e=length(v);c*=1.-.40*smoothstep(.28,.95,e);if(uMo.w>0.){float q=fract(uT*.62),be=exp(-q*9.)+.7*exp(-abs(q-.26)*14.);c+=uMo.rgb*uMo.w*smoothstep(.22,.80,e)*(.34+.66*be)*(.75+.5*ns(vU*5.+uT*.2));}o=vec4(c+(h21(gl_FragCoord.xy+fract(uT)*61.)-.5)/180.,1.);}`;
/* ---------- small helpers ---------- */
function sh(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error('shader '+gl.getShaderInfoLog(s)+src.slice(80,240));return s}
function prog(v,f){const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));return link(p)}
function link(p){gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw new Error('link '+gl.getProgramInfoLog(p));
  const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace('[0]','')]=gl.getUniformLocation(p,a.name)}return{p,u,a:k=>gl.getAttribLocation(p,k)}}
const buf=(d,t,use)=>{const b=gl.createBuffer();gl.bindBuffer(t||gl.ARRAY_BUFFER,b);gl.bufferData(t||gl.ARRAY_BUFFER,d,use||gl.STATIC_DRAW);return b};
function vao(pr,parts,ix){const v=gl.createVertexArray();gl.bindVertexArray(v);for(const[b,stride,l]of parts){gl.bindBuffer(gl.ARRAY_BUFFER,b);for(const[k,size,off,type,div]of l){const a=pr.a(k);if(a<0)continue;gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,type||gl.FLOAT,false,stride,off);if(div)gl.vertexAttribDivisor(a,div)}}if(ix)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ix);gl.bindVertexArray(null);return v}
function tex(w,h,data,fmt,o={}){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!o.pre);
  const[i,f]={rgba:[gl.RGBA8,gl.RGBA],id:[gl.R8UI,gl.RED_INTEGER]}[fmt];if(o.el)gl.texImage2D(gl.TEXTURE_2D,0,i,f,gl.UNSIGNED_BYTE,o.el);else gl.texImage2D(gl.TEXTURE_2D,0,i,w,h,0,f,gl.UNSIGNED_BYTE,data);
  if(o.mip)gl.generateMipmap(gl.TEXTURE_2D);const near=fmt==='id';gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,near?gl.NEAREST:o.mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,near?gl.NEAREST:gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
const load=s=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('picture '+s));i.src=s});
function pixels(im,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,w,h);return x.getImageData(0,0,w,h).data}
/* exact distance to the marked pixels, in pixels */
function far(m,w,h){const f=new Float32Array(w*h),n=Math.max(w,h),v=new Int32Array(n),z=new Float32Array(n+1),d=new Float32Array(n);for(let i=0;i<f.length;i++)f[i]=m[i]?0:1e9;
  const pass=(o,st,len)=>{for(let q=0;q<len;q++)d[q]=f[o+q*st];let k=0;v[0]=0;z[0]=-1e9;z[1]=1e9;for(let q=1;q<len;q++){let s;do{const r=v[k];s=(d[q]+q*q-d[r]-r*r)/(2*q-2*r)}while(s<=z[k]&&--k>=0);k++;v[k]=q;z[k]=s;z[k+1]=1e9}k=0;for(let q=0;q<len;q++){while(z[k+1]<q)k++;f[o+q*st]=(q-v[k])*(q-v[k])+d[v[k]]}};
  for(let x=0;x<w;x++)pass(x,w,h);for(let y=0;y<h;y++)pass(y*w,1,w);for(let i=0;i<f.length;i++)f[i]=Math.sqrt(f[i]);return f}
const FW=512,FH=341;let fid=null;const front={a:null,b:null,mix:1,t:0};
function frontMap(){const m=new Uint8Array(FW*FH),o=S.owner,own=i=>i>41?-9:o[i]<0?-5-i*0:o[i];for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){const i=y*FW+x,a=own(fid[i]);if(a===-9||a===-5)continue;const r=x+1<FW?own(fid[i+1]):a,l=x?own(fid[i-1]):a,u=y?own(fid[i-FW]):a,d=y+1<FH?own(fid[i+FW]):a;if(r!==a||l!==a||u!==a||d!==a)m[i]=1}
  const f=far(m,FW,FH),out=new Uint8Array(FW*FH);for(let i=0;i<f.length;i++)out[i]=Math.min(255,f[i]*3/48*255);return out}
function uploadFront(){const d=new Uint8Array(FW*FH*4);for(let i=0;i<FW*FH;i++){d[i*4]=front.a[i];d[i*4+1]=front.b[i];d[i*4+2]=kdist[i];d[i*4+3]=255}gl.bindTexture(gl.TEXTURE_2D,T.front);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,FW,FH,0,gl.RGBA,gl.UNSIGNED_BYTE,d)}
const heightAt=(x,y)=>{x=cl(x/2|0,0,767);y=cl(y/2|0,0,511);return hgt[y*768+x]/255*HZ};
const landAt=(x,y)=>{x|=0;y|=0;if(x<0||y<0||x>=W||y>=H)return-1;const i=ids[y*W+x];return i>41?-1:i};
/* ---------- camera ---------- */
const cam={x:768,y:500,s:1500,tilt:.7,yaw:0},to={x:768,y:500,s:1500};let tw=null,shake=0,inset={t:0,b:0,l:0,r:0},ins={t:0,b:0,l:0,r:0},VP=new Float32Array(16),eye=[0,0,1];
const tiltFor=s=>{const v=cl((css.h/Math.max(1,css.w)-.75)/.9);return lerp(lerp(.94,.66,v),lerp(.66,.44,v),cl((s-420)/950))};
function mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let v=0;for(let k=0;k<4;k++)v+=a[k*4+r]*b[c*4+k];o[c*4+r]=v}return o}
function matrix(){
  const vw=css.w-ins.l-ins.r,vh=css.h,asp=css.w/css.h,th=cam.tilt,span=cam.s*css.w/Math.max(80,vw),dist=span/(2*Math.tan(FOV/2)*asp),sx=shake?(Math.random()-.5)*shake*cam.s*.012:0,sy=shake?(Math.random()-.5)*shake*cam.s*.012:0;
  /* look a little below the point, so that it stands in the free part of the screen. A panel beside the map only shifts the picture (lx), so castles stay upright */
  const upx=cam.s/Math.max(80,vw),oy=(ins.b-ins.t)/2*upx/Math.cos(th),lx=(ins.r-ins.l)/css.w,tx=cam.x-W/2+sx,ty=H/2-cam.y-oy+sy,s=Math.sin(th),c=Math.cos(th),ya=cam.yaw,fx=Math.sin(ya),fy=Math.cos(ya);
  eye=[tx-fx*s*dist,ty-fy*s*dist,c*dist];const f=1/Math.tan(FOV/2),n=dist*.22,fa=dist*(FOV>.55?9:5),Pm=new Float32Array([f/asp,0,0,0,0,f,0,0,lx,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0]);
  const zx=-fx*s,zy=-fy*s,zz=c,xx=fy,xy=-fx,xz=0,yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;
  const Vm=new Float32Array([xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*eye[0]+xy*eye[1]+xz*eye[2]),-(yx*eye[0]+yy*eye[1]+yz*eye[2]),-(zx*eye[0]+zy*eye[1]+zz*eye[2]),1]);VP=mul(Pm,Vm)}
function project(x,y,z){const X=x-W/2,Y=H/2-y,Z=z===undefined?heightAt(x,y):z,m=VP,w=m[3]*X+m[7]*Y+m[11]*Z+m[15];return{x:((m[0]*X+m[4]*Y+m[8]*Z+m[12])/w*.5+.5)*css.w,y:(.5-(m[1]*X+m[5]*Y+m[9]*Z+m[13])/w*.5)*css.h,w}}
function ground(px,py,z){z=z||0;const th=cam.tilt,s=Math.sin(th),c=Math.cos(th),ya=cam.yaw,fx=Math.sin(ya),fy=Math.cos(ya),t=Math.tan(FOV/2),nx=(px/css.w*2-1+(ins.r-ins.l)/css.w)*t*css.w/css.h,ny=(1-py/css.h*2)*t; // ray through the pixel
  const F=[fx*s,fy*s,-c],R=[fy,-fx,0],U=[fx*c,fy*c,s],d=[0,1,2].map(i=>F[i]+R[i]*nx+U[i]*ny),k=(z-eye[2])/d[2];return{x:eye[0]+d[0]*k+W/2,y:H/2-(eye[1]+d[1]*k)}}
function pick(px,py){for(const z of[34,20,8]){const g=ground(px,py,z),i=landAt(g.x,g.y);if(i>=0&&Math.abs(heightAt(g.x,g.y)-z)<14)return i}const g=ground(px,py,14);return landAt(g.x,g.y)}
/* which castle lies below the finger, from the front to the back */
function standing(px,py){if(!standA)return-1;const[SW]=STAND.size,c=Math.cos(cam.yaw),n=Math.sin(cam.yaw),hs=tall();for(let j=STAND.parts.length-1;j>=0;j--){const[o,kind,ax,ay,aw,ah,x0,w,h,...q]=STAND.parts[j],l=STAND.obj[o][0];if(l<0||kind===2)continue;const e=kind?[[x0],[x0+w]].map(([u])=>[sx(o,q[0])+c*(u-q[0])/3,sy(o,q[1])+n*(u-q[0])/3,u]):q.filter((_,i)=>i%2===0).map((u,i)=>[sx(o,u),sy(o,q[i*2+1]),u]);
    for(let i=0;i<e.length-1;i++){const[a,b]=[e[i],e[i+1]],z=v=>heightAt(v[0],v[1])+S.lift[l],A=project(a[0],a[1],z(a)),B=project(b[0],b[1],z(b));if((px-A.x)*(px-B.x)>0||A.x===B.x)continue;const t=(px-A.x)/(B.x-A.x),C=project(a[0],a[1],z(a)+h/3*hs),D=project(b[0],b[1],z(b)+h/3*hs),y0=lerp(A.y,B.y,t),y1=lerp(C.y,D.y,t),v=(y0-py)/(y0-y1);if(v<0||v>=1)continue;if(standA[Math.floor(ay+ah*(1-v))*SW+Math.floor(ax+(lerp(a[2],b[2],t)-x0)/w*aw)]>90)return l}}return-1}
function hit(px,py){let b=null;const k0=flagScale();for(let j=0;j<flagN;j++){const i=flagI[j],q=j*10,p=project(flagData[q],flagData[q+1],flagZ[j]+S.lift[i]),k=k0*flagData[q+3],kg=flagData[q+4]>8.5,r=Math.max(18,(kg?22:17)*k),d=Math.hypot(px-p.x,py-p.y+(kg?7:8)*k)/r;if(d<1.05&&(!b||d<b.d))b={d,i}}if(b)return b.i;
  const f=standing(px,py);if(f>=0)return f;return pick(px,py)}
const limits=c=>{c.s=cl(c.s,320,maxSpan());const mx=Math.max(css.h>css.w?0:110,(W-c.s)/2+60),hv=c.s*Math.max(60,css.h-inset.t-inset.b)/Math.max(80,css.w-inset.l-inset.r)/.8,my=Math.max(45,(H-hv)/2+70);c.x=cl(c.x,W/2-mx,W/2+mx);c.y=cl(c.y,H/2-my,H/2+my);return c};
const maxSpan=()=>{const vw=css.w-inset.l-inset.r,vh=css.h-inset.t-inset.b;return Math.max(1400,Math.min(2300,1010*Math.cos(.62)*vw/Math.max(60,vh)*1.02))};
function fly(o,ms){const a={x:cam.x,y:cam.y,s:cam.s},b=limits({x:o.x===undefined?cam.x:o.x,y:o.y===undefined?cam.y:o.y,s:o.s||cam.s});if(calm||!ms){Object.assign(cam,b);Object.assign(ins,inset);tw=null;return Promise.resolve()}return new Promise(r=>{if(tw)tw.r();tw={a,b,t:0,ms:ms/1000,r}})}
function frame(list,pad,min,max){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const i of list){const t=D.T[i];a=Math.min(a,t.x);b=Math.min(b,t.y);c=Math.max(c,t.x);d=Math.max(d,t.y)}pad=pad||150;const vw=css.w-inset.l-inset.r,vh=css.h-inset.t-inset.b,s=Math.max(c-a+pad*2,(d-b+pad*2)*.8*vw/Math.max(60,vh));return{x:(a+c)/2,y:(b+d)/2-8,s:cl(s,min||480,max||maxSpan())}}
/* ---------- set-up ---------- */
let mesh={},skirt=[],cells=[],amb=0,flagData=new Float32Array(42*10),gemData=new Float32Array(12*8),flagN=0,gemN=0;
function geometry(){
  const nx=W/STEP+1,ny=Math.round(H/STEP)+1,v=new Uint16Array(nx*ny*2);for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){v[(y*nx+x)*2]=x*STEP;v[(y*nx+x)*2+1]=Math.round(y*H/(ny-1))}
  const ix=new Uint16Array((nx-1)*(ny-1)*6);let k=0;const per=Array.from({length:42},()=>[]);
  for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){const a=y*nx+x,q=[a,a+nx,a+1,a+1,a+nx,a+nx+1];ix.set(q,k);k+=6;const seen=new Set(),y0=v[a*2+1],y1=v[(a+nx)*2+1];for(let j=y0;j<=y1;j+=2)for(let i=x*STEP;i<=x*STEP+STEP;i+=2){const l=landAt(Math.min(i,W-1),Math.min(j,H-1));if(l>=0)seen.add(l)}seen.forEach(l=>per[l].push(...q))}
  const vb=buf(v),pr=P.land;mesh.all={v:vao(pr,[[vb,4,[['aP',2,0,gl.UNSIGNED_SHORT]]]],buf(ix,gl.ELEMENT_ARRAY_BUFFER)),n:ix.length};cells=per.map(l=>({v:vao(pr,[[vb,4,[['aP',2,0,gl.UNSIGNED_SHORT]]]],buf(new Uint16Array(l),gl.ELEMENT_ARRAY_BUFFER)),n:l.length}));
  skirt=D.T.map(t=>{const p=t.d.slice(1).replace(/Z/g,'').split('L').map(q=>q.trim().split(/\s+/).map(Number)),o=[];let l=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],e=Math.hypot(b[0]-a[0],b[1]-a[1]);o.push(a[0],a[1],1,l,a[0],a[1],0,l,b[0],b[1],1,l+e,b[0],b[1],1,l+e,a[0],a[1],0,l,b[0],b[1],0,l+e);l+=e}return{v:vao(P.skirt,[[buf(new Float32Array(o)),16,[['aP',4,0]]]]),n:o.length/4}});
  VAO.ocean=vao(P.ocean,[[buf(new Float32Array([-3600,-3000,5200,-3000,-3600,3600,5200,3600])),8,[['aP',2,0]]]]);VAO.cloud=vao(P.cloud,[[buf(new Float32Array([-1100,-1000,2640,-1000,-1100,2020,2640,2020])),8,[['aP',2,0]]]]);VAO.full=vao(P.post,[[buf(new Float32Array([0,0,1,0,0,1,1,1])),8,[['aQ',2,0]]]]);
  const q=[];for(let y=0;y<6;y++)for(let x=0;x<4;x++){const a=[x/4,y/6],b=[(x+1)/4,(y+1)/6];q.push(a[0],a[1],b[0],a[1],a[0],b[1],b[0],a[1],b[0],b[1],a[0],b[1])}
  mesh.quad=buf(new Float32Array(q));mesh.flagN=q.length/2;mesh.flag=buf(flagData,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);VAO.flag=vao(P.flag,[[mesh.quad,8,[['aQ',2,0]]],[mesh.flag,40,[['aA',4,0,0,1],['aB',4,16,0,1],['aC',2,32,0,1]]]]);
  mesh.gem=buf(gemData,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);VAO.gem=vao(P.gem,[[buf(new Float32Array([0,0,1,0,0,1,1,1])),8,[['aQ',2,0]]],[mesh.gem,32,[['aA',4,0,0,1],['aB',4,16,0,1]]]]);VAO.halo=vao(P.halo,[[buf(new Float32Array([0,0,1,0,0,1,1,1])),8,[['aQ',2,0]]],[mesh.gem,32,[['aA',4,0,0,1],['aB',4,16,0,1]]]]);
  const am=[],put=(k,x,y,c)=>{for(let i=0;i<c;i++)am.push(Math.random(),Math.random(),Math.random(),Math.random(),x,y,k)};
  put(0,424,655,46);put(0,560,720,16);put(1,1150,150,58);put(1,1350,340,24);put(2,520,355,60);put(3,1160,520,46);put(4,820,175,30);put(4,360,500,22);put(5,460,190,34);amb=am.length/7;VAO.amb=vao(P.amb,[[buf(new Float32Array(am)),28,[['aS',4,0],['aK',3,16]]]]);
  {const o=[],[SW,SH]=STAND.size;standN=[];STAND.obj.forEach((_,k)=>{const f=o.length/7;for(const p of STAND.parts){if(p[0]!==k)continue;const[,kind,ax,ay,aw,ah,x0,w,h]=p,q=p.slice(9),tu=u=>(ax+(u-x0)/w*aw)/SW,quad=(a,b,c,d)=>o.push(...a,...b,...c,...b,...d,...c);
      if(kind===2){const nx=Math.ceil(w/36),ny=Math.ceil(h/36),v3=(i,j)=>{const u=x0+w*i/nx,v=q[0]+h*j/ny,X=sx(k,u),Y=sy(k,v);return[X,Y,0,0,k===2?.25:heightAt(X,Y)+.45,tu(u),(ay+ah*j/ny)/SH]};for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)quad(v3(i,j),v3(i+1,j),v3(i,j+1),v3(i+1,j+1));continue}
      const c=[];if(kind)for(const u of[x0,x0+w])c.push([sx(k,q[0]),sy(k,q[1]),(u-q[0])/3,u]);else for(let i=0;i<q.length;i+=2)c.push([sx(k,q[i]),sy(k,q[i+1]),0,q[i]]);
      const v2=(e,t)=>[e[0],e[1],e[2],t?h/3:0,k===2?.2:heightAt(e[0],e[1])+.3,tu(e[3]),(t?ay:ay+ah)/SH];for(let i=0;i<c.length-1;i++)quad(v2(c[i],1),v2(c[i+1],1),v2(c[i],0),v2(c[i+1],0))}standN.push([f,o.length/7-f])});
    VAO.stand=vao(P.stand,[[buf(new Float32Array(o)),28,[['aG',4,0],['aT',3,16]]]])}
  VAO.disc=vao(P.disc,[[buf(new Float32Array([0,0,1,0,0,1,1,1])),8,[['aQ',2,0]]]]);
  const d=[],A=28,R=9;for(let j=0;j<R;j++)for(let i=0;i<A;i++){const v3=(a,b)=>{const u=a/A*6.2832,w=b/R*1.5708;return[Math.cos(u)*Math.cos(w),Math.sin(u)*Math.cos(w),Math.sin(w)]};const a=v3(i,j),b=v3(i+1,j),c=v3(i,j+1),e=v3(i+1,j+1);d.push(...a,...b,...c,...b,...e,...c)}mesh.domeN=d.length/3;VAO.dome=vao(P.dome,[[buf(new Float32Array(d)),12,[['aP',3,0]]]]);
  const cu=[];for(const y of[118,176]){for(let i=0;i<58;i++){const a=i*5,b=a+5;cu.push(a,y,0,b,y,0,a,y,1,b,y,0,b,y,1,a,y,1)}}mesh.curtN=cu.length/3;VAO.curt=vao(P.curt,[[buf(new Float32Array(cu)),12,[['aP',3,0]]]]);
  mesh.fx=buf(MAXP*40,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);VAO.fx=vao(P.fx,[[mesh.fx,40,[['aP',4,0],['aC',4,16],['aK',2,32]]]]);mesh.rib=buf(MAXR*44,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);VAO.rib=vao(P.rib,[[mesh.rib,44,[['aP',4,0],['aC',4,16],['aU',3,32]]]]);
}
/* ice on a frozen pennant: snow on the bar, icicles below the cloth */
function frost(x,ox,oy){x.save();x.translate(ox,oy);
  const spike=(X,Y,b,l)=>{const g=x.createLinearGradient(0,Y,0,Y+l);g.addColorStop(0,'#cfeaff');g.addColorStop(1,'#ffffff');x.beginPath();x.moveTo(X-b,Y-3);x.lineTo(X,Y+l);x.lineTo(X+b,Y-3);x.closePath();x.lineWidth=4;x.lineJoin='round';x.strokeStyle='rgba(10,40,92,.75)';x.stroke();x.fillStyle=g;x.fill();x.beginPath();x.moveTo(X,Y);x.lineTo(X,Y+l*.8);x.lineWidth=1.500;x.strokeStyle='rgba(70,140,215,.8)';x.stroke()};
  for(const[X,Y,l]of[[25,107,17],[38,114,22],[51,121,15],[77,121,16],[90,114,24],[103,107,18]])spike(X,Y,5.500,l);
  x.beginPath();x.moveTo(12,41);x.quadraticCurveTo(12,30,24,30);x.quadraticCurveTo(34,23,46,29);x.quadraticCurveTo(60,22,74,29);x.quadraticCurveTo(88,23,100,30);x.quadraticCurveTo(116,29,116,41);for(let k=0;k<7;k++)x.quadraticCurveTo(108.600-k*14.860,k%2?52:47,101.140-k*14.860,41);x.closePath();x.lineWidth=4;x.strokeStyle='rgba(10,40,92,.6)';x.stroke();x.fillStyle='#f4fbff';x.fill();x.restore()}
/* the signs over the lands and the numbers, drawn once. One point of the page is 3.37 points here */
function atlas(){
  const c=document.createElement('canvas');c.width=c.height=1024;const x=c.getContext('2d'),rgb=a=>`rgb(${a.map(v=>Math.round(cl(v)*255)).join()})`;
  const cloth=()=>{x.beginPath();x.moveTo(20,38);x.lineTo(108,38);x.lineTo(108,107);x.lineTo(64,131);x.lineTo(20,107);x.closePath()};
  for(let k=0;k<8;k++){const p=PAL[k%4];x.save();x.translate(k*128,0);x.lineJoin='round';
    cloth();x.shadowColor='rgba(0,0,0,.85)';x.shadowBlur=11;x.shadowOffsetY=3;x.lineWidth=11;x.strokeStyle='rgba(14,9,16,.9)';x.stroke();x.shadowColor='transparent';
    const g=x.createLinearGradient(0,38,0,131);g.addColorStop(0,rgb(p.map(v=>v*.88+.12)));g.addColorStop(.5,rgb(p.map(v=>v*.92)));g.addColorStop(1,rgb(p.map(v=>v*.58)));cloth();x.fillStyle=g;x.fill();
    x.save();cloth();x.clip();const f=x.createLinearGradient(20,0,108,0);f.addColorStop(0,'rgba(0,0,0,.22)');f.addColorStop(.28,'rgba(255,255,255,.12)');f.addColorStop(.62,'rgba(0,0,0,.05)');f.addColorStop(1,'rgba(0,0,0,.26)');x.fillStyle=f;x.fillRect(20,38,88,94);x.restore();
    cloth();x.lineWidth=4.500;x.strokeStyle='#fbeecb';x.stroke();
    x.beginPath();x.roundRect(12,32,104,11,5.500);x.lineWidth=5;x.strokeStyle='rgba(14,9,16,.9)';x.stroke();const b=x.createLinearGradient(0,32,0,43);b.addColorStop(0,'#fff0bd');b.addColorStop(1,'#cf9a3c');x.fillStyle=b;x.fill();
    if(k>3){/* a throne wears a crown */const q=()=>{x.beginPath();x.moveTo(38,33);x.lineTo(33,11);x.lineTo(49,20);x.lineTo(64,4);x.lineTo(79,20);x.lineTo(95,11);x.lineTo(90,33);x.closePath()};q();x.shadowColor='rgba(0,0,0,.8)';x.shadowBlur=8;x.lineWidth=9;x.strokeStyle='rgba(14,9,16,.95)';x.stroke();x.shadowColor='transparent';const h=x.createLinearGradient(0,4,0,34);h.addColorStop(0,'#fffbe6');h.addColorStop(.55,'#ffd766');h.addColorStop(1,'#d8912a');q();x.fillStyle=h;x.fill();for(const[X,Y]of[[33,10],[64,5],[95,10]]){x.beginPath();x.arc(X,Y,4.500,0,7);x.fillStyle='#fffbe6';x.fill()}}
    x.restore()}
  /* a land without a master */
  x.save();x.translate(576,214);x.shadowColor='rgba(0,0,0,.75)';x.shadowBlur=9;x.beginPath();x.arc(0,0,35,0,7);x.fillStyle='rgba(17,17,32,.92)';x.fill();x.shadowColor='transparent';x.lineWidth=4;x.strokeStyle='#8a90b2';x.stroke();x.restore();
  frost(x,648,152);
  x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';for(let n=0;n<143;n++){const cx=(n%12+.5)*1024/12,cy=300+(Math.floor(n/12)+.5)*60,s=String(n);x.font=`800 ${s.length>2?33:s.length>1?43:47}px "${W3.font}",sans-serif`;x.lineWidth=9;x.strokeStyle='rgba(12,9,14,.92)';x.strokeText(s,cx,cy+3);x.fillStyle='#fffaf0';x.fillText(s,cx,cy+3)}
  return c}
/* the kings: above with the plate for the number, below the portrait alone (for the walk through the map) */
function kingAtlas(){const c=document.createElement('canvas');c.width=1280;c.height=1152;const x=c.getContext('2d');for(const bare of[0,1])(World.kings||[]).forEach((k,i)=>{const im=img['k'+i],ox=i%5*256,oy=bare?640+Math.floor(i/5)*256:Math.floor(i/5)*320,cx=ox+128,cy=oy+(bare?128:132),col=`rgb(${k.c.map(v=>Math.round(v*255)).join()})`,dk=`rgb(${k.c.map(v=>Math.round(v*95)).join()})`;x.save();
    x.shadowColor='rgba(0,0,0,.75)';x.shadowBlur=bare?10:14;if(!bare){x.beginPath();x.moveTo(cx-34,cy+92);x.lineTo(cx,oy+312);x.lineTo(cx+34,cy+92);x.closePath();x.fillStyle=dk;x.fill()}x.beginPath();x.arc(cx,cy,112,0,7);x.fillStyle='#120d12';x.fill();x.shadowColor='transparent';
    x.save();x.beginPath();x.arc(cx,cy,98,0,7);x.clip();if(im)x.drawImage(im,cx-100,cy-100,200,200);if(!bare){const g=x.createLinearGradient(0,cy-20,0,cy+100);g.addColorStop(0,'rgba(8,6,14,0)');g.addColorStop(1,'rgba(8,6,14,.86)');x.fillStyle=g;x.fillRect(cx-100,cy-100,200,200)}x.restore();
    const r=x.createLinearGradient(cx-100,cy-100,cx+100,cy+100);r.addColorStop(0,'#fff6dc');r.addColorStop(.3,col);r.addColorStop(.7,dk);r.addColorStop(1,col);x.lineWidth=15;x.strokeStyle=r;x.beginPath();x.arc(cx,cy,104,0,7);x.stroke();x.lineWidth=3;x.strokeStyle='rgba(12,8,14,.9)';x.beginPath();x.arc(cx,cy,96,0,7);x.stroke();
    if(!bare){x.beginPath();x.moveTo(cx-58,oy+240);x.lineTo(cx-44,oy+214);x.lineTo(cx+44,oy+214);x.lineTo(cx+58,oy+240);x.lineTo(cx,oy+302);x.closePath();x.fillStyle='rgba(16,11,20,.94)';x.fill();x.lineWidth=5;x.strokeStyle=col;x.stroke()}x.restore()});return c}
function build(){
  gl.getExtension('EXT_color_buffer_float');P.land=prog(V_LAND,F_LAND);P.ocean=prog(V_OCEAN,F_OCEAN);P.skirt=prog(V_SKIRT,F_SKIRT);P.stand=prog(V_STAND,F_STAND);P.flag=prog(V_FLAG,F_FLAG);P.gem=prog(V_GEM,F_GEM);P.halo=prog(V_HALO,F_HALO);P.amb=prog(V_AMB,F_AMB);P.fx=prog(V_FX,F_FX);P.disc=prog(V_DISC,F_DISC);P.rib=prog(V_RIB,F_RIB);P.dome=prog(V_DOME,F_DOME);P.curt=prog(V_CURT,F_CURT);P.cloud=prog(V_CLOUD,F_CLOUD);const full=f=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,V_FULL));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(p,0,'aQ');return link(p)};P.pre=full(F_PRE);P.down=full(F_DOWN);P.up=full(F_UP);P.post=full(F_POST);fb.w=0;fb.gl=null;World.gen=(World.gen||0)+1;
  T.map=tex(0,0,null,'rgba',{el:img.map,mip:true});const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
  T.id=tex(W,H,ids,'id');const a=new Uint8Array(768*512*4);for(let i=0;i<768*512;i++){a[i*4]=hgt[i];a[i*4+1]=bdist[i];a[i*4+2]=glow[i];a[i*4+3]=coast[i]}T.aux=tex(768,512,a,'rgba');T.front=tex(1,1,new Uint8Array(4),'rgba');uploadFront();T.flag=tex(0,0,null,'rgba',{el:atlas(),mip:true,pre:true});T.stand=tex(0,0,null,'rgba',{el:img.stand,mip:true,pre:true});T.cry=tex(0,0,null,'rgba',{el:img.cry,mip:true,pre:true});T.edge=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,T.edge);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,32,10,0,gl.RG,gl.UNSIGNED_BYTE,cryE);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);if(an){gl.bindTexture(gl.TEXTURE_2D,T.stand);gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4)}T.king=tex(0,0,null,'rgba',{el:kingAtlas(),mip:true,pre:true});geometry()}
/* ---------- effects ---------- */
const MAXP=1400,MAXR=5200,parts=[],pd=new Float32Array(MAXP*10),rd=new Float32Array(MAXR*11);let rn=0;const discs=[],lights=[],ribs=[],domes=[],jobs=[];
const rnd=(a,b)=>a+Math.random()*(b-a);
function burst(x,y,z,n,o){if(calm)n=Math.ceil(n*.4);for(let i=0;i<n&&parts.length<MAXP;i++){const a=rnd(0,6.283),v=rnd(o.v0||0,o.v||60),up=rnd(o.u0||0,o.u||60),c=o.c[Math.floor(Math.random()*o.c.length)];parts.push({x:x+Math.cos(a)*rnd(0,o.r||0),y:y+Math.sin(a)*rnd(0,o.r||0),z:z+rnd(0,o.h||0),vx:Math.cos(a)*v+(o.wx||0),vy:Math.sin(a)*v+(o.wy||0),vz:up,g:o.g===undefined?-90:o.g,dr:o.dr||.8,l:0,t:rnd(.6,1.15)*(o.t||1),s:rnd(.6,1.3)*(o.s||6),c,a:o.a||1,k:o.k||0,ro:rnd(0,6.28),vr:rnd(-4,4)*(o.sp||0),gr:o.gr||0,sw:o.sw||0,del:rnd(0,o.del||0)})}}
const later=(ms,f)=>new Promise(r=>jobs.push({t:now+ms/1000,f:()=>{if(f)f();r()}}));
function anim(ms,f){return new Promise(r=>jobs.push({a:now,d:ms/1000,f,r}))}
function ring(x,y,o){const d={x,y,z:o.z||12,r:o.r||120,c:o.c,k:o.k||0,w:o.w||.09,a:1,p:0};discs.push(d);return anim(o.ms||600,t=>{d.p=ease(t)*.92;d.a=(o.a||1)*(1-t);if(t>=1)discs.splice(discs.indexOf(d),1)})}
function light(x,y,o){const l={x,y,z:o.z||60,r:o.r||160,c:o.c,a:1};lights.push(l);return anim(o.ms||700,t=>{l.a=(o.hold&&t<o.hold?1:1-(t-(o.hold||0))/(1-(o.hold||0)))*(o.a||1);if(t>=1)lights.splice(lights.indexOf(l),1)})}
/* a line in space: list of [x,y,z], width in units */
function ribbon(pt,w,c,a,k,from,upto){const m=VP,pr=pt.map(p=>{const X=p[0]-W/2,Y=H/2-p[1],Z=p[2];return[m[0]*X+m[4]*Y+m[8]*Z+m[12],m[1]*X+m[5]*Y+m[9]*Z+m[13],m[2]*X+m[6]*Y+m[10]*Z+m[14],m[3]*X+m[7]*Y+m[11]*Z+m[15]]}),asp=css.w/css.h;let l=0;const f=1/Math.tan(FOV/2);let pv=null;
  for(let i=0;i<pr.length;i++){const a0=pr[Math.max(0,i-1)],b0=pr[Math.min(pr.length-1,i+1)],p=pr[i];let dx=(b0[0]/b0[3]-a0[0]/a0[3])*asp,dy=b0[1]/b0[3]-a0[1]/a0[3];const L=Math.hypot(dx,dy)||1;dx/=L;dy/=L;if(i)l+=Math.hypot(pt[i][0]-pt[i-1][0],pt[i][1]-pt[i-1][1],pt[i][2]-pt[i-1][2]);
    const u=i/(pr.length-1),ww=(typeof w==='function'?w(u):w)*f*.5,ox=-dy*ww/asp,oy=dx*ww,al=typeof a==='function'?a(u):a,q=[[p[0]+ox,p[1]+oy,p[2],p[3],al,l,1],[p[0]-ox,p[1]-oy,p[2],p[3],al,l,-1]];
    if(pv&&u>=(from||0)&&u<=(upto===undefined?1:upto)+1e-6)for(const z of[pv[0],pv[1],q[0],q[0],pv[1],q[1]]){if(rn>=MAXR)return;rd.set([z[0],z[1],z[2],z[3],c[0],c[1],c[2],z[4],z[5],z[6],k||0],rn*11);rn++}pv=q}}
const arc=(a,b,h,n)=>{const o=[],za=heightAt(a.x,a.y)+(a.up||0),zb=heightAt(b.x,b.y)+(b.up||0);n=n||28;for(let i=0;i<=n;i++){const t=i/n;o.push([lerp(a.x,b.x,t),lerp(a.y,b.y,t),lerp(za,zb,t)+Math.sin(t*Math.PI)*h+4])}return o};
const bolt=(a,b,j)=>{const n=14,o=[];for(let i=0;i<=n;i++){const t=i/n,e=Math.sin(t*Math.PI)*j;o.push([lerp(a[0],b[0],t)+rnd(-e,e),lerp(a[1],b[1],t)+rnd(-e,e),lerp(a[2],b[2],t)+rnd(-e,e)*.6])}return o};
let arrow=null;
/* ---------- weather and small wonders, only while nothing else happens ---------- */
/* a flight over the lands: a smooth curve through [x, y, distance, tilt, turn] */
let flt=null;
function path(f){const n=f.k.length,u=f.loop?f.t/f.d:Math.min(f.t/f.d,n-1-1e-4),i=Math.floor(u),v=u-i,g=j=>f.k[f.loop?(j%n+n)%n:cl(j,0,n-1)],a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);return b.map((p,q)=>.5*(2*p+(c[q]-a[q])*v+(2*a[q]-5*p+4*c[q]-d[q])*v*v+(3*p-a[q]-3*c[q]+d[q])*v*v*v))}
function soar(){const f=flt;f.t+=dt;f.b=Math.min(1,f.b+dt/f.ease);const p=path(f),w=io(f.b),o=f.o,vw=Math.max(80,css.w-ins.l-ins.r);FOV=lerp(o.f,f.fov,w);cam.x=lerp(o.x,p[0],w);cam.y=lerp(o.y,p[1],w);cam.s=Math.exp(lerp(Math.log(o.s),Math.log(2*Math.tan(FOV/2)*p[2]*css.w/css.h*vw/css.w),w));cam.tilt=lerp(o.tilt,p[3],w);cam.yaw=lerp(o.yaw,p[4],w)}
let swp=null,next=0;
function weather(){
  strike.a=Math.max(0,strike.a-dt*(strike.a>.6?7:2.2));if(strike.n>0&&strike.a<.25){strike.n--;strike.a=rnd(.5,1.15)}
  if(calm||World.stage||cam.s<640&&!flt)return;if(!next)next=now+3;if(now<next)return;next=now+rnd(3.2,7.5);const k=Math.random();
  if(k<.45){const l=Math.random()<.5;strike.x=l?rnd(-420,60):rnd(1480,1960);strike.y=rnd(-260,1240);strike.r=rnd(280,480);strike.a=1.1;strike.n=Math.floor(rnd(1,4));const b=bolt([strike.x+rnd(-40,40),strike.y,190],[strike.x+rnd(-90,90),strike.y+rnd(20,110),2],46),o={u:0},g=r=>{const a=(o.u<.18||o.u>.34&&o.u<.5)?1-o.u:0;if(a)r(b,5,[.72,.80,1],a,1)};ribs.push(g);anim(360,u=>{o.u=u;if(u>=1)ribs.splice(ribs.indexOf(g),1)})}
  else if(k<.72){light(424,655,{z:130,r:170,c:[1.3,.5,.14],ms:1400});burst(424,655,92,16,{c:[[1,.42,.1],[1,.8,.35],[1,.25,.05]],v:26,u0:90,u:210,g:-150,s:6,t:1.1,sw:14});burst(424,655,96,3,{c:[[.20,.15,.16]],k:2,v:14,u0:36,u:70,g:0,s:30,t:2.2,gr:20,a:.6})}
  else{const x=rnd(-200,900),y=rnd(-330,-60),d=[rnd(520,820),rnd(30,190),rnd(-190,-120)],o={u:0},g=r=>{const p=[];for(let i=0;i<=14;i++){const t=o.u*1.35-.35*(1-i/14);if(t>=0&&t<=1)p.push([x+d[0]*t,y+d[1]*t,330+d[2]*t])}if(p.length>1)r(p,q=>.6+5.5*q,[.82,.9,1],q=>q*q*(o.u>.7?(1-o.u)/.3:1),1)};ribs.push(g);anim(820,u=>{o.u=u;if(u>=1)ribs.splice(ribs.indexOf(g),1)})}}
/* ---------- every frame ---------- */
function step(){
  for(let i=jobs.length-1;i>=0;i--){const j=jobs[i];if(j.t!==undefined){if(now>=j.t){jobs.splice(i,1);j.f()}}else{const t=cl((now-j.a)/j.d);j.f(t);if(t>=1){jobs.splice(jobs.indexOf(j),1);j.r()}}}
  {const q=1-Math.pow(.0009,dt);for(const k in ins){ins[k]+=(inset[k]-ins[k])*q;if(Math.abs(inset[k]-ins[k])<.05)ins[k]=inset[k]}}
  if(tw){tw.t+=dt;const u=io(tw.t/tw.ms);cam.x=lerp(tw.a.x,tw.b.x,u);cam.y=lerp(tw.a.y,tw.b.y,u);cam.s=Math.exp(lerp(Math.log(tw.a.s),Math.log(tw.b.s),u));if(tw.t>=tw.ms){const r=tw.r;tw=null;r()}}
  if(drift&&!tw){const v=Math.min(1,(now-drift)/3),a=now*.055;cam.x=lerp(cam.x,W/2+Math.sin(a)*W*.20,v*dt*.5);cam.y=lerp(cam.y,H/2+Math.sin(a*1.7+1)*70+10,v*dt*.5)}if(flt)soar();else{cam.tilt=tiltFor(cam.s);if(swp){swp.t+=dt;const u=io(swp.t/swp.d);cam.yaw=swp.a*(1-u);cam.tilt+=swp.b*(1-u);FOV=lerp(swp.f||.5,.5,u);if(swp.t>=swp.d){cam.yaw=0;FOV=.5;swp=null}}}weather();{const q=1-Math.pow(.25,dt);for(let i=0;i<3;i++)mood.t[i]+=(mood.tt[i]-mood.t[i])*q;for(let i=0;i<4;i++)mood.m[i]+=(mood.mt[i]-mood.m[i])*q}shake=Math.max(0,shake-dt*2.6*Math.max(.3,shake));if(front.mix<1)front.mix=Math.min(1,front.mix+dt*2.2);sea+=(seaTo-sea)*(1-Math.pow(.02,dt));
  const k=1-Math.pow(.0009,dt),k2=1-Math.pow(.02,dt);for(let i=0;i<42;i++){S.lift[i]+=(S.liftTo[i]-S.lift[i])*k;if(Math.abs(S.lift[i])<.05)S.lift[i]=0;S.dim[i]+=(S.dimTo[i]-S.dim[i])*k;S.hl[i]+=(S.hlTo[i]-S.hl[i])*k;S.ice[i]+=(S.iceTo[i]-S.ice[i])*k2;S.light[i]+=(S.lightTo[i]-S.light[i])*k;S.quiet[i]+=(S.quietTo[i]-S.quiet[i])*k;S.burn[i]=Math.max(0,S.burn[i]-dt*.34);S.flash[i]=Math.max(0,S.flash[i]-dt*1.7*Math.max(.35,S.flash[i]))}
  for(let i=parts.length-1;i>=0;i--){const p=parts[i];if(p.del>0){p.del-=dt;continue}p.l+=dt;if(p.l>=p.t){parts[i]=parts[parts.length-1];parts.pop();continue}const q=Math.pow(1-p.dr*.5,dt*4);p.vx*=q;p.vy*=q;p.vz=p.vz*q+p.g*dt;if(p.sw){p.vx+=Math.sin(now*3+p.ro*9)*p.sw*dt;p.vy+=Math.cos(now*2.6+p.ro*7)*p.sw*dt}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z=Math.max(2,p.z+p.vz*dt);p.ro+=p.vr*dt;p.s+=p.gr*dt}
}
const uni={col:new Float32Array(172),st:new Float32Array(172),hl:new Float32Array(172),fl:new Float32Array(172),wv:new Float32Array(12),wc:new Float32Array(12),lp:new Float32Array(16),lc:new Float32Array(12)};
/* the map is drawn smooth into a picture of its own, then light is added */
const fb={w:0,h:0,s:4,bl:[]};const mood={t:[1,1,1],m:[0,0,0,0],tt:[1,1,1],mt:[0,0,0,0]};let glowOn=true,warps=[],strike={x:0,y:0,r:300,a:0,n:6};
function target(w,h,o){o=o||{};const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,o.mip?Math.min(o.mip,Math.floor(Math.log2(Math.max(w,h)))+1):1,gl.RGBA8,w,h);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}}
function targets(){const w=cv.width,h=cv.height;if(fb.w===w&&fb.h===h)return false;const del=x=>{if(x){gl.deleteTexture(x.t);gl.deleteFramebuffer(x.f)}};if(fb.gl===gl){del(fb.a);del(fb.b);fb.bl.forEach(del);gl.deleteRenderbuffer(fb.rc);gl.deleteRenderbuffer(fb.rd);gl.deleteFramebuffer(fb.ms)}fb.gl=gl;fb.w=w;fb.h=h;gl.activeTexture(gl.TEXTURE7);
  const s=Math.min(4,gl.getParameter(gl.MAX_SAMPLES));fb.ms=gl.createFramebuffer();fb.rc=gl.createRenderbuffer();fb.rd=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,fb.rc);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,gl.RGBA8,w,h);gl.bindRenderbuffer(gl.RENDERBUFFER,fb.rd);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,gl.DEPTH_COMPONENT24,w,h);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb.ms);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,fb.rc);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,fb.rd);
  fb.a=target(w,h,{mip:5});fb.b=target(w,h);fb.bl=[];let x=Math.max(2,w>>2),y=Math.max(2,h>>2);for(let i=0;i<5;i++){fb.bl.push(target(x,y));x=Math.max(2,x>>1);y=Math.max(2,y>>1)}gl.bindFramebuffer(gl.FRAMEBUFFER,null);return true}
function pass(p,src,dst,k){gl.useProgram(p.p);gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.f:null);gl.viewport(0,0,dst?dst.w:cv.width,dst?dst.h:cv.height);gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,src.t);gl.uniform1i(p.u.uS,7);if(p.u.uD)gl.uniform2f(p.u.uD,k/src.w,k/src.h);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
function draw(){
  if(window.LHK_NODRAW){matrix();if(World.sky)World.sky.step(view());return}
  const st=World.stage,made=targets();if(made||!(st&&st.still&&st.still())){gl.bindFramebuffer(gl.FRAMEBUFFER,fb.ms);chart();gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb.a.f);gl.blitFramebuffer(0,0,fb.w,fb.h,0,0,fb.w,fb.h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);
    if(st){gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,fb.a.t);gl.generateMipmap(gl.TEXTURE_2D)}}
  let src=fb.a;gl.disable(gl.DEPTH_TEST);gl.depthMask(false);if(st){st.draw(gl,fb.a,fb.b,now);src=fb.b;gl.disable(gl.DEPTH_TEST);gl.depthMask(false)}
  gl.disable(gl.BLEND);gl.bindVertexArray(VAO.full);const n=fb.bl.length;
  if(glowOn){pass(P.pre,src,fb.bl[0],1);for(let i=1;i<n;i++)pass(P.down,fb.bl[i-1],fb.bl[i],1);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(P.up.p);for(let i=n-1;i>0;i--){gl.uniform1f(P.up.u.uK,i>2?.95:.85);pass(P.up,fb.bl[i],fb.bl[i-1],1)}gl.disable(gl.BLEND)}
  const p=P.post,q=new Float32Array(8);gl.useProgram(p.p);warps.slice(-2).forEach((v,i)=>{const z=v.s?v:project(v.x,v.y,v.z);q.set([z.x/css.w,1-z.y/css.h,v.r,v.a],i*4)});gl.uniform4fv(p.u.uW,q);gl.uniform3f(p.u.uK,glowOn?.62:0,st?0:calm?.5:1,css.w/css.h);gl.uniform1f(p.u.uT,now);gl.uniform3fv(p.u.uTi,st?[1,1,1]:mood.t);gl.uniform4fv(p.u.uMo,st?[0,0,0,0]:mood.m);gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,fb.bl[0].t);gl.uniform1i(p.u.uB,6);pass(p,src,null);gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE0)}
const view=()=>({gl,VP,eye,yaw:cam.yaw,tilt:cam.tilt,fov:FOV,h:css.h,k:flagScale(),now});
function chart(){
  const w=cv.width,h=cv.height;gl.viewport(0,0,w,h);matrix();if(World.sky)World.sky.step(view());gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.clearColor(.012,.018,.05,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  let p=P.ocean;gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uVP,false,VP);gl.uniform1f(p.u.uT,now);gl.depthMask(false);gl.bindVertexArray(VAO.ocean);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.depthMask(true);
  for(let i=0;i<42;i++){const o=S.owner[i],c=PAL[o<0?4:o];uni.col.set([c[0],c[1],c[2],S.light[i]],i*4);uni.st.set([S.dim[i],S.hl[i],(S.lift[i]>.4?cl(S.lift[i]/14):0)+(o<0?0:2),S.ice[i]],i*4);const q=S.hlc[i]||PAL[4];uni.hl.set([q[0],q[1],q[2],S.burn[i]],i*4);const f=S.flc[i]||PAL[4];uni.fl.set([f[0],f[1],f[2],S.flash[i]],i*4)}
  for(let i=0;i<3;i++){const v=S.wave[i];if(v){const c=PAL[v.o<0?4:v.o];uni.wv.set([v.i,v.x,v.y,v.r],i*4);uni.wc.set([c[0],c[1],c[2],v.l],i*4)}else uni.wv.set([-1,0,0,0],i*4)}
  for(let i=0;i<4;i++){const l=lights[lights.length-1-i];if(l){uni.lp.set([l.x,l.y,l.z,l.r],i*4);uni.lc.set(l.c.map(v=>v*l.a),i*3)}else uni.lp.set([0,0,0,0],i*4)}
  p=P.land;gl.useProgram(p.p);const u=p.u;gl.uniformMatrix4fv(u.uVP,false,VP);gl.uniform1f(u.uT,now);gl.uniform1f(u.uFx,io(front.mix));gl.uniform1f(u.uSea,sea);gl.uniform4fv(u.uCol,uni.col);gl.uniform4fv(u.uSt,uni.st);gl.uniform4fv(u.uHl,uni.hl);gl.uniform4fv(u.uFl,uni.fl);gl.uniform4fv(u.uWv,uni.wv);gl.uniform4fv(u.uWc,uni.wc);gl.uniform4fv(u.uLp,uni.lp);{const q=css.w*dpr*scale/cam.s;gl.uniform2f(u.uSh,cl((q-.75)/1.1)*.42,cl((q-1.5)/1.8));const e=upx();gl.uniform2f(u.uBw,cl(3.3*e,6.2,11),e)}gl.uniform3fv(u.uLc,uni.lc);
  [['uMap',T.map],['uAux',T.aux],['uFront',T.front],['uId',T.id]].forEach(([k,t],i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(u[k],i)});
  gl.uniform1i(u.uOnly,-1);gl.uniform1f(u.uUp,0);gl.bindVertexArray(mesh.all.v);gl.drawElements(gl.TRIANGLES,mesh.all.n,gl.UNSIGNED_SHORT,0);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const up=[];for(let i=0;i<42;i++)if(S.lift[i]>.4)up.push(i);up.sort((a,b)=>D.T[a].y-D.T[b].y);
  for(const i of up){let q=P.skirt;gl.useProgram(q.p);gl.uniformMatrix4fv(q.u.uVP,false,VP);gl.uniform1f(q.u.uT,now);gl.uniform1i(q.u.uAux,1);gl.uniform1f(q.u.uUp,S.lift[i]);const c=S.hlc[i]||PAL[S.owner[i]<0?4:S.owner[i]];gl.uniform4f(q.u.uC,c[0],c[1],c[2],S.hl[i]);gl.bindVertexArray(skirt[i].v);gl.drawArrays(gl.TRIANGLES,0,skirt[i].n);
    gl.useProgram(P.land.p);gl.uniform1i(u.uOnly,i);gl.uniform1f(u.uUp,S.lift[i]);gl.bindVertexArray(cells[i].v);gl.drawElements(gl.TRIANGLES,cells[i].n,gl.UNSIGNED_SHORT,0)}
  gl.depthMask(false);
  gl.depthMask(true);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-3,-30);
  p=P.stand;gl.useProgram(p.p);{const v=p.u;gl.uniformMatrix4fv(v.uVP,false,VP);gl.uniform1f(v.uT,now);gl.uniform2f(v.uR,Math.cos(cam.yaw),-Math.sin(cam.yaw));gl.uniform4fv(v.uWv,uni.wv);gl.uniform4fv(v.uWc,uni.wc);gl.uniform4fv(v.uLp,uni.lp);gl.uniform3fv(v.uLc,uni.lc);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,T.stand);gl.uniform1i(v.uPic,4);gl.bindVertexArray(VAO.stand);
    STAND.obj.forEach((o,k)=>{const i=o[0],w=i<0&&!calm?now:0;gl.uniform1i(v.uI,i);if(i>=0)[['uC','col'],['uS','st'],['uH','hl'],['uF','fl']].forEach(([a,b])=>gl.uniform4fv(v[a],uni[b].subarray(i*4,i*4+4)));gl.uniform4f(v.uB,i<0?Math.sin(w*1.1)*.5:S.lift[i],tall(),i<0?Math.sin(w*.83)*.022:0,0);gl.drawArrays(gl.TRIANGLES,standN[k][0],standN[k][1])})}
  gl.disable(gl.POLYGON_OFFSET_FILL);gl.depthMask(false);
  p=P.curt;gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uVP,false,VP);gl.uniform1f(p.u.uT,now);gl.bindVertexArray(VAO.curt);gl.drawArrays(gl.TRIANGLES,0,mesh.curtN);
  p=P.disc;gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uVP,false,VP);gl.uniform1f(p.u.uT,now);gl.bindVertexArray(VAO.disc);gl.disable(gl.DEPTH_TEST);
  for(const d of domes)if(d.sh){gl.uniform4f(p.u.uA,d.x,d.y,d.z+5,d.r*near()*1.14);gl.uniform4f(p.u.uC,d.c[0],d.c[1],d.c[2],d.a*.8*(d.i===undefined?1:1-S.dim[d.i]*1.2));gl.uniform3f(p.u.uK,0,.88,.045);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  for(const d of discs){gl.uniform4f(p.u.uA,d.x,d.y,d.z,d.r*(d.sh?near():1));gl.uniform4f(p.u.uC,d.c[0],d.c[1],d.c[2],d.a);gl.uniform3f(p.u.uK,d.k,d.p,d.w);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  if(domes.length){p=P.dome;gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uVP,false,VP);gl.uniform1f(p.u.uT,now);gl.bindVertexArray(VAO.dome);for(const d of domes){gl.uniform4f(p.u.uA,d.x,d.y,d.z,d.r*(d.sh?near():1));gl.uniform4f(p.u.uC,d.c[0],d.c[1],d.c[2],d.a*(d.i===undefined?1:1-S.dim[d.i]*1.2));gl.drawArrays(gl.TRIANGLES,0,mesh.domeN)}}
  p=P.amb;gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uVP,false,VP);gl.uniform1f(p.u.uT,calm?0:now);gl.uniform1f(p.u.uDpr,dpr*scale);gl.bindVertexArray(VAO.amb);gl.drawArrays(gl.POINTS,0,amb);
  rn=0;if(arrow){const a=arrow,u2=cl((now-a.t)/.22);ribbon(a.p,q=>q>.84?22*(1-(q-.84)/.16)+.5:7.5,a.c,.97*u2,0)}for(const r of ribs)r(ribbon);
  if(rn){p=P.rib;gl.useProgram(p.p);gl.uniform1f(p.u.uT,now);gl.bindVertexArray(VAO.rib);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.rib);gl.bufferSubData(gl.ARRAY_BUFFER,0,rd.subarray(0,rn*11));gl.drawArrays(gl.TRIANGLES,0,rn)}
  let n=0;for(const q of parts){if(q.del>0)continue;const l=q.l/q.t,a=q.a*Math.min(1,l*8)*(1-l*l);pd.set([q.x,q.y,q.z,Math.max(.1,q.s),q.c[0],q.c[1],q.c[2],a,q.k,q.ro],n*10);n++}
  if(n){p=P.fx;gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uVP,false,VP);gl.uniform1f(p.u.uDpr,dpr*scale);gl.bindVertexArray(VAO.fx);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.fx);gl.bufferSubData(gl.ARRAY_BUFFER,0,pd.subarray(0,n*10));gl.drawArrays(gl.POINTS,0,n)}
  /* clouds, only when the whole world is in view */
  {const a=World.haze||(flt?.9:cl((cam.s-820)/560));if(a>.01){p=P.cloud;gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uVP,false,VP);gl.uniform1f(p.u.uT,calm?0:now);gl.uniform1f(p.u.uZ,132);gl.uniform1f(p.u.uA,a);gl.uniform4f(p.u.uL,strike.x,strike.y,strike.r,strike.a);gl.bindVertexArray(VAO.cloud);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}}
  /* tokens last, always readable */
  const tok=q=>{gl.useProgram(q.p);gl.uniformMatrix4fv(q.u.uVP,false,VP);gl.uniform1f(q.u.uT,calm?0:now);gl.uniform2f(q.u.uPx,2/css.w,2/css.h);gl.uniform1f(q.u.uK,flagScale()*(q===P.flag?1:gemK))};
  if(gemN){for(let i=0;i<gemN;i++)gemData[i*8+2]=gemZ[i]+S.lift[gemI[i]]+gemH[i]*tall();gl.bindBuffer(gl.ARRAY_BUFFER,mesh.gem);gl.bufferSubData(gl.ARRAY_BUFFER,0,gemData.subarray(0,gemN*8));p=P.halo;tok(p);gl.bindVertexArray(VAO.halo);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,gemN);
    p=P.gem;tok(p);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,T.cry);gl.uniform1i(p.u.uCr,4);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,T.edge);gl.uniform1i(p.u.uEd,5);gl.bindVertexArray(VAO.gem);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,gemN)}
  if(flagN){p=P.flag;tok(p);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,T.flag);gl.uniform1i(p.u.uAt,4);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,T.king);gl.uniform1i(p.u.uKi,5);
    for(let i=0;i<flagN;i++){const l=flagI[i],q=i*10;flagData[q+2]=flagZ[i]+S.lift[l];flagData[q+8]=flagV[i]*(1-Math.min(.80,S.dim[l]*1.22));flagData[q+9]=S.quiet[l]}gl.bindVertexArray(VAO.flag);gl.bindBuffer(gl.ARRAY_BUFFER,mesh.flag);gl.bufferSubData(gl.ARRAY_BUFFER,0,flagData.subarray(0,flagN*10));gl.drawArraysInstanced(gl.TRIANGLES,0,mesh.flagN,flagN)}
  /* something in the sky above everything: the First Heart */
  if(World.sky)try{World.sky.draw(view())}catch(e){console.error(e);World.sky=null}
  gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.bindVertexArray(null)}
/* units of the map in one pixel of the page, and how much bigger signs on the ground get when the whole world is in view */
const upx=()=>cam.s/Math.max(80,css.w-ins.l-ins.r),near=()=>cl(.55+.40*upx(),1,1.62);
const flagScale=()=>{const vw=css.w-ins.l-ins.r;return cl(Math.pow(vw/cam.s*2.05,.62),.70,1.5)};
let flagZ=new Float32Array(42),flagV=new Float32Array(42),flagI=[],gemZ=new Float32Array(12),gemH=new Float32Array(12),gemI=[],gemK=1,gemJ=null,slow=0,fast=0,lastDraw=0;
function loop(ms){if(!run)return;requestAnimationFrame(loop);const t=ms/1000,el=t-lastDraw;const busy=tw||flt||drift||jobs.length||parts.length||shake>.01||arrow||World.stage||World.sky||mood.mt[3]>0&&!calm||idle>performance.now();if(document.hidden||lost||held)return;if(!busy&&el<1/31)return;if(el<1/90)return;
  dt=Math.min(.12,el);lastDraw=t;now+=dt;step();if(World.stage&&World.stage.step)World.stage.step(dt);draw();World.after&&World.after();
  /* keep it smooth on weak phones */
  if(el>.034&&busy){if(++slow>40){slow=0;if(scale>.6){scale=Math.max(.6,scale-.15);size();draw()}else if(glowOn)glowOn=false}}else if(slow>0)slow-=.5}
function size(){if(!cv)return;const r=cv.getBoundingClientRect();css.w=Math.max(1,r.width);css.h=Math.max(1,r.height);dpr=Math.min(2.25,window.devicePixelRatio||1);{const n=css.w*css.h*dpr*dpr;if(n>4.4e6)dpr*=Math.sqrt(4.4e6/n)} // no more than 4.4 million points
  const w=Math.round(css.w*dpr*scale),h=Math.round(css.h*dpr*scale);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}idle=performance.now()+400}
/* ---------- what the game uses ---------- */
const World=window.LHKWorld={
  PAL,hexc,ok:false,kings:[],font:'Alegreya Sans',after:null,S,
  async init(canvas,data,base,step){step=step||(()=>{});let got=.24;const more=v=>q=>{got+=v;step(got);return q};
    cv=canvas;D=data;gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!window.LHK_SHOT});if(!gl)return false;base=base||'';
    const[m,l,r,sd,cr]=await Promise.all([load(base+'map.webp?v=11').then(more(.30)),load(base+'lands.png?v=11').then(more(.04)),load(base+'relief.webp?v=11').then(more(.05)),load(base+'stand.webp?v=11').then(more(.08)),load(base+'kristalle.webp?v=11').then(more(.05))]);img.map=m;img.stand=sd;img.cry=cr;cryE=edges(pixels(cr,880,512));{const a=pixels(sd,...STAND.size);standA=new Uint8Array(a.length/4);for(let i=0;i<standA.length;i++)standA[i]=a[i*4+3]}await Promise.all((World.kings||[]).map((k,i)=>load(base+k.src).then(more(.012)).then(q=>img['k'+i]=q).catch(()=>{})));const a=pixels(l,W,H);ids=new Uint8Array(W*H);for(let i=0;i<ids.length;i++){const v=Math.round(a[i*4]/5);ids[i]=v>41?255:v}
    const b=pixels(r,768,1536),N=768*512;hgt=new Uint8Array(N);glow=new Uint8Array(N);bdist=new Uint8Array(N);coast=new Uint8Array(N);for(let i=0;i<N;i++){hgt[i]=b[i*4];glow[i]=b[(i+N)*4];bdist[i]=b[(i+2*N)*4]}
    const m2=new Uint8Array(N);for(let y=0;y<512;y++)for(let x=0;x<768;x++)if(ids[y*2*W+x*2]<42)m2[y*768+x]=1;
    const f2=far(m2,768,512);for(let i=0;i<N;i++){coast[i]=Math.min(255,f2[i]*2/96*255)}
    fid=new Uint8Array(FW*FH);const km=new Uint8Array(FW*FH);for(let y=0;y<FH;y++)for(let x=0;x<FW;x++)fid[y*FW+x]=ids[Math.min(H-1,y*3+1)*W+Math.min(W-1,x*3+1)];const ko=i=>i>41?'':D.T[i].k;for(let y=0;y<FH-1;y++)for(let x=0;x<FW-1;x++){const i=y*FW+x,k=ko(fid[i]),r1=ko(fid[i+1]),d1=ko(fid[i+FW]);if(k&&(r1&&k!==r1||d1&&k!==d1))km[i]=1}
    const f3=far(km,FW,FH);kdist=new Uint8Array(FW*FH);for(let i=0;i<f3.length;i++)kdist[i]=Math.min(255,f3[i]*3/48*255);
    for(let i=0;i<42;i++){S.owner[i]=-1;for(const k of['n','tired','lift','liftTo','dim','dimTo','hl','hlTo','ice','iceTo','burn','flash','light','lightTo','quiet','quietTo','quiet0'])S[k][i]=0;S.hlc[i]=null;S.flc[i]=null}
    front.a=front.b=frontMap();try{await document.fonts.load('800 40px "'+World.font+'"','0123456789')}catch(e){}
    step(.95);await new Promise(r=>setTimeout(r,30));size();build();step(1);cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});cv.addEventListener('webglcontextrestored',()=>{lost=false;build()});new ResizeObserver(()=>{size();if(World.ok&&!lost)draw()}).observe(cv);now=T0;World.ok=true;run=true;lastDraw=0;requestAnimationFrame(loop);return true},
  /* owner -1 = free; o.awake: every land in full light (map view) */
  state(o){let ch=false;seaTo=o.awake?1:.2;if(o.now)sea=seaTo;for(let i=0;i<42;i++){if(S.owner[i]!==o.owner[i])ch=true;S.owner[i]=o.owner[i];S.lightTo[i]=o.awake?1:o.owner[i]<0?0:1;S.iceTo[i]=o.ice&&o.ice[i]?1:0}
    if(ch){front.a=front.mix<1&&front.mix<.5?front.a:front.b;front.b=frontMap();front.mix=o.now?1:0;if(o.now)front.a=front.b;if(gl&&!lost)uploadFront()}
    for(let i=0;i<42;i++){const w=!!(o.dome&&o.dome[i]),d=shields[i];if(w&&!d){const t=D.T[i],n=shields[i]={i,x:t.x,y:t.y,z:heightAt(t.x,t.y)-4,r:0,c:o.dome[i]===2?[1,.56,.82]:[.25,.95,.80],a:0,sh:1};domes.push(n);anim(o.now||calm?1:650,u=>{n.r=60*ease(u);n.a=.72*u})}else if(!w&&d){delete shields[i];anim(o.now||calm?1:500,u=>{d.a=.72*(1-u);d.r=60+u*24;if(u>=1)domes.splice(domes.indexOf(d),1)})}}
    /* flags: i land, c owner, n number, king: a free king sits here, crown: a throne with a master, tired, ready: may move, quiet: far away from the player, hide: his lion stands here and carries the number */
    for(let i=0;i<42;i++)S.quiet0[i]=0;for(const f of o.flags||[])S.quiet0[f.i]=f.quiet?1:0;for(let i=0;i<42;i++)S.quietTo[i]=S.quiet0[i];
    if(o.now)for(let i=0;i<42;i++){S.light[i]=S.lightTo[i];S.ice[i]=S.iceTo[i];S.quiet[i]=S.quietTo[i]}
    flagN=0;flagI=[];(o.flags||[]).slice().sort((a,b)=>D.T[a.i].y-D.T[b.i].y).forEach(f=>{const t=D.T[f.i],k=flagN*10;flagZ[flagN]=heightAt(t.x,t.y)+1;flagV[flagN]=f.hide?0:1;flagI.push(f.i);flagData.set([t.x,t.y,flagZ[flagN],f.s||1,f.king!==undefined?9+f.king:f.c<0?8:f.c+(f.crown?4:0),cl(f.n,0,143),(f.tired?1:0)+(o.ice&&o.ice[f.i]?2:0)+(f.ready?4:0),(f.i*1.7)%6.28,1,0],k);flagN++});
    /* the crystals of the first view sink into their thrones when a match begins */
    if(gemN&&!(o.gems||[]).length&&!o.now&&!calm){if(!gemJ){const my=gemJ={};anim(520,u=>{if(gemJ!==my)return;gemK=Math.max(.001,1-u*u);if(u>=1){gemN=0;gemK=1;gemJ=null}})}idle=performance.now()+900;return}
    gemJ=null;gemK=1;gemN=0;gemI=[];(o.gems||[]).slice().sort((a,b)=>D.T[a.i].y-D.T[b.i].y).forEach(g=>{const t=D.T[g.i];gemZ[gemN]=heightAt(t.x,t.y)+1;gemH[gemN]=g.z||0;gemI.push(g.i);gemData.set([t.x,t.y,gemZ[gemN],Math.round(g.up||52)+1000*(100+Math.round(g.dx||0)),...g.c,CELL[t.k]*2+cl(+g.on||0)],gemN*8);gemN++});idle=performance.now()+900},
  look(o){for(let i=0;i<42;i++){S.dimTo[i]=o.dim?o.dim(i):0;const h=o.hl?o.hl(i):null;S.hlTo[i]=h?1:0;if(h)S.hlc[i]=h;S.liftTo[i]=o.lift?o.lift(i):0;S.quietTo[i]=o.loud&&o.loud(i)?0:S.quiet0[i]}idle=performance.now()+1200},
  arrow(a,b,c){arrow=a===undefined||a===null?null:{p:arc(Object.assign({up:S.liftTo[a]},{x:D.T[a].x,y:D.T[a].y}),Object.assign({up:S.liftTo[b]},{x:D.T[b].x,y:D.T[b].y}),46+Math.hypot(D.T[a].x-D.T[b].x,D.T[a].y-D.T[b].y)*.22),c,t:now};idle=performance.now()+300},
  cam,fly,frame,project,pick,hit,ground,k:()=>flagScale(),hold(v){held=!!v;if(!v)idle=performance.now()+600},drift(v){drift=v?now||.001:0},inset(o){Object.assign(inset,o);if(calm)Object.assign(ins,inset);idle=performance.now()+900},maxSpan,
  pan(dx,dy){tw=null;const k=cam.s/Math.max(80,css.w-ins.l-ins.r);cam.x-=dx*k;cam.y-=dy*k/Math.cos(cam.tilt);limits(cam);idle=performance.now()+300},
  zoom(f,px,py){tw=null;const a=px===undefined?null:ground(px,py);cam.s=cl(cam.s*f,320,maxSpan());cam.tilt=tiltFor(cam.s);matrix();if(a){const b=ground(px,py);cam.x+=a.x-b.x;cam.y+=a.y-b.y}limits(cam);idle=performance.now()+300},
  stage:null,sky:null,gl:()=>gl,view:()=>view(),tick(d){dt=d;now+=d;step();if(World.stage&&World.stage.step)World.stage.step(d);draw();World.after&&World.after()},post(v){glowOn=!!v},
  /* t: colour of the light, m: colour and strength of the edge */
  mood(t,m){mood.tt=t||[1,1,1];mood.mt=m||[0,0,0,0];idle=performance.now()+2500},
  /* k: list of [x, y, distance, tilt, turn], o: d seconds per piece, loop, ease seconds until the camera has joined the path. Without k the flight ends within d seconds, or at once with cut */
  flight(k,o){o=o||{};if(!k){if(!flt)return;flt=null;swp=null;if(o.cut||calm){cam.yaw=0;FOV=.5;cam.tilt=tiltFor(cam.s)}else swp={t:0,d:o.d||1,a:cam.yaw,b:cam.tilt-tiltFor(cam.s),f:FOV};return}tw=null;swp=null;drift=0;flt={k,d:o.d||4,loop:!!o.loop,t:0,b:o.ease?0:1,ease:o.ease||1,fov:o.fov||.95,o:{x:cam.x,y:cam.y,s:cam.s,tilt:cam.tilt,yaw:cam.yaw,f:FOV}};if(calm){dt=0;soar();flt.d=1e9}idle=performance.now()+500},
  get flying(){return!!flt},
  /* the first view: the camera of the picture that was on the page until now. It settles into its own within d seconds */
  start(o,d){Object.assign(cam,{x:o.x,y:o.y,s:o.s,yaw:0});tw=null;if(calm){cam.tilt=tiltFor(cam.s);FOV=.5}else{swp={t:0,d,a:0,b:o.tilt-tiltFor(o.s),f:o.fov};cam.tilt=o.tilt;FOV=o.fov}idle=performance.now()+900},
  /* the camera swings in over the sea */
  sweep(ms){if(calm)return;swp={t:0,d:(ms||2600)/1000,a:.62,b:.20};cam.yaw=.62},
  /* a shock wave bends the picture; on the map, or on the screen with s */
  warp(x,y,o){if(calm)return;o=o||{};const v={x,y,z:o.z||0,s:!!o.s,r:0,a:0};warps.push(v);anim(o.ms||620,u=>{v.r=ease(u)*(o.r||.42);v.a=(o.a||.030)*(1-u)*Math.min(1,u*9);if(u>=1)warps.splice(warps.indexOf(v),1)})},
  shake(v){if(!calm)shake=Math.max(shake,v)},flash(i,c,a){S.flc[i]=c;S.flash[i]=a||1;idle=performance.now()+900},burn(i,a){S.burn[i]=a||1},
  /* light runs over a land that changes hands */
  wave(i,from,old){const t=D.T[i],f=from===undefined||from<0?t:D.T[from],a=Math.atan2(f.y-t.y,f.x-t.x),v={i,x:t.x+Math.cos(a)*46,y:t.y+Math.sin(a)*46,r:0,o:old,l:old<0?0:1};S.light[i]=1;S.wave.push(v);if(S.wave.length>3)S.wave.shift();return anim(calm?250:900,u=>{v.r=ease(u)*260;if(u>=1)S.wave.splice(S.wave.indexOf(v),1)})},
  fx:{burst,ring,light,later,anim,arc,bolt,ribs,discs,domes,heightAt,parts},time:()=>now,calm:()=>calm,size,css};
const W3=World;
})();
