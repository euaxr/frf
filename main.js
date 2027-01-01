// The game: loading, rules, camera, picture.
import * as T from 'three';
import {NIGHT,build,SUN,baseY,baseN,nearest,at,tr,N,DS,W,LEN,MAP_ID} from './world.js';
import {loadCar,Car,bump,drive,police,gap} from './car.js';
import {Body,CAR_PTS,Sparks,Bits,Props} from './crash.js';
import {Hud} from './hud.js';
import {kit} from './facade.js';
import {Post} from './post.js'; import {Fx,Fire} from './fx.js'; import {Snd} from './audio.js';
const $=i=>document.getElementById(i),TEST=location.hash.startsWith('#test'),R=Math.random,cl=(x,a,b)=>Math.min(b,Math.max(a,x));
const rd=new T.WebGLRenderer({canvas:$('c'),antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:TEST}); rd.shadowMap.enabled=true;rd.shadowMap.type=T.PCFShadowMap;rd.shadowMap.autoUpdate=false;rd.info.autoReset=false;
// ---- load ----
let done=0;const total=NIGHT?27:21,tick=()=>{$('lb').style.width=++done/total*100+'%'};
const tl=new T.TextureLoader(),tx=(f,srgb,rep=1)=>tl.loadAsync('a/'+f).then(t=>{t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;tick();return t});
const gx=f=>fetch('a/'+f).then(r=>r.json()).then(g=>{tick();return g});
const tex={};const F={asph_d:['asph_d.jpg',1],asph_n:['asph_n.jpg'],leaf_d:['leaf_d.jpg',1],leaf_n:['leaf_n.jpg'],gras_d:['gras_d.jpg',1],gras_n:['gras_n.jpg'],rock_d:['rock_d.jpg',1],rock_n:['rock_n.jpg'],tree:['tree.webp',1,0],tree_n:['tree_n.webp',0,0],verge:['verge.webp',1,0],road_m:['road_m.webp'],env:['env.webp',0,0],bmw_d:['bmw_d.webp',1],bmw_t:['bmw_t.webp',1],sky:['sky.webp',0]};
const [gG,sndP]=await Promise.all([gx('bmw.json'),gx('snd.json').catch(()=>0),Promise.all(['700 20px S','800 20px BC','600 20px BC'].map(f=>document.fonts.load(f))).catch(()=>0),...Object.entries(F).map(([k,a])=>tx(...a).then(t=>tex[k]=t))]);
if(NIGHT)tex.kit=await kit(tick);
tex.bmw_d.flipY=tex.bmw_t.flipY=false; tex.sky.generateMipmaps=false;tex.sky.minFilter=T.LinearFilter;tex.sky.wrapT=T.ClampToEdgeWrapping; tick();
// ---- world ----
const U={uLs:{value:[0,1,2,3,4,5,6,7].map(()=>new T.Vector4(0,-9999,0,0))},uCs:{value:[0,1,2,3,4,5].map(()=>new T.Vector4(0,-9999,0,0))},uT:{value:0},uFill:{value:.62},uMore:{value:0},uH:{value:900},tRefl:{value:null},uRM:{value:new T.Matrix4()},uPN:{value:new T.Vector3(0,1,0)},uPP:{value:new T.Vector3()},tLm:{value:null},uCV:{value:new T.Vector3()},uPo:{value:[new T.Vector4(0,-99,0,1),new T.Vector4(0,-99,0,1)]},uPc:{value:[new T.Vector3(),new T.Vector3()]},uHp:{value:new T.Vector3()},uHd:{value:new T.Vector3(0,0,-1)}};
const w=build(tex,U),scene=w.scene,cam=new T.PerspectiveCamera(62,1.7,.12,2600),rc=new T.PerspectiveCamera();rc.layers.set(1);
const pm=new T.PMREMGenerator(rd);scene.environment=pm.fromScene(w.env,0,.1,100).texture;scene.environmentIntensity=.85;
const lit=[],beam=[];if(NIGHT){for(let i=0;i<3;i++){const l=new T.PointLight(0xffffff,0,34,1.6);scene.add(l);lit.push(l)}for(let i=0;i<2;i++){const s=new T.SpotLight(0xf2f6ff,0,75,.52,.85,1.5);s.layers.enable(1);scene.add(s,s.target);beam.push(s)}scene.environmentIntensity=.8}
// light you can see in the rain: headlight beams and turning police beams
const cones=[],turn=[];if(NIGHT){const cg=new T.ConeGeometry(1,1,28,1,true).translate(0,-.5,0).rotateX(Math.PI/2);const cm=(c,k)=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,uniforms:{c:{value:new T.Vector3(...c)},k:{value:k}},vertexShader:'varying float l;varying vec3 n,v;void main(){l=-position.z;vec4 m=modelViewMatrix*vec4(position,1.);v=m.xyz;n=normalMatrix*vec3(position.xy,.0);gl_Position=projectionMatrix*m;}',fragmentShader:'varying float l;varying vec3 n,v;uniform vec3 c;uniform float k;void main(){float e=abs(dot(normalize(n),normalize(v)));float a=e*e*e*(1.-l)*(1.-l)/(.10+l*1.6)*smoothstep(0.,.03,l)*k*smoothstep(.4,2.5,-v.z);gl_FragColor=vec4(c*a,0.);}'});
  const hm=cm([1,.93,.82],.013);for(let i=0;i<4;i++){const m=new T.Mesh(cg,hm);m.scale.set(1.9,1.0,15);m.frustumCulled=false;m.renderOrder=18;scene.add(m);cones.push(m)}
  for(let i=0;i<4;i++){const m=new T.Mesh(cg,cm(i%2?[.12,.3,1]:[1,.07,.04],.09));m.scale.set(2.6,1.5,11);m.frustumCulled=false;m.renderOrder=18;m.layers.enable(1);scene.add(m);turn.push(m)}}
