// Cars: materials, own paint design, driving, bumping, police driver.
import * as T from 'three';
import {NIGHT,NOISE,baseY,baseN,nearest,at,tr,N,DS,W,RAIL} from './world.js';

// car shapes come as whole numbers packed in text; turn them back into a mesh
const bin=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
const shape=m=>{const g=new T.BufferGeometry(),q=bin(m.p,Int16Array),p=new Float32Array(q.length);for(let i=0;i<q.length;i++)p[i]=q[i]/32767*m.r;
  g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(bin(m.n,Int8Array),3,true));if(m.u)g.setAttribute('uv',new T.BufferAttribute(bin(m.u,Float32Array),2));
  g.setIndex(new T.BufferAttribute(bin(m.i,Uint32Array),1));g.computeBoundingSphere();g.part=m.part;return g};

// alpha 0 marks "this is a car", so motion blur leaves it sharp
// rain beads on the paint: small round bumps that catch the lamps
const beads=s=>{if(!s.vertexShader.includes('varying vec3 oP'))s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 oP,oN;').replace('#include <fog_vertex>','#include <fog_vertex>\noP=position;oN=normal;'),s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 oP,oN;');
  s.fragmentShader=s.fragmentShader.replace('void main() {',NOISE+`vec3 bead(vec2 p,float k){vec2 g=p*k,i=floor(g),f=fract(g)-.5;float h=h21(i),r=.08+.20*h21(i+9.);vec2 o=(vec2(h21(i+3.),h21(i+5.))-.5)*.5,e=f-o;float d=length(e)/r;return h>.72&&d<1.?vec3(e/r*(.4+.9*d*d),1.):vec3(0.);}\nvoid main() {`)
  .replace('#include <clearcoat_normal_fragment_maps>',`#include <clearcoat_normal_fragment_maps>
    {vec3 n0=normalize(oN);vec2 p=abs(n0.y)>.55?oP.xz:abs(n0.x)>.6?oP.zy:oP.xy;float fd=smoothstep(9.,3.,length(vViewPosition));if(fd>0.){vec3 b=bead(p,46.);vec3 b2=bead(p+7.,95.);vec2 e=(b.xy+b2.xy*.7)*fd;float cl=smoothstep(7.,4.,length(vViewPosition));if(cl>0.){vec3 b3=bead(p+3.,170.);float wy=p.y+.05*sin(p.x*70.);vec3 b4=abs(n0.y)<.5?bead(vec2(p.x+.012*sin(p.y*9.+p.x*40.),p.y*.16+3.),34.):vec3(0.);e+=(b3.xy*.6+vec2(b4.x,b4.y*.3)*1.1)*cl;}vec3 t1=normalize(dFdx(vViewPosition)),t2=normalize(cross(normal,t1));clearcoatNormal=normalize(clearcoatNormal+(t1*e.x+t2*e.y)*.42);normal=normalize(normal+(t1*e.x+t2*e.y)*.10);}}`)};
