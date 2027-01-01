// World: track, terrain, forest, road furniture, light, sky and haze.
import * as T from 'three';

import {city,LM} from './city.js';
export const NIGHT=document.documentElement?.dataset?.look=='night'||globalThis.location?.hash.includes('night');

// ---------- light: one place decides the sun, the haze and the sky for every material ----------
const EL=13*Math.PI/180, AZ=-0.30;                      // sun height, and how far it sits left of "straight ahead" at the start
export const SUN=new T.Vector3(Math.sin(AZ)*Math.cos(EL),Math.sin(EL),-Math.cos(AZ)*Math.cos(EL)).normalize();
const f=n=>n.toFixed(5);
export const HAZE=`
const vec3 SUND=vec3(${f(SUN.x)},${f(SUN.y)},${f(SUN.z)});
${NIGHT?`const vec3 SUNC=vec3(.018,.026,.042);const vec3 AMB=vec3(.040,.052,.078);const float HD=.0042;
vec3 hazeCol(vec3 v){ return vec3(.006,.008,.011)+vec3(.021,.021,.021)*exp(-abs(v.y)*7.5); }`:`const vec3 SUNC=vec3(1.,.70,.40);const vec3 AMB=vec3(.50,.58,.68);const float HD=.00165;
vec3 hazeCol(vec3 v){ float c=max(dot(v,SUND),0.);
  return vec3(.50,.51,.50)+vec3(.62,.40,.18)*pow(c,3.)+vec3(1.5,.92,.42)*pow(c,22.); }`}
vec3 haze(vec3 col,vec3 w,float cy){ float d=length(w); vec3 v=w/max(d,.01);
  float a=1.-exp(-max(d-12.,0.)*HD*exp(-max(cy+w.y*.5,-10.)*.013));
  return mix(col,hazeCol(v),a); }
`;
T.ShaderChunk.fog_pars_vertex='varying vec3 vFogV;';
T.ShaderChunk.fog_vertex='vFogV=mvPosition.xyz;';
T.ShaderChunk.fog_pars_fragment='varying vec3 vFogV;'+HAZE;
T.ShaderChunk.fog_fragment='gl_FragColor.rgb=haze(gl_FragColor.rgb,(vec4(vFogV,0.)*viewMatrix).xyz,cameraPosition.y);';

export const NOISE=`
float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.15+vn(p*8.3)*.08;}`;

export const SKYF=`uniform sampler2D tSky;
vec3 skyTex(vec3 d){ float el=asin(clamp(d.y,-1.,1.))*57.29578; float e=max(el-9.7*(1.-max(el,0.)/90.),.2);
  float u=atan(d.z,d.x)/6.2831853+.5-${f(Math.atan2(SUN.z,SUN.x)/(2*Math.PI)+.5)}+.6118;
  vec3 s=textureGrad(tSky,vec2(u,1.-(90.-e)/180.*2048./1088.),vec2(.0002,0.),vec2(0.,.0004)).rgb; return s*s*4.; }
${NIGHT?`vec3 sky(vec3 d){ float l=dot(skyTex(normalize(d+vec3(0.,.12,0.))),vec3(.33));return vec3(.0008,.0011,.0020)+vec3(.004,.0045,.006)*smoothstep(.45,1.8,l)+vec3(.021,.021,.021)*exp(-max(d.y,0.)*7.5)*(.75+.35*smoothstep(.4,1.4,l)); }`:`vec3 sky(vec3 d){ vec3 c=skyTex(d); float g=max(dot(d,SUND),0.);
  c=mix(c*vec3(.92,.95,.98),hazeCol(d),exp(-max(d.y,0.)*9.));
  c+=vec3(1.,.62,.28)*(pow(g,60.)*1.1+pow(g,700.)*7.)+vec3(1.,.8,.55)*smoothstep(.99955,.9998,g)*60.; return c; }`}`;

// ---------- helpers ----------
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hsh=(x,y)=>{let n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return (hsh(i,j)*(1-u)+hsh(i+1,j)*u)*(1-v)+(hsh(i,j+1)*(1-u)+hsh(i+1,j+1)*u)*v};
const fbm=(x,y)=>vn(x,y)*.5+vn(x*2.1+5,y*2.1)*.28+vn(x*4.3,y*4.3+9)*.14+vn(x*8.7,y*8.7)*.08;
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};

// smooth base height: the road follows it exactly, so cars and road always agree
export const baseY=(x,z)=>6*Math.sin(x*.0061+1)+5*Math.sin(z*.0068+.4)+4*Math.sin((x+z)*.0041);
export function baseN(x,z,o){const e=2;return o.set(baseY(x-e,z)-baseY(x+e,z),2*e,baseY(x,z-e)-baseY(x,z+e)).normalize()}

// ---------- the track: a closed curve, cut into equal 2 m steps ----------
const MAPS={
  city:   [[0,260],[0,-120],[-30,-480],[90,-800],[380,-900],[640,-760],[660,-470],[800,-200],[930,110],[800,400],[540,500],[330,430],[160,520]],
  highway:[[80,580],[80,100],[80,-380],[80,-860],[220,-1020],[520,-1020],[660,-860],[660,-380],[660,100],[660,580],[520,740],[220,740]],
  curves: [[0,400],[-120,120],[140,-100],[-130,-360],[120,-640],[40,-900],[360,-980],[640,-820],[520,-540],[780,-300],[620,-40],[880,220],[660,500],[340,420],[140,620]],
  oval:   [[0,340],[0,-40],[0,-440],[0,-760],[180,-960],[540,-960],[720,-760],[720,-440],[720,-40],[720,340],[540,540],[180,540]]
};
let _mk='city';try{const q=new URLSearchParams(location.search).get('map')||localStorage.getItem('chase_map');if(q&&MAPS[q])_mk=q}catch{}
export const MAP_ID=_mk;
const P=MAPS[_mk];
const curve=new T.CatmullRomCurve3(P.map(p=>new T.Vector3(p[0],0,p[1])),true,'centripetal'); curve.arcLengthDivisions=4000;
export const LEN=curve.getLength(), N=Math.round(LEN/2), DS=LEN/N, HW=7.4, RAIL=8.7;
export const tr={x:new Float32Array(N),z:new Float32Array(N),tx:new Float32Array(N),tz:new Float32Array(N),k:new Float32Array(N)};
{ const p=curve.getSpacedPoints(N); for(let i=0;i<N;i++){tr.x[i]=p[i].x;tr.z[i]=p[i].z}
  for(let i=0;i<N;i++){const a=(i+N-1)%N,b=(i+1)%N;let x=tr.x[b]-tr.x[a],z=tr.z[b]-tr.z[a],l=Math.hypot(x,z);tr.tx[i]=x/l;tr.tz[i]=z/l}
  for(let i=0;i<N;i++){const a=(i+N-4)%N,b=(i+4)%N;tr.k[i]=(tr.tx[a]*tr.tz[b]-tr.tz[a]*tr.tx[b])/(8*DS)} }