let fire=null;const post=new Post(rd,NIGHT),fx=new Fx(scene,U),sparks=new Sparks(scene,U),bits=new Bits(scene),props=new Props(scene,tex);
const RT=new T.WebGLRenderTarget(640,360,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});U.tRefl.value=RT.texture;
const pl=[0,1].map(()=>{const l=new T.PointLight(0xff0000,0,38,1.7);l.layers.enable(1);scene.add(l);return l});
// ---- cars ----
tex.U=U;const mkG=loadCar(gG,'bmw',tex),mkV=loadCar(gG,'bmw',tex,1);
const me=new Car(mkG(),{max:76,acc:12.5,mass:1.45,grip:15});me.hiSteer=true;
const cops=[0,1,2,3,4].map(()=>new Car(mkV(),{max:80,acc:13.5,mass:1.7,grip:15.5}));
const CIV_COLS=[0xbac2cc,0x27405c,0x6e1f27,0x343a42,0xd8dce0,0x1f4739,0x5a4632,0x483c63];
const LANES=[-5.2,-1.8,1.8,5.2];
const traffic=Array.from({length:24},(_,i)=>{const c=new Car(mkG(),{max:56,acc:10,mass:1.5,grip:13});c.civ=1;c.id=100+i;c.lane=LANES[i%LANES.length];c.cruise=17+(i%5)*4.5;c.on=0;c.x=c.z=-9000;const col=CIV_COLS[i%CIV_COLS.length];c.v.root.traverse(o=>{if(o.isMesh&&o.material&&o.material.name==='bmwpaint'){o.material=o.material.clone();o.material.map=null;o.material.color.setHex(col)}});return c});
const all=[me,...cops,...traffic];all.forEach(c=>scene.add(c.v.root));
const pack=[cops[0],cops[3],cops[4]],block=[cops[1],cops[2]];let chase=pack[0];pack.forEach((c,i)=>{c.id=i;c.on=1;c.pk=1});const off=c=>{c.on=0;c.rb=null;c.x=c.z=-9000;c.vx=c.vz=c.vF=0};
const packN=()=>{const d=getDiff();return G.heat>=3?d.packMax:d.packBase}; // police cars after you at once
const join=(c,front)=>{mend(c);c.on=1;c.out=0;c.wait=0;c.sd=0;const v=Math.max(24,me.vF);if(front)c.put(me.t.i+125/DS,me.t.lat>0?-3.4:3.4,0,v*.36);else c.put(me.t.i-26/DS,c.id%2?3:-3,0,v+10)};
block.forEach(c=>c.parked=true);
let blockAt=0;function setBlock(i){blockAt=W(Math.round(i));block[0].put(blockAt,-4.75,1.18);block[1].put(blockAt+1,4.75,-1.18);block.forEach(c=>{c.hitOnce=false;c.vx=c.vz=0});block.forEach(mend);for(let k=0;k<6;k++)props.put('cone',blockAt-9+(k%2)*.4,-6.6+k*2.6,.36,R()*6);props.barrier(blockAt-4,-1.9,.12);props.barrier(blockAt-4.2,1.5,-.1);for(const l of[-7.4,7.5])props.put('drum',blockAt-5,l,.51)}
// road works here and there, on one side of the road
function works(){for(const[f,d]of[[.045,1],[.20,-1],[.33,1],[.44,-1],[.62,1],[.72,-1],[.86,1]]){const i=N*f;for(let k=0;k<5;k++)props.put('drum',i+k*2.6,d*(7.2-k*.55),.51,R()*6);props.barrier(i+14,d*5.6,0);props.barrier(i+15.5,d*5.0,.08);for(let k=0;k<4;k++)props.put('cone',i+17+k*2.6,d*(5+k*.6),.36,R()*6)}}
// ---- rules ----
const DIFF={
  free:  {label:'Free Roam',ar:'بدون شرطة',speedMul:0,  accMul:0,  aggr:0,  steerMul:0,  nitroGap:999,packBase:0,packMax:0,bustTime:999,escTime:999,escDist:9999,respawn:999,nextHunt:999,blockMin:9999,blockVar:0,meDmg:.65,copDmg:1,  tone:'',noPolice:true},
  easy:  {label:'Easy',     ar:'سهل',      speedMul:.84,accMul:.80,aggr:.45,steerMul:.80,nitroGap:72, packBase:1,packMax:2,bustTime:5.0,escTime:8,  escDist:90,  respawn:6.5,nextHunt:14, blockMin:1300,blockVar:600,meDmg:.65,copDmg:1.35,tone:''},
  normal:{label:'Normal',   ar:'متوسط',    speedMul:1,  accMul:1,  aggr:1,  steerMul:1,  nitroGap:40, packBase:2,packMax:3,bustTime:3.4,escTime:14, escDist:120, respawn:3.5,nextHunt:9,  blockMin:900, blockVar:500,meDmg:1,  copDmg:1,   tone:'gold'},
  hard:  {label:'Hard',     ar:'صعب',      speedMul:1.09,accMul:1.18,aggr:1.30,steerMul:1.22,nitroGap:24,packBase:3,packMax:3,bustTime:2.4,escTime:18, escDist:145, respawn:2.2,nextHunt:7,  blockMin:650, blockVar:400,meDmg:1.25,copDmg:.78,tone:'gold'},
  insane:{label:'Insane',   ar:'مستحيل',   speedMul:1.18,accMul:1.32,aggr:1.55,steerMul:1.40,nitroGap:14,packBase:3,packMax:3,bustTime:1.8,escTime:24, escDist:175, respawn:1.4,nextHunt:5,  blockMin:500, blockVar:300,meDmg:1.5, copDmg:.60,tone:'red'}
};
const DIFF_KEYS=['free','easy','normal','hard','insane'];
const INPUT_LABELS={kb:'كيبورد · Keyboard',xbox:'إكس بوكس · Xbox',wheel:'ستيرنج ويل · Wheel'};
const DMODES={
  balanced:{label:'Balanced',ar:'متوازن',        max:76,accBase:12.5,grip:15,steerFloor:.145,steerDecay:28,yawMul:1.68,steerRate:8.5},
  speed:   {label:'Top Speed',ar:'سرعة عالية',   max:96,accBase:16.5,grip:17,steerFloor:.115,steerDecay:30,yawMul:1.45,steerRate:7.5},
  agility: {label:'Agility', ar:'مناورات',       max:80,accBase:14.5,grip:18,steerFloor:.190,steerDecay:34,yawMul:2.05,steerRate:11.5},
  weave:   {label:'Flow Weave',ar:'سرعة + مناورات',max:92,accBase:15.8,grip:21,steerFloor:.175,steerDecay:36,yawMul:1.95,steerRate:12.0}
};
const MAP_NAMES={city:'المدينة الأصلية',highway:'طريق سريع',curves:'منحنيات جبلية',oval:'حلبة سريعة'};
const SET_DEF={diff:'normal',input:'kb',dmode:'weave',car:'bmw',sens:1,accel:1,vol:.72,mute:false,radioVol:.60,traffic:true,trafCount:8,trafSpeed:1,radioIdx:0};
let SET={...SET_DEF};
try{
  const raw=localStorage.getItem('chase_settings');
  if(raw){const p=JSON.parse(raw);if(p&&typeof p==='object'){if(DIFF[p.diff])SET.diff=p.diff;if(INPUT_LABELS[p.input])SET.input=p.input;if(DMODES[p.dmode])SET.dmode=p.dmode;if(p.car==='bmw'||p.car==='porsche')SET.car=p.car;if(isFinite(+p.sens))SET.sens=cl(+p.sens,.10,4);if(isFinite(+p.accel))SET.accel=cl(+p.accel,.40,2.5);if(isFinite(+p.vol))SET.vol=cl(+p.vol,0,1);if(typeof p.mute==='boolean')SET.mute=p.mute;if(isFinite(+p.radioVol))SET.radioVol=cl(+p.radioVol,0,1);if(typeof p.traffic==='boolean')SET.traffic=p.traffic;if(isFinite(+p.trafCount))SET.trafCount=cl(Math.round(+p.trafCount),0,24);if(isFinite(+p.trafSpeed))SET.trafSpeed=cl(+p.trafSpeed,.3,2.5);if(isFinite(+p.radioIdx))SET.radioIdx=Math.max(0,Math.floor(+p.radioIdx))}}
  else{const sd=localStorage.getItem('chase_diff');if(sd&&DIFF[sd])SET.diff=sd}
}catch{}
const saveSet=()=>{try{localStorage.setItem('chase_settings',JSON.stringify(SET));localStorage.setItem('chase_diff',SET.diff)}catch{}};
const G={mode:'demo',t:0,bust:0,esc:0,hunt:true,score:0,slow:0,slowE:1,nitro:1,view:0,cash:0,heat:1,auto2:0,pop:[],hits:[],shake:0,cut:true,msg:0,diff:SET.diff,cfgOpen:false};
const getDiff=()=>DIFF[G.diff]||DIFF.normal;
function applyCarTune(){const m=DMODES[SET.dmode]||DMODES.balanced;me.max=m.max;me.acc=m.accBase*SET.accel;me.grip=m.grip;me.tune=m}
function syncSetUI(){
  const d=getDiff(),tag=$('diffTag');
  if(tag){tag.textContent=d.ar+' · '+d.label;tag.dataset.diff=G.diff}
  document.querySelectorAll('.diff-btn').forEach(b=>b.classList.toggle('on',b.dataset.diff===G.diff));
  document.querySelectorAll('.inp-btn').forEach(b=>b.classList.toggle('on',b.dataset.inp===SET.input));
  document.querySelectorAll('.dm-btn').forEach(b=>b.classList.toggle('on',b.dataset.dmode===SET.dmode));
  document.querySelectorAll('.map-btn').forEach(b=>b.classList.toggle('on',b.dataset.map===MAP_ID));
  document.querySelectorAll('.car-btn').forEach(b=>b.classList.toggle('on',b.dataset.car===SET.car));
  const ss=$('sensRange'),sv=$('sensVal'),aa=$('accelRange'),av=$('accelVal');
  if(ss)ss.value=SET.sens;if(sv)sv.textContent=SET.sens.toFixed(2)+'x';
  if(aa)aa.value=SET.accel;if(av)av.textContent=SET.accel.toFixed(2)+'x';
  const vr=$('volRange'),vv=$('volVal'),mb=$('muteBtn'),rv=$('rVolRange'),rvv=$('rVolVal');
  if(vr)vr.value=SET.vol;if(vv)vv.textContent=Math.round(SET.vol*100)+'%';
  if(mb){mb.classList.toggle('on',SET.mute);mb.textContent=SET.mute?'مكتوم':'صوت شغّال'}
  if(rv)rv.value=SET.radioVol;if(rvv)rvv.textContent=Math.round(SET.radioVol*100)+'%';
  const tb=$('trafBtn'),tc=$('trafCount'),tcv=$('trafCountVal'),ts=$('trafSpeed'),tsv=$('trafSpeedVal');
  if(tb){tb.classList.toggle('on',SET.traffic);tb.textContent=SET.traffic?'شغّال':'متوقف'}
  if(tc)tc.value=SET.trafCount;if(tcv)tcv.textContent=SET.trafCount;
  if(ts)ts.value=SET.trafSpeed;if(tsv)tsv.textContent=SET.trafSpeed.toFixed(2)+'x';
  updatePadUI();syncRadioUI();syncCCUI();
}
function applyVol(){snd?.setVol(SET.mute?0:SET.vol);const ra=$('radioAudio');if(ra)ra.volume=SET.mute?0:SET.radioVol}
function placeTraffic(c,idx,aheadOnly=false){
  const distBase=aheadOnly?(95+R()*165):(55+(idx%12)*22+R()*18);
  const offI=me.t.i+Math.round(distBase/DS);
  c.lane=LANES[(idx+Math.floor(R()*4))%LANES.length];
  c.cruise=16+(idx%5)*4.5+R()*4;
  c.on=1;c.out=0;c.rb=null;c.dmg=0;c.hit=0;c.stuckT=0;
  c.put(offI,c.lane,0,Math.min(52,c.cruise*SET.trafSpeed));
}
function syncTraffic(){const n=SET.traffic?SET.trafCount:0;traffic.forEach((c,i)=>{if(i<n){if(!c.on)placeTraffic(c,i)}else off(c)})}
// ---- cruise control ----
const CC={on:false,kmh:110};
function syncCCUI(){const el=$('ccHud'),sp=$('ccSpd'),bt=$('ccTog');if(el)el.classList.toggle('on',CC.on);if(sp)sp.textContent=CC.kmh;if(bt)bt.textContent=CC.on?'ON · شغّال':'OFF · متوقف'}
function toggleCC(){CC.on=!CC.on;if(CC.on&&Math.abs(me.vF)*3.6>45)CC.kmh=cl(Math.round(Math.abs(me.vF)*3.6/5)*5,40,240);syncCCUI();if(G.mode=='play')pop(CC.on?'Cruise ON':'Cruise OFF',CC.on?CC.kmh+' km/h':'','')}
function stepCC(d){CC.kmh=cl(CC.kmh+d,40,240);syncCCUI()}
// ---- palestine radio ----
const RAD={
  list:[
    {name:'24FM Palestine',url:'http://24fm.callu.ps:8000/live'},
    {name:'Raya FM 96.4',url:'http://raya.ps:8064/;stream.mp3;'}
  ],
  on:false,loaded:false,state:'idle',err:''
};
function curStation(){const n=RAD.list.length;if(!n)return null;const i=((SET.radioIdx%n)+n)%n;SET.radioIdx=i;return RAD.list[i]}
function syncRadioUI(){
  const st=$('radName'),dot=$('radStat'),pp=$('radPlay'),box=$('radioHud'),s=curStation();
  if(box)box.classList.toggle('on',RAD.on);
  if(st)st.textContent=s?s.name:'لا توجد محطات';
  if(pp)pp.textContent=RAD.on?'⏸':'▶';
  if(dot){dot.className='rad-dot '+RAD.state;dot.textContent=RAD.state==='live'?'مباشر':RAD.state==='load'?'جاري الاتصال…':RAD.state==='err'?'تعذّر التشغيل':'متوقف'}
}
async function loadPalestineRadio(){
  if(RAD.loaded)return;RAD.loaded=true;
  const isHttps=location.protocol==='https:';
  try{
    const r=await fetch('https://de1.api.radio-browser.info/json/stations/search?countrycode=PS&hidebroken=true&order=clickcount&reverse=true&limit=24');
    if(!r.ok)return;const data=await r.json();
    const ok=data.filter(x=>x&&x.url_resolved&&(!isHttps||x.url_resolved.startsWith('https://'))).map(x=>({name:x.name.trim(),url:x.url_resolved}));
    const seen=new Set(),uniq=[];
    for(const x of ok){const k=x.name.toLowerCase();if(!seen.has(k)){seen.add(k);uniq.push(x)}}
    if(uniq.length){RAD.list=uniq;if(SET.radioIdx>=uniq.length)SET.radioIdx=0;syncRadioUI()}
  }catch{}
}
RAD.tries=0;
function playRadio(start){
  const ra=$('radioAudio');if(!ra)return;
  if(start!==undefined)RAD.on=start;else RAD.on=!RAD.on;
  if(!RAD.on){ra.pause();RAD.state='idle';syncRadioUI();return}
  const s=curStation();if(!s)return;
  RAD.state='load';syncRadioUI();
  if(ra.src!==s.url)ra.src=s.url;
  ra.volume=SET.mute?0:SET.radioVol;
  ra.play().then(()=>{RAD.tries=0;RAD.state=s.local?'live':'live';syncRadioUI()}).catch(()=>{
    if(!s.local&&RAD.tries<3){RAD.tries++;shiftRadio(1)}else{RAD.tries=0;RAD.state='err';syncRadioUI()}
  });
}
function shiftRadio(d){
  if(!RAD.list.length)return;
  SET.radioIdx=((SET.radioIdx+d)%RAD.list.length+RAD.list.length)%RAD.list.length;
  saveSet();const ra=$('radioAudio');
  if(RAD.on&&ra){ra.src='';playRadio(true)}else syncRadioUI();
}
function addLocalSongs(files){
  const arr=Array.from(files||[]);if(!arr.length)return;
  const added=arr.map(f=>({name:'🎵 '+f.name.replace(/\.[^.]+$/,''),url:URL.createObjectURL(f),local:true}));
  const firstIdx=RAD.list.length;
  RAD.list=RAD.list.concat(added);
  SET.radioIdx=firstIdx;RAD.tries=0;
  playRadio(true);
  if(G.mode=='play')pop('Added '+added.length+' song(s)','أغاني من جهازك','gold');
}
$('radioAudio')?.addEventListener('ended',()=>{const s=curStation();if(s&&s.local)shiftRadio(1)});
$('radioAudio')?.addEventListener('error',()=>{if(!RAD.on)return;const s=curStation();if(s&&!s.local&&RAD.tries<3){RAD.tries++;shiftRadio(1)}else{RAD.state='err';syncRadioUI()}});
loadPalestineRadio();
function toggleCfg(force){
  const el=$('settings');if(!el)return;
  G.cfgOpen=force===undefined?!G.cfgOpen:!!force;
  el.classList.toggle('open',G.cfgOpen);
  if(G.cfgOpen){snd?.setVol(0);syncSetUI()}else{applyVol();last=performance.now()}
}
function setDriveMode(id){if(!DMODES[id])return;SET.dmode=id;applyCarTune();saveSet();syncSetUI();if(G.mode=='play')pop('Mode: '+DMODES[id].label,DMODES[id].ar,'gold')}
function selectMap(id){if(!MAP_NAMES[id])return;try{localStorage.setItem('chase_map',id)}catch{}if(id===MAP_ID){toggleCfg(false);return}const u=new URL(location.href);u.searchParams.set('map',id);location.href=u.toString()}
// ---- garage / Porsche GT3 RS loader ----
const CAR_STATE={porsche:null,loading:false,bmwMeshes:null,wheels:[]};
function setCarStat(msg,ok=false){const el=$('carStat');if(!el)return;el.textContent=msg;el.classList.toggle('on',ok)}
function hideBMW(hide){
  if(!CAR_STATE.bmwMeshes){
    CAR_STATE.bmwMeshes=[];
    me.v.body.children.forEach(ch=>{if(ch!==CAR_STATE.porsche)CAR_STATE.bmwMeshes.push(ch)});
  }
  CAR_STATE.bmwMeshes.forEach(ch=>ch.visible=!hide);
  me.v.wheels?.forEach(w=>{if(w?.h)w.h.visible=!hide});
}
async function loadGLTFLoader(){
  const urls=[
    './lib/examples/jsm/loaders/GLTFLoader.js',
    'https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/loaders/GLTFLoader.js',
    'https://unpkg.com/three@0.187.0/examples/jsm/loaders/GLTFLoader.js'
  ];
  for(const u of urls){try{const m=await import(u);if(m?.GLTFLoader)return m.GLTFLoader}catch{}}
  throw new Error('GLTFLoader unavailable');
}
async function ensurePorsche(){
  if(CAR_STATE.porsche)return CAR_STATE.porsche;
  if(CAR_STATE.loading)return null;
  CAR_STATE.loading=true;setCarStat('جاري تحميل Porsche GT3 RS…');
  try{
    const GLTFLoader=await loadGLTFLoader();
    const gltf=await new GLTFLoader().loadAsync('a/porsche/scene.gltf');
    const wrap=new T.Group(),m=gltf.scene;
    m.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;o.layers.enable(1);if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(mt=>{if('envMapIntensity' in mt)mt.envMapIntensity=1.1})}}});
    wrap.add(m);
    wrap.updateMatrixWorld(true);
    const box=new T.Box3().setFromObject(m),sz=new T.Vector3(),ct=new T.Vector3();
    box.getSize(sz);box.getCenter(ct);
    const longest=Math.max(sz.x,sz.z)||1;
    m.rotation.y=(sz.x>sz.z?Math.PI/2:0)+Math.PI;
    const sc=4.58/longest;
    m.scale.setScalar(sc);
    wrap.updateMatrixWorld(true);
    const box2=new T.Box3().setFromObject(m),ct2=new T.Vector3();
    box2.getCenter(ct2);
    m.position.set(-ct2.x,-box2.min.y,-ct2.z);
    // Group each Porsche wheel node into a centered pivot so it spins & steers cleanly
    const wheelNodes=[];
    m.traverse(o=>{if(/style_1_chrome_wheels_20x9(\.\d+)?$/.test(o.name))wheelNodes.push(o)});
    CAR_STATE.wheels=[];
    wrap.updateMatrixWorld(true);
    const wInv=new T.Matrix4().copy(wrap.matrixWorld).invert();
    for(const wn of wheelNodes){
      const wb=new T.Box3().setFromObject(wn);if(wb.isEmpty())continue;
      const wc=new T.Vector3();wb.getCenter(wc);wc.applyMatrix4(wInv);
      const steerGrp=new T.Group(),spinGrp=new T.Group();
      steerGrp.position.copy(wc);
      steerGrp.add(spinGrp);
      wrap.add(steerGrp);
      spinGrp.attach(wn);
      CAR_STATE.wheels.push({steerGrp,spinGrp,front:wc.z<0});
    }
    CAR_STATE.porsche=wrap;
    me.v.body.add(wrap);
    setCarStat('Porsche GT3 RS جاهزة!',true);
    return wrap;
  }catch(e){
    setCarStat('ارفع مجلد البورش داخل a/porsche/ على GitHub (scene.gltf + scene.bin + textures)');
    return null;
  }finally{CAR_STATE.loading=false}
}
async function selectCar(id){
  if(id!=='bmw'&&id!=='porsche')return;
  SET.car=id;saveSet();syncSetUI();
  if(id==='bmw'){
    if(CAR_STATE.porsche)CAR_STATE.porsche.visible=false;
    hideBMW(false);setCarStat('BMW M3 جاهزة!',true);
    if(G.mode=='play')pop('Car: BMW M3','','');
    return;
  }
  const p=await ensurePorsche();
  if(!p){SET.car='bmw';saveSet();syncSetUI();hideBMW(false);return}
  hideBMW(true);p.visible=true;
  if(G.mode=='play')pop('Car: Porsche GT3 RS','992','gold');
}
function setDiff(id,notify=false){
  if(!DIFF[id])return;const ch=G.diff!==id;G.diff=SET.diff=id;saveSet();syncSetUI();
  if(G.mode=='demo'&&ch){reset();return}
  if(!ch)return;
  const d=getDiff();
  if(notify)pop(d.noPolice?'Free Roam':'Difficulty: '+d.label,d.ar,d.tone);
  if(d.noPolice){G.hunt=false;G.bust=G.esc=0;pack.forEach(off);block.forEach(off);return}
  if(!G.hunt){G.hunt=true;G.esc=G.bust=0;for(let i=0;i<d.packBase;i++)join(pack[i],i==0);setBlock(me.t.i+Math.round((d.blockMin+R()*d.blockVar)/DS));return}
  let on=0;for(const c of pack)if(c.on&&!c.rb)on++;
  for(const c of pack)if(on>packN()&&c.on&&!c.rb&&c!==chase){off(c);on--}
  for(const c of pack)if(on<packN()&&(!c.on||c.rb)){join(c,G.side=!G.side);on++}
}
function setInput(id){if(!INPUT_LABELS[id])return;SET.input=id;saveSet();syncSetUI()}
function reset(){
  const d=getDiff(),n=d.noPolice?0:d.packBase;
  mend(me);applyCarTune();me.put(4,1.8,0,14);G.heat=1;
  pack.forEach((c,i)=>{if(i<n){mend(c);c.on=1;c.out=0;c.sd=0;c.tm=i*3;c.put(i==0?7:i==1?-1:-7,i==0?-3.4:i==1?-2.6:3.2,0,i==0?15:17)}else off(c)});
  if(d.noPolice){block.forEach(off);G.hunt=false}else{setBlock(300);G.hunt=true}
  G.bust=G.esc=0;G.nitro=G.slowE=1;G.cut=true;G.over=0;CC.on=false;syncTraffic();syncSetUI()
}
function pop(a,b='',k=''){G.pop.push({a,b,k,t:0});if(G.pop.length>3)G.pop.shift()}
// ---- gamepad / steering wheel ----
const GP={prevCam:false,prevRst:false,prevSlow:false,base:{},name:'',ok:false};
function getPad(){
  const list=navigator.getGamepads?.();if(!list)return null;
  let best=null;for(const p of list){if(!p||!p.connected)continue;if(SET.input==='wheel'&&/wheel|g29|g920|g923|thrustmaster|fanatec|t150|t300|racing/i.test(p.id))return p;if(!best)best=p}
  return best;
}
function updatePadUI(){
  const st=$('padStat');if(!st)return;
  const p=getPad();
  if(p){GP.ok=true;GP.name=p.id;st.classList.add('on');st.textContent='متصل: '+(p.id.length>38?p.id.slice(0,38)+'…':p.id)}
  else{GP.ok=false;GP.name='';st.classList.remove('on');st.textContent='غير متصل — وصّل اليد أو الستيرنج واضغط أي زر'}
}
addEventListener('gamepadconnected',()=>{GP.base={};updatePadUI()});
addEventListener('gamepaddisconnected',()=>{GP.base={};updatePadUI()});
function readPad(){
  const p=getPad();if(!p)return null;
  const isWheel=SET.input==='wheel',dz=isWheel?.02:.10;
  let st=p.axes[0]||0;st=Math.abs(st)<dz?0:Math.sign(st)*(Math.abs(st)-dz)/(1-dz);
  let thr=0,brk=0;
  const btn=i=>!!p.buttons[i]?.pressed,val=i=>p.buttons[i]?.value||0;
  const b7=val(7),b6=val(6);
  if(b7>.02||b6>.02){thr=b7;brk=b6}
  else if(isWheel){
    // Auto-calibrate pedal axis rest position (handles both 0-rest and +1-rest pedals)
    const id=p.id,B=(GP.base[id]||=(p.axes.map(v=>v)));
    const readPedal=idx=>{const v=p.axes[idx];if(v===undefined)return 0;const b=B[idx]??0;if(b>.5)return cl((b-v)/Math.max(.5,b+1),0,1);if(b<-.5)return cl((v-b)/Math.max(.5,1-b),0,1);return 0};
    thr=Math.max(readPedal(2),readPedal(5),p.axes[1]<-.12?cl(-p.axes[1],0,1):0);
    brk=Math.max(readPedal(3),readPedal(1)>.12?cl(p.axes[1],0,1):0);
  }
  const hand=isWheel?(btn(0)||btn(1)||btn(4)||btn(5)):(btn(0)||btn(1)||btn(2));
  const nitro=isWheel?(btn(2)||btn(3)):(btn(4)||btn(5));
  const slowBtn=btn(3);if(slowBtn&&!GP.prevSlow&&!isWheel)G.slow=!G.slow;GP.prevSlow=slowBtn;
  const camBtn=btn(8);if(camBtn&&!GP.prevCam){G.view=(G.view+1)%3;G.cut=true}GP.prevCam=camBtn;
  const rstBtn=btn(9);if(rstBtn&&!GP.prevRst)reset();GP.prevRst=rstBtn;
  return {steer:st,throttle:thr,brake:brk,hand,nitro,back:btn(11)};
}
works();reset();
const K={};let snd=null;const inp={},ai={};
G.useSnd=s=>snd=s;const wake=e=>{if(G.cfgOpen)return;if(G.mode=='demo'){G.mode='play';$('kb').classList.add('off');$('hud').classList.remove('off');reset();if(!snd)try{snd=new Snd(sndP)}catch{}snd?.A.resume();applyVol()}};
$('openSet')?.addEventListener('pointerdown',e=>{e.stopPropagation();toggleCfg(true)});
$('openSetHud')?.addEventListener('pointerdown',e=>{e.stopPropagation();toggleCfg()});
$('closeSet')?.addEventListener('pointerdown',e=>{e.stopPropagation();toggleCfg(false)});
$('resetSet')?.addEventListener('pointerdown',e=>{e.stopPropagation();SET={...SET_DEF};saveSet();applyCarTune();applyVol();syncTraffic();setDiff(SET.diff,G.mode=='play');syncSetUI()});
$('settings')?.addEventListener('pointerdown',e=>{e.stopPropagation();if(e.target.id==='settings')toggleCfg(false)});
document.querySelectorAll('.diff-btn').forEach(b=>b.addEventListener('pointerdown',e=>{e.stopPropagation();setDiff(b.dataset.diff,G.mode=='play')}));
document.querySelectorAll('.inp-btn').forEach(b=>b.addEventListener('pointerdown',e=>{e.stopPropagation();setInput(b.dataset.inp)}));
$('sensRange')?.addEventListener('input',e=>{e.stopPropagation();SET.sens=+e.target.value;saveSet();syncSetUI()});
$('accelRange')?.addEventListener('input',e=>{e.stopPropagation();SET.accel=+e.target.value;applyCarTune();saveSet();syncSetUI()});
$('volRange')?.addEventListener('input',e=>{e.stopPropagation();SET.vol=+e.target.value;if(SET.vol>0)SET.mute=false;applyVol();saveSet();syncSetUI()});
$('muteBtn')?.addEventListener('pointerdown',e=>{e.stopPropagation();SET.mute=!SET.mute;applyVol();saveSet();syncSetUI()});
$('rVolRange')?.addEventListener('input',e=>{e.stopPropagation();SET.radioVol=+e.target.value;applyVol();saveSet();syncSetUI()});
$('trafBtn')?.addEventListener('pointerdown',e=>{e.stopPropagation();SET.traffic=!SET.traffic;syncTraffic();saveSet();syncSetUI()});
$('trafCount')?.addEventListener('input',e=>{e.stopPropagation();SET.trafCount=+e.target.value;syncTraffic();saveSet();syncSetUI()});
$('trafSpeed')?.addEventListener('input',e=>{e.stopPropagation();SET.trafSpeed=+e.target.value;saveSet();syncSetUI()});
$('ccTog')?.addEventListener('pointerdown',e=>{e.stopPropagation();toggleCC()});
$('ccMinus')?.addEventListener('pointerdown',e=>{e.stopPropagation();stepCC(-10)});
$('ccPlus')?.addEventListener('pointerdown',e=>{e.stopPropagation();stepCC(10)});
$('radPrev')?.addEventListener('pointerdown',e=>{e.stopPropagation();shiftRadio(-1)});
$('radPlay')?.addEventListener('pointerdown',e=>{e.stopPropagation();playRadio()});
$('radNext')?.addEventListener('pointerdown',e=>{e.stopPropagation();shiftRadio(1)});
$('sideHud')?.addEventListener('pointerdown',e=>e.stopPropagation());
document.querySelectorAll('.dm-btn').forEach(b=>b.addEventListener('pointerdown',e=>{e.stopPropagation();setDriveMode(b.dataset.dmode)}));
document.querySelectorAll('.map-btn').forEach(b=>b.addEventListener('pointerdown',e=>{e.stopPropagation();selectMap(b.dataset.map)}));
document.querySelectorAll('.car-btn').forEach(b=>b.addEventListener('pointerdown',e=>{e.stopPropagation();selectCar(b.dataset.car)}));
if(SET.car==='porsche')selectCar('porsche');
$('addLocalBtn')?.addEventListener('pointerdown',e=>{e.stopPropagation();$('localSongs')?.click()});
$('addLocalSet')?.addEventListener('pointerdown',e=>{e.stopPropagation();$('localSongs')?.click()});
$('localSongs')?.addEventListener('change',e=>{e.stopPropagation();addLocalSongs(e.target.files);e.target.value=''});
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.code==='Escape'&&G.cfgOpen){toggleCfg(false);return}
  if(e.code==='KeyO'&&!e.repeat){toggleCfg();return}
  const dm=e.code.match(/^(?:Digit|Numpad)([0-4])$/);if(dm){setDiff(DIFF_KEYS[+dm[1]],G.mode=='play');return}
  if(G.cfgOpen)return;
  if(/^(Arrow|Space)/.test(e.code))e.preventDefault();
  const first=G.mode=='demo';wake();if(!e.repeat&&!first){if(e.code=='KeyC')G.view=(G.view+1)%3,G.cut=true;if(e.code=='KeyR')reset();if(e.code=='KeyX')toggleCC();if(e.code=='Equal'||e.code=='NumpadAdd')stepCC(10);if(e.code=='Minus'||e.code=='NumpadSubtract')stepCC(-10)}K[e.code]=1
});
addEventListener('keyup',e=>K[e.code]=0);addEventListener('blur',()=>{for(const k in K)K[k]=0});$('c').addEventListener('pointerdown',wake);
const spray=(c,dt)=>{const s=Math.abs(c.vF);if(s<7)return;const rate=Math.min(1,s/45);for(const[k,q]of c.v.wheels.entries()){if(k<2)continue;if(R()<dt*46*rate){const p=q.h.getWorldPosition(v1);const sm=c.drift>.2;fx.add(p.x+(R()-.5)*.3,p.y-.15,p.z+(R()-.5)*.3,c.vx*.42+(R()-.5)*2.4,1.1+R()*1.5,c.vz*.42+(R()-.5)*2.4,{l:.7+R()*.6,s:.45,w:2.7,a:(sm?.34:NIGHT?.34:.13)*rate,c:NIGHT?[.17,.165,.17]:sm?[.82,.76,.68]:[.86,.76,.62],dr:1.7,g:.8})}
  if(R()<dt*5*rate){if(NIGHT)continue;const p=q.h.getWorldPosition(v1);const o=R();fx.add(p.x,p.y-.1,p.z,c.vx*.5+(R()-.5)*4,1.5+R()*2.6,c.vz*.5+(R()-.5)*4,{l:1.4+R(),s:.10,a:1,c:o<.5?[.5,.19,.03]:[.52,.34,.06],dr:1.4,g:3,k:2})}}};