let tex0;const mark=(m,extra)=>{const pt=m.isMeshPhysicalMaterial,gs=/glass$/.test(m.name)&&!m.transparent;m.onBeforeCompile=s=>{extra&&extra(s);if(NIGHT&&pt)beads(s);
  if(pt||gs){s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aD;attribute vec3 aO;varying float vD;varying vec3 vO;').replace('#include <fog_vertex>','#include <fog_vertex>\nvD=aD;vO=aO;').replaceAll('oP=position;','oP=aO;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vD;varying vec3 vO;float dK,sil=0.;'+(s.fragmentShader.includes('float h21(')?'':NOISE))
    .replace('#include <roughnessmap_fragment>',pt?`#include <roughnessmap_fragment>
      {vec3 q=vO*vec3(1.,1.,.55);float a=fbm(q.zy*9.+q.x*7.),b=vn(vec2(q.y*85.+q.x*50.,q.z*5.)),c=vn(vec2(q.y*33.+q.x*21.,q.z*2.2+7.));float sc=smoothstep(.62,.80,b*.55+c*.45)*smoothstep(.05,.5,vD);float ch=smoothstep(.60,.66,a*.75+vD*.32)*smoothstep(.25,.6,vD);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.31,.33),sc*.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.034,.036),ch*.85);diffuseColor.rgb*=1.-.35*smoothstep(.2,1.,vD);roughnessFactor=mix(roughnessFactor,.62,max(sc*.6,ch));dK=max(max(sc,ch),smoothstep(.3,1.,vD)*.45);${NIGHT?`float gr=clamp(smoothstep(.78,.16,vO.y)*(.30+1.1*a)+.10*a,0.,1.)*.72;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.040,.037,.033),gr*.70);roughnessFactor=mix(roughnessFactor,.78,gr);dK=max(dK,gr*.9);${m.name=='bmwpaint'?'{float mxx=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),mnn=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));sil=smoothstep(.45,.15,(mxx-mnn)/(mxx+.001))*smoothstep(.05,.14,mxx);roughnessFactor=mix(roughnessFactor,.27,sil*(1.-gr));}':''}`:''}}`:`#include <roughnessmap_fragment>
      {vec2 q=vec2(vO.x*1.+vO.z*.3,vO.y*1.6+vO.z)*7.;vec2 i=floor(q),f=fract(q);float d1=9.,d2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y);vec2 o=vec2(h21(i+g),h21(i+g+37.));float d=length(g+o-f);if(d<d1){d2=d1;d1=d;}else d2=min(d2,d);}
      float w=fwidth(d2-d1)*1.2+.012;float cr=smoothstep(w,.0,d2-d1)*smoothstep(.12,.4,vD);float cr2=smoothstep(.5,1.,vD)*.35;dK=0.;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.55,.62,.66),min(1.,cr*.8+cr2*vn(q*9.)));roughnessFactor=mix(roughnessFactor,.5,cr);}`);
    if(pt)s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=1.-dK;').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.92,sil);')}
  if(NIGHT&&(pt||gs)){s.uniforms.uLs=tex0.U.uLs;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wPl;').replace('#include <fog_vertex>','#include <fog_vertex>\nwPl=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 wPl;uniform vec4 uLs[8];').replace('#include <opaque_fragment>',`{vec3 nn=${pt?'clearcoatNormal':'normal'};vec3 nw=normalize((vec4(nn,0.)*viewMatrix).xyz),vv=normalize(wPl-cameraPosition),R=reflect(vv,nw);float fr=.05+.95*pow(1.-max(dot(-vv,nw),0.),5.);vec3 k=vec3(0.);for(int i=0;i<8;i++){vec3 d=uLs[i].xyz-wPl;float r=length(d);float q=max(dot(R,d/r),0.);if(q<.6)continue;float q1=pow(q,14.),q2=pow(q1,8.5);k+=(pow(q2,22.)*34.+q2*1.5+q1*.07)/(1.+r*r*.0035);}outgoingLight+=vec3(1.,.66,.36)*k*(fr+.03)${pt?'*(1.-dK*.8)':''};}
      #include <opaque_fragment>`)}
  s.fragmentShader=s.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a=0.;')};m.customProgramCacheKey=()=>m.name+(extra?'x':'');return m};
// ---- which triangles belong to which loose part ----
const PART=(k,n,a,b,c,d)=>{ // box from a to b, middle c, d = whole piece is small enough
  const z0=a[2],z1=b[2],y0=a[1],y1=b[1],ax=Math.min(Math.abs(a[0]),Math.abs(b[0])),sd=c[0]<0?'L':'R';
  if(n=='glass')return ax>.5&&a[0]*b[0]>0?'win'+sd:c[2]>.6?'winB':'';
  if(n=='head')return'lamp'+sd;
  if(n=='clear')return z0<0?'lamp'+sd:'';
  if(a[0]*b[0]>0&&y0>.68&&z0>-.8&&z1<.05&&ax>.68)return'mir'+sd;
  if(n=='paint'&&a[0]*b[0]>0&&z1-z0>1&&z1-z0<1.5&&ax>.6)return'door'+sd;
  if(k=='gtr'){if(n=='paint'){if(z1<-1.5&&y1<.72)return'bumF';if(z1<-.6&&y0>.6)return'hood';if(c[2]>1.95&&c[1]<.52)return'bumR'}
    if(n=='black'){if(z1<-1.6&&y1<.21)return'bumF';if(y0>.84&&z0>1.7)return'wing';if(z0>1.7&&y1<.2)return'bumR';}
    if(n=='chrome'&&y1<.22&&z0>1.7)return'bumR'}
  else{if(n=='paint'){if(c[2]<-1.74&&c[1]<.60)return'bumF';if(c[2]<-.86&&c[1]>.62&&Math.abs(c[0])<.60)return'hood';if(c[2]>1.80&&c[1]<.56)return'bumR'}
    if(n=='black'){if(y0>.88&&z0>1.75)return'wing';if(z1<-1.9&&y1<.4)return'bumF';if(z0>1.6&&y1<.45)return'bumR'}}
  return''};
const split=(k,n,g)=>{if(g.part){const o={};for(const w in g.part)o[w]=new Uint32Array(g.index.array.slice(g.part[w][0],g.part[w][0]+g.part[w][1]));return o}
  const p=g.attributes.position.array,ix=g.index.array,c=p.length/3,f=new Uint32Array(c);for(let i=0;i<c;i++)f[i]=i;const fd=i=>{while(f[i]!=i)i=f[i]=f[f[i]];return i},mp=new Map();
  for(let i=0;i<c;i++){const h=Math.round(p[i*3]*2e4)*1e10+Math.round(p[i*3+1]*2e4)*1e5+Math.round(p[i*3+2]*2e4),q=mp.get(h);if(q===undefined)mp.set(h,i);else f[fd(i)]=fd(q)}
  for(let i=0;i<ix.length;i+=3){f[fd(ix[i])]=fd(ix[i+1]);f[fd(ix[i+1])]=fd(ix[i+2])}
  const B=new Map();for(let i=0;i<c;i++){const r=fd(i);let b=B.get(r);if(!b)B.set(r,b=[[9,9,9],[-9,-9,-9]]);for(let a=0;a<3;a++){const v=p[i*3+a];if(v<b[0][a])b[0][a]=v;if(v>b[1][a])b[1][a]=v}}
  const out={},m=[0,0,0];for(let i=0;i<ix.length;i+=3){const b=B.get(fd(ix[i]));for(let a=0;a<3;a++)m[a]=(p[ix[i]*3+a]+p[ix[i+1]*3+a]+p[ix[i+2]*3+a])/3;const w=PART(k,n,b[0],b[1],m);(out[w]||(out[w]=[])).push(ix[i],ix[i+1],ix[i+2])}
  for(const w in out)out[w]=new Uint32Array(out[w]);return out};
// the bent and broken state of one car body
const hs=(x,y,z)=>{const q=Math.sin(x*12.9+y*78.2+z*37.7)*43758.5;return q-Math.floor(q)},nz=(x,y,z)=>{const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),s=t=>t*t*(3-2*t),u=s(x-i),v=s(y-j),w=s(z-k),l=(a,b,t)=>a+(b-a)*t;return l(l(l(hs(i,j,k),hs(i+1,j,k),u),l(hs(i,j+1,k),hs(i+1,j+1,k),u),v),l(l(hs(i,j,k+1),hs(i+1,j,k+1),u),l(hs(i,j+1,k+1),hs(i+1,j+1,k+1),u),v),w)};
class Shell{
  constructor(body,ms,PT,mats){this.body=body;this.ms=ms;this.PT=PT;this.mats=mats;this.gone=new Set();this.inner=[];for(const m of ms)this.own(m)}
  own(m){if(m.o)return m.o;const g=m.geometry,b=m.base,p=b.attributes.position.array.slice(),n=new Float32Array(b.attributes.position.count*3),q=b.attributes.normal.array;for(let i=0;i<n.length;i++)n[i]=q[i]/127;m.n0=n.slice();const o=m.o={p,n,d:new Float32Array(p.length),k:new Float32Array(p.length/3)};
    g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setAttribute('aD',new T.BufferAttribute(o.k,1));return o}
  // push the metal in at c along d, by h metres, over r metres
  dent(c,d,h,r,scr=1){const D=[0,0,0],B=.42,fn=(x,y,z,o)=>{const e=((x-c.x)**2+((y-c.y)*.8)**2+(z-c.z)**2)/(r*r);if(e>=1){o[0]=o[1]=o[2]=0;return 0}const w=(1-e)*(1-e),a=nz(x*3.1+c.z*5,y*3.1+7,z*3.1),b=nz(x*8.3+3,y*8.3,z*8.3+c.x*9),k=h*w*(.35+1.0*a);const f=h*Math.sqrt(w)*(Math.abs(b-.5)*2-.45)*.42;o[0]=d.x*k+(-d.z)*f*.5;o[1]=d.y*k+f*.75;o[2]=d.z*k+d.x*f*.5;return w};
    const o1=[0,0,0],o2=[0,0,0],E=.02;for(const m of this.ms){const s=m.base.boundingSphere;if(s.center.distanceTo(c)>s.radius+r)continue;const b=m.base.attributes.position.array,o=this.own(m),n0=m.n0;let any=0;
      for(let i=0;i<b.length;i+=3){const x=b[i],y=b[i+1],z=b[i+2];const w=fn(x,y,z,D);if(!w)continue;any=1;const l0=Math.hypot(o.d[i]+D[0],o.d[i+1]+D[1],o.d[i+2]+D[2]),q=l0>B?B/l0:1;
        // turn the surface direction with the bend
        let a=n0[i],e=n0[i+1],g=n0[i+2];let tx,ty,tz;if(Math.abs(e)<.9){tx=-g;ty=0;tz=a}else{tx=1;ty=0;tz=0;const t=tx*a;tx-=a*t;ty-=e*t;tz-=g*t}const tl=Math.hypot(tx,ty,tz)||1;tx/=tl;ty/=tl;tz/=tl;const ux=e*tz-g*ty,uy=g*tx-a*tz,uz=a*ty-e*tx;fn(x+tx*E,y+ty*E,z+tz*E,o1);fn(x+ux*E,y+uy*E,z+uz*E,o2);const g1=((o1[0]-D[0])*a+(o1[1]-D[1])*e+(o1[2]-D[2])*g)/E*q,g2=((o2[0]-D[0])*a+(o2[1]-D[1])*e+(o2[2]-D[2])*g)/E*q;
        let nx=o.n[i]-tx*g1-ux*g2,ny=o.n[i+1]-ty*g1-uy*g2,nZ=o.n[i+2]-tz*g1-uz*g2;const nl=Math.hypot(nx,ny,nZ)||1;o.n[i]=nx/nl;o.n[i+1]=ny/nl;o.n[i+2]=nZ/nl;
        for(let j=0;j<3;j++){o.d[i+j]=(o.d[i+j]+D[j])*q;o.p[i+j]=b[i+j]+o.d[i+j]}o.k[i/3]=Math.min(1,o.k[i/3]+w*scr)}
      if(any)for(const k of['position','normal','aD'])m.geometry.attributes[k].needsUpdate=true}}
  // take a part off; gives back its pieces around their own middle
  drop(w,keep){if(this.gone.has(w))return null;const L=this.ms.filter(m=>this.PT[m.name2][w]);if(!L.length)return null;this.gone.add(w);const a=new T.Vector3(9,9,9),b=new T.Vector3(-9,-9,-9),t=new T.Vector3();const gs=[];
    for(const m of L){const ix=this.PT[m.name2][w],A=m.geometry.attributes,mp=new Map(),id=[];const I=new Uint32Array(ix.length);for(let i=0;i<ix.length;i++){let q=mp.get(ix[i]);if(q===undefined){q=id.length;mp.set(ix[i],q);id.push(ix[i])}I[i]=q}
      const g=new T.BufferGeometry();for(const k in A){const S=A[k],z=S.itemSize,O=new Float32Array(id.length*z);for(let i=0;i<id.length;i++)for(let j=0;j<z;j++)O[i*z+j]=S.array[id[i]*z+j]/(S.normalized?127:1);g.setAttribute(k,new T.BufferAttribute(O,z))}g.setIndex(new T.BufferAttribute(I,1));const P=g.attributes.position;for(let i=0;i<P.count;i++){t.fromBufferAttribute(P,i);a.min(t);b.max(t)}gs.push([g,m.material]);
      const rest=[];for(const k in this.PT[m.name2])if(!this.gone.has(k))rest.push(this.PT[m.name2][k]);const n=rest.reduce((q,r)=>q+r.length,0),R=new Uint32Array(n);let q=0;for(const r of rest){R.set(r,q);q+=r.length}m.geometry.setIndex(new T.BufferAttribute(R,1));m.visible=n>0}
    const c=a.clone().add(b).multiplyScalar(.5),h=b.sub(a).multiplyScalar(.5).max(new T.Vector3(.04,.03,.04));
    if(/hood|bum|door/.test(w)){ // dark metal behind the missing panel
      for(const[g]of gs){const q=g.clone(),P=q.attributes.position,Nn=q.attributes.normal;for(let i=0;i<P.count;i++)P.setXYZ(i,P.getX(i)*.96-Nn.getX(i)*.035,P.getY(i)*.95-Nn.getY(i)*.04,P.getZ(i)*.975-Nn.getZ(i)*.03);const m=new T.Mesh(q,this.mats.black);m.layers.enable(1);this.body.add(m);this.inner.push(m)}}
    if(keep)return null;const g=new T.Group();for(const[q,m]of gs){q.translate(-c.x,-c.y,-c.z);const e=new T.Mesh(q,m);e.castShadow=true;e.layers.enable(1);g.add(e)}return{g,c,h}}
  repair(){for(const m of this.ms){if(m.o){m.o.p.set(m.base.attributes.position.array);m.o.n.set(m.n0);m.o.d.fill(0);m.o.k.fill(0);for(const k of['position','normal','aD'])m.geometry.attributes[k].needsUpdate=true}if(this.gone.size)m.geometry.setIndex(m.base.index);m.visible=true}
    for(const m of this.inner){this.body.remove(m);m.geometry.dispose()}this.inner=[];this.gone.clear()}
}