export const W=i=>((i%N)+N)%N;
// nearest point on the track; `hint` keeps the search local
export function nearest(x,z,hint,o){ let bi=0,bd=1e12;
  if(hint==null){for(let i=0;i<N;i+=4){const d=(tr.x[i]-x)**2+(tr.z[i]-z)**2;if(d<bd){bd=d;bi=i}}hint=bi;bd=1e12}
  for(let j=-14;j<=14;j++){const i=W(hint+j),d=(tr.x[i]-x)**2+(tr.z[i]-z)**2;if(d<bd){bd=d;bi=i}}
  const dx=x-tr.x[bi],dz=z-tr.z[bi]; o.i=bi; o.f=(dx*tr.tx[bi]+dz*tr.tz[bi])/DS; o.lat=-dx*tr.tz[bi]+dz*tr.tx[bi]; return o }   // lat > 0 = right-hand side
export function at(i,lat,o){i=W(i);const a=Math.floor(i),b=W(a+1),t=i-a;const tx=tr.tx[a]*(1-t)+tr.tx[b]*t,tz=tr.tz[a]*(1-t)+tr.tz[b]*t;
  o.x=tr.x[a]*(1-t)+tr.x[b]*t-tz*lat;o.z=tr.z[a]*(1-t)+tr.z[b]*t+tx*lat;o.tx=tx;o.tz=tz;return o}

// ---------- terrain grid ----------
const CX0=-420,CZ0=-1270,CELL=5,GX=344,GZ=430;
const dist=new Float32Array((GX+1)*(GZ+1)).fill(1e6), hgt=new Float32Array((GX+1)*(GZ+1));
for(let i=0;i<N;i+=2){const a=Math.round((tr.x[i]-CX0)/CELL),b=Math.round((tr.z[i]-CZ0)/CELL);
  for(let v=-24;v<=24;v++)for(let u=-24;u<=24;u++){const p=a+u,q=b+v;if(p<0||q<0||p>GX||q>GZ)continue;const d=Math.hypot(CX0+p*CELL-tr.x[i],CZ0+q*CELL-tr.z[i]),k=q*(GX+1)+p;if(d<dist[k])dist[k]=d}}
for(let q=0;q<=GZ;q++)for(let p=0;p<=GX;p++){const k=q*(GX+1)+p,x=CX0+p*CELL,z=CZ0+q*CELL,d=Math.min(dist[k],122);
  const hill=(fbm(x*.0065+3,z*.0065)-.36)*95+fbm(x*.03,z*.03)*9, edge=ss(0,1,Math.max(Math.abs(p/GX-.5),Math.abs(q/GZ-.5))*2.6-.3)*55;
  hgt[k]=baseY(x,z)-1.1*(1-ss(12,20,d))+ss(15,95,d)*(hill+edge)+ss(13,26,d)*1.2*vn(x*.12,z*.12)}
const bil=(A,x,z)=>{let u=(x-CX0)/CELL,v=(z-CZ0)/CELL;u=Math.min(GX-.01,Math.max(0,u));v=Math.min(GZ-.01,Math.max(0,v));const i=u|0,j=v|0,k=j*(GX+1)+i;u-=i;v-=j;return(A[k]*(1-u)+A[k+1]*u)*(1-v)+(A[k+GX+1]*(1-u)+A[k+GX+2]*u)*v};
const D=(x,z)=>bil(dist,x,z), H=(x,z)=>bil(hgt,x,z);