const v1=new T.Vector3(),v2=new T.Vector3(),v3=new T.Vector3(),n1=new T.Vector3();
// steam from the street
const vents=[];if(NIGHT)for(let s=60,k=0;s<LEN-40;s+=88+(k*37%50),k++){const o=at(s/DS,[-5.4,3.4,-1.8,6.2][k%4],{});vents.push({x:o.x,z:o.z,y:baseY(o.x,o.z),c:[[.30,.22,.15],[.17,.21,.27],[.27,.15,.22],[.24,.22,.20]][k%4]})}
// ---- crashes ----
const loose=[];const toss=(c,g,off,h,m,kx,ky,kz,sp)=>{ // a part leaves the car and becomes a solid piece
  const r=c.v.root;r.updateMatrixWorld();const b=new Body(Math.max(h.x*.9,.05),Math.max(h.y*.9,.04),Math.max(h.z*.9,.05),m,null,{e:.22,mu:.5});b.p.copy(off).applyMatrix4(c.v.body.matrixWorld);b.q.copy(r.quaternion);b.v.set(c.vx*.86+kx,ky,c.vz*.86+kz);b.w.set(R()-.5,R()-.5,R()-.5).multiplyScalar(sp);nearest(b.p.x,b.p.z,c.t.i,b.t);scene.add(g);loose.push({g,b,t:16});if(loose.length>26){const o=loose.shift();scene.remove(o.g)}};