// black and white police paint, drawn from the position on the body; the word on the doors comes from a small drawn picture
const word=()=>{const c=document.createElement('canvas');c.width=1024;c.height=256;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,1024,256);x.fillStyle='#fff';x.font='800 230px BC, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('POLICE',512,140,900);const t=new T.CanvasTexture(c);t.anisotropy=8;return t};
export function loadCar(parts,kind,tex,cop){tex0=tex;
  const M={}; const S=(n,o,ex)=>{const m=new T.MeshStandardMaterial(o);m.name=kind+(cop?'cop':'')+n;return M[n]=mark(m,ex)};
  const paint=new T.MeshPhysicalMaterial(kind=='gtr'?{color:0xffffff,metalness:.55,roughness:.34,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1.0}:{metalness:.05,roughness:.5,clearcoat:.42,clearcoatRoughness:.22,envMapIntensity:.7}); paint.name=kind+'paint';
  if(kind=='bmw'){paint.map=tex.bmw_d;paint.color.setScalar(.50);paint.metalness=.50;paint.roughness=.36;paint.clearcoat=1;paint.clearcoatRoughness=.05;paint.envMapIntensity=1.15}
  if(cop){paint.name='coppaint';paint.map=null;paint.color.setScalar(.77);paint.metalness=.05;paint.roughness=.38;paint.clearcoat=1;paint.clearcoatRoughness=.06;paint.envMapIntensity=1.05}
  const tw=cop?word():null;
  const fill=s=>{if(!NIGHT)return;s.uniforms.uFill=tex.U.uFill;s.fragmentShader='uniform float uFill;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`{vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),vv=normalize(vViewPosition);float nv=clamp(dot(normal,vv),0.,1.);outgoingLight+=uFill*.8*diffuseColor.rgb*(.085+.13*max(dot(normal,up),0.)+.06*nv)*vec3(1.,.97,.92)+vec3(.75,.86,1.)*pow(1.-nv,3.)*.025;}
    #include <opaque_fragment>`)};
  M.paint=mark(paint,cop?s=>{fill(s);s.uniforms.tW={value:tw};
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      uniform sampler2D tW; float bx(float x,float a,float b){float w=max(fwidth(x),.0008);return smoothstep(a-w,a+w,x)*smoothstep(b+w,b-w,x);}`)
    .replace('#include <map_fragment>',`float ax=abs(vO.x),up=smoothstep(.62,.80,abs(normalize(oN).y));
      float side=bx(vO.z+vO.y*.18,-.78,1.02)*step(.55,ax);float roof=step(1.13,vO.y)*bx(vO.z,-.35,1.32);
      float w=max(side*(1.-up*step(vO.y,1.0)),roof);float u=(vO.z-.12)/1.42;vec2 uv=vec2((vO.x<0.?u:-u)+.5,(vO.y-.50)/.355+.5);
      float t=uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.?texture2D(tW,uv).r*side*step(.6,ax)*(1.-roof):0.;
      diffuseColor.rgb=mix(mix(vec3(.012,.013,.016),vec3(.50,.51,.52),w),vec3(.012,.013,.016),t);`)}:kind=='bmw'?fill:kind=='gtr'?s=>{ // our own silver and blue design, drawn from the position on the body so it stays sharp at any distance
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 oP,oN;').replace('#include <fog_vertex>','#include <fog_vertex>\noP=position;oN=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 oP,oN; float bx(float x,float a,float b){float w=max(fwidth(x),.0008);return smoothstep(a-w,a+w,x)*smoothstep(b+w,b-w,x);}`)
    .replace('#include <map_fragment>',`vec3 silver=vec3(.50,.52,.545),blue=vec3(.004,.045,.27); vec3 n0=normalize(oN); float up=smoothstep(.55,.75,n0.y);
      float q=oP.z*1.+oP.y*1.55; float side=bx(q,1.02,9.); side=max(side,bx(q,.86,.95)); side=max(side,bx(q,.70,.79)*.999); side=max(side,bx(q,.58,.63));
      side*=1.-bx(oP.y-.16*(oP.z+2.)*.18,.47,.50);
      float ax=abs(oP.x); float top=max(bx(ax,.13,.40),bx(ax,.44,.47)); float b=mix(side,top,up); diffuseColor.rgb=mix(silver,blue,b);`)}:null);
  S('black',{color:0x07080a,roughness:.5,metalness:.1,envMapIntensity:.55}); S('chrome',{color:0xb9bec2,metalness:1,roughness:.2}); 
  S('glass',{color:0x020303,roughness:.10,metalness:0,envMapIntensity:.8,side:T.DoubleSide}); S('head',{color:0xcfd6da,metalness:.6,roughness:.12,emissive:0xfff2d8,emissiveIntensity:NIGHT?6:kind=='gtr'?1.2:2.2});
  S('tail',{color:0x300404,roughness:.3,emissive:0xff1206,emissiveIntensity:1.2}); S('plate',{color:NIGHT?0x54565a:0xcfd2cc,roughness:.6});
  const tg=S('tailglass',{color:0x5a0503,roughness:.06,transparent:true,opacity:.42}); const cl=S('clear',{color:0xffffff,roughness:.03,transparent:true,opacity:.14});
  for(const m of[tg,cl])Object.assign(m,{blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,depthWrite:false}),m.onBeforeCompile=()=>{};
  S('W_tyre',{color:0x0c0c0d,roughness:.78,envMapIntensity:.6,side:T.DoubleSide}); S('W_rim',{color:kind=='gtr'?0x9aa0a6:0x2c2e31,metalness:.95,roughness:.28}); S('W_disc',{color:0x6d6f70,metalness:1,roughness:.35}); S('W_cal',{color:kind=='gtr'?0x0b2f9a:0x99100c,roughness:.4});
  if(kind=='bmw'){const t=tex.bmw_t;S('trim',{map:t,roughness:.55,metalness:.1,envMapIntensity:.6});S('metal',{map:t,roughness:.38,metalness:.8,envMapIntensity:.8});S('W_rim',{map:t,color:0xffffff,metalness:.7,roughness:.42,envMapIntensity:.85});M.W_hub=M.W_rim;S('W_disc',{map:t,metalness:.9,roughness:.35});S('W_cal',{map:t,roughness:.4});
    if(cop)S('W_rim',{color:0x1c1e21,metalness:.8,roughness:.42,envMapIntensity:.8}),M.W_hub=M.W_rim;
    S('head',{map:t,emissiveMap:t,metalness:.3,roughness:.12,emissive:0xfff2d8,emissiveIntensity:NIGHT?5:1.2});S('tail',{map:t,emissiveMap:t,roughness:.12,emissive:0xff2a14,emissiveIntensity:1.2})}
  const geos={}; for(const m of parts)geos[m.name]=shape(m);
  const PT={};for(const n in geos)if(!n.startsWith('W_')){const g=geos[n];PT[n]=split(kind,n,g);if(n=='paint'||n=='glass'){g.setAttribute('aO',g.attributes.position.clone());g.setAttribute('aD',new T.BufferAttribute(new Float32Array(g.attributes.position.count),1))}}
  // clean round tyre: tread, shoulder, side wall with raised rings
  { const r={gtr:.349,vet:.328,bmw:.322}[kind],w={gtr:.150,vet:.138,bmw:.118}[kind],b=r-(kind=='bmw'?.056:.072);const pf=[[b,-w*.80],[b+.012,-w*.93],[r-.045,-w*1.0],[r-.022,-w*.97],[r-.008,-w*.86],[r,-w*.66]];for(const g of[-.42,-.14,.14,.42])pf.push([r,w*(g-.035)],[r-.009,w*(g-.03)],[r-.009,w*(g+.03)],[r,w*(g+.035)]);pf.push([r,w*.66],[r-.008,w*.86],[r-.022,w*.97],[r-.045,w],[b+.012,w*.93],[b,w*.80]);
    const g=new T.LatheGeometry(pf.map(p=>new T.Vector2(...p)),56);g.rotateZ(Math.PI/2);if(kind=='bmw')g.translate(-.012,0,0);geos.W_tyre=g }
  const wh=kind=='bmw'?{x:.822,y:.322,zf:-1.389,zr:1.389,r:.322}:kind=='gtr'?{x:.8555,y:.35,zf:-1.348,zr:1.351,r:.349}:{x:.836,y:.334,zf:-1.310,zr:1.312,r:.328};
  return()=>{ const root=new T.Group(),body=new T.Group();root.add(body); const mats={...M,tail:M.tail.clone()}; mats.tail.onBeforeCompile=M.tail.onBeforeCompile;mats.tail.customProgramCacheKey=M.tail.customProgramCacheKey;
    const ms=[];for(const n in geos)if(!n.startsWith('W_')){const b=geos[n],g=new T.BufferGeometry();for(const k in b.attributes)g.setAttribute(k,b.attributes[k]);g.setIndex(b.index);g.boundingSphere=b.boundingSphere;const m=new T.Mesh(g,mats[n]);m.base=b;m.name2=n;ms.push(m);m.castShadow=['paint','black','glass','trim'].includes(n);m.receiveShadow=n!='clear';m.layers.enable(1);body.add(m)}
    const wheels=[]; for(const[x,z]of[[-1,wh.zf],[1,wh.zf],[-1,wh.zr],[1,wh.zr]]){const h=new T.Group(),sp=new T.Group();h.position.set(x*wh.x,wh.y,z);const fl=new T.Group();if(x>0)fl.rotation.y=Math.PI;h.add(fl);fl.add(sp);
      for(const n of['W_tyre','W_rim','W_hub','W_disc','W_cal']){if(!geos[n])continue;const m=new T.Mesh(geos[n],mats[n]);m.castShadow=n=='W_tyre'||n=='W_rim';m.receiveShadow=true;m.layers.enable(1);(n=='W_cal'?fl:sp).add(m)}root.add(h);wheels.push({h,sp,s:x,r:wh.r})}
    // soft dark patch under the body
    const ao=new T.Mesh(new T.PlaneGeometry(2.9,5.6),AO);ao.rotation.x=-Math.PI/2;ao.position.y=.025;ao.renderOrder=1;root.add(ao);
    let bar=null; if(cop){ // our own light bar
      const g=new T.Group();g.position.set(0,1.305,.12);body.add(g);const bx=(w,h,d,m,x,y=0)=>{const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,0);q.layers.enable(1);q.castShadow=true;g.add(q);return q};
      const R=mark(new T.MeshStandardMaterial({color:0x4a0303,roughness:.15,emissive:0xff1508})),B=mark(new T.MeshStandardMaterial({color:0x03083f,roughness:.15,emissive:0x1b45ff}));R.name='lr';B.name='lb';
      bx(1.16,.045,.27,mats.black,0,-.05);bx(.5,.10,.25,R,-.3,.02);bx(.5,.10,.25,B,.3,.02);bx(.09,.10,.25,mats.black,0,.02);bar={R,B,g}}
    return{root,body,wheels,mats,bar,kind,cop,ao,shell:new Shell(body,ms,PT,mats)}}}