export function build(tex,U){
  const scene=new T.Scene(); scene.fog=new T.FogExp2(0,1);
  const refl=o=>{o.traverse(q=>q.layers.enable(1));return o};             // things seen in the wet road
  // sun
  const sun=new T.DirectionalLight(NIGHT?new T.Color(.45,.62,1):new T.Color(1,.70,.40),NIGHT?.22:13); sun.castShadow=!NIGHT; sun.shadow.mapSize.set(2048,2048);
  const sc=sun.shadow.camera; sc.left=-62;sc.right=62;sc.top=62;sc.bottom=-62;sc.near=1;sc.far=420; sun.shadow.bias=-.0006; sun.shadow.normalBias=.05; sun.shadow.radius=2.2;
  scene.add(sun,sun.target); refl(sun);
  // sky
  const skyM=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{tSky:{value:tex.sky}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position*900.,1.);gl_Position.z=gl_Position.w*.999999;}',
    fragmentShader:'varying vec3 d;'+HAZE+SKYF+'void main(){gl_FragColor=vec4(sky(normalize(d)),1.);}'});
  const skyO=new T.Mesh(new T.SphereGeometry(1,48,24),skyM); skyO.frustumCulled=false; skyO.renderOrder=10; scene.add(refl(skyO));
  // what shiny things reflect: the sky, a dark forest edge and the road
  const env=new T.Scene(); const eM=skyM.clone(); eM.depthTest=false; eM.uniforms.tSky.value=tex.sky;
  eM.vertexShader='varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);}';
  eM.fragmentShader='varying vec3 d;'+HAZE+NOISE+SKYF+`void main(){vec3 v=normalize(d);float a=atan(v.z,v.x);vec3 c=min(sky(v),vec3(26.));
    float top=.10+.20*vn(vec2(a*7.,1.))+.10*vn(vec2(a*31.,4.)); vec3 t=mix(vec3(.045,.05,.03),vec3(.16,.09,.03),vn(vec2(a*13.,v.y*9.)))*(1.+1.5*pow(max(dot(v,SUND),0.),4.));
    c=mix(t,c,smoothstep(top-.03,top+.05,v.y)); c=mix(vec3(.10,.095,.085),c,smoothstep(-.05,.02,v.y)); gl_FragColor=vec4(c,1.);}`;
  // at night: a photographed city square, so paint and glass mirror something real
  if(NIGHT){eM.uniforms.tE={value:tex.env};eM.fragmentShader=`varying vec3 d;uniform sampler2D tE;void main(){vec3 v=normalize(d);vec3 c=texture2D(tE,vec2(atan(v.z,v.x)/6.28318+.5,asin(clamp(v.y,-1.,1.))/3.14159+.5)).rgb;c=(exp2(c*9.3264)-1.)/8.;if(v.y<0.)c*=mix(1.,.35,smoothstep(0.,-.25,v.y));gl_FragColor=vec4(c,1.);}`}
  env.add(new T.Mesh(new T.SphereGeometry(10,48,24),eM));

  const R=rng(7), SEG=Math.ceil(N/60);
  // ---------- ribbons that follow the road ----------
  const ribbon=(prof,i0,i1,uvw)=>{const n=i1-i0+1,m=prof.length,p=[],nn=[],uv=[],ix=[],o={},nv=new T.Vector3();
    for(let a=0;a<n;a++){at(i0+a,0,o);const rx=-o.tz,rz=o.tx;for(let b=0;b<m;b++){const[l,h]=prof[b],x=o.x+rx*l,z=o.z+rz*l;p.push(x,baseY(x,z)+h,z);uv.push(l,(i0+a)*DS);
      const q=prof[Math.min(m-1,b+1)],r=prof[Math.max(0,b-1)];let dl=q[0]-r[0],dh=q[1]-r[1],L=Math.hypot(dl,dh)||1;baseN(x,z,nv);const c=dl/L,s=dh/L;nn.push(nv.x*c-rx*s,nv.y*c,nv.z*c-rz*s)}}
    for(let a=0;a<n-1;a++)for(let b=0;b<m-1;b++){const k=a*m+b;ix.push(k,k+1,k+m,k+1,k+m+1,k+m)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(nn,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeBoundingSphere();return g};

  // ---------- road ----------
  const roadM=new T.MeshStandardMaterial({color:0xffffff,roughness:.8,metalness:0,envMapIntensity:.55});
  roadM.onBeforeCompile=s=>{Object.assign(s.uniforms,{tA:{value:tex.asph_d},tN:{value:tex.asph_n},tL:{value:tex.leaf_d},tMc:{value:tex.road_m},tR:U.tRefl,tLm:U.tLm,uRM:U.uRM,uPN:U.uPN,uPP:U.uPP,uT:U.uT,uMore:U.uMore,...(NIGHT?{tPv:{value:tex.kit.wd},tPn:{value:tex.kit.wn},uCs:U.uCs,uLs:U.uLs,uPo:U.uPo,uPc:U.uPc}:{})});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vR;varying vec3 vW;').replace('#include <fog_vertex>','#include <fog_vertex>\nvR=uv;vW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec2 vR;varying vec3 vW;uniform sampler2D tA,tN,tR,tL,tLm,tMc;${NIGHT?'uniform mediump sampler2DArray tPv,tPn;uniform vec4 uCs[6];uniform vec4 uLs[8];uniform vec4 uPo[2];uniform vec3 uPc[2];':''}uniform mat4 uRM;uniform vec3 uPN,uPP;uniform float uT,uMore;${NOISE}
      float wet,pud,nmh;vec3 nT;
      float line(float x,float c,float w){float a=fwidth(x)*.75;return smoothstep(w+a,w-a,abs(x-c));}`)
    .replace('#include <map_fragment>',`
      vec2 u1=vR/4.2,u2=(vR.yx+vec2(3.1,0.))/11.3; float mixn=smoothstep(.35,.65,fbm(vR*.09));
      vec3 a1=texture2D(tA,u1).rgb,a2=texture2D(tA,u2).rgb; vec3 alb=mix(a1,a2,mixn*.65); vec3 n1=texture2D(tN,u1).rgb,n2=texture2D(tN,u2).rgb; vec3 nm=mix(n1,n2,mixn*.65);
      ${NIGHT?`{float m1=texture2D(tMc,vR.yx/19.).r,m2=texture2D(tMc,vR.yx/vec2(27.,23.)+.37).r;float mc=mix(m1,m2,smoothstep(.4,.6,fbm(vR*.031+9.)));alb*=mix(1.,mc*2.,.95);
        vec2 pi=vec2(floor(vR.x/3.7),floor(vR.y/17.));float ph=h21(pi+3.);vec2 pq=vec2(fract(vR.x/3.7)*3.7,fract(vR.y/17.)*17.),pa=vec2(.5+h21(pi+5.)*.7,3.+h21(pi+7.)*5.),pb=pa+vec2(1.3+h21(pi+9.)*1.2,2.+h21(pi+11.)*5.);vec2 pe=max(pa-pq,pq-pb);float pd=max(pe.x,pe.y)+(fbm(vR*3.)-.5)*.05,aw=fwidth(vR.x)+.004;float ins=smoothstep(aw,-aw,pd)*step(.72,ph);alb=mix(alb,alb*vec3(.60,.60,.62),ins);alb*=1.-.6*smoothstep(.045+aw,.02,abs(pd))*step(.72,ph);
        float mh=length(vec2(vR.x-(h21(vec2(floor(vR.y/53.),2.))>.5?2.1:-5.),mod(vR.y,53.)-26.));float md=smoothstep(.36+aw,.36-aw,mh);vec2 mg=abs(fract(vR*11.)-.5);alb=mix(alb,vec3(.055)*(1.+1.4*step(.27,max(mg.x,mg.y))),md);alb*=1.-.6*smoothstep(.04+aw,.0,abs(mh-.38));}`:''}
      float ax=abs(vR.x); float n0=fbm(vR*vec2(.22,.05)),n3=fbm(vR*vec2(1.3,.5)+20.),n4=vn(vR*9.);
      float track=smoothstep(.55,.1,abs(abs(ax-1.95)-.8))+smoothstep(.55,.1,abs(abs(ax-5.45)-.8));     // tyre tracks
      alb*=.80+.35*n3; alb*=1.-.16*track; alb=mix(alb,alb*vec3(.62,.6,.6),smoothstep(.10,.0,abs(vR.x+2.2+n0*3.-1.5)-.03)*.0);
      float seam=line(vR.x+.07*n3,3.55,.018)+line(vR.x+.07*n3,-3.55,.018); float cr=smoothstep(.035,.0,abs(fbm(vR*vec2(.55,.4)+3.)-.5))*smoothstep(.45,.7,vn(vR*.07+9.)); alb*=1.-.55*max(seam*.5,cr);
      // painted lines, worn
      ${NIGHT?`float walk=smoothstep(7.96,7.985,ax),kerb=smoothstep(7.62,7.66,ax)*(1.-walk);{vec3 pv=texture(tPv,vec3(vR/1.55,8.)).rgb;vec3 pn=texture(tPn,vec3(vR/1.55,8.)).rgb;pv=mix(pv,vec3(dot(pv,vec3(.33))),.35)*1.15*(.65+.6*n3);nm=mix(nm,vec3(pn.xy,1.),walk);alb=mix(alb,pv,walk);vec3 kc=texture(tPv,vec3(vR/2.7,5.)).rgb*(.55+.5*n3);kc*=1.-.7*smoothstep(.485,.497,abs(fract(vR.y/1.0)-.5));alb=mix(alb,kc*.9,kerb);}`:''}
      float worn=smoothstep(.18,.55,n3*.6+n4*.35+.12); float dash=smoothstep(.0,.15,mod(vR.y,12.))*smoothstep(4.65,4.5,mod(vR.y,12.));
      float wl=(line(ax,3.7,.065)*dash+line(ax,6.95,.075))*worn, yl=(line(ax,.16,.06))*worn;
      alb=mix(alb,vec3(.62,.61,.57),wl*.85); alb=mix(alb,vec3(.62,.38,.06),yl*.88);
      float grit=smoothstep(6.6,7.4,ax+n3*.9-.4); alb=mix(alb,alb*vec3(1.05,.9,.7),grit*.8);
      // fallen leaves gather at the edges and between the tracks
      vec3 lf=texture2D(tL,vR/1.9).rgb; float lh=dot(lf,vec3(.5,.4,.1)); float lm=smoothstep(4.6,7.6,ax+n0*2.2-1.)*.62+.16*(1.-track); lm=smoothstep(.0,.05,lh*2.1-1.+lm*(.55+.9*fbm(vR*vec2(.5,.16)+70.))-.02)${NIGHT?'*.0':''};
      alb=mix(alb,lf*vec3(1.5,1.1,.75),lm);
      nmh=nm.b;
      // water: a damp film everywhere, standing water in the tyre tracks and low spots
      float lo=fbm(vR*vec2(.16,.055)+40.)+.10*track+.10*smoothstep(5.8,7.,ax)-.18*(1.-nm.b)*0.;
      pud=smoothstep(.555,.64,lo-(alb.g-.12)*.25)*(1.-lm); wet=max(smoothstep(.30,.56,lo),pud);
      ${NIGHT?`{float dp=smoothstep(.36,.62,lo);float gut=smoothstep(6.9,7.5,ax)*(1.-smoothstep(7.6,7.64,ax));pud=smoothstep(.625,.76,lo+uMore+gut*.06+(.5-nm.b)*.10)*.8;wet=max(mix(.62,.95,dp),pud);}`:''}
      ${NIGHT?'alb=mix(alb,vec3(dot(alb,vec3(.3,.5,.2)))*vec3(.92,.98,1.06),.55*(1.-yl)*(1.-wl));alb*=mix(1.,.36,wet)*.62*(.55+.9*nm.b);':'alb*=mix(1.,.42,wet);'} diffuseColor.rgb=alb*.92; nT=vec3((nm.xy*2.-1.)*mix(${NIGHT?'2.6':'1.15'},.05,pud),1.); nT.xy*=mix(1.,${NIGHT?'.85':'.6'},wet);
      ${NIGHT?`{vec2 rp=vR*3.2;vec2 rn=vec2(0.);for(int k=0;k<2;k++){vec2 g=rp*(1.+float(k)*.7)+float(k)*5.3;vec2 i=floor(g),f=fract(g)-.5;float h=h21(i+float(k)*17.);float t=fract(uT*1.5+h*9.);vec2 o=(vec2(h21(i+3.1),h21(i+7.7))-.5)*.5;vec2 e=f-o;float r=length(e);float wv=sin((r-t*.45)*52.)*smoothstep(.09,.0,abs(r-t*.45))*(1.-t)*step(.35,h);rn+=e/max(r,.02)*wv;}nT.xy+=rn*.15*pud*smoothstep(22.,4.,length(vViewPosition))*.8;}`:''}`)
    .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+(NIGHT?'reflectedLight.directSpecular*=uMore>0.?.05:.5;reflectedLight.indirectSpecular*=.06;':'')).replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(mix(${NIGHT?'.95,.66':'.86,.42'},wet),${NIGHT?'.14':'.09'},pud); roughnessFactor=mix(roughnessFactor,.55,(wl+yl)*.5*(1.-pud));`)
    .replace('#include <normal_fragment_maps>',`{vec3 Bv=normalize(dFdx(vW)*dFdy(vR.y)-dFdy(vW)*dFdx(vR.y)+1e-6);vec3 Nw=vec3(0.,1.,0.);
       vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);vec2 dux=dFdx(vR),duy=dFdy(vR);vec3 q1=cross(dpy,normal),q0=cross(normal,dpx);vec3 Tt=q1*dux.x+q0*duy.x,Bt=q1*dux.y+q0*duy.y;float dm=inversesqrt(max(max(dot(Tt,Tt),dot(Bt,Bt)),1e-12));
       float fd=smoothstep(90.,15.,length(vViewPosition));normal=normalize(Tt*dm*nT.x*fd+Bt*dm*nT.y*fd+normal*1.);}`)
    .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directSpecular=reflectedLight.directSpecular/(1.+reflectedLight.directSpecular*'+(NIGHT?'2.6':'.35')+');')
    .replace('#include <opaque_fragment>',`
      { vec3 Vv=normalize(vViewPosition); float nv=clamp(dot(normalize(vNormal),Vv),0.,1.); vec3 nW=(vec4(normal,0.)*viewMatrix).xyz;
        vec3 pp=vW-uPN*dot(vW-uPP,uPN); vec4 q=uRM*vec4(pp,1.); vec2 r=q.xy/q.w; float dst=length(vViewPosition);
        vec2 jt=(nW.xz)*mix(.16,.05,pud)/(1.+dst*.02); r+=vec2(jt.x,jt.y*1.6);
        float lod=mix(4.2,.6,pud); lod=mix(5.,lod,wet); vec3 c=vec3(0.); float st=mix(.055,.004,pud);
        ${NIGHT?`{float near=smoothstep(34.,3.,dst);vec3 fn=texture2D(tN,vR*1.35).rgb;float gr=clamp((fn.y-.5)*2.6+(nm.y-.5)*2.2,-1.,1.),gx=(fn.x-.5)*2.+(nm.x-.5)*2.;float j=h21(gl_FragCoord.xy+fract(uT)*60.);st=mix(.26,.022,pud);lod=mix(2.6,.6,pud);vec2 o=vec2(gx*.030,gr*.20)*near*(1.-pud);float ws=0.;for(int k=0;k<10;k++){float t=(float(k)+j)/10.*2.-1.;float w=exp(-t*t*3.);c+=min(textureLod(tR,r+o+vec2(0.,t*st),lod).rgb,vec3(16.))*w;ws+=w;}c/=ws;}`:`c+=textureLod(tR,r,lod).rgb*.34; c+=textureLod(tR,r+vec2(0.,st),lod).rgb*.24; c+=textureLod(tR,r-vec2(0.,st),lod).rgb*.24; c+=textureLod(tR,r+vec2(0.,st*2.2),lod).rgb*.18;`}
        float F=.022+.978*pow(1.-nv,5.); float k=mix(mix(.16,.62,wet),1.,pud); outgoingLight+=(uMore>0.?.68:1.)*min(c,vec3(${NIGHT?'uMore>0.?mix(2.2,5.,pud):mix(5.,4.,pud)':'3.2'}))*${NIGHT?'mix((.09+.80*pow(1.-nv,2.6))*wet*(.12+1.75*nmh*nmh*1.35),F*.70+.03,pud)':'F*k'}; ${NIGHT?`{vec3 vv=normalize(vW-cameraPosition);vec3 fn=texture2D(tN,vR*1.7).rgb;float fac=pow(clamp(.5+(fn.y-.5)*3.2+(nm.x-.5)*1.6,0.,1.),2.);fac=mix(.30,fac*2.6,smoothstep(45.,6.,dst));float rip=(vn(vR*vec2(5.,1.6))-.5)*.030+(fn.x-.5)*.075*smoothstep(40.,4.,dst);vec2 hv=normalize(vv.xz);float rp2=rip*(1.-pud);fac*=.35+1.3*smoothstep(.25,.75,vn(vR*vec2(2.1,.55)+13.)*.6+vn(vR*vec2(9.,3.))*.4);float ev=asin(clamp(-vv.y,0.,1.));vec3 col=vec3(0.);
          for(int i=0;i<8;i++){vec3 d=uLs[i].xyz-vW;float dd=length(d);float dl=max(length(d.xz),.01);if(dot(d.xz,hv)<0.)continue;float dh=(d.x*hv.y-d.z*hv.x)/dl-rp2;float el=d.y/dd;el+=el*el*el*.2;float dv=el-ev;float wd=.013+.007*(1.-pud);col+=exp(-dh*dh/(wd*wd))*exp(-dv*dv/mix(dv<0.?.075:.034,.002,pud))/(1.+dd*.014);}
          col*=vec3(1.,.55,.20);for(int i=0;i<2;i++){vec3 d=uPo[i].xyz-vW;float dd=length(d);if(dd>90.)continue;float dl=max(length(d.xz),.01);if(dot(d.xz,hv)<0.)continue;float dh=(d.x*hv.y-d.z*hv.x)/dl-rp2;float el=d.y/dd;float dv=el-ev;float wd=.022+.30/max(dd,3.)*.5;col+=max(uPc[i]*uPc[i]*24.-.012,0.)*exp(-dh*dh/(wd*wd))*exp(-dv*dv/mix(.034,.004,pud))*2.3/(1.+dd*.02);}
          outgoingLight+=col*wet*mix(fac*.95,1.3,pud)*step(ax,7.66);}
        {vec2 q=(vW.xz-vec2(${LM.x}.,${LM.z}.))/vec2(${LM.w}.,${LM.h}.);vec3 l=texture2D(tLm,q).rgb;l=l*l*4.*2.5;l/=1.+max(l.r,max(l.g,l.b))*.35;outgoingLight+=diffuseColor.rgb*l;}{float sh=1.;for(int i=0;i<6;i++){vec2 d=vW.xz-uCs[i].xy;if(dot(d,d)>16.||abs(vW.y-uCs[i].w)>1.2)continue;float s=sin(uCs[i].z),c=cos(uCs[i].z);vec2 l=abs(vec2(d.x*c-d.y*s,d.x*s+d.y*c))-(uMore>0.?vec2(.92,2.3):vec2(.72,2.05));float e=length(max(l,0.))+min(max(l.x,l.y),0.);sh*=1.-.86*smoothstep(.55,-.35,e);}outgoingLight*=sh;}`:''} }
      #include <opaque_fragment>`)};
  const roads=new T.Group(); for(let s=0;s<SEG;s++){const g=ribbon([[-HW-.4,.0],[-3.7,.0],[0,.03],[3.7,.0],[HW+.4,.0]],s*60,Math.min(N,(s+1)*60));const m=new T.Mesh(g,roadM);m.receiveShadow=true;roads.add(m)} scene.add(roads);

  // ---------- ground ----------
  const groundM=new T.MeshStandardMaterial({roughness:.95,envMapIntensity:.55});
  groundM.onBeforeCompile=s=>{Object.assign(s.uniforms,{tLm:U.tLm,tL:{value:tex.leaf_d},tLn:{value:tex.leaf_n},tG:{value:tex.gras_d},tGn:{value:tex.gras_n},tK:{value:tex.rock_d},tKn:{value:tex.rock_n}});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW,vNw;').replace('#include <fog_vertex>','#include <fog_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vNw=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW,vNw;uniform sampler2D tL,tLn,tG,tGn,tK,tKn,tLm;vec3 gn;float gr;'+NOISE)
    .replace('#include <map_fragment>',`vec2 p=vW.xz; float a=fbm(p*.05),b=fbm(p*.31+9.); float g=smoothstep(.42,.58,a*.6+b*.4); vec3 w=normalize(vNw); float st=smoothstep(.80,.66,w.y+(b-.5)*.18);
      vec3 l=texture2D(tL,p/2.6).rgb,l2=texture2D(tL,p.yx/9.7).rgb,gg=texture2D(tG,p/2.2).rgb; l=mix(l,l2,.4); vec2 rp=(abs(w.x)>abs(w.z)?vW.zy:vW.xy)/5.; vec3 k=texture2D(tK,rp).rgb*.8;
      l*=mix(vec3(1.25,.92,.60),vec3(1.9,.98,.42),smoothstep(.45,.62,fbm(p*.021+31.))); gg*=vec3(.95,.98,.52); vec3 c=mix(l,gg,g); c=mix(c,k,st); c*=.35+1.1*fbm(p*.012+4.)*(.55+.9*fbm(p*.9)); diffuseColor.rgb=c;
      vec3 n=mix(texture2D(tLn,p/2.6).rgb,texture2D(tGn,p/2.2).rgb,g); n=mix(n,texture2D(tKn,rp).rgb,st); gn=vec3(n.xy*2.-1.,0.)*1.1; gr=n.b;`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.62,1.,gr);')
    .replace('#include <normal_fragment_maps>','{float fd=smoothstep(120.,20.,length(vViewPosition));vec3 nw=normalize(normalize(vNw)+vec3(gn.x,0.,-gn.y)*fd);normal=normalize((viewMatrix*vec4(nw,0.)).xyz);}')};
  // roadside strip, dips under the terrain on its outer edge
  for(let s=0;s<SEG;s++)for(const d of[-1,1]){let pr=(NIGHT?[[HW+.2,.0],[7.66,.0],[7.68,.14],[9,.15],[16,.15],[34,.1]]:[[HW+.2,-.03],[8.6,-.04],[10,-.12],[12.5,-.2],[15.5,-.35],[19,-1.6]]).map(q=>[q[0]*d,q[1]]);if(d<0)pr.reverse();const m=new T.Mesh(ribbon(pr,s*60,Math.min(N,(s+1)*60)),NIGHT?roadM:groundM);m.receiveShadow=true;scene.add(m)}
  { const nx=8,nz=10,sx=GX/nx,sz=GZ/nz; const nrm=(p,q)=>{const h=(a,b)=>hgt[Math.min(GZ,Math.max(0,b))*(GX+1)+Math.min(GX,Math.max(0,a))];return[h(p-1,q)-h(p+1,q),2*CELL,h(p,q-1)-h(p,q+1)]};
    for(let b=0;b<nz;b++)for(let a=0;a<nx;a++){const ps=[],ns=[],ix=[];for(let q=0;q<=sz;q++)for(let p=0;p<=sx;p++){const P=a*sx+p,Q=b*sz+q;ps.push(CX0+P*CELL,hgt[Q*(GX+1)+P],CZ0+Q*CELL);const n=nrm(P,Q),L=Math.hypot(...n);ns.push(n[0]/L,n[1]/L,n[2]/L);if(p<sx&&q<sz){const k=q*(sx+1)+p;ix.push(k,k+sx+1,k+1,k+1,k+sx+1,k+sx+2)}}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('normal',new T.Float32BufferAttribute(ns,3));g.setIndex(ix);g.computeBoundingSphere();const m=new T.Mesh(g,groundM);m.receiveShadow=true;if(!NIGHT)scene.add(m)} }

  // ---------- forest: photographs of real 3D trees that turn towards the camera ----------
  const treeV=`attribute vec4 aP;attribute vec4 aS;attribute vec4 aT;varying vec2 vU;varying float vH,vL;varying vec3 vC,vW,vRt,vFw;varying vec2 vUv;uniform float uT,uFar;
    void main(){ vec3 c=(modelMatrix*vec4(aP.xyz,1.)).xyz;
      #ifdef DEPTH
      vec3 fw=SUND;
      #else
      vec3 fw=cameraPosition-c;
      #endif
      fw.y=0.; float dc=length(fw); fw/=max(dc,.01); vec3 rt=vec3(fw.z,0.,-fw.x); float s=1.; 
      #ifdef CARD
      s=smoothstep(uFar,uFar*.7,dc);
      #endif
      float fl=aT.w<0.?-1.:1.; vec2 q=position.xy; vec3 w=c+rt*q.x*aP.w*s+vec3(0.,q.y*aS.x*s,0.); float sw=q.y*q.y*aS.x*.012; w.xz+=vec2(sin(uT*1.3+c.x*.3+c.z*.2),cos(uT*1.1+c.z*.3))*sw;
      #ifdef DEPTH
      w-=SUND*1.2;
      #endif
      vU=vec2(aS.y+(fl*q.x+.5)*aS.w,1.-aS.z-(1.-q.y)*TH(aS)); vH=q.y; vL=abs(aT.w); vC=aT.rgb; vW=w; vRt=rt*fl; vFw=fw; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
  const treeF=`uniform sampler2D tC,tN,tLm;varying float vH,vL;varying vec2 vU;varying vec3 vC,vW,vRt,vFw;
    float cov(float a,vec2 sz){vec2 dx=dFdx(vU)*sz,dy=dFdy(vU)*sz;float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));return a*(1.+lod*.22);}
    void main(){ vec4 t=texture2D(tC,vU);
    #ifdef DEPTH
      if(t.a<.45)discard; gl_FragColor=vec4(1.); return;
    #else
      float a=cov(t.a,vec2(textureSize(tC,0))); a=clamp((a-.42)/max(fwidth(a),.08)+.5,0.,1.); if(a<.04)discard;
      vec3 c=t.rgb; float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b)); float leaf=smoothstep(.86,.99,c.g/max(c.r,.001))*smoothstep(.25,.45,(mx-mn)/max(mx,.001)); float lu=dot(c,vec3(.35,.55,.1));
      c=vC.r>9.?c*vC.g:mix(c*vec3(1.25,1.15,1.05),lu*vC,leaf);
      #ifdef CARD
        vec3 N=normalize(vec3(0.,1.,0.)+vFw*.3);
      #else
        vec3 n=texture2D(tN,vU).xyz*2.-1.; vec3 N=normalize(vRt*n.x+vec3(0.,n.y,0.)+vFw*n.z);
      #endif
      vec3 w=vW-cameraPosition; vec3 v=normalize(w); float sh=mix(vL,1.,smoothstep(.25,.95,vH)); float nl=dot(N,SUND); float dif=pow(clamp(nl*.6+.4,0.,1.),1.6);
      float tr=(.14+.80*pow(max(dot(v,SUND),0.),4.))*leaf*(.35+.65*t.a);
      vec3 L=SUNC*4.4*(dif+tr)*sh+AMB*(.30+.55*(N.y*.5+.5))*mix(.45,1.,vH);${NIGHT?`
      {vec2 q=(vW.xz-vec2(${LM.x}.,${LM.z}.))/vec2(${LM.w}.,${LM.h}.);vec3 l=texture2D(tLm,q).rgb;L+=l*l*4.*.8*(.5+.5*abs(N.z))*smoothstep(1.4,.3,vH);}`:''}
      gl_FragColor=vec4(haze(c*L,w,cameraPosition.y),a);
    #endif
    }`;
  const mk=(col,nor,card)=>{const th=card?'(aS.z>.36&&aS.z<.6?.25:.375)':'(aS.w*(aS.x/aP.w)*2.)';
    const V=HAZE+treeV.replaceAll('TH(aS)',th); const un={tC:{value:col},tN:{value:nor},uT:U.uT,tLm:U.tLm,uFar:{value:card?120:170}};
    const m=new T.ShaderMaterial({uniforms:un,vertexShader:V,fragmentShader:HAZE+treeF,defines:{[card?'CARD':'TREE']:1},alphaToCoverage:true,side:T.DoubleSide});
    const dm=new T.ShaderMaterial({uniforms:un,vertexShader:V,fragmentShader:HAZE+treeF,defines:{[card?'CARD':'TREE']:1,DEPTH:1},side:T.DoubleSide}); return[m,dm]};
  const [treeM,treeD]=mk(tex.tree,tex.tree_n,false),[cardM,cardD]=mk(tex.verge,null,true);
  const quad=new T.BufferGeometry(); quad.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3)); quad.setIndex([0,1,2,0,2,3]);
  // aP: x,y,z,width  aS: height, u0, v0(top), uWidth   aT: tint, shade
  const cells={}, C=190; const put=(set,p,s,t)=>{const k=set+Math.floor(p[0]/C)+'_'+Math.floor(p[2]/C);(cells[k]??=[]).push([p,s,t])};
  const AUT=[[2.5,1.35,.36],[2.75,1.02,.26],[2.1,1.5,.42],[2.1,.80,.26],[1.55,1.42,.45],[2.35,1.55,.40]];
  const tree=(x,z,near)=>{ const g=fbm(x*.011+50,z*.011),aut=R()<(g>.47?.72:.22),y=H(x,z)-.15,sh=near?.5:.28; const j=()=>.82+R()*.4;
    if(aut){const ty=R()<.45?0:1,v=R()*4|0,h=(ty?9.5:7.6)*(.7+R()*.7),w=h,c=AUT[R()*6|0];put('t',[x,y,z,w],[h,.5+v*.125,ty?.75:.5,.125],[c[0]*j(),c[1]*j(),c[2]*j(),sh*(R()<.5?-1:1)])}
    else{const q=R()*12|0,h=[18.8,14,14.4][q>>2]*(.75+R()*.75)*(1.02);put('t',[x,y,z,h*.5],[h,(q%8)*.125,q>7?.5:0,.125],[1.22*j(),1.36*j(),.62*j(),sh*(R()<.5?-1:1)])} };
  { const o={}; for(let i=0;i<(NIGHT?0:13500);i++){at(R()*N,0,o);const s=R()<.5?-1:1,l=s*(12.2+Math.pow(R(),1.35)*62),x=o.x-o.tz*l,z=o.z+o.tx*l,d=D(x,z);if(d<11.6)continue; if(d<20&&R()<.35)continue; tree(x,z,d<24)}
    for(let i=0;i<(NIGHT?0:15000);i++){const x=CX0+20+R()*(GX*CELL-40),z=CZ0+20+R()*(GZ*CELL-40);if(D(x,z)<62)continue;tree(x,z,false)}
    for(let i=0;i<(NIGHT?0:120000);i++){at(R()*N,0,o);const s=R()<.5?-1:1,l=s*(9.1+Math.pow(R(),1.5)*44),x=o.x-o.tz*l,z=o.z+o.tx*l,d=D(x,z);if(d<8.6)continue;const y=Math.max(baseY(x,z)-(d<15?.04+(d-8.6)*.045:9),d>13?H(x,z):-99)-.05;
      if(fbm(x*.09,z*.09+7)<.40&&R()<.8)continue; const r=R(),ty=r<(d<14?.86:.52)?0:r<.80?1:2,v=R()*2|0,k=(.55+R()*.75)*(d<11?.8:1),h=[.85,.95,.9][ty]*k,w=h*1.333;const c=[[9.9,1,1],[2.2,2.4,.6],[9.9,1,1]][ty],b=.75+R()*.5;
      put('c',[x,y,z,w],[h,v*.5,[0,.375,.625][ty],.5],[ty!=1?9.9:c[0]*b,ty!=1?(ty?1.1:.85)*b:c[1]*b,c[2]*b,.55*(R()<.5?-1:1)])} }
  if(NIGHT){const o={};for(let s=9;s<N*DS-8;s+=15.5){const d=(s/15.5|0)%2?1:-1;if(R()<.3)continue;at(s/DS,d*11.4,o);const y=baseY(o.x,o.z)+.1,h=5.6+R()*2.4,ty=R()<.3?0:1,v=R()*4|0,c=AUT[R()*6|0];put('t',[o.x,y,o.z,h],[h,.5+v*.125,ty?.75:.5,.125],[c[0],c[1],c[2],.6*(R()<.5?-1:1)])}}
  const cards=[]; for(const k in cells){const L=cells[k],n=L.length,g=new T.InstancedBufferGeometry();g.index=quad.index;g.setAttribute('position',quad.attributes.position);const a=new Float32Array(n*4),b=new Float32Array(n*4),c=new Float32Array(n*4);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;
    L.forEach((q,i)=>{a.set(q[0],i*4);b.set(q[1],i*4);c.set(q[2],i*4);const[x,y,z]=q[0];x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y+q[1][0]);z0=Math.min(z0,z);z1=Math.max(z1,z)});
    g.setAttribute('aP',new T.InstancedBufferAttribute(a,4));g.setAttribute('aS',new T.InstancedBufferAttribute(b,4));g.setAttribute('aT',new T.InstancedBufferAttribute(c,4));g.instanceCount=n;
    const cx=(x0+x1)/2,cy=(y0+y1)/2,cz=(z0+z1)/2;g.boundingSphere=new T.Sphere(new T.Vector3(cx,cy,cz),Math.hypot(x1-x0,y1-y0,z1-z0)/2+5);
    const card=k[0]=='c',m=new T.Mesh(g,card?cardM:treeM);m.customDepthMaterial=card?cardD:treeD;m.castShadow=!card;m.userData.c=g.boundingSphere;if(!card)m.layers.enable(1);else cards.push(m);scene.add(m)}

  // ---------- guard rails ----------
  const railM=new T.MeshStandardMaterial({color:0x8d9194,metalness:.85,roughness:.42,side:T.DoubleSide,envMapIntensity:.8});
  railM.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vR;').replace('#include <fog_vertex>','#include <fog_vertex>\nvR=uv;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vR;'+NOISE).replace('#include <roughnessmap_fragment>','float dd=fbm(vec2(vR.y*.7,vR.x*30.));float ru=smoothstep(.60,.80,fbm(vec2(vR.y*1.7,vR.x*14.+3.)));diffuseColor.rgb=mix(diffuseColor.rgb*(.55+.7*dd),vec3(.16,.07,.03),ru*.45);float roughnessFactor=roughness+dd*.3;')};
  const rails=[],posts=[];const prof=[[0,.44],[.07,.50],[.07,.57],[0,.63],[.07,.69],[.07,.76],[0,.82]];
  for(let s=0;s<SEG;s++)for(const d of[-1,1]){const pr=prof.map(q=>[d*(RAIL-q[0]),q[1]]);const m=new T.Mesh(ribbon(d>0?pr:pr.reverse(),s*60,Math.min(N,(s+1)*60)),railM);m.castShadow=m.receiveShadow=true;rails.push({m,s,d});scene.add(refl(m))}
  { const g=new T.BoxGeometry(.12,.95,.16),n=Math.floor(N/2),o={},M=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),one=new T.Vector3(1,1,1);const parts=12,per=Math.ceil(n*2/parts);let L=[];
    for(let i=0;i<n;i++)for(const d of[-1,1]){at(i*2,d*(RAIL+.09),o);L.push(M.compose(new T.Vector3(o.x,baseY(o.x,o.z)+.36,o.z),q.setFromAxisAngle(up,Math.atan2(-o.tx,-o.tz)),one).clone())}
    for(let a=0;a<parts;a++){const S=L.slice(a*per,(a+1)*per),im=new T.InstancedMesh(g,new T.MeshStandardMaterial({color:0x5c5f60,metalness:.5,roughness:.6}),S.length);S.forEach((m,i)=>{im.setMatrixAt(i,m);posts.push([m.elements[12],m.elements[14],im,i])});im.castShadow=true;im.computeBoundingSphere();scene.add(refl(im))} }

  // a rail that has been hit stays bent
  const bend=(x,z,nx,nz,h,r)=>{for(const q of rails){const g=q.m.geometry;if(!g.boundingSphere)g.computeBoundingSphere();if(Math.hypot(g.boundingSphere.center.x-x,g.boundingSphere.center.z-z)>g.boundingSphere.radius+r)continue;const P=g.attributes.position,a=P.array;q.b||(q.b=a.slice());let any=0;for(let i=0;i<a.length;i+=3){const e=Math.hypot(q.b[i]-x,q.b[i+2]-z)/r;if(e>=1)continue;const w=(1-e*e)**2,l=Math.hypot(a[i]-q.b[i],a[i+2]-q.b[i+2]),k=Math.min(h*w*(.7+.6*Math.sin(q.b[i+1]*31+x)),Math.max(0,.62-l));a[i]+=nx*k;a[i+2]+=nz*k;a[i+1]-=k*.22*Math.sin(q.b[i+1]*9);any=1}if(any){P.needsUpdate=true;g.computeVertexNormals()}}
    const M=new T.Matrix4(),Q=new T.Matrix4();for(const p of posts){const e=Math.hypot(p[0]-x,p[1]-z)/r;if(e>=1)continue;const k=h*(1-e*e)**2;p[2].getMatrixAt(p[3],M);Q.makeRotationAxis(new T.Vector3(nz,0,-nx),k*.9);const ex=M.elements[12],ey=M.elements[13],ez=M.elements[14];M.setPosition(0,0,0);M.premultiply(Q);M.setPosition(ex+nx*k,ey-k*.1,ez+nz*k);p[2].setMatrixAt(p[3],M);p[2].instanceMatrix.needsUpdate=true}};

  // ---------- signs, a bridge ----------
  const canv=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
  const steel=new T.MeshStandardMaterial({color:0x777b7d,metalness:.7,roughness:.45}), conc=new T.MeshStandardMaterial({map:tex.rock_d,color:0xb9b4aa,roughness:.9});
  const place=(i,lat)=>{const o=at(i,lat,{}),g=new T.Group();g.position.set(o.x,baseY(o.x,o.z),o.z);g.rotation.y=Math.atan2(-o.tx,-o.tz);scene.add(g);return g};
  const add=(g,geo,m,x,y,z)=>{const q=new T.Mesh(geo,m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;q.layers.enable(1);g.add(q);return q};
  const sign=(L)=>new T.MeshStandardMaterial({roughness:.5,metalness:.1,map:canv(1024,384,(c,w,h)=>{c.fillStyle='#0d4a2f';c.fillRect(0,0,w,h);c.strokeStyle='#e9ece6';c.lineWidth=9;c.beginPath();c.roundRect(14,14,w-28,h-28,26);c.stroke();c.fillStyle='#f2f4ee';c.font='600 118px "Saira Extra Condensed",Arial';c.textBaseline='middle';L.forEach((s,i)=>{const y=h*(i+.5)/L.length+(i?-14:14);c.textAlign='left';c.fillText(s[0],70,y);c.textAlign='right';c.fillText(s[1],w-70,y)})})});
  [[150,[['Pine Valley','4'],['Harbour City','12']]],[Math.round(N*.47),[['North Lake','7'],['Old Mill Road','2']]],[Math.round(N*.78),[['Summit','3'],['Harbour City','18']]]].forEach(([i,L])=>{const g=place(i,0);
    for(const d of[-1,1])add(g,new T.CylinderGeometry(.17,.2,7.4,10),steel,d*9.6,3.6,0); add(g,new T.BoxGeometry(19.4,.22,.22),steel,0,7.1,0);add(g,new T.BoxGeometry(19.4,.22,.22),steel,0,6.1,0);
    const s=add(g,new T.BoxGeometry(6.4,2.4,.08),[steel,steel,steel,steel,sign(L),steel],3.7,6.5,.2)});
  { const g=place(Math.round(N*.245),0);const cm=conc; // road bridge crossing over us
    add(g,new T.BoxGeometry(46,1.5,9),cm,0,7.6,0);add(g,new T.BoxGeometry(46,1.0,.35),cm,0,8.8,4.3);add(g,new T.BoxGeometry(46,1.0,.35),cm,0,8.8,-4.3);for(const d of[-1,1]){add(g,new T.BoxGeometry(1.4,9,8.2),cm,d*11,2.6,0);add(g,new T.BoxGeometry(13,9,10),cm,d*22,3.2,0)} }
  const chev=new T.MeshStandardMaterial({roughness:.5,map:canv(256,256,(c,w,h)=>{c.fillStyle='#e8b21a';c.fillRect(0,0,w,h);c.fillStyle='#14130f';c.beginPath();c.moveTo(60,20);c.lineTo(130,20);c.lineTo(215,128);c.lineTo(130,236);c.lineTo(60,236);c.lineTo(145,128);c.fill()})});
  const chevL=chev.clone(); chevL.map=chev.map.clone(); chevL.map.wrapS=T.RepeatWrapping; chevL.map.repeat.x=-1; chevL.map.needsUpdate=true;
  for(let i=0;i<N;i+=9){const k=tr.k[i];if(Math.abs(k)<.0062)continue;const d=k>0?-1:1,g=place(i,d*9.7);add(g,new T.BoxGeometry(.08,2,.08),steel,0,.9,0);add(g,new T.BoxGeometry(.8,.8,.04),[steel,steel,steel,steel,k>0?chev:chevL,steel],0,1.75,.05)}

  if(NIGHT){ // traffic lights hanging over the road
    const dk=new T.MeshStandardMaterial({color:0x14161a,roughness:.5,metalness:.4});const on=c=>new T.MeshBasicMaterial({color:new T.Color(...c)}),cg=new T.CylinderGeometry(.13,.13,.05,18).rotateX(Math.PI/2),off=new T.MeshStandardMaterial({color:0x101114,roughness:.2});
    [.10,.27,.40,.55,.68,.81,.93].forEach((f,k)=>{const g=place(Math.round(N*f),0),go=k%3!=2;add(g,new T.CylinderGeometry(.1,.14,7,10),dk,9.55,3.5,0);add(g,new T.CylinderGeometry(.06,.08,14,8).rotateZ(Math.PI/2),dk,2.6,6.7,0);for(const x of[-3.6,0,3.6]){add(g,new T.BoxGeometry(.42,1.25,.3),dk,x,6.15,.06);[[14,.9,.35],[13,6,.4],[.8,13,5.5]].forEach((c,j)=>add(g,cg,(go?j==2:j==0)?on(c):off,x,6.55-j*.39,.24))}})}
  const town=NIGHT?city({scene,at,baseY,D,H,N,DS,W,tr,rng,HAZE,NOISE,U,refl,tex}):null; if(town)U.tLm.value=town.lm;
  return {town,bend,scene,env,sun,roads,cards,refl,skyO,treeM};
}