const part=(c,w,kx=0,ky=2,kz=0)=>{if(c===me&&SET.car==='porsche'&&CAR_STATE.porsche)return;if(w.startsWith('lamp')){if(c.v.shell.gone.has(w))return;c.v.shell.drop(w,1);c[w]=0;const p=c.v.body.localToWorld(v1.set(w=='lampL'?-.68:.68,.55,-1.95));bits.burst(0,p.x,p.y,p.z,c.vx,1.5,c.vz,16,.035);snd?.glass?.(.35);return}
  if(w.startsWith('win')){if(c.v.shell.gone.has(w))return;c.v.shell.drop(w,1);const p=c.v.body.localToWorld(v1.set(w=='winL'?-.66:w=='winR'?.66:0,1,w=='winB'?1.3:.1));bits.burst(0,p.x,p.y,p.z,c.vx,1.5,c.vz,46,.04);snd?.glass?.(.8);return}
  const d=c.v.shell.drop(w);if(!d)return;toss(c,d.g,d.c,d.h,8,kx+(R()-.5)*3,ky+R()*2.5,kz+(R()-.5)*3,16);snd?.crunch?.(.3)};
const wheelOff=(c,k)=>{if(c===me&&SET.car==='porsche'&&CAR_STATE.porsche)return;const w=c.v.wheels[k];if(!w.h.visible)return;const g=new T.Group(),q=w.h.clone();q.position.set(0,0,0);g.add(q);w.h.visible=false;toss(c,g,w.h.position.clone(),v1.set(.15,.34,.34).clone(),14,(R()-.5)*8,3+R()*4,(R()-.5)*8,20)};
function mend(c){c.v.shell.repair();c.dmg=0;c.rb=null;c.lampL=c.lampR=1;c.v.wheels.forEach(w=>{w.h.visible=true;w.bent=0});if(c.v.bar)c.v.bar.g.visible=true;c.v.root.quaternion.identity();if(c===me&&SET.car==='porsche'&&CAR_STATE.porsche)hideBMW(true)}
// a car leaves the ground: from now on it is a free body
function launch(c,ux,uz,vn,ox,oz){if(c.rb)return;c.pose(rt);const b=new Body(.92,.55,2.1,1.35,CAR_PTS,{e:.18,mu:.62});b.q.copy(c.v.root.quaternion);b.p.set(c.x,baseY(c.x,c.z)+.52,c.z);const up=cl(vn*.13,1.2,5.6);b.v.set(c.vx,up,c.vz);const side=Math.sign((oz-c.z)*ux-(ox-c.x)*uz)||1;b.w.set(uz*vn*.085,c.spin*1.1+side*vn*.05,-ux*vn*.085).addScaledVector(v1.set((R()-.5),(R()-.5)*.6,(R()-.5)),1.6);Object.assign(b.t,c.t);c.rb=b;c.air=0}
function land(c){return(x,y,z,h,sl,s,vw)=>{ // each time the body touches the road or a rail while tumbling
  const now=G.t;if(now-(c.lh||0)>.05&&h>1.5){c.lh=now;const l=c.v.root.worldToLocal(v1.set(x,y,z)).clone(),d=v2.set(-l.x,.35-l.y,-l.z*.4).normalize().clone();c.v.shell.dent(l,d,cl(h*.028,.03,.24),.75+R()*.35);sparks.burst(x,y+.04,z,c.vx*.8,1,c.vz*.8,Math.min(90,h*5+sl*2|0),.8+h*.05);if(h>2.5){snd?.crunch(cl(h/12,.15,1),c===me?1:18/(18+Math.hypot(x-me.x,z-me.z)));shakeAt(x,z,h/14)}if(h>3.5&&R()<.7){const o=['hood','bumF','bumR','wing','winL','winR','winB','mirL','mirR','doorL','doorR'];part(c,o[R()*o.length|0],0,2,0)}if(h>5.5&&R()<.35)wheelOff(c,R()*4|0);if(s)w.bend(x,z,-tr.tz[c.t.i]*s,tr.tx[c.t.i]*s,cl(vw*.05,.05,.4),3)}
  else if(sl>5&&R()<.25)sparks.burst(x,y+.03,z,c.vx*.75,.5,c.vz*.75,3,.5)}}