const AO=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.SrcColorFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 u;void main(){vec2 q=max(abs(u*vec2(1.45,2.8))-vec2(.55,1.75),0.);float d=length(q)/.95;gl_FragColor=vec4(vec3(1.-.9*pow(max(1.-d,0.),1.8)),1.);}'});

const q1=new T.Quaternion(),q2=new T.Quaternion(),UP=new T.Vector3(0,1,0),nv=new T.Vector3(),e1=new T.Euler();
export class Car{
  constructor(vis,o){this.v=vis;this.max=o.max;this.acc=o.acc;this.mass=o.mass;this.grip=o.grip;this.x=0;this.z=0;this.yaw=0;this.vx=0;this.vz=0;this.steer=0;this.spin=0;this.vF=0;this.vL=0;this.t={i:0,f:0,lat:0};this.pitch=0;this.roll=0;this.drift=0;this.hit=0;this.scrape=0;this.brake=0;this.wr=0;this.nitro=0;this.parked=false;this.gear=1;this.rpm=.2;this.shift=0;this.pv=this.rv=this.heave=this.hv=0;this.dmg=0;this.rb=null;this.lampL=this.lampR=1;this.wob=0}
  put(i,lat,dyaw=0,v=0){const o=at(i,lat,{});this.x=o.x;this.z=o.z;this.yaw=Math.atan2(-o.tx,-o.tz)+dyaw;this.vx=-Math.sin(this.yaw)*v;this.vz=-Math.cos(this.yaw)*v;this.spin=0;this.vF=v;this.vL=0;this.steer=0;nearest(this.x,this.z,W(Math.round(i)),this.t);this.scrape=0;this.rb=null;this.lt=lat;return this}
  step(dt,c){ // c: throttle, brake, steer (-1 left .. 1 right), hand, nitro
    let fx=-Math.sin(this.yaw),fz=-Math.cos(this.yaw),rx=-fz,rz=fx; let vF=this.vx*fx+this.vz*fz,vL=this.vx*rx+this.vz*rz; const sp=Math.abs(vF),v0=vF;
    if(this.parked){const f=Math.exp(-dt*(1.1));const k=Math.max(0,1-5.5*dt/Math.max(Math.hypot(this.vx,this.vz),.01));this.vx*=k;this.vz*=k;this.spin*=f;this.yaw+=this.spin*dt;this.x+=this.vx*dt;this.z+=this.vz*dt;vF*=k}
    else{
      const top=this.max*(c.nitro?1.16:1); let a=0;
      if(c.throttle)a+=c.throttle*this.acc*Math.max(-.4,1-Math.pow(Math.max(vF,0)/top,2.2))*(this.shift>0?.35:1); if(c.nitro&&c.throttle)a+=6.5*Math.max(0,1-vF/top);
      if(c.brake)a-=vF>1?19*c.brake:(vF>-11?7*c.brake:0); if(!c.throttle&&!c.brake)a-=Math.sign(vF)*Math.min(sp/dt,1.6); a-=vF*sp*.00035; vF+=a*dt;
      const tn=this.tune;
      const mx=tn?(tn.steerFloor+.48*Math.exp(-sp/tn.steerDecay)):this.hiSteer?(.145+.48*Math.exp(-sp/28)):(.055+.50*Math.exp(-sp/15));
      const sr=tn?tn.steerRate:(this.hiSteer?8.5:6.5);
      this.steer+=(c.steer*mx-this.steer)*Math.min(1,dt*(Math.abs(c.steer)>.05?sr:11));
      const hb=c.hand&&sp>8; if(hb)vF-=Math.sign(vF)*6*dt;
      let want=-vF/2.7*Math.tan(this.steer); const lim=(hb?27:this.grip*(tn?tn.yawMul:(this.hiSteer?1.68:1.22)))/Math.max(sp,4); want=Math.max(-lim,Math.min(lim,want)); if(hb)want*=1.35;
      this.yr=(this.yr||0)+(want-(this.yr||0))*Math.min(1,dt*(hb?4.5:8)); this.spin*=Math.exp(-dt*2.6); this.yaw+=(this.yr+this.spin)*dt;
      const slip=Math.abs(vL)/(sp+3); this.drift=slip; const g=(hb?1.1:slip>.16?3.0:7.5)*(this.grip/14); const nl=vL*Math.exp(-g*dt); vF+=Math.abs(vL-nl)*.35*Math.sign(vF)*(c.throttle||0); vL=nl;
      // velocity keeps its old direction while the body turns: that is the drift
      this.vx=fx*vF+rx*vL;this.vz=fz*vF+rz*vL; this.x+=this.vx*dt;this.z+=this.vz*dt }
    this.nitro=c.nitro?1:0;
    // rails
    nearest(this.x,this.z,this.t.i,this.t); const i=this.t.i,tx=tr.tx[i],tz=tr.tz[i],nx=-tz,nz=tx; const al=-Math.sin(this.yaw)*tx-Math.cos(this.yaw)*tz; const ext=.95*Math.abs(al)+2.2*Math.sqrt(Math.max(0,1-al*al)),lim=RAIL-.12-ext; this.scrape=Math.max(0,this.scrape-dt*5);
    if(Math.abs(this.t.lat)>lim){const s=Math.sign(this.t.lat),over=Math.abs(this.t.lat)-lim;this.x-=nx*s*over;this.z-=nz*s*over;this.t.lat-=s*over;const vn=(this.vx*nx+this.vz*nz)*s;if(vn>0){this.vx-=nx*s*vn*1.12;this.vz-=nz*s*vn*1.12;if(vn>1.2)this.rail&&this.rail(this,s,vn,nx*s,nz*s);const f=1-Math.min(.3,vn*.010)-dt*.25;this.vx*=f;this.vz*=f;this.hit=Math.max(this.hit,Math.min(1,vn/14));this.scrape=1;this.side=s;
        const cr=Math.sin(Math.atan2(-tx,-tz)-this.yaw);this.yaw+=(al>0?1:-1)*cr*Math.min(1,.12+vn*.02);this.spin*=.3}}
    fx=-Math.sin(this.yaw);fz=-Math.cos(this.yaw);this.vF=this.vx*fx+this.vz*fz;this.vL=-this.vx*fz+this.vz*fx;
    // body movement
    const ac=(this.vF-v0)/Math.max(dt,.001); this.brake=c.brake&&this.vF>1||c.hand?1:0; const lat=(this.yr||0)*this.vF;
    const sg=(k,v,t)=>{this[v]+=((t-this[k])*110-this[v]*11)*dt;this[k]+=this[v]*dt};sg('pitch','pv',Math.max(-.035,Math.min(.03,ac*.0022)));sg('roll','rv',Math.max(-.055,Math.min(.055,-lat*.0032)));sg('heave','hv',0);
    // gearbox, for the sound and the dial
    const G=[0,.16,.28,.42,.58,.77,1.02]; const r=Math.abs(this.vF)/this.max; this.shift=Math.max(0,this.shift-dt); let gg=this.gear; if(r>G[gg]*.985&&gg<6){this.gear++;this.shift=.16}else if(gg>1&&r<G[gg-1]*.80)this.gear--; const tg=Math.min(1,.16+.84*r/G[this.gear]); this.rpm+=(Math.max(tg,c.throttle&&r<.03?.5:.15)-this.rpm)*Math.min(1,dt*9);
    this.wr+=this.vF*dt; }
  pose(t){const r=this.v.root;this.v.ao.visible=!this.rb;if(this.rb){const b=this.rb;r.quaternion.copy(b.q);r.position.copy(nv.set(0,-.5,0).applyQuaternion(b.q)).add(b.p);this.v.body.rotation.set(0,0,0);this.v.body.position.y=0;for(const w of this.v.wheels)w.sp.rotation.x=(this.wr/w.r)*(w.s>0?1:-1);this.v.mats.tail.emissiveIntensity=NIGHT?4:2.2;return}
    const y=baseY(this.x,this.z);baseN(this.x,this.z,nv);q1.setFromUnitVectors(UP,nv);q2.setFromAxisAngle(UP,this.yaw);r.quaternion.copy(q1).multiply(q2);r.position.set(this.x,y+.0,this.z);
    const b=Math.min(1,Math.abs(this.vF)/50);this.v.body.rotation.set(this.pitch+Math.sin(t*31)*.0009*b,0,this.roll+Math.sin(t*23)*.0009*b);this.v.body.position.y=-.015+Math.max(-.09,Math.min(.12,this.heave))+Math.sin(t*27)*.0035*b;
    for(const[k,w]of this.v.wheels.entries()){w.h.rotation.y=(k<2?-this.steer*1.5:0)+(w.bent||0)*.10;w.h.rotation.z=(w.bent||0)*.16*w.s;w.sp.rotation.x=(this.wr/w.r)*(w.s>0?1:-1)}
    this.v.mats.tail.emissiveIntensity=this.brake?16:NIGHT?4:2.2 }
}
// bumping: each car is three circles in a row
export function bump(a,b,cb){ const dx=b.x-a.x,dz=b.z-a.z;if(dx*dx+dz*dz>30)return;let best=0,bx,bz,ox,oz;
  const fa=[-Math.sin(a.yaw),-Math.cos(a.yaw)],fb=[-Math.sin(b.yaw),-Math.cos(b.yaw)];
  for(const i of[-1.35,0,1.35])for(const j of[-1.35,0,1.35]){const px=a.x+fa[0]*i,pz=a.z+fa[1]*i,qx=b.x+fb[0]*j,qz=b.z+fb[1]*j;const x=qx-px,z=qz-pz,d=Math.hypot(x,z)||.01,o=1.98-d;if(o>best){best=o;bx=x/d;bz=z/d;ox=(px+qx)/2;oz=(pz+qz)/2}}
  if(best<=0)return; const pm=c=>1/(c.rb?c.mass*.42:c.parked?c.mass*.62:c.mass),ma=pm(a),mb=pm(b),s=best/(ma+mb)*.55;const mv=(c,x,z)=>{if(c.rb){c.rb.p.x+=x;c.rb.p.z+=z;c.rb.sleep=false}else{c.x+=x;c.z+=z}};mv(a,-bx*s*ma,-bz*s*ma);mv(b,bx*s*mb,bz*s*mb);
  const vn=(b.vx-a.vx)*bx+(b.vz-a.vz)*bz;if(vn<0){const J=-vn*1.10/(ma+mb);const tx=-bz,tz=bx,vt=(b.vx-a.vx)*tx+(b.vz-a.vz)*tz,Jt=Math.max(-J*.3,Math.min(J*.3,-vt*.3/(ma+mb)));const jx=bx*J+tx*Jt,jz=bz*J+tz*Jt;
    const go=(c,k,m)=>{if(c.rb){const r=c.rb;r.push(new T.Vector3(ox-c.x,-.12,oz-c.z),new T.Vector3(jx*k*m/r.im,Math.abs(J)*m/r.im*.10,jz*k*m/r.im));c.vx=r.v.x;c.vz=r.v.z;return}
      c.vx+=jx*k*m;c.vz+=jz*k*m;const r=(oz-c.z)*jx-(ox-c.x)*jz;c.spin=Math.max(-4,Math.min(4,c.spin+k*r*m*(vn>12?.26:.12)))};go(a,-1,ma);go(b,1,mb);cb&&cb(a,b,ox,oz,bx,bz,-vn,J*ma,J*mb)} }

