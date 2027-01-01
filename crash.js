// Crashes: solid pieces that tumble, hot sparks, broken glass, road props that fly.
import * as T from 'three';
import {baseY,baseN,nearest,at,tr,N,DS,W,RAIL,NIGHT} from './world.js';
const V=T.Vector3,R=Math.random,cl=(x,a,b)=>Math.min(b,Math.max(a,x)),a1=new V(),a2=new V(),a3=new V(),a4=new V(),nn=new V(),qi=new T.Quaternion(),M=new T.Matrix4(),one=new V(1,1,1);
const box=(x,y,z)=>{const o=[];for(const i of[-1,1])for(const j of[-1,1])for(const k of[-1,1])o.push(new V(i*x,j*y,k*z));return o};
export const CAR_PTS=[...[-.85,.85].flatMap(x=>[-1.35,1.35].map(z=>new V(x,-.5,z))),...[-.95,.95].flatMap(x=>[-2.15,2.15].flatMap(z=>[new V(x*.92,-.32,z),new V(x*.9,.12,z*.96)])),...[-.56,.56].flatMap(x=>[-.35,.85].map(z=>new V(x,.68,z)))];
// one solid piece: gravity, spin, and a push at every point that touches the road or a rail
export class Body{
  constructor(x,y,z,m,pts,o={}){this.p=new V();this.v=new V();this.w=new V();this.q=new T.Quaternion();this.im=1/m;this.ii=new V(3/(m*(y*y+z*z)),3/(m*(x*x+z*z)),3/(m*(x*x+y*y)));this.pts=pts||box(x,y,z);this.e=o.e??.28;this.mu=o.mu??.6;this.t={i:0,f:0,lat:0};this.still=0;this.sleep=false}
  inv(v){return v.applyQuaternion(qi.copy(this.q).conjugate()).multiply(this.ii).applyQuaternion(this.q)}
  push(r,J){this.v.addScaledVector(J,this.im);this.w.add(this.inv(a4.crossVectors(r,J)));this.sleep=false;this.still=0}
  touch(r,n,e,mu,deep){ // one touching point: r from the middle, n away from the surface
    const u=a1.crossVectors(this.w,r).add(this.v),vn=u.dot(n);if(vn>=0)return 0;const k=this.im+a2.copy(this.inv(a2.crossVectors(r,n))).cross(r).dot(n);const j=-(1+(vn<-1.2?e:0))*vn/k;
    const tg=a3.copy(u).addScaledVector(n,-vn),ts=tg.length();const J=new V().copy(n).multiplyScalar(j);if(ts>1e-3){tg.divideScalar(ts);const kt=this.im+a2.copy(this.inv(a2.crossVectors(r,tg))).cross(r).dot(tg);J.addScaledVector(tg,-Math.min(mu*j,ts/kt))}
    this.push(r,J);this.sl=ts;return -vn}
  step(dt,hit){ if(this.sleep)return; this.v.y-=9.81*dt;this.p.addScaledVector(this.v,dt);const l=this.w.length();if(l>30)this.w.multiplyScalar(30/l);if(l>1e-4)this.q.premultiply(qi.setFromAxisAngle(a1.copy(this.w).divideScalar(l),l*dt)).normalize();this.w.multiplyScalar(1-.12*dt);
    const p=this.p,gy=baseY(p.x,p.z);nearest(p.x,p.z,this.t.i,this.t);const i=this.t.i,nx=-tr.tz[i],nz=tr.tx[i],near=p.y-gy<3.2,wall=RAIL-Math.abs(this.t.lat)<2.8;let up=0;if(near){baseN(p.x,p.z,nn);const n=nn.clone();
      for(const q of this.pts){const r=a2.copy(q).applyQuaternion(this.q).clone();const g=gy-(r.x*n.x+r.z*n.z)/n.y;const d=g-(p.y+r.y);
        if(d>0){up=Math.max(up,d);const h=this.touch(r,n,this.e,this.mu,d);if(h>1.5&&hit)hit(p.x+r.x,g,p.z+r.z,h,this.sl)}
        if(wall){const lat=this.t.lat+r.x*nx+r.z*nz,s=Math.sign(lat),o=Math.abs(lat)-RAIL;if(o>0&&o<1.6&&p.y+r.y-g<.95){const m=new V(-nx*s,0,-nz*s);const h=this.touch(r,m,.2,.35,o);p.addScaledVector(m,Math.min(o,.05));if(h>2&&hit)hit(p.x+r.x,p.y+r.y,p.z+r.z,h,this.sl,s,h)}}}
      p.y+=up*.35}
    if(this.v.lengthSq()<.12&&this.w.lengthSq()<.2){if((this.still+=dt)>.6){this.sleep=true;this.v.set(0,0,0);this.w.set(0,0,0)}}else this.still=0 }
}
// ---- sparks: each one is a thin hot streak that cools, falls and bounces ----
export class Sparks{
  constructor(scene,U){const n=this.n=1300;this.a=new Float32Array(n*4);this.b=new Float32Array(n*4);this.d=[...Array(n)].map(()=>({l:0}));this.k=0;this.live=0;const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);this.ga=new T.InstancedBufferAttribute(this.a,4).setUsage(T.DynamicDrawUsage);this.gb=new T.InstancedBufferAttribute(this.b,4).setUsage(T.DynamicDrawUsage);g.setAttribute('aA',this.ga);g.setAttribute('aB',this.gb);g.instanceCount=0;this.g=g;
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{uH:U.uH,sh:{value:.02}},
      vertexShader:`attribute vec4 aA,aB;uniform float uH,sh;varying vec3 vC;varying vec2 u;void main(){vec3 h=aA.xyz,t=h-aB.xyz*sh;vec4 a=viewMatrix*vec4(h,1.),b=viewMatrix*vec4(t,1.);vec3 d=b.xyz-a.xyz;float z=max(-a.z,.2);float px=z/(uH*projectionMatrix[1][1]*.5);float w0=.0035,w=max(w0,px*.85);vec2 s=normalize(vec2(-d.y,d.x)+1e-6);vec3 p=a.xyz+d*position.y;p.xy+=s*w*position.x*(1.-.6*position.y);u=position.xy;
        float k=aA.w;vec3 c=mix(vec3(.55,.035,.002)*3.,vec3(1.,.30,.045)*22.,smoothstep(.05,.45,k));c=mix(c,vec3(1.,.66,.30)*58.,smoothstep(.45,.95,k));vC=c*min(1.,w0*1.6/w+.25)*aB.w*smoothstep(0.,.10,k);gl_Position=projectionMatrix*vec4(p,1.);}`,
      fragmentShader:'varying vec3 vC;varying vec2 u;void main(){float e=1.-u.x*u.x;gl_FragColor=vec4(vC*e*e*(1.-u.y)*(1.-u.y*.5),0.);}'});
    this.o=new T.Mesh(g,m);this.o.frustumCulled=false;this.o.renderOrder=23;this.o.layers.enable(1);scene.add(this.o);
    this.lt=new T.PointLight(0xff8a3a,0,14,1.8);scene.add(this.lt);this.f=0}
  one(x,y,z,vx,vy,vz,l,kid){const q=this.d[this.k=(this.k+1)%this.n];q.x=x;q.y=y;q.z=z;q.vx=vx;q.vy=vy;q.vz=vz;q.l=q.L=l;q.b=.35+R()*R()*1.4;q.kid=kid}
  burst(x,y,z,vx,vy,vz,n,k=1){ // vx.. = where the metal is going
    for(let i=0;i<n;i++){const s=(1.2+(-Math.log(1-R()*.985))*3.4)*k,a=R()*6.283,c=R()*1.5-.35,q=Math.sqrt(Math.max(0,1-Math.min(1,c*c)));const f=.25+R()*.75;this.one(x+(R()-.5)*.25,y+(R()-.5)*.18,z+(R()-.5)*.25,vx*f+Math.cos(a)*q*s,vy*f+c*s+.6,vz*f+Math.sin(a)*q*s,.18+R()*R()*1.1)}
    this.lt.position.set(x,y+.35,z);this.f=Math.max(this.f,Math.min(1,.25+n/90))}
  step(dt){let c=0;for(const q of this.d){if(q.l<=0)continue;q.l-=dt;c++;q.vy-=9.81*dt;const sp=Math.hypot(q.vx,q.vy,q.vz),f=Math.exp(-(.5+.035*sp)*dt);q.vx*=f;q.vy*=f;q.vz*=f;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;const g=baseY(q.x,q.z)+.01;
      if(q.y<g&&q.vy<0){q.y=g;const v=-q.vy;q.vy=v*(.25+R()*.3);const s=v*.35;q.vx=q.vx*.72+(R()-.5)*s;q.vz=q.vz*.72+(R()-.5)*s;q.l*=.8;if(!q.kid&&v>1.6&&R()<.3)for(let i=0;i<3;i++)this.one(q.x,g+.01,q.z,q.vx+(R()-.5)*2.4,.5+R()*1.8,q.vz+(R()-.5)*2.4,.1+R()*.22,1)}}
    this.live=c;this.f*=Math.exp(-dt*14)}
  flush(){let i=0;if(this.live||this.was){for(const q of this.d)if(q.l>0){this.a[i*4]=q.x;this.a[i*4+1]=q.y;this.a[i*4+2]=q.z;this.a[i*4+3]=Math.min(1,q.l/q.L*.75+q.l*.5);this.b[i*4]=q.vx;this.b[i*4+1]=q.vy;this.b[i*4+2]=q.vz;this.b[i*4+3]=q.b;i++}this.ga.needsUpdate=this.gb.needsUpdate=true}this.was=this.live;this.g.instanceCount=i;this.o.visible=i>0;this.lt.intensity=this.f*(55+R()*35)}
}
// ---- small broken bits: glass, plastic, paint ----
export class Bits{
  constructor(scene){const n=this.n=420;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-.7,0,1,-.4,0,.1,.9,.25,-1,-.7,0,.1,.9,.25,-.6,.3,-.2],3));g.computeVertexNormals();
    const mk=o=>{const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,...o}),n);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;m.layers.enable(1);m.count=0;scene.add(m);return m};
    this.m=[mk({color:0xbfd6da,metalness:.2,roughness:.05,envMapIntensity:3.2,emissive:0x2a3a40,emissiveIntensity:NIGHT?.35:.1}),mk({color:0x0b0c0e,roughness:.6}),mk({color:0x1d3f9c,metalness:.5,roughness:.3})];this.d=[...Array(n)].map(()=>({l:0,w:new V(),q:new T.Quaternion()}));this.k=0}
  add(k,x,y,z,vx,vy,vz,s){const q=this.d[this.k=(this.k+1)%this.n];Object.assign(q,{k,x,y,z,vx,vy,vz,s,l:7+R()*5,on:0});q.w.set(R()-.5,R()-.5,R()-.5).multiplyScalar(36)}
  burst(k,x,y,z,vx,vy,vz,n,s,sp=3){for(let i=0;i<n;i++){const f=.45+R()*.6;this.add(k,x+(R()-.5)*.5,y+(R()-.5)*.3,z+(R()-.5)*.5,vx*f+(R()-.5)*sp*2,vy+R()*sp,vz*f+(R()-.5)*sp*2,s*(.35+R()*1.1))}}
  step(dt){for(const q of this.d){if(q.l<=0)continue;q.l-=dt;if(q.on)continue;q.vy-=9.81*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;const l=q.w.length();if(l>.1)q.q.premultiply(qi.setFromAxisAngle(a1.copy(q.w).divideScalar(l),l*dt));const g=baseY(q.x,q.z)+q.s*.35;if(q.y<g){q.y=g;if(q.vy<-.8){q.vy*=-.32;q.vx*=.7;q.vz*=.7;q.w.multiplyScalar(.6)}else{q.vy=0;const f=Math.exp(-dt*5);q.vx*=f;q.vz*=f;q.w.multiplyScalar(f);if(Math.abs(q.vx)+Math.abs(q.vz)<.15)q.on=1}}}}
  flush(){const c=[0,0,0];for(const q of this.d)if(q.l>0){const s=q.s*Math.min(1,q.l);this.m[q.k].setMatrixAt(c[q.k]++,M.compose(a1.set(q.x,q.y,q.z),q.q,a2.set(s,s,s)))}this.m.forEach((m,k)=>{m.count=c[k];m.visible=c[k]>0;if(c[k])m.instanceMatrix.needsUpdate=true})}
}
// ---- things on the road that can be knocked over: cones, drums, barrier boards ----
export class Props{
  constructor(scene,tex){const col=(g,f)=>{const p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)c.set(f(p.getX(i),p.getY(i),p.getZ(i)),i*3);g.setAttribute('color',new T.BufferAttribute(c,3));return g};const O=[.85,.12,.015],Wt=[.78,.78,.76],B=[.03,.03,.032];
    const lathe=(a,s=18)=>new T.LatheGeometry(a.map(p=>new T.Vector2(...p)),s);
    const cone=col(lathe([[.0,.36],[.035,.36],[.055,.22],[.056,.22],[.095,.0],[.096,.0],[.13,-.14],[.165,-.30],[.24,-.31],[.24,-.355],[0,-.355]]),(x,y)=>y<-.295?B:y>.0&&y<.22?Wt:O);
    const drum=col(lathe([[0,.5],[.22,.5],[.25,.46],[.25,.32],[.262,.30],[.262,.12],[.272,.10],[.272,-.08],[.283,-.10],[.283,-.28],[.292,-.30],[.292,-.42],[.36,-.44],[.36,-.5],[0,-.5]],22),(x,y)=>y<-.41?B:(y>.11&&y<.31)||(y<-.09&&y>-.29)?Wt:O);
    const cv=document.createElement('canvas');cv.width=512;cv.height=64;const c=cv.getContext('2d');c.fillStyle='#e9e7e0';c.fillRect(0,0,512,64);c.fillStyle='#d5230f';for(let i=-1;i<9;i++){c.beginPath();c.moveTo(i*64,64);c.lineTo(i*64+34,64);c.lineTo(i*64+74,0);c.lineTo(i*64+40,0);c.fill()}const st=new T.CanvasTexture(cv);st.colorSpace=T.SRGBColorSpace;st.anisotropy=8;
    const S=(g,o,n,x,y,z,m)=>{const im=new T.InstancedMesh(g,new T.MeshStandardMaterial(o),n);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;im.layers.enable(1);im.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(im);return{im,n,d:[...Array(n)].map(()=>{const b=new Body(x,y,z,m);b.sleep=true;b.p.y=-50;b.off=true;return b}),x,y,z}};
    const gl=NIGHT?.35:0;this.k={cone:S(cone,{vertexColors:true,roughness:.5},60,.2,.35,.2,4),drum:S(drum,{vertexColors:true,roughness:.45},44,.27,.5,.27,9),board:S(new T.BoxGeometry(2.3,.24,.03),{map:st,roughness:.35,emissive:0xffffff,emissiveMap:st,emissiveIntensity:gl*.25},48,1.15,.12,.03,7),leg:S(new T.BoxGeometry(.07,1.15,.07),{color:0xb9b7b0,roughness:.6},48,.05,.57,.05,4),lamp:S(new T.CylinderGeometry(.09,.09,.13,12),{color:0x7a3a05,roughness:.3,emissive:0xff8a12,emissiveIntensity:NIGHT?14:4},24,.09,.07,.09,1)};
    for(const n in this.k)this.k[n].j=0;this.dirty=true}
  put(kind,i,lat,up,yaw=0){const K=this.k[kind],b=K.d[K.j=(K.j+1)%K.n],o=at(i,lat,{});b.p.set(o.x,baseY(o.x,o.z)+up,o.z);b.v.set(0,0,0);b.w.set(0,0,0);b.q.setFromAxisAngle(a1.set(0,1,0),Math.atan2(-o.tx,-o.tz)+yaw);b.sleep=true;b.off=false;b.new=true;nearest(o.x,o.z,W(Math.round(i)),b.t);this.dirty=true;return b}
  barrier(i,lat,yaw=0){const c=Math.cos(yaw),s=Math.sin(yaw);for(const e of[-.95,.95])this.put('leg',i+e*s/DS,lat+e*c,.575,yaw);for(const h of[.45,.72,.99])this.put('board',i,lat,h,yaw);for(const e of[-.85,.85])this.put('lamp',i+e*s/DS,lat+e*c,1.2,yaw)}
  step(dt,cars,cb){for(const n in this.k){const K=this.k[n];for(const b of K.d){if(b.off)continue;
      for(const c of cars){const x=b.p.x-c.x,z=b.p.z-c.z;if(x*x+z*z>14)continue;const sp=Math.hypot(c.vx,c.vz);if(sp<1.5)continue;const y0=baseY(c.x,c.z);if(b.p.y-y0>1.5&&n!='lamp')continue;const s=Math.sin(c.yaw),k=Math.cos(c.yaw),al=-x*s-z*k,lt=x*k-z*s;const ex=n=='board'?K.x*.8:K.x;
        if(Math.abs(lt)<.98+ex&&Math.abs(al)<2.25+K.z){const rel=(c.vx-b.v.x)*x+(c.vz-b.v.z)*z;if(rel<0)continue;const first=b.new;b.new=false;const u=Math.max(0,(c.vx-b.v.x)*(c.vx/sp)+(c.vz-b.v.z)*(c.vz/sp));if(u<1)continue;const J=a3.set(c.vx/sp*u*1.12+(R()-.5)*u*.22,u*(.10+R()*.22)+R()*1.2,c.vz/sp*u*1.12+(R()-.5)*u*.22).divideScalar(b.im).clone();
          b.push(a1.set((R()-.5)*K.x*1.6,-K.y*(.1+R()*.5),(R()-.5)*K.z).applyQuaternion(b.q).clone(),J);const l=b.w.length();if(l>22)b.w.multiplyScalar(22/l);if(first&&cb)cb(n,b,sp,c)}}
      if(!b.sleep){b.step(dt);this.dirty=true}}}}
  flush(t){for(const n in this.k){const K=this.k[n];if(n=='lamp')K.im.material.emissiveIntensity=(t*1.7%1<.5?1:.06)*(NIGHT?20:6);if(!this.dirty)continue;K.d.forEach((b,i)=>K.im.setMatrixAt(i,M.compose(b.p,b.q,one)));K.im.instanceMatrix.needsUpdate=true}this.dirty=false}
}