const shakeAt=(x,z,h)=>{const d=Math.hypot(x-me.x,z-me.z);if(d<30)G.shake=Math.max(G.shake,Math.min(1.1,h*(1-d/34)))};
// the damage one car takes at a world point, pushed along (ux,uz)
function harm(c,ox,oz,ux,uz,dv,vn){c.v.root.updateMatrixWorld();const s=Math.sin(c.yaw),k=Math.cos(c.yaw);let l,d;if(c.rb){l=c.v.root.worldToLocal(new T.Vector3(ox,c.rb.p.y,oz));d=new T.Vector3(ux,0,uz).applyQuaternion(c.rb.q.clone().conjugate())}else{const x=ox-c.x,z=oz-c.z;l=new T.Vector3(x*k-z*s,.42+R()*.18,x*s+z*k);d=new T.Vector3(ux*k-uz*s,0,ux*s+uz*k)}
  // move the contact to the skin of the car
  const soft=c===me?.5:1;const q=Math.max(Math.abs(l.x)/.97,Math.abs(l.z)/2.2,.2);l.x/=q;l.z/=q;const f=cl(vn*.0145,.012,.36);c.v.shell.dent(l,d,f*soft,cl(.55+vn*.035,.55,1.35),cl(.25+vn*.05,0,1));const df=getDiff();c.dmg=Math.min(1.2,c.dmg+vn*(c===me?.0027*df.meDmg:c.pk?.0058*df.copDmg:.013*df.copDmg));c.kick=(c.kick||0);c.pv+=-d.z*dv*.045;c.rv+=d.x*dv*.055*-1;c.hv+=Math.min(1.1,dv*.05);
  if(c===me)vn*=.62;const kx=-ux*vn*.12,kz=-uz*vn*.12,F=l.z<-1.5,B=l.z>1.5,Sd=l.x<0?'L':'R';
  if(F){if(vn>5)part(c,l.x<-.25?'lampL':l.x>.25?'lampR':R()<.5?'lampL':'lampR');if(vn>12){part(c,'lampL');part(c,'lampR')}if(vn>9)part(c,'bumF',kx,1.5,kz);if(vn>16)part(c,'hood',kx,5,kz);const w=c.v.wheels[l.x<0?0:1];if(vn>8)w.bent=Math.min(1,(w.bent||0)+vn*.03)}
  else if(B){if(vn>8)part(c,'bumR',kx,1.5,kz);if(vn>10)part(c,'wing',kx,4,kz);if(vn>9)part(c,'winB')}
  else{if(vn>4)part(c,'mir'+Sd,kx,2,kz);if(vn>7)part(c,'win'+Sd);if(vn>13)part(c,'door'+Sd,kx,2,kz)}
  if(vn>24&&R()<.5)wheelOff(c,(F?0:2)+(l.x<0?0:1));}
function hitCars(a,b,ox,oz,bx,bz,vn,da,db){if(vn<1.1)return;const now=G.t;if(now-(a.lc||0)<.07&&now-(b.lc||0)<.07&&vn<8)return;a.lc=b.lc=now;const y=Math.max(baseY(ox,oz)+.45,((a.rb?a.rb.p.y:0)+(b.rb?b.rb.p.y:0))/2),mx=(a.vx+b.vx)/2,mz=(a.vz+b.vz)/2;
  harm(a,ox,oz,-bx,-bz,da,vn);harm(b,ox,oz,bx,bz,db,vn);sparks.burst(ox,y,oz,mx,.8,mz,Math.min(260,8+vn*8|0),.7+vn*.035);if(vn>4)bits.burst(1,ox,y,oz,mx,1.5,mz,Math.min(40,vn*1.6|0),.05,3+vn*.12);if(vn>6)bits.burst(2,ox,y,oz,mx,1.5,mz,Math.min(20,vn|0),.035,3+vn*.1);
  if(vn>7)for(let i=0;i<Math.min(9,vn*.4);i++)fx.add(ox+(R()-.5),y,oz+(R()-.5),mx*.5+(R()-.5)*5,1+R()*2,mz*.5+(R()-.5)*5,{l:.8+R(),s:.5,w:2.6,a:.22,c:NIGHT?[.11,.105,.11]:[.5,.47,.43],dr:2,g:-.3});
  {const nr=a===me||b===me?1:18/(18+Math.hypot(ox-me.x,oz-me.z));snd?.crunch(cl(vn/22,.12,1),nr);if(vn>7)snd?.glass(cl(vn/25,.1,1),nr)}if(a===me||b===me){G.shake=Math.max(G.shake,cl(vn/20,.08,1.1));G.jolt=cl(vn/26,0,1)}
  for(const[c,u,o]of[[a,-1,b],[b,1,a]])if(c!==me&&!c.rb&&(vn>(c.parked?13:18)||c.dmg>=1)){launch(c,bx*u,bz*u,Math.max(vn,9),ox,oz);if(vn>15||o===me)G.cine=Math.max(G.cine||0,.55);if(o===me||c.pk)down(c,vn)}
  if((a===me||b===me)&&!me.rb){const dm=a===me?da:db;if(me.dmg>=1&&dm>5||dm>36){const u=a===me?-1:1;launch(me,bx*u,bz*u,vn,ox,oz);wrecked((a===me?b:a).parked?'block':(a===me?b:a).rb?'tumbler':'car',dm,me.dmg)}}}
function down(c,vn){if(c.out||c.civ)return;c.out=1;const n=c.pk?500:350,k=Math.round((n+vn*12)/50)*50;G.cash+=k;G.takes=(G.takes||0)+1;pop(c.pk?'Police car wrecked':'Roadblock smashed','+'+k,'gold');if(c.pk){c.wait=getDiff().respawn;G.heat=Math.min(5,G.heat+1);G.esc=0}}
function wrecked(...y){if(G.over)return;(G.why||=[]).push(y);G.over=3.6;G.cine=1;pop('Wrecked','','red');snd?.crunch(1)}
function railHit(c,s,vn,nx,nz){const i=c.t.i,e=Math.sin(c.yaw)*tr.tx[i]*0;const f=[-Math.sin(c.yaw),-Math.cos(c.yaw)],fr=(f[0]*nx+f[1]*nz)>0?1:-1,al=Math.min(1,Math.abs(f[0]*nx+f[1]*nz)*3),rx=-f[1],rz=f[0],sd=(rx*nx+rz*nz)>0?1:-1;const x=c.x+f[0]*fr*al*2+rx*sd*.92,z=c.z+f[1]*fr*al*2+rz*sd*.92;const y=baseY(x,z)+.6;if(G.t-(c.lr||0)<.06&&vn<5)return;c.lr=G.t;harm(c,x,z,-nx,-nz,vn*.6,vn*.85);sparks.burst(x,y,z,c.vx*.9,.8,c.vz*.9,Math.min(160,8+vn*9|0),.7+vn*.04);if(vn>3)w.bend(x,z,nx,nz,cl(vn*.035,.03,.45),1.6+vn*.09);snd?.crunch(cl(vn/18,.1,1));if(c===me){G.shake=Math.max(G.shake,cl(vn/15,.05,1));if((vn>33||me.dmg>=1&&vn>6)&&!me.rb){launch(me,-nx,-nz,vn*.8,x,z);wrecked('rail',vn,me.dmg)}}else if(c.pk&&(vn>20||c.dmg>=1)&&!c.rb){launch(c,-nx,-nz,vn,x,z);down(c,vn)}}
all.forEach(c=>c.rail=railHit);
function flying(c,dt){const b=c.rb;b.step(dt,land(c));if(Math.abs(b.t.lat)>13||!isFinite(b.p.x)){const o=at(b.t.i,Math.sign(b.t.lat)*7,{});b.p.set(o.x,baseY(o.x,o.z)+1,o.z);b.v.multiplyScalar(.2)}c.x=b.p.x;c.z=b.p.z;c.vx=b.v.x;c.vz=b.v.z;Object.assign(c.t,b.t);const f=v1.set(0,0,-1).applyQuaternion(b.q);if(Math.hypot(f.x,f.z)>.35)c.yaw=Math.atan2(-f.x,-f.z);c.vF=c.vx*-Math.sin(c.yaw)+c.vz*-Math.cos(c.yaw);c.wr+=c.vF*dt;c.yr=0;c.spin=0;c.brake=0;c.scrape=0;c.drift=0;
  if(R()<dt*26&&c.dmg>.3){const p=c.v.body.localToWorld(v1.set((R()-.5)*.8,.75,-1.4));fx.add(p.x,p.y,p.z,c.vx*.3+(R()-.5),1.2+R(),c.vz*.3+(R()-.5),{l:1.6+R(),s:.35,w:1.5,a:.26,c:NIGHT?[.10,.10,.105]:[.6,.6,.6],dr:1,g:-.7})}}