const o1={};
export function drive(c,lat,speed,out){ // follows the road at an offset
  const L=8+Math.max(c.vF,0)*.42;at(c.t.i+c.t.f+L/DS,lat,o1);let a=Math.atan2(-(o1.x-c.x),-(o1.z-c.z))-c.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));out.steer=Math.max(-1,Math.min(1,-a*5));
  let k=0;for(let j=5;j<c.vF*1.5/DS+8;j+=5)k=Math.max(k,Math.abs(tr.k[W(c.t.i+j)]));const vm=Math.min(speed,Math.sqrt(c.grip*1.12/Math.max(k,1e-4)));out.throttle=c.vF<vm?1:0;out.brake=c.vF>vm+3?Math.min(1,(c.vF-vm)/8):0;out.hand=false;out.nitro=false;return out}
export function gap(a,b){let d=(b.t.i+b.t.f)-(a.t.i+a.t.f);d=((d%N)+N)%N;if(d>N/2)d-=N;return d*DS}   // metres from a to b along the road
// one car of the pack. role 0 = beside you, leaning in; 1 = in front, braking; 2 = on your rear bumper
export function police(c,p,dt,out,role=0,others=[],calm=0,cfg=null){ const g=gap(c,p),t=(c.tm=(c.tm||0)+dt),L=p.t.lat; // g > 0: c is behind the player
  const sp=cfg?.speedMul??1,ac=cfg?.accMul??1,ag=cfg?.aggr??1,st=cfg?.steerMul??1,ng=cfg?.nitroGap??40;
  const hard=(calm?.35:1)*ag,sd=c.sd=Math.abs(g)<9||!c.sd?(c.t.lat>=L?1:-1)*(Math.abs(L)>4.6&&Math.abs(c.t.lat)<9?1:1):c.sd;let side=sd;if(L*side>4.4)side=c.sd=-side; // no room between you and the rail: other side
  let lat,want; const hit=Math.sin(t*(role==2?1.5:1.15)+c.id*2.1);
  if(role==1){ if(g>-7){lat=L+side*2.75;want=p.vF+Math.min(20*sp,9+g*.35)}else{lat=L*.9+Math.sin(t*.8)*.8;const tg=-13;want=p.vF+Math.max(-9,Math.min(12,(g-tg)*.9));if(hit>.55&&g>-20)want-=7*hard} }
  else if(role==2){ if(g>14){lat=L*.6+Math.sin(t*.7);want=p.vF+Math.min(26*sp,8+g*.35)}else if(g<2){lat=L+side*2.9;want=p.vF-6}else{lat=L+side*.75;want=p.vF+(hit>.2?7*hard:Math.max(-3,(g-6.5)*1.5))} }
  else{ if(g>12){lat=L*.5+side*2.4;want=p.vF+Math.min(26*sp,8+g*.35)}else{const press=hit>-.1;lat=L+side*(press?1.15:2.7);want=p.vF+Math.max(-12,Math.min(12,(g+.9)*2.1))} }
  for(const o of others){if(o===c||o.rb||o.on===0)continue;const q=gap(c,o),d=c.t.lat-o.t.lat;if(Math.abs(q)<5.6&&Math.abs(d)<2.4)lat+=(d>=0?1:-1)*(2.5-Math.abs(d))*1.1;else if(q>0&&q<11&&Math.abs(d)<1.9)want=Math.min(want,o.vF+(q-6)*.8)}
  lat=Math.max(-6.5,Math.min(6.5,lat));c.lt=c.lt??c.t.lat;if(!c.hold){const m=(Math.abs(g)<14?7.5:5)*st*dt;c.lt+=Math.max(-m,Math.min(m,lat-c.lt))}
  drive(c,c.lt,Math.max(9,want),out);if(g<12&&g>-30&&c.vF<want){out.throttle=1;out.brake=0} c.max=(g>25?104:g>6?96:92)*sp;c.acc=(g>6?21:16)*ac; out.nitro=g>ng; return out}