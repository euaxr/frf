// Real street fronts: modelled windows, doors, shops and fire escapes, photo textures, photographed rooms behind the glass.
import * as T from 'three';
const dec=(s,C)=>{const b=atob(s),n=b.length,a=new Uint8Array(n);for(let i=0;i<n;i++)a[i]=b.charCodeAt(i);return new C(a.buffer)};
// a tall picture becomes the layers of one array texture
async function layers(url,w,h,srgb,aniso){const im=await createImageBitmap(await(await fetch(url)).blob(),{colorSpaceConversion:'none'}),n=im.height/h,c=new OffscreenCanvas(w,im.height),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);const t=new T.DataArrayTexture(new Uint8Array(g.getImageData(0,0,w,im.height).data.buffer),w,h,n);im.close();t.format=T.RGBAFormat;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t}
export async function kit(tick){const [j,wd,wn,kd,kn,rm]=await Promise.all([fetch('a/city.json').then(r=>r.json()),layers('a/wall_d.webp',1024,1024,1,8),layers('a/wall_n.webp',1024,1024,0,8),layers('a/kit_d.webp',512,512,1,8),layers('a/kit_n.webp',512,512,0,4),layers('a/rooms.webp',1024,512,1,1)].map(p=>p.then(x=>{tick?.();return x})));
  const L=new T.TextureLoader(),one=async f=>{const t=await L.loadAsync('a/'+f);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;tick?.();return t};const [bo,ne]=await Promise.all([one('boards.webp'),one('neon.webp')]);
  const geo={};for(const[k,l]of Object.entries(j))geo[k]=l.map(q=>{const g=new T.BufferGeometry(),P=dec(q.p,Int16Array),N=dec(q.n,Int8Array),Uv=dec(q.u,Int16Array),La=dec(q.l,Int8Array),n=La.length,p=new Float32Array(n*3),u=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=P[i*3]/32767*q.r;p[i*3+1]=P[i*3+1]/32767*q.r;p[i*3+2]=P[i*3+2]/32767*q.r;u[i*3]=Uv[i*2]/32767*q.ur;u[i*3+1]=Uv[i*2+1]/32767*q.ur;u[i*3+2]=La[i]}g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(N,3,true));g.setAttribute('aU',new T.BufferAttribute(u,3));g.setIndex(new T.BufferAttribute(dec(q.i,Uint16Array),1));return g});
  return{geo,wd,wn,kd,kn,rm,bo,ne}}
// how many metres one wall picture covers
export const WSC='float wsc(float l){return l<.5?1.:l<1.5?1.5:l<2.5?1.05:l<3.5?2.:l<4.5?1.8:l<5.5?2.7:l<6.5?3.:2.;}';
export const PAINT=`vec3 paint(float s){float k=floor(fract(s*7.31)*8.);return k<1.?vec3(.62,.30,.22):k<2.?vec3(.66,.60,.48):k<3.?vec3(.28,.40,.44):k<4.?vec3(.70,.68,.64):k<5.?vec3(.58,.44,.24):k<6.?vec3(.30,.34,.30):k<7.?vec3(.48,.24,.26):vec3(.36,.38,.46);}
  vec3 wtint(float l,float s){return l>3.5&&l<4.5?paint(s)*1.25:l>5.5&&l<6.5?paint(s)*1.7+.12:vec3(.86+.28*fract(s*13.7))*mix(vec3(1.),vec3(1.06,.98,.92),fract(s*5.1));}`;
export const ROOM=`uniform mediump sampler2DArray tR;float ucx(float l){return l<.5?.30:l<1.5?.68:l<2.5?.28:l<3.5?.78:l<4.5?.72:l<5.5?.78:l<6.5?.80:l<7.5?.63:l<8.5?.28:l<9.5?.10:l<10.5?.08:l<11.5?.80:l<12.5?.30:l<13.5?.92:l<14.5?.78:.33;}
  vec3 photo(vec3 p,vec3 rd,float hw,float ht,float dep,float la,float dc){vec3 ir=1./(rd+vec3(1e-5));vec3 a=vec3(-hw,0.,-dep),b=vec3(hw,ht,.02);vec3 t=max((a-p)*ir,(b-p)*ir);float m=min(t.x,min(t.y,t.z));vec3 h=p+rd*m;vec3 d=h-vec3(0.,1.5,-dep*.42);float r=length(d);vec2 uv=vec2(ucx(la)+atan(d.x,-d.z)*.15915,.5-asin(clamp(d.y/r,-1.,1.))*.3183);vec3 c=textureLod(tR,vec3(uv,la),clamp(log2(dc*.075),0.,6.)).rgb;return c*(.35+.85*smoothstep(dep+1.,.0,-h.z));}`;