function step(dt){ G.t+=dt;me.dmg=Math.max(0,me.dmg-dt*.012);
  const L=K.ArrowLeft||K.KeyA?1:0,Rr=K.ArrowRight||K.KeyD?1:0; let c;
  if(G.mode=='demo'||G.auto){drive(me,Math.sin(G.t*.23)*2.6*(Math.abs(((blockAt-me.t.i+N)%N)-20)<90?0:1),G.autoV||58,inp);c=inp;const da=((blockAt-me.t.i+N)%N)*DS;if(da<130)c.steer=drive(me,0,58,ai).steer}
  else{c=inp;const gp=SET.input!=='kb'?readPad():null;if(G.cfgOpen&&(G.t%1<.02))updatePadUI();
    const kThr=K.ArrowUp||K.KeyW?1:0,kBrk=K.ArrowDown||K.KeyS?1:0,kStr=Rr-L;
    const manThr=Math.max(kThr,gp?gp.throttle:0),manBrk=Math.max(kBrk,gp?gp.brake:0);
    c.hand=!!K.Space||!!(gp&&gp.hand);
    const ccYield=manBrk>.05||c.hand;
    const ccThr=(CC.on&&!ccYield)?cl(((CC.kmh/3.6)-me.vF)*.25,0,1):0;
    c.throttle=Math.max(manThr,ccThr);
    c.brake=manBrk;
    const rawStr=gp&&Math.abs(gp.steer)>0?gp.steer:kStr;
    c.steer=cl(rawStr*SET.sens,-1.75,1.75);
    c.nitro=(!!(K.ShiftLeft||K.ShiftRight)||!!(gp&&gp.nitro))&&G.nitro>.02;
    if(!c.steer&&!c.hand&&me.vF>8&&SET.input==='kb'){const i=W(me.t.i+4),y=Math.atan2(-tr.tx[i],-tr.tz[i])-me.yaw,a=Math.atan2(Math.sin(y),Math.cos(y));if(Math.abs(a)<.5)me.yaw+=a*Math.min(1,dt*.5)}}   // gentle help to stay with the road
  G.nitro=cl(G.nitro+(c.nitro&&c.throttle?-dt/4.5:dt/11*(me.drift>.18?3:1)),0,1); me.thr+=((c.throttle||0)-(me.thr||0))*Math.min(1,dt*10); if(!isFinite(me.thr))me.thr=0;
  if(me.rb)flying(me,dt);else me.step(dt,c); {let n=0;const near=me.rb||G.over?1:0;for(const c of pack){if(!c.on)continue;if(c.rb){flying(c,dt);continue}const role=n==0?1:n==1?0:2;n++;if(!G.hunt){c.step(dt,{throttle:0,brake:.4,steer:0});continue}
      const cb=((blockAt-c.t.i+N)%N)*DS;c.hold=cb<170;police(c,me,dt,ai,role,pack,near,getDiff());if(c.hold){const th=ai.throttle,br=ai.brake,i=pack.indexOf(c);c.lt+=cl(Math.sin(blockAt)*.8-c.lt,-6*dt,6*dt);const ahead=pack.some(o=>o!==c&&o.on&&!o.rb&&gap(c,o)>0&&gap(c,o)<9)||gap(c,me)>-2&&gap(c,me)<9;drive(c,c.lt,95,ai);ai.throttle=ahead?0:th;ai.brake=ahead?.3:br}c.step(dt,ai)}
    let q=chase,d=chase.on?Math.hypot(chase.x-me.x,chase.z-me.z)-(chase.rb?-60:4):1e9;for(const c of pack){if(!c.on)continue;const e=Math.hypot(c.x-me.x,c.z-me.z)+(c.rb?60:0);if(e<d){d=e;q=c}}G.cop=chase=q}
  block.forEach(b=>b.rb?flying(b,dt):b.step(dt,{}));
  const tOn=SET.traffic?SET.trafCount:0;
  for(let i=0;i<traffic.length;i++){
    const tc=traffic[i];if(i>=tOn){if(tc.on)off(tc);continue}
    if(!tc.on){placeTraffic(tc,i);continue}
    if(tc.rb){flying(tc,dt);const gd=gap(tc,me);if(gd>95||gd<-230)placeTraffic(tc,i,true);continue}
    const gd=gap(tc,me);tc.stuckT=Math.abs(tc.vF)<2.2?(tc.stuckT||0)+dt:0;
    if(gd>95||gd<-230||tc.stuckT>3.2||tc.dmg>=.95){placeTraffic(tc,i,true);continue}
    let want=Math.min(56,tc.cruise*SET.trafSpeed);
    for(const o of all){if(o===tc||!o.on||o.rb)continue;const q=gap(tc,o);if(q>0&&q<18&&Math.abs(tc.t.lat-o.t.lat)<2.2)want=Math.min(want,Math.max(5,o.vF-2))}
    drive(tc,tc.lane,want,ai);tc.step(dt,ai);
  }
  for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++){const a=all[i],b=all[j];if(a.on===0||b.on===0)continue;if(a.rb&&a.rb.p.y-baseY(a.x,a.z)>1.5||b.rb&&b.rb.p.y-baseY(b.x,b.z)>1.5)continue;bump(a,b,hitCars)}
  for(const q of all){if(q.on===0)continue;if(q.scrape>.6&&Math.abs(q.vF)>4&&!q.rb){const i=q.t.i,s=q.side,x=q.x-tr.tz[i]*s*.93,z=q.z+tr.tx[i]*s*.93;if(R()<dt*90)sparks.burst(x-Math.sin(q.yaw)*(R()*3-1.5),baseY(x,z)+.5+R()*.25,z-Math.cos(q.yaw)*(R()*3-1.5),q.vx*.8,.4,q.vz*.8,2+Math.abs(q.vF)*.06|0,.55);if(G.t-(q.ls||0)>.12){q.ls=G.t;const sd=(Math.cos(q.yaw)*-tr.tz[i]*s-Math.sin(q.yaw)*tr.tx[i]*s)>0?1:-1;q.v.shell.dent(v1.set(sd*.96,.4+R()*.35,R()*3.6-1.8).clone(),v2.set(-sd,0,0).clone(),.012,.5,.3)}}q.hit=0;if(!q.rb)spray(q,dt);
    if(q.dmg>.55&&!q.rb&&R()<dt*30*(q.dmg-.3)){const p=q.v.body.localToWorld(v1.set((R()-.5)*.7,.8,-1.5));fx.add(p.x,p.y,p.z,q.vx*.55+(R()-.5),1.2+R(),q.vz*.55+(R()-.5),{l:1+R(),s:.3,w:1.8,a:.2*q.dmg,c:NIGHT?[.12,.12,.13]:[.7,.7,.7],dr:1,g:-.6})}}
  props.step(dt,all,(n,b,sp,c)=>{const q=cl(sp/60,.1,.6);if(n=='board'||n=='lamp')bits.burst(n=='lamp'?0:1,b.p.x,b.p.y,b.p.z,c.vx,2,c.vz,5,.04);if(n=='drum'||n=='board'){snd?.thump(q);if(c===me)G.shake=Math.max(G.shake,q*.35)}else snd?.thump(q*.35);if(c===me&&G.mode=='play'){G.cash+=n=='lamp'||n=='leg'?0:10}});
  for(let i=loose.length;i--;){const o=loose[i];o.t-=dt;o.b.step(dt,(x,y,z,h,sl)=>{if(h>2||sl>9&&R()<.2){sparks.burst(x,y+.02,z,o.b.v.x*.8,.5,o.b.v.z*.8,Math.min(14,h*2+2|0),.5);if(h>3)snd?.thump(.12)}});if(o.t<0){scene.remove(o.g);loose.splice(i,1)}}
  sparks.step(dt);bits.step(dt);
  if(NIGHT)for(const v of vents){const x=v.x-me.x,z=v.z-me.z;if(x*x+z*z<8100&&R()<dt*13)fx.add(v.x+(R()-.5)*.5,v.y+.1,v.z+(R()-.5)*.5,(R()-.5)*.5+.5,1.3+R()*.9,(R()-.5)*.5,{l:2.2+R()*1.6,s:.5,w:1.25,a:.17,c:v.c,dr:.5,g:-.12})}
  // roadblock moves ahead once passed
  const noPol=!!getDiff().noPolice;const db=((me.t.i-blockAt+N)%N)*DS; if(!noPol&&db>140&&db<LEN*.5){if(G.mode=='play'&&!G.over&&!block.some(b=>b.out)){G.cash+=250;pop('Roadblock cleared','+250')}block.forEach(b=>b.out=0);setBlock(me.t.i+Math.round((getDiff().blockMin+R()*getDiff().blockVar)/DS))}
  // caught or away
  const d=Math.hypot(chase.x-me.x,chase.z-me.z); if(G.mode=='play'&&!G.over&&!noPol){
    if(G.hunt){const df=getDiff();G.bust=cl(G.bust+(Math.abs(me.vF)<7&&d<11&&!chase.rb?dt/df.bustTime:-dt/2.5),0,1);G.esc=cl(G.esc+(d>df.escDist?dt/df.escTime:-dt/2),0,1);if(G.bust>=1){G.over=3.6;G.busted=1;pop('Busted','','red')}
      if(G.esc>=1){G.hunt=false;G.esc=0;G.next=df.nextHunt;G.cash+=1000;pop('Escaped','+1000','gold');pack.forEach(c=>c.rb||off(c))}
      let on=0;for(const c of pack){if(c.on&&!c.rb){on++;if(Math.abs(gap(c,me))>95){c.lost=(c.lost||0)+dt;if(c.lost>2.5){c.lost=0;join(c,G.side=!G.side)}}else c.lost=0}}
      for(const c of pack)if(on<packN()&&(!c.on||c.rb)){c.wait=(c.wait||0)-dt;if(c.wait<0){join(c,G.side=!G.side);on++;pop(G.side?'Unit joining ahead':'New unit on your tail','')}}}
    else{G.next-=dt;if(G.next<0){G.hunt=true;G.esc=0;join(pack[0],1);join(pack[1],0);pop('They found you','','')}}}
  else if(G.mode=='demo')for(const c of pack)if(c.on&&!c.rb&&Math.abs(gap(c,me))>70)c.put(me.t.i-8,-2.5+c.id*5,0,me.vF);
  if(G.over){G.over-=dt;if(G.over<=0){G.over=0;if(G.busted){G.busted=0;G.cash=Math.floor(G.cash/2);reset()}else{const i=me.t.i;mend(me);me.put(i+3,0,0,22);pack.forEach((c,k)=>{if(c.on&&!c.rb&&G.hunt)c.put(i-6-k*4,k%2?3:-3,0,22)});G.cut=true;G.bust=0}}}
  
  fx.step(dt);
}
const q1=new T.Quaternion(),mt=new T.Matrix4(),one=new T.Vector3(1,1,1),cp=new T.Vector3(),cq={x:0,z:0,h:0,f:62,r:0};
// ---- camera ----
function camera(dt,rt){ const sp=Math.abs(me.vF),f=v1.set(-Math.sin(me.yaw),0,-Math.cos(me.yaw)),y=baseY(me.x,me.z);const vd=v2.set(me.vx,0,me.vz);if(sp>4)vd.normalize().multiplyScalar(me.vF<0?-1:1);else vd.copy(f);
  const look=K.KeyB?-1:1; if(G.shot){G.shot(cam,me,rt);cam.updateMatrixWorld();return}
  if(G.mode=='demo'){const k=Math.floor(rt/6.5)%4,u=(rt%6.5)/6.5;if(k!==G.dk){G.dk=k;G.cut=true;at(me.t.i+55,k==1?-7.4:7.4,G.da={})}
    if(k==0){const a=me.yaw+2.55+u*.5;cp.set(me.x+Math.sin(a)*6.2,y+.75,me.z+Math.cos(a)*6.2);cam.position.copy(cp);cam.lookAt(me.x,y+.75,me.z);cam.fov=44}
    else if(k==1||k==3){cam.position.set(G.da.x,baseY(G.da.x,G.da.z)+(k==1?.7:3.4),G.da.z);cam.lookAt(me.x,y+.6,me.z);cam.fov=cl(1400/Math.max(18,cam.position.distanceTo(me.v.root.position)*1.0)*.5+16,22,60)}
    else{const a=me.yaw+.35-u*.7;cam.position.set(me.x+Math.sin(a)*7.5,y+2.1,me.z+Math.cos(a)*7.5);cam.lookAt(me.x+f.x*4,y+.9,me.z+f.z*4);cam.fov=58}
    cam.updateProjectionMatrix();cam.updateMatrixWorld();return}
  const dst=[4.75,6.8,-.35][G.view]+sp*.010,hh=[1.42,2.25,1.12][G.view];
  if(G.cut){cq.x=f.x;cq.z=f.z;cq.h=y;cq.f=62}
  const m=v3.copy(f).lerp(vd,.55).normalize(),k=1-Math.exp(-dt*(G.view==2?30:6.5));cq.x+=(m.x-cq.x)*k;cq.z+=(m.z-cq.z)*k;const l=Math.hypot(cq.x,cq.z);const dx=G.view==2?f.x:cq.x/l,dz=G.view==2?f.z:cq.z/l;cq.h+=(y-cq.h)*(1-Math.exp(-dt*12));
  G.shake*=Math.exp(-dt*5);const b=(sp/80)**2*.018+G.shake*.16,n=(a,s)=>Math.sin(rt*a+s)*Math.sin(rt*a*.61+s*2);
  cam.position.set(me.x-dx*dst*look+n(47,1)*b,cq.h+hh+n(53,4)*b,me.z-dz*dst*look+n(43,7)*b); const ty=cq.h+(G.view==2?1.05:.98);cam.up.set(0,1,0);cam.lookAt(me.x+dx*look*(G.view==2?20:5),ty+(baseY(me.x+dx*12,me.z+dz*12)-y)*.4,me.z+dz*look*(G.view==2?20:5));
  cq.r+=(cl((me.yr||0)*me.vF*.0011,-.035,.035)-cq.r)*k;cam.rotateZ(cq.r+n(39,2)*G.shake*.02);const tf=58+20*Math.min(1,sp/80)**1.6+(inp.nitro&&inp.throttle?9:0);cq.f+=(tf-cq.f)*(1-Math.exp(-dt*3.5));cam.fov=cq.f;cam.updateProjectionMatrix();cam.updateMatrixWorld()}
