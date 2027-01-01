// Rainy night: buildings with lit rooms, neon signs, street lamps, rain, and a light map of the whole town.
import * as T from 'three';
import {Fronts,WSC,PAINT,ROOM} from './facade.js';
export const LM={x:-420,z:-1270,w:1720,h:2150,px:1024,py:1280};
export function city(ctx){
  const {scene,at,baseY,D,H,N,DS,W,tr,rng,HAZE,NOISE,U,refl,tex,ribbonAdd}=ctx,R=rng(21);
  // ---------- light map: every lamp and sign paints its light on the ground once ----------
  const {px,py}=LM,acc=new Float32Array(px*py*3); const splat=(x,z,r,c,k)=>{const u=(x-LM.x)/LM.w*px,v=(z-LM.z)/LM.h*py,q=r/LM.w*px,n=Math.ceil(q);for(let b=-n;b<=n;b++)for(let a=-n;a<=n;a++){const i=Math.round(u)+a,j=Math.round(v)+b;if(i<0||j<0||i>=px||j>=py)continue;const d=Math.hypot(i-u,j-v)/q;if(d>1)continue;const w=k*(1-d*d)**2/(1+d*d*9),o=(j*px+i)*3;acc[o]+=c[0]*w;acc[o+1]+=c[1]*w;acc[o+2]+=c[2]*w}};
  // ---------- street lamps ----------
  const lamps=[],o={}; for(let s=0,k=0;s<N*DS-20;s+=31,k++){const d=k%2?1:-1,i=s/DS;at(i,d*9.7,o);const y=baseY(o.x,o.z);const hx=o.x+o.tz*d*2.6,hz=o.z-o.tx*d*2.6;const cool=Math.floor(k/14)%6!=3;const c=cool?[1,.62,.29]:[1,.76,.48];lamps.push({i,d,x:o.x,z:o.z,y,hx,hy:y+8.1,hz,c,ry:Math.atan2(-o.tx,-o.tz)});splat(hx,hz,30,c,1.15)}
  { const parts=[]; const g1=new T.CylinderGeometry(.06,.11,8.1,8);g1.translate(0,4.05,0);const g2=new T.CylinderGeometry(.045,.05,2.7,6);g2.rotateZ(Math.PI/2);g2.translate(1.3,8.15,0);const g3=new T.BoxGeometry(.95,.1,.32);g3.translate(2.5,8.16,0);const m=new T.MeshStandardMaterial({color:0x22262a,metalness:.7,roughness:.4});
    const hm=new T.MeshBasicMaterial();const h=new T.BoxGeometry(.8,.05,.26);h.translate(2.5,8.09,0);const M=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),one=new T.Vector3(1,1,1);
    for(const[g,mt]of[[g1,m],[g2,m],[g3,m],[h,hm]]){const im=new T.InstancedMesh(g,mt,lamps.length);lamps.forEach((l,k)=>{im.setMatrixAt(k,M.compose(new T.Vector3(l.x,l.y,l.z),q.setFromAxisAngle(up,l.ry+(l.d>0?Math.PI:0)),one));if(mt==hm)im.setColorAt(k,new T.Color(l.c[0]*9,l.c[1]*l.c[1]*10,l.c[2]*l.c[2]*12))});im.frustumCulled=false;scene.add(refl(im))}
    // glow around each lamp and the rain lit up below it
    const n=lamps.length,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const a=new Float32Array(n*3),c=new Float32Array(n*3);lamps.forEach((l,k)=>{a.set([l.hx,l.hy,l.hz],k*3);c.set(l.c,k*3)});g.setAttribute('aP',new T.InstancedBufferAttribute(a,3));g.setAttribute('aC',new T.InstancedBufferAttribute(c,3));g.instanceCount=n;
    const add={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{uT:U.uT}};
    const vs=(w,h,y)=>`attribute vec3 aP,aC;varying vec2 u;varying vec3 c;varying float vD;void main(){u=position.xy;c=aC;vec3 f=cameraPosition-aP;f.y=0.;vD=length(f);f/=max(vD,.01);vec3 r=vec3(f.z,0.,-f.x);gl_Position=projectionMatrix*viewMatrix*vec4(aP+r*u.x*${w}+vec3(0.,u.y*${h}${y},0.),1.);}`;
    const cone=new T.Mesh(g,new T.ShaderMaterial({...add,vertexShader:vs('6.5','4.2','-4.0'),fragmentShader:'uniform float uT;varying vec2 u;varying vec3 c;varying float vD;'+NOISE+`void main(){float h=.5-u.y*.5;float w=.05+h*.62;float x=abs(u.x)/w;float a=smoothstep(1.,.0,x)*exp(-h*2.0)*smoothstep(1.,.75,h);a*=.65+.6*vn(vec2(u.x*46.+u.y*3.,u.y*5.+uT*9.));gl_FragColor=vec4(c*a*.13*smoothstep(3.,14.,vD)*exp(-vD*.007),0.);}`}));
    const halo=new T.Mesh(g,new T.ShaderMaterial({...add,vertexShader:vs('3.4','3.4','+0.'),fragmentShader:'varying vec2 u;varying vec3 c;varying float vD;void main(){float r=length(u);gl_FragColor=vec4(c*(exp(-r*r*70.)*2.5+exp(-r*5.5)*.20)*smoothstep(1.,.5,r)*exp(-vD*.004),0.);}'}));
    for(const q of[cone,halo]){q.frustumCulled=false;q.renderOrder=18;scene.add(q)} halo.layers.enable(1) }
  // ---------- signs ----------
  const S=[['DINER','#ff2d55',1],['MOTEL','#28e0ff',1],['OPEN 24H','#ffb400',1],['GARAGE','#ff5a1f',1],['NOODLES','#ff3bd0',1],['ARCADE','#8d5cff',1],['COFFEE','#ffd9a0',1],['HOTEL','#ff2a2a',2],['CINEMA','#2affc0',2],['MUSIC','#3b8bff',2],['BAR','#ff4fa0',2]];
  const uv=[];{let h=0,v=0;for(const[,,k]of S)if(k==1){uv.push([h%2*.5,1-(Math.floor(h/2)+1)*.125,.5,.125]);h++}else{uv.push([(v*512+110)/2048,0,292/2048,.5]);v++}}
  const st=tex.kit.ne; const sP=[],sU=[],sI=[],sN=[]; const hex=q=>{const k=new T.Color(q);return[k.r,k.g,k.b]};
  const sign=(x,y,z,ry,w,h,k)=>{const b=sP.length/3,ca=Math.cos(ry),sa=Math.sin(ry);for(const f of[1,-1])for(const[u,v]of[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){const n=.09*f;sP.push(x+ca*u*w+sa*n,y+v*h,z-sa*u*w+ca*n);const q=uv[k];sU.push(q[0]+(f>0?u+.5:.5-u)*q[2],q[1]+(v+.5)*q[3])}sI.push(b,b+1,b+2,b,b+2,b+3,b+4,b+6,b+5,b+4,b+7,b+6)};
  // ---------- buildings ----------
  const B=[]; const box=(i,d,front,w,dep,h,row)=>{at(i,d*(front+dep/2),o);const y=baseY(o.x,o.z),ry=Math.atan2(-o.tx,-o.tz);for(const a of[-1,-.5,0,.5,1])for(const b of[-1,0,1]){const x=o.x+o.tx*a*w/2-o.tz*b*dep/2,z=o.z+o.tz*a*w/2+o.tx*b*dep/2;if(D(x,z)<(row?22:12.4))return false}B.push({x:o.x,y:y-3,z:o.z,ry,w:dep,h:h+3,d:w,s:R(),row,side:d});return true};
  // street fronts, built from modelled pieces
  const F=new Fronts(tex.kit),pick=a=>a[R()*a.length|0],len=N*DS;
  const lampsAt=q=>{const c=[];for(const l of lamps){const dx=l.hx-q.x,dz=l.hz-q.z,d=Math.hypot(dx,dz);if(d<34)c.push([d,l])}c.sort((a,b)=>a[0]-b[0]);return[0,1].map(i=>{if(!c[i])return[0,0,0,0];const[d,l]=c[i],k=Math.min(1,(34-d)/9);return[l.hx,l.hy-.1,l.hz,(l.c[0]>.9?1:-1)*k]})};
  const FH=3.2,GH=4;
  for(const d of[-1,1]){let s=6;while(s<len-22){if(R()<.06){s+=9;continue}const nb=[4,4,6,6,8][R()*5|0],w=nb*3+.6,nf=[1,1,1,2,2,3,4,5][R()*8|0],h=GH+nf*FH,f=13.6+(R()<.25?1+R()*1.6:0),i=(s+w/2)/DS;
      at(i,d*f,o);const tx=o.tx,tz=o.tz,cx=o.x,cz=o.z,nx=tz*d,nz=-tx*d,yaw=Math.atan2(nx,nz),rx=Math.cos(yaw),rz=-Math.sin(yaw);let bad=false,y0=-99;for(let a=-1;a<=1;a+=.25){const x=cx+rx*a*w/2,z=cz+rz*a*w/2;const D0=D(x,z);if(D0<12.2)bad=true;y0=Math.max(y0,baseY(x,z)+.13)}if(bad||!box(i,d,f+.75,w-.3,15,h+.2-(baseY(0,0)*0),0)){s+=8;continue}
      B[B.length-1].y=y0-3;const seed=R();const fac=R()<.58,wall=fac?pick([0,1,1,2,5,4]):pick([0,0,1,2,3,3,4,4,6,6]);B[B.length-1].wl=wall;B[B.length-1].s=seed;const put=(m,x,y,z=0,sy=1,v=R(),wl=wall,sd=seed)=>{const X=cx+rx*x+nx*z,Z=cz+rz*x+nz*z;F.put(m,((s+w/2+(x*(rx*tx+rz*tz)))%len+len)%len,X,y0+y,Z,yaw,wl,sd,v,sy)};
      const bx=k=>-nb*1.5+1.5+k*3;
      // ground floor
      const g=[];let door=R()*nb|0;for(let k=0;k<nb;){const left=nb-k;if(k==door&&!fac){g.push(['door',k]);k++}else if(left>=2&&!(k+1==door&&!fac)){const r=R();g.push([fac&&r<.50?'garage':r<.60?'shopA':r<.86?'shopB':'shut2',k]);k+=2}else{g.push([R()<.5?'shopC':R()<.5?'shutD':'shutW',k]);k++}}
      for(const[t,k]of g){const x1=bx(k),x2=x1+1.5,v=R();if(t=='door'){put(R()<.5?'aDoor':'aDoorS',x1,0);put('strip',x1,3)}else if(t=='garage'){put('garage',x2,0);put('strip',x1,3);put('strip',x1+3,3)}else if(t=='shut2'){put('shutW',x1,0);put(R()<.5?'shutD':'shutW',x1+3,0)}else if(t[0]=='s'&&t[1]=='h'&&t[2]=='o'){const X=t=='shopC'?x1:x2,sd=R();put(t,X,0,0,1,v,wall,sd);if(t!='shopC'&&R()<.45)put('awning',X,0,0,1,v,wall,sd);if(v*41%1>.40){const c=v*23%1<.7?[1,.78,.5]:[.8,.92,1];splat(cx+rx*X+nx*2.4,cz+rz*X+nz*2.4,t=='shopC'?9:13,c,.95)}}else put(t,x1,0)}
      for(let k=0;k<nb;k++){put('skirt',bx(k),0,0,1,.5);put('corn',bx(k),GH-.02,.03)}
      // floors above
      const A=[['aD1','aL1'],['aD2','aS2'],['aL2','aS2'],['aL1','aS1'],['aD3','aL3'],['aD2','aL2']],Fz=[['fL1','fL1'],['fL2','fM1'],['fD1','fM1'],['fM1','fM1']],st=pick(fac?Fz:A),odd=R()<.5,esc=!fac&&nf>2&&R()<.55?1+(R()*(nb-2)|0):-9,acs=R()<.6;
      for(let q=0;q<nf;q++){const y=GH+q*FH+.18;for(let k=0;k<nb;k++){const blind=R()<.03;const a=blind?'wall':st[(k+(odd?1:0))%2==0||k==0||k==nb-1?0:1];put(a,bx(k),y);put('corn',bx(k),y+3-.02,.02);if(acs&&!blind&&R()<.13&&Math.abs(k-esc)>1)put('ac',bx(k)+.75,y-.55,.22,1,R(),0,R())}
        if(esc>0)put(q==0?'escB':'esc',bx(esc)+1.5,y+.62,.92,q==0?.8:.8)}
      const top=GH+nf*FH+.18;for(let k=0;k<nb;k++){if(fac){put('strip',bx(k),top,0,.8);put('crownF',bx(k),top+.62,.02)}else{put('strip',bx(k),top,0,.7);put('crown',bx(k),top-.02,.02)}}
      for(const e of[-1,1])for(let q=0;q<=nf;q++)put('pier',e*(nb*1.5+.05),q?GH+(q-1)*FH+.18:0,.0,q?1:1.28);
      if(R()<.8){const e=R()<.5?-1:1;for(let q=0;q<=nf;q++)put('pipe',e*(nb*1.5-.34),q*FH+.1,.02,1.02,R(),0,.5)}
      if(R()<.35){const X=(R()-.5)*w*.4;put('tank',X,top+.3,-6,1,R(),0,R())}
      // neon
      const k=R()*S.length|0,q=S[k],vv=q[2]==2;if(R()<.13&&nf>1){const X=(R()-.5)*(nb-1)*3,ex=vv?1.05:1.75,y=y0+(vv?7.6:5.6+R()*1.2);const px=cx+rx*X,pz=cz+rz*X;sign(px+nx*ex,y,pz+nz*ex,yaw+Math.PI/2,vv?1.35:2.5,vv?4.7:.64,k);const cc=hex(q[1]);splat(px+nx*2.6,pz+nz*2.6,11,cc,.35)}
      if(R()<.045){const k2=R()*7|0,X=bx(R()*nb|0);sign(cx+rx*X+nx*.32,y0+5.1,cz+rz*X+nz*.32,yaw,4.2,1.05,k2);const cc=hex(S[k2][1]);splat(cx+rx*X+nx*2.6,cz+rz*X+nz*2.6,10,cc,.35)}
      s+=w+(R()<.12?3.2:.05)}
    for(let q=0;q<N*DS;q+=24+R()*16)box(q/DS,d,34+R()*12,16+R()*10,18,8+R()**2*46,1); for(let q=0;q<N*DS;q+=46+R()*30)box(q/DS,d,78+R()*60,22+R()*12,26,26+R()**2*95,2)}
  const bg=new T.InstancedBufferGeometry(),bx=new T.BoxGeometry(1,1,1);bx.translate(0,.5,0);bg.index=bx.index;bg.setAttribute('position',bx.attributes.position);bg.setAttribute('normal',bx.attributes.normal);const n=B.length,a1=new Float32Array(n*4),a2=new Float32Array(n*4),a3=new Float32Array(n*3);B.forEach((b,k)=>{a1.set([b.x,b.y,b.z,b.ry],k*4);a2.set([b.w,b.h,b.d,b.s],k*4);a3.set([b.row,b.side,b.wl??Math.floor(b.s*7.77%1*6.99)],k*3)});bg.setAttribute('b1',new T.InstancedBufferAttribute(a1,4));bg.setAttribute('b2',new T.InstancedBufferAttribute(a2,4));bg.setAttribute('b3',new T.InstancedBufferAttribute(a3,3));bg.instanceCount=n;
  const lm=new T.DataTexture(null,px,py,T.RGBAFormat);
  const bm=new T.ShaderMaterial({uniforms:{uPo:U.uPo,uPc:U.uPc,tL:{value:lm},tW:{value:tex.kit.wd},tR:{value:tex.kit.rm}},vertexShader:`attribute vec4 b1,b2;attribute vec3 b3;varying vec3 vW,vN,vL,vV,vS;varying float vR;varying vec3 vB;void main(){float c=cos(b1.w),s=sin(b1.w);vec3 l=position*b2.xyz;vec3 w=vec3(l.x*c+l.z*s,l.y,-l.x*s+l.z*c)+b1.xyz;vW=w;vN=normal;vL=l+vec3(b2.x*.5,-3.,b2.z*.5);vS=b2.xyz;vec3 v=w-cameraPosition;vV=vec3(v.x*c-v.z*s,v.y,v.x*s+v.z*c);vR=b2.w;vB=b3;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:HAZE+NOISE+WSC+PAINT+ROOM+`uniform sampler2D tL;uniform mediump sampler2DArray tW;varying vec3 vW,vN,vL,vV,vS;varying float vR;varying vec3 vB;uniform vec4 uPo[2];uniform vec3 uPc[2];
    void main(){ vec3 N=normalize(vN),w=vW-cameraPosition;float dc=length(w);vec2 p;vec3 rd;float wd;bool top=abs(N.y)>.5;if(abs(N.x)>.5){p=vec2(vL.z,vL.y);wd=vS.z;rd=vec3(vV.z*-N.x,vV.y,-abs(vV.x));if(N.x>0.)p.x=vS.z-p.x;}else{p=vec2(vL.x,vL.y);wd=vS.x;rd=vec3(vV.x*N.z,vV.y,-abs(vV.z));if(N.z<0.)p.x=vS.x-p.x;}rd=normalize(rd);
      vec3 L=texture2D(tL,(vW.xz-vec2(${LM.x}.,${LM.z}.))/vec2(${LM.w}.,${LM.h}.)).rgb;L*=L*4.;
      vec3 pl=vec3(0.);for(int i=0;i<2;i++){vec3 d=uPo[i].xyz-vW;float r2=dot(d,d);pl+=(uPc[i]+dot(uPc[i],vec3(.10)))*max(dot(N,d)/sqrt(r2),0.)*3.2/(1.+r2*.045);}
      float wl=floor(vB.z+.5);vec3 base=texture(tW,vec3((top?vL.xz:p)/wsc(wl),wl)).rgb*wtint(wl,vR);base*=.55+.6*vn(p*vec2(.5,.16)+vR*90.);base*=1.-.3*smoothstep(.55,.85,vn(p*vec2(2.7,.3)+vR*40.));
      vec3 amb=vec3(.010,.013,.018)+vec3(.009)*exp(-max(p.y,0.)*.03);vec3 c;
      if(top)c=base*amb*1.5;
      else{ float cw=wd/max(1.,floor(wd/3.+.3));vec2 cell=vec2(cw,3.2);vec2 id=floor(p/cell),f=fract(p/cell);float r=h21(id+floor(vR*999.));float sty=fract(vR*31.);
        vec2 hs=sty<.35?vec2(.21,.33):sty<.7?vec2(.33,.31):vec2(.40,.27);vec2 q=abs(f-vec2(.5,.50));vec2 fw=fwidth(p/cell)+1e-4;vec2 e=smoothstep(hs+fw,hs-fw,q);float win=e.x*e.y;float fade=smoothstep(.75,.25,max(fw.x,fw.y));
        float side=vB.x<.5?.30:1.;bool sw=vB.x<.5&&abs(N.x)<.5;if(sw){hs=vec2(.17,.24);}float lit=step(1.-.15*side*(.7+.6*fract(vR*43.)),r);vec3 tint=mix(vec3(1.30,.86,.50),vec3(.85,.98,1.15),step(.70,fract(r*23.)));
        vec3 rm=dc<170.?photo(vec3((f.x-.5)*cw,f.y*3.2,0.),rd,cw*.5,2.9,4.2,8.+floor(fract(r*29.)*7.99),dc):vec3(.34,.30,.26);rm=rm/(rm+.12)*tint*.95;
        float cu=.14+.30*fract(r*61.);rm=mix(rm,tint*(.20+.06*sin(f.x*150.)*fade),step(hs.x-cu*hs.x*1.6,q.x));if(fract(r*71.)>.6)rm=mix(rm,tint*.24*(.6+.4*step(.4,fract(f.y*34.))),step(.35+.4*fract(r*83.),f.y));
        float led=smoothstep(.022,.0,abs(f.y-.012))+smoothstep(.02,.0,abs(f.y-(.5-hs.y-.025)))*step(q.x,hs.x+.03);vec2 dm=q-hs;float frame=step(max(dm.x,dm.y),.030)*(1.-win);if(sw&&(h21(id*3.1+vR*77.)<.72||p.y<4.)){win=0.;frame=0.;led*=.0;}
        c=base*(amb+pl+L*exp(-max(p.y-1.,0.)*.05)*.95)*(1.+led*.9+frame*1.1);c*=1.-.45*smoothstep(.05,.0,abs(f.y-.96))*fade;
        float fr=.04+.96*pow(1.-abs(rd.z),5.);vec3 glass=vec3(.012,.017,.026)+hazeCol(vec3(0.,.2,0.))*fr*1.4+pl*.012;float mul=smoothstep(.018,.010,abs(f.x-.5))+smoothstep(.016,.009,abs(f.y-.52));if(sty>.7)mul=max(mul,smoothstep(.10,.05,abs(fract(f.x*6.)-.5)));rm*=1.-min(mul,1.)*.88*fade;
        glass+=rm*lit*(.45+.8*fract(r*13.))*(1.-fr);if(p.y<0.)win=0.;c=mix(c,glass,win*mix(.55,1.,fade)); }
      gl_FragColor=vec4(haze(c,w,cameraPosition.y),1.);}`});
  const bl=new T.Mesh(bg,bm);bl.frustumCulled=false;scene.add(refl(bl));
  { const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(sP,3));g.setAttribute('uv',new T.Float32BufferAttribute(sU,2));g.setIndex(sI);const m=new T.MeshBasicMaterial({map:st,color:new T.Color(2.6,2.6,2.6),side:T.DoubleSide});const s=new T.Mesh(g,m);s.frustumCulled=false;scene.add(refl(s)) }
  // big glowing screens
  { const sc=document.createElement('canvas');sc.width=2048;sc.height=1024;const g=sc.getContext('2d');const pan=(x,y,a,b,f)=>{g.save();g.beginPath();g.rect(x,y,1024,512);g.clip();g.translate(x,y);const l=g.createLinearGradient(0,0,0,512);l.addColorStop(0,a);l.addColorStop(1,b);g.fillStyle=l;g.fillRect(0,0,1024,512);f();g.restore()};
    pan(0,0,'#1b0b52','#ff2f7a',()=>{const l=g.createLinearGradient(0,90,0,400);l.addColorStop(0,'#ffe08a');l.addColorStop(1,'#ff4d6d');g.fillStyle=l;g.beginPath();g.arc(512,300,170,0,7);g.fill();g.fillStyle='#2a0d5e';for(let i=0;i<7;i++)g.fillRect(320,270+i*32,390,5+i*2.6);g.strokeStyle='#5ff2ff';g.lineWidth=4;for(let i=-12;i<=12;i++){g.beginPath();g.moveTo(512+i*22,470);g.lineTo(512+i*110,512);g.stroke()}g.beginPath();g.moveTo(0,470);g.lineTo(1024,470);g.stroke()});
    pan(1024,0,'#021a3a','#00b7d8',()=>{for(let i=0;i<34;i++){const h=60+320*Math.abs(Math.sin(i*.7)*Math.cos(i*.23));g.fillStyle=i%5?'#7ff6ff':'#ffffff';g.fillRect(20+i*29,460-h,18,h)}});
    pan(0,512,'#ff7a00','#ff1744',()=>{g.fillStyle='#fff3d6';g.font='700 330px "Saira Extra Condensed",Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('FAST FOOD',512,272)});
    pan(1024,512,'#12002e','#4a14c9',()=>{for(let i=9;i>0;i--){g.strokeStyle=`hsl(${190+i*16} 100% 62%)`;g.lineWidth=13;g.beginPath();g.arc(512,256,i*44,0,7);g.stroke()}g.fillStyle='#fff';g.beginPath();g.moveTo(470,190);g.lineTo(590,256);g.lineTo(470,322);g.fill()});
    const t=new T.CanvasTexture(sc);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const cs=[[1,.25,.55],[.15,.85,1],[1,.34,.12],[.45,.25,1]];const m=new T.MeshBasicMaterial({map:t,color:new T.Color(1.1,1.1,1.1)}),fr=new T.MeshStandardMaterial({color:0x0a0b0d,roughness:.5});
    let q=0;for(let s=40;s<N*DS-30;s+=520+R()*260,q++){const d=q%2?1:-1,i=s/DS,k=R()*4|0;at(i,d*12.6,o);const y=baseY(o.x,o.z)+7.6+R()*2,ry=Math.atan2(-o.tx,-o.tz)-d*(.55+Math.PI*0);const g=new T.PlaneGeometry(7.6,3.8),u=g.attributes.uv;for(let j=0;j<4;j++)u.setXY(j,(k%2)*.5+u.getX(j)*.5,(k<2?.5:0)+u.getY(j)*.5);
      const p=new T.Mesh(g,m);p.position.set(o.x,y,o.z);p.rotation.y=ry;const b=new T.Mesh(new T.BoxGeometry(7.9,4.1,.3),fr);b.position.z=-.17;b.layers.enable(1);p.add(b);const p2=new T.Mesh(g,m);p2.rotation.y=Math.PI;p2.position.z=-.34;p.add(p2);scene.add(refl(p));at(i-4/DS,d*8.5,o);splat(o.x,o.z,18,cs[k],.35)} }
  // things on the pavement
  { const base=(m,s,lat,yo=0,wl=0,sd=R(),sy=1)=>{const i=s/DS;at(i,lat,o);if(D(o.x,o.z)<Math.abs(lat)-.6)return;F.put(m,s,o.x,baseY(o.x,o.z)+.15,o.z,Math.atan2(-o.tx,-o.tz)+yo,wl,sd,R(),sy)};
    for(const d of[-1,1]){let s=20+R()*30;while(s<len-20){const r=R(),j=(R()-.5)*.12;
        if(r<.30){base('car',s,d*10.35,j+(R()<.5?Math.PI:0));s+=6}
        else if(r<.52){for(let k=0;k<2+R()*3;k++)base('bag',s+k*.62,d*(12.7+R()*.35),R()*6);base('bin',s-.9,d*12.75,R()*6);if(R()<.5)base('bin',s-1.6,d*12.85,R()*6)}
        else if(r<.70){base(R()<.5?'box1':'box2',s,d*12.95,d>0?-Math.PI/2:Math.PI/2);if(R()<.4)base('box1',s+1.3,d*12.95,d>0?-Math.PI/2:Math.PI/2)}
        else if(r<.85)base('hyd',s,d*9.35,R()*6);
        s+=7+R()*19}}
    // cables and strings of bulbs over the street
    const P=[],I=[],bulbs=[];const cable=(a,b,sag,r,lit)=>{const n=16,b0=P.length/3,dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),px=-dz/l,pz=dx/l;for(let k=0;k<=n;k++){const t=k/n,x=a.x+dx*t,z=a.z+dz*t,y=a.y+(b.y-a.y)*t-sag*4*t*(1-t);for(let q=0;q<3;q++){const w=q*2.094;P.push(x+px*Math.cos(w)*r,y+Math.sin(w)*r,z+pz*Math.cos(w)*r)}if(k<n)for(let q=0;q<3;q++){const e=b0+k*3+q,f=b0+k*3+(q+1)%3;I.push(e,f,e+3,f,f+3,e+3)}}if(lit)for(let t=.06;t<.97;t+=.052)bulbs.push([a.x+dx*t,a.y+(b.y-a.y)*t-sag*4*t*(1-t)-.10,a.z+dz*t])};
    const end=(s,lat,h)=>{at(s/DS,lat,o);return{x:o.x,y:baseY(o.x,o.z)+h,z:o.z}};
    for(let s=30;s<len-30;s+=13+R()*24){const lit=(s/150|0)%6==1;const h=8.2+R()*3;cable(end(s,-13.4,h),end(s+(R()-.5)*10,13.4,h+(R()-.5)*1.5),.7+R()*.9,.018,lit);if(!lit&&R()<.5)cable(end(s+.6,-13.4,h+.5),end(s+4*R(),13.4,h+.9),.9,.014)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);const c=new T.Mesh(g,new T.MeshBasicMaterial({color:0x040506}));c.frustumCulled=false;scene.add(c);
    const bg2=new T.IcosahedronGeometry(.055,1),im=new T.InstancedMesh(bg2,new T.MeshBasicMaterial({color:new T.Color(5,3,1.3)}),bulbs.length),M=new T.Matrix4();bulbs.forEach((b,i)=>im.setMatrixAt(i,M.makeTranslation(...b)));im.frustumCulled=false;scene.add(refl(im)) }
  // finish the light map
  const d8=new Uint8Array(px*py*4);for(let i=0;i<px*py;i++)for(let k=0;k<3;k++)d8[i*4+k]=Math.min(255,Math.sqrt(acc[i*3+k]/4)*255);for(let i=0;i<px*py;i++)d8[i*4+3]=255;lm.image={data:d8,width:px,height:py};lm.minFilter=lm.magFilter=T.LinearFilter;lm.needsUpdate=true;F.build(scene,U,HAZE,NOISE,LM,lm,lampsAt);
  // ---------- rain ----------
  const NR=11000,rg=new T.InstancedBufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));rg.setIndex([0,1,2,0,2,3]);const ra=new Float32Array(NR*4);for(let i=0;i<NR*4;i++)ra[i]=Math.random();rg.setAttribute('aR',new T.InstancedBufferAttribute(ra,4));rg.instanceCount=NR;
  const addB={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor};
  const rm=new T.ShaderMaterial({...addB,uniforms:{uT:U.uT,uV:U.uCV,tL:{value:lm},uHp:U.uHp,uHd:U.uHd},vertexShader:`attribute vec4 aR;uniform float uT;uniform vec3 uV,uHp,uHd;uniform sampler2D tL;varying vec3 vC;varying vec2 u;void main(){vec3 b=vec3(22.,11.,22.);vec3 vel=vec3(1.6,-(10.5+aR.w*2.5),.7);vec3 o=cameraPosition-b*.5+uV*.16;vec3 q=mod(aR.xyz*b+vel*uT-o,b)+o;vec3 r=(vel-uV)*.017;vec3 v=normalize(q-cameraPosition);vec3 s=normalize(cross(r,v))*(.0042+.0030*aR.w);float d=length(q-cameraPosition);vec3 w=q+r*position.y+s*position.x*max(1.,d*.16);u=position.xy;
      vec2 l=(q.xz-vec2(${LM.x}.,${LM.z}.))/vec2(${LM.w}.,${LM.h}.);vec3 L=textureLod(tL,l,0.).rgb;vec3 hd=w-uHp;float ha=dot(hd,uHd);float hl=smoothstep(.80,.97,ha/max(length(hd),.1))*step(0.,ha)*4./(1.+ha*.35);vC=(L*L*4.*1.5+vec3(.17,.185,.21)+vec3(1.,.9,.72)*hl)*4.2*smoothstep(.6,2.5,d)*smoothstep(13.,7.,d);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,fragmentShader:'varying vec3 vC;varying vec2 u;void main(){gl_FragColor=vec4(vC*(1.-u.x*u.x)*sin(clamp(u.y,0.,1.)*3.1416),0.);}'});
  const rain=new T.Mesh(rg,rm);rain.frustumCulled=false;rain.renderOrder=22;scene.add(rain);
  // splashes on the ground
  const NS=1500,sg=new T.InstancedBufferGeometry();sg.setAttribute('position',rg.attributes.position);sg.index=rg.index;sg.setAttribute('aR',new T.InstancedBufferAttribute(ra.slice(0,NS*4),4));sg.instanceCount=NS;
  const sm=new T.ShaderMaterial({...addB,uniforms:{uT:U.uT,tL:{value:lm},uPN:U.uPN,uPP:U.uPP},vertexShader:`attribute vec4 aR;uniform float uT;uniform vec3 uPN,uPP;uniform sampler2D tL;varying vec3 vC;varying vec2 u;varying float vP;void main(){float t=uT*(2.6+aR.w)+aR.x*17.;float c=floor(t);vP=fract(t);vec2 h=fract(sin(vec2(dot(aR.xy,vec2(12.9,78.2))+c*1.7,dot(aR.zw,vec2(39.3,11.1))+c*2.3))*43758.5);vec2 b=vec2(24.);vec2 o=cameraPosition.xz-b*.5;vec2 q=mod(h*b-o,b)+o;vec3 p=vec3(q.x,0.,q.y);p.y=uPP.y-dot(p.xz-uPP.xz,uPN.xz)/uPN.y+.02;vec3 f=normalize(cameraPosition-p);vec3 r=normalize(vec3(f.z,0.,-f.x));float s=.018+.035*vP;u=position.xy;vec2 l=(q-vec2(${LM.x}.,${LM.z}.))/vec2(${LM.w}.,${LM.h}.);vec3 L=textureLod(tL,l,0.).rgb;vC=(L*L*4.*1.1+vec3(.05,.055,.065));gl_Position=projectionMatrix*viewMatrix*vec4(p+r*u.x*s+vec3(0.,u.y*s*1.3,0.),1.);}`,fragmentShader:'varying vec3 vC;varying vec2 u;varying float vP;void main(){float r=length(vec2(u.x,u.y*1.1));float a=smoothstep(.16,.0,abs(r-.35-.55*vP))*(1.-vP)*step(.05,u.y)*.55+smoothstep(.22,.0,length(vec2(u.x,u.y-.2-vP*.6)))*(1.-vP);gl_FragColor=vec4(vC*a*1.2,0.);}'});
  const sp=new T.Mesh(sg,sm);sp.frustumCulled=false;sp.renderOrder=19;scene.add(sp);
  return {lamps,lm,bm,F,len};
}
