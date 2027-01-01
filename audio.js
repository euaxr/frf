// Sound: recorded engine loops blended by revs and throttle, recorded crashes, fire and tyres; wind, wet road and siren are made live.
const cl=(x,a,b)=>Math.max(a,Math.min(b,x)),R=Math.random;
export class Snd{
  constructor(pack,ctx){const A=this.A=ctx||new (window.AudioContext||window.webkitAudioContext)();const G=(v,to)=>{const g=A.createGain();g.gain.value=v;if(to)g.connect(to);return g};this.G=G;
    const cp=A.createDynamicsCompressor();cp.threshold.value=-9;cp.knee.value=9;cp.ratio.value=7;cp.attack.value=.002;cp.release.value=.16;cp.connect(A.destination);const m=this.m=G(.0001,cp);m.gain.setValueAtTime(.0001,A.currentTime);m.gain.linearRampToValueAtTime(.72,A.currentTime+.9);
    // street echo: a short tail with two slaps from the house fronts
    const ir=A.createBuffer(2,A.sampleRate*1.1,A.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let l=0;for(let i=0;i<d.length;i++){const t=i/A.sampleRate;l+=((R()*2-1)-l)*(.55-.4*Math.min(1,t));d[i]=l*Math.exp(-t*5.2)*(t<.018?0:.5)+(Math.abs(t-.062-c*.011)<.0012?(R()*2-1)*.8:0)+(Math.abs(t-.118+c*.014)<.002?(R()*2-1)*.4:0)}}
    const cv=A.createConvolver();cv.buffer=ir;cv.connect(m);this.echo=G(.35,cv);
    const nb=this.nb=A.createBuffer(1,A.sampleRate*2,A.sampleRate),d=nb.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=R()*2-1;d[i]=w*.6+(l=l*.97+w*.03)*2}
    const noise=(type,f,q)=>{const s=A.createBufferSource();s.buffer=nb;s.loop=true;const b=A.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=G(0,m);s.connect(b).connect(g);s.start(0,R());return{b,g}};
    this.wind=noise('bandpass',700,.5);this.wet=noise('highpass',3200,.4);
    this.sir=[];for(let i=0;i<2;i++){const o=A.createOscillator();o.type='sawtooth';const b=A.createBiquadFilter();b.type='bandpass';b.frequency.value=1100;b.Q.value=.9;const g=G(0),p=A.createStereoPanner();o.connect(b).connect(g).connect(p).connect(m);p.connect(this.echo);o.start();this.sir.push({o,g,p})}
    this.ready=pack?this.load(pack).catch(e=>console.warn('sound pack',e)):0}
  async load(P){const A=this.A,G=this.G,raw=Uint8Array.from(atob(P.b),c=>c.charCodeAt(0));this.buf=await A.decodeAudioData(raw.buffer);this.s=P.s;
    const loop=(n,to)=>{const q=P.s[n],s=A.createBufferSource(),g=G(0,to);s.buffer=this.buf;s.loop=true;s.loopStart=q.o+q.a;s.loopEnd=q.o+q.a+q.l;s.connect(g);s.start(0,s.loopStart+R()*q.l*.9);return{s,g,r:q.r}};
    // engine: exhaust loops when off the throttle, the full engine and intake when on it, pushed through a soft clipper
    const eg=this.eg=G(0,this.m);eg.connect(G(.28,this.echo));const lp=this.lp=A.createBiquadFilter();lp.type='lowpass';lp.Q.value=.6;lp.frequency.value=3000;const lo=A.createBiquadFilter();lo.type='lowshelf';lo.frequency.value=130;lo.gain.value=5;const mid=A.createBiquadFilter();mid.type='peaking';mid.frequency.value=950;mid.Q.value=.8;mid.gain.value=3;
    const sh=A.createWaveShaper(),c=new Float32Array(2048);for(let i=0;i<2048;i++){const x=i/1024-1;c[i]=Math.tanh(x*2.2+.18*x*x)/1.02}sh.curve=c;sh.oversample='2x';sh.connect(lo).connect(mid).connect(lp).connect(eg);this.dr=G(1.4,sh);this.xb=G(1,this.dr);this.db=G(0,this.dr);
    this.X=[0,1,2,3,4,5,6].map(k=>loop('x'+k,this.xb));this.D=[2,3,4,5,6].map(k=>loop('d'+k,this.db));
    this.po=[0,1].map(()=>{const p=A.createStereoPanner(),b=A.createBiquadFilter();b.type='lowpass';b.frequency.value=2200;b.connect(p).connect(this.m);const q=loop('x4',b);q.p=p;return q});
    this.nl=loop('nl',this.m);this.fl=loop('fl',this.m);this.nl.g.connect(this.echo);this.sk=loop('sk',this.m);this.sc=loop('sc',this.m);this.sk.g.connect(this.echo);this.sc.g.connect(this.echo)}
  play(n,v,rate=1,at=0,wet=.5){if(!this.s)return;const A=this.A,q=this.s[n],s=A.createBufferSource(),g=this.G(v,this.m);if(wet)g.connect(this.G(wet,this.echo));s.buffer=this.buf;s.playbackRate.value=rate;s.connect(g);s.start(A.currentTime+at,q.o,q.d)}
  boom(k){const A=this.A,t=A.currentTime,o=A.createOscillator(),g=this.G(0,this.m);o.frequency.setValueAtTime(105,t);o.frequency.exponentialRampToValueAtTime(34,t+.22);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.8*k,t+.006);g.gain.exponentialRampToValueAtTime(.001,t+.4);o.connect(g);o.start();o.stop(t+.42)}
  thump(k,d=1){const t=this.A.currentTime;if(t-(this.lt||0)<.1)return;this.lt=t;this.play('S'+(R()*3|0),(.25+.75*k)*d,.72+R()*.2)}
  crunch(k,d=1){const t=this.A.currentTime,L=k>.5?3:k>.2?2:1;if(L==1&&t-(this.lc||0)<.42)return;if(t-(this.lc||0)<(L>(this.lk||0)?.04:.14))return;this.lc=t;this.lk=L;const r=()=>.88+R()*.22;
    if(L==1)this.play('S'+(R()*3|0),(.12+k*1.6)*d,r());else if(L==2){this.play('M'+(R()*5|0),(.3+k*.9)*d,r());this.boom(k*.7*d)}
    else{let h;do h=R()*4|0;while(h===this.lh);this.lh=h;this.play('H'+h,(.8+k*.5)*d,r()*.96);this.play('M'+(R()*5|0),.55*k*d,r(),.03+R()*.06);this.boom(k*d);if(d>.5)this.duck=t+.45}}
  glass(k,d=1){const t=this.A.currentTime;if(t-(this.lg||0)<.18)return;this.lg=t;this.play('G'+(R()*2|0),(.18+.5*k)*d,.95+R()*.15,.02)}
  up(p,cops,t,slow){const A=this.A,n=A.currentTime,S=(a,v,k=.05)=>{if(isFinite(v))a.setTargetAtTime(v,n,k)},sp=Math.abs(p.vF)/80,r=cl(p.rpm,0,1.05),th=p.thr||0;
    S(this.wind.g.gain,.13*sp*sp);S(this.wind.b.frequency,(420+900*sp)*(1-slow*.5));S(this.wet.g.gain,.05*Math.min(1,sp*1.4));
    if(this.X){const on=p.nitro&&th>.3?1:0,rv=(950+7000*Math.pow(cl((r-.15)/.85,0,1.1),1.45))*(1+.03*on),sl=1-slow*.45,ld=cl(th*1.15-.05,0,1),f=1+.004*Math.sin(t*23)+.003*Math.sin(t*37.7);
      const mix=(B)=>{let j=0;while(j<B.length-2&&B[j+1].r<rv)j++;const u=cl(Math.log(rv/B[j].r)/Math.log(B[j+1].r/B[j].r),0,1);B.forEach((q,i)=>{S(q.g.gain,i==j?Math.cos(u*1.571):i==j+1?Math.sin(u*1.571):0,.025);S(q.s.playbackRate,cl(rv/q.r,.4,2.2)*sl*f,.02)})};mix(this.X);mix(this.D);
      S(this.xb.gain,1-.45*ld,.04);S(this.db.gain,1.25*ld,.04);S(this.dr.gain,1.1+1.5*ld+.5*on,.05);S(this.lp.frequency,(1100+1700*r+5200*ld)*(1-slow*.6),.05);S(this.eg.gain,(.070+.055*r)*(.55+.45*ld)*(this.duck>n?.45:1)*(p.shift>0?.6:1),.03);
      if(p.gear>(this.pg||1)&&th>.4&&p.vF>8)this.play('P'+(R()*4|0),.34,.95+R()*.2);this.pg=p.gear;
      if(th<.25&&(this.pt||0)>.6&&r>.55){for(let i=0,k=1+R()*3|0;i<k;i++)this.play('P'+(R()*4|0),.2+R()*.25,.9+R()*.35,.08+i*.13+R()*.07);this.pt=0}else this.pt=Math.max(th,(this.pt||0)-.05);
      if(on&&!this.on){if(n-(this.ln||-9)>.5){this.play("N0",.62,1.05);this.boom(.5)}this.ln=n}else if(!on&&this.on)this.play('P'+(R()*4|0),.4,.8);this.on=on;S(this.nl.g.gain,on*.19,on?.12:.09);S(this.fl.g.gain,on*.28,on?.05:.12);S(this.nl.s.playbackRate,(1.05+.25*r)*sl);
      const dr=Math.max(0,p.drift-.15);S(this.sk.g.gain,p.vF>6?Math.min(.42,dr*1.5):0,.06);S(this.sk.s.playbackRate,(.86+Math.min(.3,dr*.7)+.03*Math.sin(t*9))*sl,.08);S(this.sc.g.gain,Math.min(.55,p.scrape*.6),.04);S(this.sc.s.playbackRate,(.8+.4*sp)*sl)}
    this.sir.forEach((s,i)=>{const c=cops[i],e=this.po?.[i];if(!c||c.on===0){S(s.g.gain,0);e&&S(e.g.gain,0);return}const x=c.x-p.x,z=c.z-p.z,d=Math.hypot(x,z)+.1,rv=((c.vx-p.vx)*x+(c.vz-p.vz)*z)/d,dp=1-cl(rv,-60,60)/340,pan=cl((x*Math.cos(p.yaw)-z*Math.sin(p.yaw))/(d+4),-.8,.8);const y=((t*.33+i*.37)%1),w=(t%9)>5.5?((t*3.1)%1<.5?1:.35):Math.sin(y*Math.PI);S(s.o.frequency,(560+780*w)*dp*(1-slow*.45),.02);S(s.g.gain,c.pk&&c.parked?0:Math.min(.10,1.6/(d+14))*(d<260?1:0),.08);S(s.p.pan,pan,.08);
      if(e){S(e.g.gain,c.rb?0:Math.min(.28,2.4/(d+5)),.08);S(e.s.playbackRate,cl((1400+5200*(c.rpm||.3))/e.r,.4,1.7)*dp*(1-slow*.45),.04);S(e.p.pan,pan,.08)}})}
  setVol(v){this.vol=cl(v,0,1);const t=this.A.currentTime;this.m.gain.cancelScheduledValues(t);this.m.gain.setTargetAtTime(this.vol,t,.04)}
}