// ---- wet road mirror ----
const oq={},refP=new T.Vector3(),tv=new T.Vector3(),M4=new T.Matrix4();
function mirror(){ const n=U.uPN.value,p=U.uPP.value;const f=cam.getWorldDirection(v1);p.set(cam.position.x+f.x*9,0,cam.position.z+f.z*9);p.y=baseY(p.x,p.z);baseN(p.x,p.z,n);const e=1.0;n.x*=e;n.z*=e;n.normalize();
  const ref=(v)=>{const d=2*n.dot(tv.copy(v).sub(p));return v.addScaledVector(n,-d)};refP.copy(cam.position);const la=v2.copy(cam.position).add(f);ref(refP);ref(la);rc.position.copy(refP);const up=v3.set(0,1,0).transformDirection(cam.matrixWorld);const d=2*up.dot(n);up.addScaledVector(n,-d).negate();rc.up.copy(up);rc.lookAt(la);rc.near=cam.near;rc.far=1400;rc.projectionMatrix.copy(cam.projectionMatrix);rc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);rc.updateMatrixWorld();
  U.uRM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
  rd.setRenderTarget(RT);rd.clear();rd.render(scene,rc)}
// ---- one picture ----
const inCar=c=>{const x=cam.position.x-c.x,z=cam.position.z-c.z,s=Math.sin(c.yaw),k=Math.cos(c.yaw),al=-x*s-z*k,lt=x*k-z*s;return Math.abs(al)<2.7&&Math.abs(lt)<1.35};const lam=[];let level=2;const LV=[[1600,4],[1330,4],[1080,4],[920,4],[800,4],[680,2],[560,2]];
function size(){const [h,ms]=G.res||LV[level],a=innerWidth/innerHeight,H=Math.round(Math.min(h,innerHeight*devicePixelRatio)),Wd=Math.round(H*a);post.size(Wd,H,ms);U.uH.value=H;cam.aspect=a;const rw=Math.max(64,Wd>>1),rh=Math.max(64,H>>1);if(RT.width!=rw||RT.height!=rh)RT.setSize(rw,rh)}
function draw(rt,dt){ size();camera(dt,rt);U.uT.value=rt;
  if(SET.car==='porsche'&&CAR_STATE.porsche){CAR_STATE.porsche.visible=true;for(const pw of CAR_STATE.wheels){pw.spinGrp.rotation.x=-(me.wr||0);if(pw.front)pw.steerGrp.rotation.y=(me.steer||0)}}all.forEach(c=>{c.pose(rt);c.v.root.visible=c===me||c.on!==0&&Math.hypot(c.x-me.x,c.z-me.z)<330&&(G.shot||G.mode=='demo'||!inCar(c))}); props.flush(rt);sparks.flush();bits.flush();for(const o of loose){o.g.position.copy(o.b.p);o.g.quaternion.copy(o.b.q)}
  // lamps
  lam.length=0;const glow=(c,x,y,z,col,s,face)=>{const p=v1.set(x,y,z);c.v.body.localToWorld(p);let k=1;if(face){v2.set(0,0,face).transformDirection(c.v.root.matrixWorld);v3.copy(cam.position).sub(p).normalize();k=Math.pow(Math.max(0,v2.dot(v3)),1.6)}if(k>.02)lam.push([[p.x,p.y,p.z],[col[0]*k,col[1]*k,col[2]*k,s]])};
  all.forEach(c=>c.v.root.updateMatrixWorld()); let li=0; cops.forEach((c,ci)=>{const on=c.on!==0&&(!c.pk||G.hunt),a=Math.sin(rt*5.4+ci*1.9),r=c.lr=on?cl(.5+a*1.1,0,1):0,b=c.lb=on?cl(.5-a*1.1,0,1):0,hz=cl((Math.hypot(c.x-cam.position.x,c.z-cam.position.z)-4)/22,.10,1);c.v.bar.R.emissiveIntensity=r*9+.3;c.v.bar.B.emissiveIntensity=b*11+.3;if(r>.02)glow(c,-.3,1.25,.18,[4*r*hz,.3*r*hz,.1*r*hz],.8);if(b>.02)glow(c,.3,1.25,.18,[.3*b*hz,.8*b*hz,4.6*b*hz],.8);
    if(c.on!==0)for(const s of[-1,1]){if(s<0?c.lampL:c.lampR)glow(c,s*.66,.62,-1.78,[1.7,1.55,1.3],.5,-1);glow(c,s*.55,.66,2.05,c.brake?[2,.12,.05]:[.6,.04,.02],.5,1)}});
  const near=cops.slice().sort((a,b)=>Math.hypot(a.x-cam.position.x,a.z-cam.position.z)-Math.hypot(b.x-cam.position.x,b.z-cam.position.z));pl.forEach((l,i)=>{let c=l.car;const far=q=>Math.hypot(q.x-cam.position.x,q.z-cam.position.z),o=pl[1-i].car,q=near.find(n=>n!==o);if(!c||c.on===0||q!==c&&far(q)<far(c)-8){c=l.car=q;l.pw=0}l.pw=Math.min(1,(l.pw||0)+dt*1.6);const lit1=c.on!==0&&c.lr+c.lb>.01?l.pw:0,r=c.lr||0,b=c.lb||0;l.intensity=lit1*(NIGHT?11:40);if(NIGHT){U.uPo.value[i].set(c.x,baseY(c.x,c.z)+1.7,c.z,1);U.uPc.value[i].set(.12+r,.10,.12+b*1.2).multiplyScalar(lit1*.17);for(let j=0;j<2;j++){const m=turn[i*2+j];m.visible=c.on!==0&&(!c.pk||G.hunt);m.position.set(c.x+(j?.3:-.3)*Math.cos(c.yaw),baseY(c.x,c.z)+1.36,c.z-(j?.3:-.3)*Math.sin(c.yaw));m.rotation.set(.03,rt*(j?-2.4:2.4)+j*2+i,0)}}l.color.setRGB(.15+r,.14,.15+b);l.position.set(c.x,baseY(c.x,c.z)+1.7,c.z)});
  if(NIGHT){all.forEach((c,i)=>{if(i<U.uCs.value.length)U.uCs.value[i].set(c.x,c.z,c.yaw,c.rb?c.v.root.position.y:baseY(c.x,c.z))});const L=w.town.lamps,k=Math.round((me.t.i+(G.shot?0:4))*DS/31);{const cd=cam.getWorldDirection(v1),i=me.t.i,sg=cd.x*tr.tx[i]+cd.z*tr.tz[i]<0?-1:1;for(let j=0;j<8;j++){const q=L[((k+sg*(j-1))%L.length+L.length)%L.length];U.uLs.value[j].set(q.hx,q.hy,q.hz,1)}}for(let j=0;j<3;j++){const q=L[((k-1+j)%L.length+L.length)%L.length],l=lit[j];l.position.set(q.hx,q.hy-.3,q.hz);l.color.setRGB(...q.c);l.intensity=34}
    [me,chase].forEach((c,j)=>{const s=beam[j],f=-Math.sin(c.yaw),z=-Math.cos(c.yaw),y=baseY(c.x,c.z);s.position.set(c.x+f*2.2,y+.72,c.z+z*2.2);const tx=c.x+f*22,tz=c.z+z*22;s.target.position.set(tx,baseY(tx,tz)-.2,tz);s.target.updateMatrixWorld();if(s.car!==c){s.car=c;s.pw=j?0:1}s.pw=Math.min(1,s.pw+dt*1.5);s.intensity=(j&&!G.hunt||c.rb?0:j?55:120)*s.pw*(c.lampL+c.lampR)/2;for(let e=0;e<2;e++){const m=cones[j*2+e],sd=e?.64:-.64;m.visible=!(j&&!G.hunt)&&!c.rb&&!!(e?c.lampR:c.lampL);m.position.set(c.x+f*2.05+sd*Math.cos(c.yaw),y+.62,c.z+z*2.05-sd*Math.sin(c.yaw));m.rotation.set(-.045,c.yaw,0)}if(!j){U.uHp.value.set(c.x,y+.6,c.z);U.uHd.value.set(f,0,z)}})
    const cv=U.uCV.value;if(G.cut||G.shot)cv.set(me.vx,0,me.vz);else cv.lerp(v1.set(me.vx,0,me.vz),.3)}
  for(const s of[-1,1]){glow(me,s*.66,.71,2.24,me.brake?[2.6,.16,.06]:[.6,.04,.02],me.brake?.6:.4,1);if(s<0?me.lampL:me.lampR)glow(me,s*.60,.54,-2.0,[1.3,1.25,1.2],.4,-1)}
  {const on=me.nitro&&me.thr>.3?1:0;if(!fire)fire=G.fire=new Fire(scene,me.v.body,[[-.43,.235,2.16],[.43,.235,2.16]]);if(me.gear>(fire.pg||1)&&me.thr>.4&&me.vF>8)fire.pop(.75);fire.pg=me.gear;if(me.thr<.25&&fire.th>.6&&me.rpm>.55)fire.pop(.9);fire.th=me.thr;fire.step(dt,on,me.yr,me.vF);
    if(fire.pw>.03&&sparks.f<.5){const p=me.v.body.localToWorld(v1.set(0,.45,3.0));sparks.lt.position.copy(p);sparks.lt.intensity=fire.pw*(5+3*R());for(const s of[-1,1])glow(me,s*.43,.25,2.4,[.42*fire.pw,.17*fire.pw,.06*fire.pw],.7,1)}}
  fx.lamps(lam);fx.flush();
  if(w.town){at(me.t.i,0,oq);const f=cam.getWorldDirection(v1);w.town.F.move(me.t.i*DS,w.town.len,f.x*oq.tx+f.z*oq.tz<0?-1:1)}
  // sun shadow follows the car, moved in whole pixels so edges don't crawl
  const tg=G.shot||G.mode=='demo'?v1.copy(me.v.root.position):v1.set(me.x-Math.sin(me.yaw)*26,0,me.z-Math.cos(me.yaw)*26);tg.y=baseY(tg.x,tg.z);const s=w.sun,px=124/2048;s.position.copy(SUN).multiplyScalar(200);s.target.position.set(0,0,0);M4.lookAt(s.position,s.target.position,cam.up.set(0,1,0));const X=v2.setFromMatrixColumn(M4,0),Y=v3.setFromMatrixColumn(M4,1);const a=tg.dot(X),b=tg.dot(Y);tg.addScaledVector(X,Math.round(a/px)*px-a).addScaledVector(Y,Math.round(b/px)*px-b);s.position.add(tg);s.target.position.copy(tg);s.updateMatrixWorld();s.target.updateMatrixWorld();
  for(const c of w.cards)c.visible=c.userData.c.center.distanceTo(cam.position)<c.userData.c.radius+118;
  rd.info.reset();mirror();rd.shadowMap.needsUpdate=true;rd.setRenderTarget(post.main);rd.clear();post.begin(cam);rd.render(scene,cam);post.finish(cam,SUN,{t:rt,cut:G.cut,mb:(NIGHT?.11:.62)*(G.mbk??1),boost:cl((Math.abs(me.vF)-45)/40,0,1)+(me.nitro?.5:0),slow:Math.max(G.slow,G.cs*.35||0)});G.cut=false}