export class Fronts{
  constructor(k,C){this.k=k;this.list={};this.C=C;this.at=-1e9}
  put(m,s,x,y,z,yaw,wall,seed,vary,sy=1,L=null){(this.list[m]??=[]).push({s,x,y,z,yaw,wall,seed,vary,sy,L})}
  build(scene,U,HAZE,NOISE,LM,lm,lampsAt){const {k}=this,vs=`attribute vec3 aU;attribute vec4 iP,iA,iL,iM;varying vec3 vP,vN,vl,vV,vU;varying vec4 vA,vL,vM;varying vec2 vY;varying float vG;
      void main(){float c=cos(iP.w),s=sin(iP.w);vec3 l=position*vec3(1.,iA.w,1.);vec3 w=vec3(l.x*c+l.z*s,l.y,-l.x*s+l.z*c)+iP.xyz;vP=w;vN=normal;vl=l;vec3 v=w-cameraPosition;vV=vec3(v.x*c-v.z*s,v.y,v.x*s+v.z*c);vU=aU;vA=iA;vL=iL;vM=iM;vY=vec2(c,s);vG=iP.y;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
    const fs=HAZE+NOISE+WSC+PAINT+ROOM+`precision mediump sampler2DArray;uniform sampler2DArray tW,tWn,tK,tKn;uniform sampler2D tL,tB;uniform vec4 uPo[2];uniform vec3 uPc[2];uniform vec3 uHp,uHd;uniform float uT;varying vec3 vP,vN,vl,vV,vU;varying vec4 vA,vL,vM;varying vec2 vY;varying float vG;
      const float RM[16]=float[16](2.,3.,0.,5.,3.,4.,5.,4.,0.,7.,0.,4.,2.,3.,4.,4.);
      vec3 toW(vec3 l){return vec3(l.x*vY.x+l.z*vY.y,l.y,-l.x*vY.y+l.z*vY.x);}
      vec3 street(vec2 q){vec3 c=texture2D(tL,(q-vec2(${LM.x}.,${LM.z}.))/vec2(${LM.w}.,${LM.h}.)).rgb;return c*c*4.;}
      vec3 lampc(float k){return k>0.?vec3(1.,.64,.31):vec3(.58,.84,1.);}
      void main(){vec3 w=vP-cameraPosition;float dc=length(w);vec3 V=-w/dc;vec3 Nl=normalize(vN);float la=vU.z,seed=vA.y,vr=vA.z;vec3 n=Nl;vec3 base;float ro;vec3 em=vec3(0.);float ao=1.;float spk=1.;
        vec3 out0=toW(vec3(0.,0.,1.));vec3 st=street(vP.xz+out0.xz*2.6);
        if(la<-1.5&&la>-3.5){ // glass with a photographed room behind it
          bool shop=la<-2.5;float hw=shop?vU.x:1.5;float r=vr;vec3 rd=normalize(vV);float room=shop?RM[int(floor(fract(seed*17.3+vr*9.1)*15.99))]:8.+floor(fract(vr*29.)*7.99);float lit=shop?step(.40,fract(vr*41.)):step(.80,fract(vr*17.));
          vec3 c=photo(vec3(vl.x,vl.y,0.),rd,hw,shop?3.4:2.7,shop?6.5:4.2,room,dc);float lu=dot(c,vec3(.3,.5,.2));c=mix(vec3(lu),c,room<1.5?.62:.95);c=c*(c+.10)*1.9/(c+.42);
          vec3 tint=shop?vec3(1.05,1.,.93):mix(vec3(1.25,.86,.52),vec3(.92,1.,1.12),step(.72,fract(vr*23.)));c*=tint;
          if(!shop){float x=vl.x;float k=fract(vr*61.);float fold=.72+.28*sin(x*46.+sin(x*9.)*2.);vec3 cl=mix(vec3(.62,.50,.36),mix(vec3(.62,.60,.56),vec3(.45,.20,.16),step(.6,fract(vr*5.))),step(.4,fract(vr*3.)));float ed=.36+.5*k;float cu=smoothstep(ed,ed+.05,abs(x)+.05*sin(vl.y*3.+k*9.));if(k>.8)cu=1.;c=mix(c,cl*tint*fold*(.42+.25*smoothstep(3.,.5,vl.y)),cu*.94);if(fract(vr*71.)>.68){float bl=step(2.5-1.7*fract(vr*83.),vl.y);c=mix(c,tint*vec3(.36,.33,.28)*(.55+.45*smoothstep(.2,.45,fract(vl.y*22.))),bl);}}
          c*=lit*(shop?1.15:.95*(.45+.8*fract(vr*97.)));
          float nv=abs(rd.z);float fr=.045+.955*pow(1.-nv,5.);vec3 R=reflect(-V,toW(vec3((vn(vP.xz*3.+vP.y)-.5)*.02,(vn(vP.zy*2.)-.5)*.02,1.)));vec3 e=hazeCol(R)*1.4;if(R.y<-.02){float t=min((vP.y-vG)/-R.y,34.);e+=street(vP.xz+R.xz*t)*.30;}else e+=street(vP.xz+R.xz*16.)*.10;
          vec3 col=c*(1.-fr)*(1.-.35*(1.-lit))+e*(fr*1.5+.03)+vec3(.006,.009,.014);
          for(int i=0;i<2;i++){vec4 q=i==0?vL:vM;if(abs(q.w)<.01)continue;vec3 d=normalize(q.xyz-vP);col+=lampc(q.w)*pow(max(dot(R,d),0.),900.)*26.*abs(q.w);}
          for(int i=0;i<2;i++){vec3 d=uPo[i].xyz-vP;float r2=dot(d,d);col+=uPc[i]*pow(max(dot(R,d/sqrt(r2)),0.),90.)*22./(1.+r2*.02);}
          col+=lit*(shop?.0:.0);gl_FragColor=vec4(haze(col,w,cameraPosition.y),1.);return;}
        if(la<-3.5&&la>-4.5){ // painted board over a shop
          float row=floor(fract(seed*17.3+vr*9.1)*15.99);vec2 u=vec2(clamp((vl.x)/3.05+.5,.012,.988),clamp((vl.y-3.2)/.72,.03,.97));if(abs(Nl.z)<.5)u=vec2(.008,.5);base=texture2D(tB,vec2(mod(row,2.)*.5+u.x*.5,1.-(floor(row*.5)+1.)*.125+u.y*.125)).rgb;ro=.35;
          float on=step(.40,fract(vr*41.));float x=vl.x;float sp=0.;for(int i=-1;i<2;i++){float d=(x-float(i)*(1.8))/.95;sp+=exp(-d*d);}em=base*vec3(1.25,1.02,.74)*(.16+.95*sp*smoothstep(3.05,3.98,vl.y))*on*1.15;}
        else if(la<-4.5){float s=step(.5,fract(vU.x));vec3 a=paint(seed+.3)*vec3(.9,.7,.7);base=mix(vec3(.62,.58,.5),a*.8,s);ro=.55;n=normalize(Nl+vec3(cos(vU.x*6.2832)*.22,0.,0.));em=base*vec3(1.,.8,.55)*.16*step(.40,fract(vr*41.));}
        else if(la<-.5){ // wall: picture laid in building space so it never repeats per piece
          vec3 q=vec3(vP.x*vY.x-vP.z*vY.y,vP.y-vG,vP.x*vY.y+vP.z*vY.x);float wl=vA.x;vec2 p=abs(Nl.z)>.6?q.xy:abs(Nl.x)>.6?vec2(q.z*sign(Nl.x)*-1.,q.y):q.xz;p.y=-(vP.y);if(abs(Nl.y)>.6)p=q.xz;vec2 u=p/wsc(wl);
          base=texture(tW,vec3(u,wl)).rgb*wtint(wl,seed);
          #ifndef MIR
          vec3 m=texture(tWn,vec3(u,wl)).rgb;vec2 b=(m.xy*2.-1.)*2.4;n=abs(Nl.z)>.6?vec3(b.x,b.y,Nl.z):abs(Nl.x)>.6?vec3(Nl.x,b.y,-b.x*Nl.x):Nl+vec3(b.x,0.,b.y);n=normalize(n);ro=m.z;
          #else
          ro=.8;
          #endif
          float g1=vn(vec2(p.x*.55+seed*70.,vP.y*.22)),g2=vn(vec2(p.x*3.1,vP.y*.35+seed*30.));base*=.62+.62*g1;base*=1.-.34*smoothstep(.52,.85,g2)*smoothstep(.2,.6,g1);ao=mix(.45,1.,smoothstep(-.32,-.02,vl.z));ao*=1.-.30*smoothstep(2.75,3.0,vl.y);}
        else{vec3 u=vec3(vU.x,vU.y,floor(la+.5));base=texture(tK,u).rgb;
          #ifndef MIR
          vec3 m=texture(tKn,u).rgb;vec3 dp1=dFdx(vl),dp2=dFdy(vl);vec2 du1=dFdx(vU.xy),du2=dFdy(vU.xy);vec3 p2=cross(dp2,Nl),p1=cross(Nl,dp1);vec3 Tt=p2*du1.x+p1*du2.x,B=p2*du1.y+p1*du2.y;float iv=1./sqrt(max(max(dot(Tt,Tt),dot(B,B)),1e-12));vec2 b=m.xy*2.-1.;n=normalize(Tt*iv*b.x-B*iv*b.y+Nl);ro=m.z;
          #else
          ro=.6;
          #endif
          if(la<.5||(la>1.5&&la<2.5)){float s=fract(seed*3.77);vec3 fc=s<.35?vec3(3.6,3.45,3.1):s<.55?vec3(1.0,1.5,1.3):s<.7?vec3(2.3,1.1,.8):s<.85?vec3(.9):vec3(2.4,2.3,1.9);base=min(base*fc*1.5,vec3(.8));}else if(la<1.5||(la>2.5&&la<3.5)){float lu=dot(base,vec3(.4,.4,.2));base=mix(base,vec3(lu),.85)*(la<1.5?1.9:1.45)*mix(vec3(1.),wtint(6.,seed),.35);}else if(la>3.5&&la<4.5){float s=fract(seed*9.1);base*=s<.4?vec3(.32,.42,.38):s<.7?vec3(.9):vec3(.35,.33,.32);}else if(la>9.5&&la<11.5)base*=.62;else if(la>12.5&&la<13.5)base*=2.6;else if(la>6.5&&la<9.5)base*=1.9;
          ao=vl.z<0.&&la<4.5?mix(.55,1.,smoothstep(-.3,.0,vl.z)):1.;}
        // everything is wet
        float wt=mix(.55,1.,smoothstep(.2,.8,vn(vec2(vP.y*.2+seed*9.,vP.x+vP.z))));base*=mix(.86,.55,wt);ro=mix(ro,ro*.36+.08,wt);
        vec3 N=toW(n);vec3 dif=vec3(0.),spc=vec3(0.);float al=max(ro*ro,.02);float nv=max(dot(N,V),.05);
        for(int i=0;i<2;i++){vec4 q=i==0?vL:vM;if(abs(q.w)<.01)continue;vec3 d=q.xyz-vP;float r2=dot(d,d);d/=sqrt(r2);float nl=max(dot(N,d),0.);float e=abs(q.w)*58./(r2+12.)*mix(.10,1.,smoothstep(1.2,-2.6,vP.y-q.y));vec3 lc=lampc(q.w)*e;dif+=lc*(nl*.9+.05);
          #ifndef MIR
          vec3 H=normalize(d+V);float nh=max(dot(N,H),0.);float a2=al*al;float D=a2/pow(nh*nh*(a2-1.)+1.,2.)*.3183;spc+=lc*min(D*.25,24.)*nl*(.04+.96*pow(1.-max(dot(V,H),0.),5.));
          #endif
        }
        for(int i=0;i<2;i++){vec3 d=uPo[i].xyz-vP;float r2=dot(d,d);d/=sqrt(r2);float nl=max(dot(N,d),0.);vec3 lc=(uPc[i]+dot(uPc[i],vec3(.12)))*2.9/(1.+r2*.045);dif+=lc*(nl+.02);
          #ifndef MIR
          float nh=max(dot(N,normalize(d+V)),0.);float a2=al*al;spc+=lc*min(a2/pow(nh*nh*(a2-1.)+1.,2.)*.08,10.)*nl*.06;
          #endif
        }
        {vec3 d=vP-uHp;float r=length(d);float ha=dot(d/r,uHd);dif+=vec3(1.,.93,.80)*smoothstep(.80,.985,ha)*90./(30.+r*r)*max(dot(N,-d/r),0.);}
        float hy=max(vP.y-vG,0.);vec3 amb=(vec3(.013,.017,.024)*(.65+.35*n.y+.25*n.z)+vec3(.004));dif+=amb+st*exp(-hy*.10)*(.42+.30*max(n.z,0.)-.22*n.y);
        vec3 c=base*dif*ao+spc*ao+em;
        float fr=pow(1.-nv,5.)*.55*wt*(1.-ro);c+=(hazeCol(reflect(-V,N))*.9+st*.10*exp(-hy*.1))*fr*ao;
        gl_FragColor=vec4(haze(c,w,cameraPosition.y),1.);}`;
    const uni={tW:{value:k.wd},tWn:{value:k.wn},tK:{value:k.kd},tKn:{value:k.kn},tR:{value:k.rm},tB:{value:k.bo},tL:{value:lm},uPo:U.uPo,uPc:U.uPc,uHp:U.uHp,uHd:U.uHd,uT:U.uT};
    const mk=d=>new T.ShaderMaterial({uniforms:uni,vertexShader:vs,fragmentShader:fs,defines:d,side:T.DoubleSide});const m0=mk({}),m1=mk({MIR:1});this.mat=m0;
    this.sets=[];const R=[[0,0,-34,96],[1,0,96,430],[1,1,-26,210]]; // near, far, mirror: from .. to metres along the road
    for(const[n,l]of Object.entries(this.list)){l.sort((a,b)=>a.s-b.s);const N=l.length,A=new Float32Array(N*16);l.forEach((q,i)=>{const[a,b]=q.L||lampsAt(q);A.set([q.x,q.y,q.z,q.yaw,q.wall,q.seed,q.vary,q.sy,...a,...b],i*16)});const S=Float32Array.from(l,q=>q.s);
      for(const[lod,mir,a,b]of R){if(mir&&/ac|bag|bin|pipe|hyd/.test(n))continue;const g=new T.InstancedBufferGeometry(),sr=k.geo[n][lod];g.index=sr.index;for(const x of['position','normal','aU'])g.setAttribute(x,sr.attributes[x]);
        let cap=0;for(let i=0,j=0;i<N;i++){while(j<N&&S[j]-S[i]<b-a+30)j++;cap=Math.max(cap,j-i)}cap=Math.min(N,cap*2+8);const ib=new T.InstancedInterleavedBuffer(new Float32Array(cap*16),16);ib.setUsage(T.DynamicDrawUsage);['iP','iA','iL','iM'].forEach((x,i)=>g.setAttribute(x,new T.InterleavedBufferAttribute(ib,4,i*4)));g.instanceCount=0;const m=new T.Mesh(g,mir?m1:m0);m.frustumCulled=false;if(mir)m.layers.set(1);scene.add(m);this.sets.push({A,S,N,a,b,ib,g,m,cap})}}}
  // keep only the pieces around the car in the draw lists
  move(s,len,dir=1){if(dir==this.dir&&Math.abs(s-this.at)<10)return;this.at=s;this.dir=dir;for(const q of this.sets){let o=0;const add=(x,y)=>{const f=v=>{let l=0,h=q.N;while(l<h){const m=l+h>>1;q.S[m]<v?l=m+1:h=m}return l};let i=f(x),j=f(y);j=Math.min(j,i+q.cap-o);if(j>i){q.ib.array.set(q.A.subarray(i*16,j*16),o*16);o+=j-i}};const a=s+(dir>0?q.a:-q.b)-6,b=s+(dir>0?q.b:-q.a)+6;add(a,b);if(a<0)add(a+len,len+1);if(b>len)add(0,b-len);q.g.instanceCount=o;q.m.visible=o>0;q.ib.clearUpdateRanges();q.ib.addUpdateRange(0,o*16);q.ib.needsUpdate=true}}
}
