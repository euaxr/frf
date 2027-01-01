// The game screen: speed, nitro, map, police, money, crash calls. Light only: no discs, boxes or frames.
import {tr,N,DS,at} from './world.js';
const $=i=>document.getElementById(i),cl=(x,a,b)=>Math.min(b,Math.max(a,x)),F='BC',TAU=Math.PI*2;
const cv=(id,w,h)=>{const c=$(id),d=Math.min(2,devicePixelRatio||1),g=c.getContext('2d');c.width=w*d;c.height=h*d;c.style.width=w+'px';c.style.height=h+'px';g.scale(d,d);return g};
export class Hud{
  constructor(){this.d=cv('dial',340,170);this.m=cv('map',330,300);this.p=cv('pol',330,96);this.cash=0;this.spd=0;this.ng=0;this.nf=1;this.lx=this.ly=0;this.pops=[];
    this.road=[];for(let i=0;i<N;i+=3)this.road.push([tr.x[i],tr.z[i]]);
    // the map fades out on all sides, so it has no frame
    const c=document.createElement('canvas');c.width=330;c.height=300;const g=c.getContext('2d');g.translate(165,170);g.scale(1,.9);const f=g.createRadialGradient(0,0,40,0,0,160);f.addColorStop(0,'#000');f.addColorStop(.55,'rgba(0,0,0,.8)');f.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=f;g.fillRect(-200,-200,400,400);this.mask=c }
  up(s,dt){ // s: speed km/h, rpm, gear, nitro, hunt, dist, ahead, bust, esc, heat, cash, dmg, x,z,yaw, cops, gx, gy, shake, t
    this.spd+=(s.speed-this.spd)*Math.min(1,dt*14);this.ng+=(s.rpm-this.ng)*Math.min(1,dt*18);
    // the whole screen leans with the car
    this.lx+=(cl(-s.gx*10,-16,16)-this.lx)*Math.min(1,dt*6);this.ly+=(cl(s.gy*9,-10,12)-this.ly)*Math.min(1,dt*7);const k=s.shake*13,jx=(Math.random()-.5)*k,jy=(Math.random()-.5)*k;$('hud').style.transform=`translate3d(${(this.lx+jx).toFixed(1)}px,${(this.ly+jy).toFixed(1)}px,0)`;
    if(this.iw!=innerWidth){this.iw=innerWidth;$('hud').style.zoom=cl(Math.min(innerWidth/1700,innerHeight/930),.62,1.3)}this.n=(this.n||0)+1;this.dial(s);if(this.n%2)this.map(s);else if(this.n%4==2)this.pol(s);
    const c=this.cash,t=s.cash;if(c!=t){this.cash=Math.abs(t-c)<3?t:c+(t-c)*Math.min(1,dt*7);$('cash').textContent=Math.round(this.cash).toLocaleString('en-US')}
    $('takes').textContent=s.takes?`${s.takes} wrecked`:'';
    const v=$('edge');v.style.opacity=s.hunt&&s.dist<60?(1-s.dist/60)*.26+(s.bust>0?.4:0):0;v.className=s.t*2.6%1<.5?'r':'b';
    $('hurt').style.opacity=cl((s.dmg-.55)*1.6,0,.8);
    for(const q of s.pop){this.call(q)}s.pop.length=0}
  dial(s){const g=this.d,W=340,X=322;g.clearRect(0,0,W,170);const hot=this.ng>.88,n=String(Math.round(this.spd));this.nf+=(s.nitro-this.nf)*.18;const nf=this.nf;
    // speed: light letters that melt into the road at the bottom
    g.textBaseline='alphabetic';g.textAlign='right';g.font=`600 82px ${F}`;const w=g.measureText(n).width;g.save();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=12;const l=g.createLinearGradient(0,46,0,112);l.addColorStop(0,'rgba(255,255,255,.96)');l.addColorStop(.5,'rgba(240,246,255,.86)');l.addColorStop(1,'rgba(200,220,255,.30)');g.fillStyle=l;g.fillText(n,X-4,106);g.restore();
    g.font=`600 14px ${F}`;g.fillStyle='rgba(255,255,255,.62)';const x0=X-15-w;g.fillText('km/h',x0,105);g.font=`600 26px ${F}`;g.fillStyle=hot?'#ff5a40':'rgba(255,255,255,.88)';g.fillText(s.gear,x0-1,88);
    // revs: a hairline over the speed that fills from the left and burns red at the end
    const a=110,b=X-2,r=cl(this.ng,.01,1),m=a+(b-a)*r;let q=g.createLinearGradient(a,0,b,0);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.5,'rgba(255,255,255,.22)');q.addColorStop(.86,'rgba(255,255,255,.3)');q.addColorStop(.88,'rgba(255,70,45,.8)');q.addColorStop(1,'rgba(255,70,45,.9)');g.fillStyle=q;g.fillRect(a,34,b-a,1.2);
    q=g.createLinearGradient(a,0,m,0);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(1,hot?'#ff5a3c':'#fff');g.save();g.fillStyle=q;g.shadowColor=hot?'#ff3a20':'rgba(190,220,255,.9)';g.shadowBlur=12;g.beginPath();g.moveTo(a,35.2);g.lineTo(m,31);g.lineTo(m-1,35.2);g.fill();g.restore();
    // nitro: a blade of cold light, thin at one end, that drains and flickers while it burns
    const na=70,nb=X-2,Y=136,ht=x=>1.4+10*Math.pow((x-na)/(nb-na),1.5),sh=.22;q=g.createLinearGradient(na,0,nb,0);q.addColorStop(0,'rgba(140,200,255,0)');q.addColorStop(1,'rgba(170,215,255,.30)');g.fillStyle=q;const blade=(e,k=0)=>{g.beginPath();g.moveTo(na,Y);for(let i=0;i<=24;i++){const x=na+(e-na)*i/24;g.lineTo(x+ht(x)*sh,Y-ht(x)-(k?Math.sin(x*.09-s.t*34)*k*ht(x)*.16:0))}g.lineTo(e,Y);g.closePath()};
    blade(nb);g.fill();const ne=na+(nb-na)*Math.pow(cl(nf,0,1),.8);if(nf>.01){g.save();q=g.createLinearGradient(na,0,ne,0);const B=s.boost;q.addColorStop(0,'rgba(30,110,255,0)');q.addColorStop(.45,B?'rgba(70,170,255,.75)':'rgba(40,130,255,.5)');q.addColorStop(.92,B?'#d8f6ff':'#69d0ff');q.addColorStop(1,'#fff');g.fillStyle=q;g.shadowColor=B?'#59d2ff':'#2f9dff';g.shadowBlur=B?20:9;blade(ne,B?1.6:0);g.fill();if(B){g.globalCompositeOperation='lighter';for(let i=0;i<9;i++){const u=(s.t*1.9+i*.37)%1,x=ne-u*150,y=Y-ht(Math.max(na,x))*(.2+.8*((i*.618)%1));g.fillStyle=`rgba(190,240,255,${(1-u)*.9})`;g.fillRect(x-22*(1-u),y,22*(1-u)+4,1.1)}}g.restore()} }
  map(s){const g=this.m,cx=165,cy=190;g.clearRect(0,0,330,300);const z=.52-cl(s.speed/900,0,.2),c=Math.cos(s.yaw),n=Math.sin(s.yaw),P=(x,y)=>{const a=(x-s.x)*z,b=(y-s.z)*z;return[cx+a*c-b*n,cy+a*n+b*c]};
    g.lineJoin=g.lineCap='round';const L=this.road.length,i0=Math.round(s.i/3);g.beginPath();for(let k=-70;k<=130;k++){const q=this.road[(i0+k+L)%L],[x,y]=P(q[0],q[1]);k==-70?g.moveTo(x,y):g.lineTo(x,y)}
    g.strokeStyle='rgba(0,0,0,.30)';g.lineWidth=24;g.stroke();g.strokeStyle='rgba(205,225,255,.20)';g.lineWidth=17;g.stroke();g.save();g.shadowColor='rgba(150,200,255,.9)';g.shadowBlur=10;g.strokeStyle='rgba(235,244,255,.92)';g.lineWidth=3.4;g.stroke();g.restore();
    for(const q of s.cops){let[x,y]=P(q.x,q.z);const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy),R=118,o=d>R;if(o&&!q.chase)continue;if(o){x=cx+dx/d*R;y=cy+dy/d*R}const f=(s.t*2.6+(q.chase?0:.4))%1<.5,k=q.dead?'150,160,172':f?'255,44,34':'60,120,255',r=q.dead?8:q.chase?26:19,e=g.createRadialGradient(x,y,0,x,y,r);e.addColorStop(0,'#fff');e.addColorStop(.16,`rgba(${k},1)`);e.addColorStop(.4,`rgba(${k},.38)`);e.addColorStop(1,`rgba(${k},0)`);g.fillStyle=e;g.fillRect(x-r,y-r,r*2,r*2)}
    g.save();g.translate(cx,cy);g.shadowColor='#fff';g.shadowBlur=9;g.fillStyle='#fff';g.beginPath();g.moveTo(0,-18);g.lineTo(11,11);g.lineTo(0,5);g.lineTo(-11,11);g.closePath();g.fill();g.restore();
    g.globalCompositeOperation='destination-in';g.drawImage(this.mask,0,0,330,300);g.globalCompositeOperation='source-over'}
  pol(s){const g=this.p;g.clearRect(0,0,330,96);const f=s.t*2.6%1<.5;
    for(let i=0;i<5;i++){const x=18+i*37,y=26,on=i<s.heat;g.save();g.translate(x,y);g.beginPath();for(let k=0;k<10;k++){const r=k%2?6.6:15.5,a=-Math.PI/2+k*Math.PI/5;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();if(on){const c=s.hunt?(i%2==(f?0:1)?'#ff3a2c':'#4a83ff'):'#d9dee5';g.fillStyle=c;if(s.hunt){g.shadowColor=c;g.shadowBlur=12}g.fill()}else{g.strokeStyle='rgba(255,255,255,.34)';g.lineWidth=1.6;g.stroke()}g.restore()}
    // chase line: left = caught, right = away
    const w=250,x0=4,y=60,v=s.bust>0?-s.bust:s.esc,m=x0+w/2;let q=g.createLinearGradient(x0,0,x0+w,0);q.addColorStop(0,'rgba(255,255,255,0)');q.addColorStop(.5,'rgba(255,255,255,.6)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(x0,y,w,1.6);if(v){const c=v<0?'#ff3a26':'#4ccaff',e=m+v*w/2;q=g.createLinearGradient(m,0,e,0);q.addColorStop(0,v<0?'rgba(255,58,38,.1)':'rgba(76,202,255,.1)');q.addColorStop(1,c);g.save();g.fillStyle=q;g.shadowColor=c;g.shadowBlur=14;g.beginPath();g.moveTo(m,y);g.lineTo(e,y-4);g.lineTo(e,y+5);g.lineTo(m,y+1.6);g.fill();g.restore()}g.fillStyle='#fff';g.fillRect(m-1,y-4,2,10);
    g.font=`800 21px ${F}`;g.textAlign='left';g.textBaseline='alphabetic';g.shadowColor='#000';g.shadowBlur=5;g.fillStyle=v<0?'#ff6a58':v>0?'#7fd8ff':'#fff';g.fillText(!s.hunt?'CLEAR':v<0?'GET OUT OF THERE':v>0?'LOSING THEM':s.ahead?`UNIT AHEAD  ${s.dist} M`:`UNIT BEHIND  ${s.dist} M`,4,90);g.shadowBlur=0}
  call(q){const o=$('calls'),e=document.createElement('div');e.className='call '+(q.k||'');const b=document.createElement('b');b.textContent=q.a;e.append(b);if(q.b){const i=document.createElement('i');i.textContent=q.b;e.append(i)}o.prepend(e);while(o.children.length>3)o.lastChild.remove();setTimeout(()=>e.classList.add('bye'),q.k=='red'?2900:1900);setTimeout(()=>e.remove(),q.k=='red'?3300:2300)}
}