// ---- screen ----
const hd=new Hud();
function hud(dt=.016){if(G.mode!='play')return;const d=Math.round(Math.hypot(chase.x-me.x,chase.z-me.z));hd.up({speed:Math.abs(me.vF)*3.6,rpm:me.rpm,gear:me.vF<-.5?'R':me.gear,nitro:G.nitro,boost:me.nitro&&me.thr>.3,hunt:G.hunt,dist:d,ahead:gap(me,chase)>8,bust:G.bust,esc:G.esc,heat:G.heat,cash:G.cash,takes:G.takes||0,dmg:me.dmg,x:me.x,z:me.z,yaw:me.yaw,i:me.t.i,cops:[...block.map(b=>({x:b.x,z:b.z,dead:!!b.rb})),...pack.filter(c=>c.on).map(c=>({x:c.x,z:c.z,chase:1,dead:!!c.rb}))],gx:(me.yr||0)*me.vF/22,gy:me.pitch*22,shake:G.shake,t:rt,pop:G.pop},dt)}
// ---- loop ----
let tk=false,last=0,acc=0,fr=0,ft=0,rt=0,raised=0,slow=0;
function sim(dt){const sl=K.KeyF&&G.mode=='play'&&G.slowE>.02;G.slowE=cl(G.slowE+(sl?-dt/4:dt/12),0,1);G.slow+=((sl?1:0)-G.slow)*Math.min(1,dt*7);G.cine=Math.max(0,(G.cine||0)-dt);G.cs=(G.cs||0)+((G.cine>0?1:0)-(G.cs||0))*Math.min(1,dt*(G.cine>0?22:4));const g=dt*(1-.68*G.slow)*(1-.74*G.cs);acc+=g;let n=0;while(acc>1/120&&n++<12){step(1/120);acc-=1/120}if(n>=12)acc=0;rt+=g;return g}
function frame(t){requestAnimationFrame(frame);const dt=Math.min(.1,(t-last)/1000);last=t;if(document.hidden)return;if(G.cfgOpen){if(SET.input!=='kb'&&Math.floor(t/300)!==G._gpT){G._gpT=Math.floor(t/300);updatePadUI()}return}const g=sim(dt);draw(rt,g);if(snd&&(tk=!tk))snd.up(me,G.hunt&&!chase.rb?[chase,near2()]:[near2()],rt,Math.max(G.slow,(G.cs||0)*.8));hud(dt);
  fr++;ft+=dt;if(ft>1){const f=fr/ft;$('fps').textContent=Math.round(f)+' fps';G.fps=f;if(document.hasFocus()){if(G.try){const q=G.try;G.try=0;if(f<q.f*1.07&&f>24){level=q.l;G.capped=1}} // fewer pixels did not help: the computer itself limits the rate (battery saver)
    else if(f<48&&!(G.capped&&f>27)){if(++slow>1&&level<LV.length-1){G.try={f,l:level};level++;slow=0}}else{slow=0;if(f>72&&level>0&&raised<3){level--;raised++}}}fr=ft=0}}
const near2=()=>block.reduce((a,b)=>Math.hypot(a.x-me.x,a.z-me.z)<Math.hypot(b.x-me.x,b.z-me.z)?a:b);
window.G=G;Object.assign(G,{sparks,bits,props,loose,launch,harm,part,hitCars,T,me,cop:chase,U,fx,scene,cam,pack,join,block,cam,rd,post,scene,w,fx,sim,draw,hud,K,setBlock,reset,U,at,tr,N,baseY,LV,setLevel:l=>level=l,wake,all});
if(TEST){G.ready=true;$('ld').remove()}else{ // show everything once behind the loading picture, so nothing has to be prepared in the middle of a crash
  const p=[me.x,baseY(me.x,me.z)+1,me.z];sparks.burst(...p,0,1,0,30);for(const k of[0,1,2])bits.burst(k,...p,0,1,0,6,.04);fx.add(...p,0,1,0,{l:1,s:.3,w:1,a:.2,c:[.1,.1,.1],dr:1,g:0});fx.step(.01);sparks.step(.01);bits.step(.01);
  for(const c of[me,chase]){const d=c.v.shell.drop('wing');if(d){scene.add(d.g);d.g.position.set(...p);draw(0,.016);scene.remove(d.g)}c.v.shell.repair()}
  for(let k=0;k<4;k++){G.shot=(q,m)=>{q.position.set(m.x,baseY(m.x,m.z)+3,m.z);q.lookAt(m.x+Math.sin(k*1.57)*9,baseY(m.x,m.z)+2,m.z+Math.cos(k*1.57)*9)};draw(0,.016)}G.shot=null;for(const q of sparks.d)q.l=0;for(const q of bits.d)q.l=0;for(const q of fx.d)q.l=0;G.cut=true;draw(0,.016);$('ld').classList.add('off');setTimeout(()=>$('ld').remove(),900);$('kb').classList.remove('off');requestAnimationFrame(t=>{last=t;frame(t)})}