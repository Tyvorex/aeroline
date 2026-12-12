// AEROLINE | World Flight — main
'use strict';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const BUILD='r1-first-light';
const $=id=>document.getElementById(id);
const flagOf=cc=>cc&&cc.length===2?String.fromCodePoint(...[...cc.toUpperCase()].map(ch=>0x1F1E6+ch.charCodeAt(0)-65)):'\u{1F3F3}\uFE0F';
const countryOf=c=>c.country||COUNTRIES[c.cc]||c.cc;
const flagWrap=c=>c.flag||flagOf(c.cc);
const canvas=$('c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);
let pixSteps=[Math.min(devicePixelRatio||1,2),1.5,1.25,1],pixIdx=0;
renderer.setPixelRatio(pixSteps[0]);

const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,0.5,120000);
const LMbuild=LM(THREE,mergeGeometries), Wr=WORLD(THREE,mergeGeometries);

// ---------- plane ----------
function buildPlane(){
 const L=[];const c=(h)=>new THREE.Color(h);
 function P(g,hex,x,y,z){const col=c(hex);const n=g.attributes.position.count;const a=new Float32Array(n*3);
  for(let i=0;i<n;i++){a[i*3]=col.r;a[i*3+1]=col.g;a[i*3+2]=col.b;}g.setAttribute('color',new THREE.BufferAttribute(a,3));
  g.translate(x,y,z);L.push(g);}
 const body='#f0ece2',teal='#1f8a8a',dk='#2a3138',glass='#7fc4d8';
 {const g=new THREE.CylinderGeometry(4.2,4.2,46,12);g.rotateX(Math.PI/2);P(g,body,0,0,0);}
 {const g=new THREE.ConeGeometry(4.2,14,12);g.rotateX(-Math.PI/2);P(g,glass,0,0,-30);}
 {const g=new THREE.ConeGeometry(4.0,10,12);g.rotateX(Math.PI/2);P(g,body,0,0.4,28);}
 // wings
 {const g=new THREE.BoxGeometry(52,1.1,10);P(g,teal,0,-1,-2);}
 {const g=new THREE.BoxGeometry(14,0.9,6);P(g,teal,0,3,26);}
 // tail fin
 {const g=new THREE.BoxGeometry(1.2,10,8);P(g,teal,0,6.5,26);}
 // engines
 [-13,13].forEach(x=>{const g=new THREE.CylinderGeometry(2.2,2.4,9,10);g.rotateX(Math.PI/2);P(g,dk,x,-3.4,-2);});
 // winglet tips
 [-26,26].forEach(x=>{const g=new THREE.BoxGeometry(1,4.5,5);P(g,teal,x,1.2,-3);});
 const geo=mergeGeometries(L,false);L.forEach(g=>g.dispose());
 const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));
 const grp=new THREE.Group();grp.add(m);
 // nav lights
 const nav=[[-26,1.5,-3,0xff4444],[26,1.5,-3,0x44ff66],[0,7,29,0xffffff]];
 nav.forEach(n=>{const s=new THREE.Mesh(new THREE.SphereGeometry(0.7,6,5),new THREE.MeshBasicMaterial({color:n[3]}));
  s.position.set(n[0],n[1],n[2]);grp.add(s);});
 return grp;}
const plane=buildPlane();scene.add(plane);

// ---------- persistent systems ----------
const sky=Wr.buildSky(scene);
const weatherFx=Wr.buildWeather(scene);

// ---------- state ----------
const S={
 mode:'loading', city:null, cityGroup:null, heightAt:null, pads:null,
 pos:new THREE.Vector3(), heading:0, pitch:0, roll:0, speed:0, throttle:0,
 onGround:true, crashed:false, vy:0,
 tz:null, weather:{kind:'clear',label:'Clear',temp:20,cover:0.2,wind:5,windDir:0},
 fpsAvg:60, calls:0, transition:0,
};
const input={pitch:0,roll:0,thrUp:false,thrDn:false,stick:{x:0,y:0,on:false}};

// ---------- weather / time ----------
async function fetchWeather(city){
 const url=`https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m&timezone=auto&forecast_days=1`;
 try{
  const r=await fetch(url,{signal:AbortSignal.timeout(7000)});
  const j=await r.json();
  S.tz=j.timezone||null;
  const cur=j.current||{};
  const code=cur.weather_code??0;
  const w=WMO[code]||['clear','Clear'];
  S.weather={kind:w[0],label:w[1],temp:Math.round(cur.temperature_2m??20),cover:(cur.cloud_cover??20)/100,
   wind:cur.wind_speed_10m??5,windDir:cur.wind_direction_10m??0};
 }catch(e){
  S.tz=null; // fallback: solar estimate
  S.weather={kind:'clear',label:'Clear',temp:22,cover:0.25,wind:6,windDir:0};
 }
 applyWeather();
 if(S.city&&document.getElementById('locCity').textContent)updateWeatherPanel();
}
function applyWeather(){
 const k=S.weather.kind;
 weatherFx.set(k,S.weather.cover,S.weather.wind,S.weather.windDir);
 const dim={clear:0,partly:0.15,cloudy:0.45,fog:0.5,drizzle:0.45,rain:0.55,snow:0.4,storm:0.65}[k]||0;
 S.weatherDim=dim;
 const fogNear={clear:9000,partly:8500,cloudy:7000,fog:260,drizzle:3400,rain:2800,snow:1400,storm:2400}[k]||9000;
 const fogFar={clear:42000,partly:40000,cloudy:32000,fog:3600,drizzle:15000,rain:12000,snow:8000,storm:10000}[k]||42000;
 S.fogNear=fogNear;S.fogFar=fogFar;
}
function cityLocalTime(){
 try{
  if(S.tz)return new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:S.tz}).format(new Date());
 }catch(e){}
 const d=new Date();const mins=d.getUTCMinutes()+d.getUTCHours()*60+Math.round(S.city.lon/15)*60;
 const h=((Math.floor(mins/60)%24)+24)%24,m=((mins%60)+60)%60;
 return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');
}

// ---------- city build ----------
const LANDMARK_SCALE={petra:2.2,colosseum:1.7,christ:2.4,opera:2,taj:1.7,goldengate:0.85,tablemountain:0.7,greatwall:1,pyramids:1.1};
function buildCity(city){
 if(S.cityGroup){scene.remove(S.cityGroup);
  S.cityGroup.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}});}
 const g=new THREE.Group();
 const terr=Wr.buildTerrain(city);
 g.add(terr.mesh);
 S.heightAt=terr.heightAt;S.pads=terr.pads;
 if(terr.water){
  const wg=new THREE.CircleGeometry(56000,40);wg.rotateX(-Math.PI/2);
  const wm=new THREE.Mesh(wg,new THREE.MeshLambertMaterial({color:0x3f7a9a,transparent:true,opacity:0.94}));
  wm.position.y=0.4;g.add(wm);}
 const blocks=Wr.buildCity(city,S.heightAt);if(blocks)g.add(blocks);
 const rw=Wr.buildRunways(city,S.pads);g.add(rw);
 const lmKey=city.landmark;let lm=null;if(lmKey==='generic')lm=LMbuild.generic(city.seed,city.cc);else if(LMbuild[lmKey])lm=LMbuild[lmKey](LANDMARK_SCALE[lmKey]||1);
 if(lm){lm.position.y=S.heightAt(0,0);g.add(lm);}
 S.cityGroup=g;scene.add(g);
 S.nightMeshes=[];g.traverse(o=>{if(o.userData&&o.userData.nightLights)S.nightMeshes.push(o.userData.nightLights);});
}
function spawnOnRunway(idx=0){
 const p=S.pads[idx];
 S.pos.set(p.x-p.dx*(p.len/2-260),p.y+4,p.z-p.dz*(p.len/2-260));
 S.heading=Math.atan2(p.dx,-p.dz);S.pitch=0;S.roll=0;S.speed=0;S.throttle=0;S.vy=0;
 S.onGround=true;S.crashed=false;
 $('crash').classList.add('hidden');
}
async function travelTo(cityId,runwayIdx=0){
 const city=CITIES.find(c=>c.id===cityId);if(!city)return;
 $('fade').classList.add('on');
 await new Promise(r=>setTimeout(r,420));
 S.city=city;
 buildCity(city);
 spawnOnRunway(runwayIdx);
 updateLocPanel();
 fetchWeather(city); // async, non-blocking
 sky.update(city.lat,city.lon,new Date(),S.weatherDim||0);
 S.mode='flying';
 $('globeWrap').classList.add('hidden');$('hud').classList.remove('hidden');$('loc').classList.remove('hidden');
 $('fade').classList.remove('on');
}

// ---------- HUD ----------
const WICON={clear:'☀️',partly:'⛅',cloudy:'☁️',fog:'🌫️',drizzle:'🌦️',rain:'🌧️',snow:'❄️',storm:'⛈️'};
function updateLocPanel(){
 const c=S.city;
 $('locCity').textContent=`${flagWrap(c)} ${c.name}, ${countryOf(c)}`;
 $('locLm').textContent='📍 '+(c.landmarkName||'City Center');
 updateWeatherPanel();
}
function updateWeatherPanel(){
 $('locWx').textContent=`${WICON[S.weather.kind]||'☀️'} ${S.weather.label} · ${S.weather.temp}°C`;
}
setInterval(()=>{if(S.city&&S.mode==='flying')$('locTime').textContent='🕐 '+cityLocalTime();},1000);

// ---------- flight model ----------
const VMAX=310,STALL=58;
function stepFlight(dt){
 if(S.crashed)return;
 const wind=S.weather.wind*0.28, wdir=S.weather.windDir*Math.PI/180;
 // throttle
 if(input.thrUp)S.throttle=Math.min(1,S.throttle+dt*0.5);
 if(input.thrDn)S.throttle=Math.max(0,S.throttle-dt*0.7);
 if(input.stick.on){S.throttle=Math.min(1,Math.max(0,S.throttle));}
 // target speed from throttle
 const target=S.throttle*VMAX;
 const accel=(target-S.speed)*(S.speed<target?0.14:0.09);
 S.speed+=accel*dt;
 if(S.onGround&&S.throttle<0.05)S.speed=Math.max(0,S.speed-30*dt); // brakes
 // controls
 const cp=Math.max(-1,Math.min(1,input.pitch+(input.stick.on?-input.stick.y:0)));
 const cr=Math.max(-1,Math.min(1,input.roll+(input.stick.on?input.stick.x:0)));
 const ctlAuth=Math.min(1,S.speed/70+ (S.onGround?0.3:0));
 S.pitch+=cp*1.05*ctlAuth*dt;
 S.roll+=cr*1.9*ctlAuth*dt;
 if(!cp&&!input.stick.on)S.pitch*=Math.pow(0.4,dt); // ease to level
 S.pitch=Math.max(-1.1,Math.min(0.95,S.pitch));
 S.roll=Math.max(-1.4,Math.min(1.4,S.roll));
 if(!cr&&!input.stick.on)S.roll*=Math.pow(0.25,dt);
 // turn from roll
 S.heading-=Math.sin(S.roll)*1.35*Math.min(1,S.speed/130)*dt;
 // stall
 const stalled=S.speed<STALL&&!S.onGround;
 if(stalled){S.pitch+=( -0.5-S.pitch)*1.2*dt;}
 // motion
 const ch=Math.cos(S.pitch),gspeed=S.speed*ch;
 let vx=Math.sin(S.heading)*gspeed, vz=-Math.cos(S.heading)*gspeed, vy=Math.sin(S.pitch)*S.speed;
 if(stalled)vy-=44*(1-S.speed/STALL);
 // wind drift aloft
 if(!S.onGround){vx+=Math.sin(wdir)*wind;vz+=-Math.cos(wdir)*wind;}
 S.pos.x+=vx*dt;S.pos.y+=vy*dt;S.pos.z+=vz*dt;
 S.vy=vy;
 if(S.pos.y>12000){S.pos.y=12000;S.pitch=Math.min(S.pitch,0);}
 // ground
 const gh=S.heightAt(S.pos.x,S.pos.z)+3.2;
 if(S.pos.y<=gh){
  S.pos.y=gh;
  if(S.onGround){
   // rolling: follow terrain runway flat; takeoff check
   if(S.speed>74&&cp>0.25){S.onGround=false;}
  }else{
   // touchdown / crash evaluation
   const onPad=padAt(S.pos.x,S.pos.z);
   const ok=onPad&&Math.abs(S.roll)<0.35&&vy>-14&&S.speed<135;
   if(ok){S.onGround=true;S.roll=0;S.pitch=0;flash('✅ Touchdown — '+onPad.name);}
   else crash();
  }
 }else if(S.pos.y>gh+6)S.onGround=false;
 // world edge
 if(Math.hypot(S.pos.x,S.pos.z)>19500){
  flash('🌍 Leaving '+S.city.name+' — open Map (M) to travel');
  S.heading+=Math.PI*dt*0.4; // gentle auto turn back
 }
}
function padAt(x,z){
 for(let i=0;i<S.pads.length;i++){const p=S.pads[i];
  const lx=(x-p.x)*p.dz-(z-p.z)*p.dx, lz=(x-p.x)*p.dx+(z-p.z)*p.dz;
  if(Math.abs(lx)<p.wid/2+20&&Math.abs(lz)<p.len/2+30)return{...p,idx:i,name:S.city.runways[i].name};}
 return null;
}
function crash(){
 S.crashed=true;S.speed=0;S.throttle=0;
 $('crash').classList.remove('hidden');
}
let flashT=null;
function flash(msg){const el=$('msg');el.textContent=msg;el.classList.remove('hidden');
 clearTimeout(flashT);flashT=setTimeout(()=>el.classList.add('hidden'),2600);}

// ---------- camera / render plane ----------
const camPos=new THREE.Vector3(),camTgt=new THREE.Vector3();
function updatePlaneVisual(dt){
 plane.position.copy(S.pos);
 plane.rotation.set(S.pitch,-S.heading,S.roll,'YXZ');
 const back=130+S.speed*0.35;
 const bx=S.pos.x-Math.sin(S.heading)*back*Math.cos(S.pitch*0.6);
 const bz=S.pos.z+Math.cos(S.heading)*back*Math.cos(S.pitch*0.6);
 const by=S.pos.y+34+Math.sin(S.pitch)*back*0.4;
 camPos.set(bx,by,bz);
 camera.position.lerp(camPos,1-Math.pow(0.0001,dt));
 camTgt.set(S.pos.x+Math.sin(S.heading)*220,S.pos.y+8+Math.sin(S.pitch)*120,S.pos.z-Math.cos(S.heading)*220);
 camera.lookAt(camTgt);
 camera.fov=62+S.speed/VMAX*14;camera.updateProjectionMatrix();
}

// ---------- globe map ----------
const globe={scene:new THREE.Scene(),cam:new THREE.PerspectiveCamera(42,innerWidth/innerHeight,0.1,100),
 rot:{x:0.35,y:2.2},markers:[],built:false,labels:[]};
function buildGlobe(){
 if(globe.built)return;globe.built=true;
 const tex=new THREE.CanvasTexture(Wr.globeTexture(GEO_RINGS));
 tex.colorSpace=THREE.SRGBColorSpace;
 const sph=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),new THREE.MeshLambertMaterial({map:tex}));
 globe.scene.add(sph);globe.sphere=sph;
 const rim=new THREE.Mesh(new THREE.SphereGeometry(1.045,32,24),new THREE.MeshBasicMaterial({color:0x9fd4e8,transparent:true,opacity:0.18,side:THREE.BackSide}));
 globe.scene.add(rim);
 globe.scene.add(new THREE.HemisphereLight(0xffffff,0x334455,1.15));
 const dl=new THREE.DirectionalLight(0xfff2dd,0.9);dl.position.set(2,1.4,1.6);globe.scene.add(dl);
 const wrap=$('globeLabels');
 globe.pos=[];
 const pts=new Float32Array(CITIES.length*3);
 CITIES.forEach((c,i)=>{
  const phi=(90-c.lat)*Math.PI/180,theta=(c.lon+180)*Math.PI/180;
  const p=new THREE.Vector3(-Math.sin(phi)*Math.cos(theta),Math.cos(phi),Math.sin(phi)*Math.sin(theta));
  globe.pos.push(p);pts.set([p.x,p.y,p.z],i*3);
 });
 const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(pts,3));
 globe.markerPts=new THREE.Points(mg,new THREE.PointsMaterial({color:0xffb040,size:0.025,sizeAttenuation:true}));
 sph.add(globe.markerPts);
 // label pool
 for(let i=0;i<14;i++){const el=document.createElement('button');el.className='glbl';el.style.display='none';wrap.appendChild(el);}
 // stars backdrop
 const n=300,pos=new Float32Array(n*3);
 for(let i=0;i<n;i++){const v=new THREE.Vector3().randomDirection().multiplyScalar(40);pos.set([v.x,v.y,v.z],i*3);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
 globe.scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:0.12})));
}
function selectCity(id){travelTo(id,0);}
function openGlobe(){
 buildGlobe();S.mode='globe';
 $('hud').classList.add('hidden');$('loc').classList.add('hidden');
 $('globeWrap').classList.remove('hidden');
 const c=S.city;if(c){globe.rot.y=-(c.lon+180)*Math.PI/180+Math.PI/2+Math.PI;globe.rot.x=Math.max(-1,Math.min(1,c.lat*Math.PI/180*0.9));}
}
function closeGlobe(){S.mode='flying';$('globeWrap').classList.add('hidden');
 if(S.city){$('hud').classList.remove('hidden');$('loc').classList.remove('hidden');}}
const ray=new THREE.Raycaster();const gMouse=new THREE.Vector2();
let gDrag=null;
$('globeWrap').addEventListener('pointerdown',e=>{gDrag={x:e.clientX,y:e.clientY,moved:0};});
addEventListener('pointermove',e=>{if(!gDrag)return;
 const dx=e.clientX-gDrag.x,dy=e.clientY-gDrag.y;gDrag.moved+=Math.abs(dx)+Math.abs(dy);
 globe.rot.y+=dx*0.005;globe.rot.x=Math.max(-1.2,Math.min(1.2,globe.rot.x+dy*0.005));
 gDrag.x=e.clientX;gDrag.y=e.clientY;});
addEventListener('pointerup',e=>{if(!gDrag)return;
 if(gDrag.moved<8&&S.mode==='globe'){
  gMouse.set((e.clientX/innerWidth)*2-1,-(e.clientY/innerHeight)*2+1);
  ray.setFromCamera(gMouse,globe.cam);
  ray.params.Points.threshold=0.035;
  const hits=ray.intersectObject(globe.markerPts);
  if(hits.length&&hits[0].index!=null)selectCity(CITIES[hits[0].index].id);}
 gDrag=null;});
function renderGlobe(t){
 globe.sphere.rotation.y=globe.rot.y;
 globe.sphere.rotation.x=globe.rot.x*0.6;
 globe.cam.position.set(0,0,3);globe.cam.lookAt(0,0,0);
 globe.cam.aspect=innerWidth/innerHeight;globe.cam.updateProjectionMatrix();
 renderer.render(globe.scene,globe.cam);
 const w=innerWidth,h=innerHeight;
 const q=new THREE.Quaternion().setFromEuler(globe.sphere.rotation);
 const wp=new THREE.Vector3();
 const cand=[];
 for(let i=0;i<globe.pos.length;i++){
  wp.copy(globe.pos[i]).applyQuaternion(q);
  if(wp.z<0.05)continue;
  const v=wp.clone().project(globe.cam);
  if(v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1)continue;
  const sx=(v.x*0.5+0.5)*w,sy=(-v.y*0.5+0.5)*h;
  const dc=(sx-w/2)*(sx-w/2)+(sy-h/2)*(sy-h/2);
  cand.push({i,sx,sy,dc});
 }
 cand.sort((a,b)=>a.dc-b.dc);
 const pool=$('globeLabels').children;
 for(let k=0;k<pool.length;k++){
  const el=pool[k];
  if(k<cand.length){
   const c=CITIES[cand[k].i];
   el.style.display='block';
   el.style.left=cand[k].sx+'px';el.style.top=cand[k].sy+'px';
   const txt=flagWrap(c)+' '+c.name;
   if(el.textContent!==txt){el.textContent=txt;el.onclick=()=>selectCity(c.id);}
  }else el.style.display='none';
 }
}

// ---------- input ----------
const keys={};
addEventListener('keydown',e=>{keys[e.code]=true;
 if(e.code==='KeyM'){S.mode==='globe'?closeGlobe():(S.mode==='flying'&&openGlobe());}
 if(e.code==='Escape'&&S.mode==='globe')closeGlobe();
 updKeys();});
addEventListener('keyup',e=>{keys[e.code]=false;updKeys();});
function updKeys(){
 input.pitch=(keys['ArrowUp']||keys['KeyW']?1:0)+(keys['ArrowDown']||keys['KeyS']?-1:0);
 input.roll=(keys['ArrowRight']||keys['KeyD']?-1:0)+(keys['ArrowLeft']||keys['KeyA']?1:0);
 input.thrUp=!!(keys['ShiftLeft']||keys['ShiftRight']||keys['KeyR']);
 input.thrDn=!!(keys['ControlLeft']||keys['ControlRight']||keys['KeyF']);
}
// touch stick
const stickEl=$('stick'),knobEl=$('knob');let stickId=null;
stickEl.addEventListener('pointerdown',e=>{stickId=e.pointerId;stickEl.setPointerCapture(stickId);input.stick.on=true;moveStick(e);});
stickEl.addEventListener('pointermove',e=>{if(e.pointerId===stickId)moveStick(e);});
function endStick(e){if(e.pointerId===stickId){stickId=null;input.stick.on=false;input.stick.x=0;input.stick.y=0;knobEl.style.transform='translate(-50%,-50%)';}}
stickEl.addEventListener('pointerup',endStick);stickEl.addEventListener('pointercancel',endStick);
function moveStick(e){
 const r=stickEl.getBoundingClientRect();
 let dx=(e.clientX-(r.left+r.width/2))/(r.width/2),dy=(e.clientY-(r.top+r.height/2))/(r.height/2);
 const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m;}
 input.stick.x=dx;input.stick.y=dy;
 knobEl.style.transform=`translate(calc(-50% + ${dx*44}px), calc(-50% + ${dy*44}px))`;
}
// throttle slider
const thrEl=$('thr');let thrId=null;
thrEl.addEventListener('pointerdown',e=>{thrId=e.pointerId;thrEl.setPointerCapture(thrId);moveThr(e);});
thrEl.addEventListener('pointermove',e=>{if(e.pointerId===thrId)moveThr(e);});
const endThr=e=>{if(e.pointerId===thrId)thrId=null;};
thrEl.addEventListener('pointerup',endThr);thrEl.addEventListener('pointercancel',endThr);
function moveThr(e){const r=thrEl.getBoundingClientRect();
 S.throttle=Math.max(0,Math.min(1,1-(e.clientY-r.top)/r.height));}
$('mapBtn').onclick=()=>{S.mode==='globe'?closeGlobe():openGlobe();};
$('closeGlobe').onclick=closeGlobe;
$('globeSearch').addEventListener('input',e=>{
 const q=e.target.value.trim().toLowerCase();const box=$('globeResults');
 box.innerHTML='';if(q.length<2)return;
 const hits=CITIES.filter(c=>c.name.toLowerCase().includes(q)||countryOf(c).toLowerCase().includes(q)).slice(0,10);
 hits.forEach(c=>{const b=document.createElement('button');b.className='gsr';
  b.textContent=`${flagWrap(c)} ${c.name}, ${countryOf(c)}`;b.onclick=()=>{e.target.value='';box.innerHTML='';selectCity(c.id);};
  box.appendChild(b);});
});
$('crashBtn').onclick=()=>spawnOnRunway(0);
$('menuBtn').onclick=()=>{$('menu').classList.remove('hidden');S.prevMode=S.mode;S.mode='menu';};
$('playBtn').onclick=()=>{$('menu').classList.add('hidden');S.mode=S.prevMode==='globe'?'globe':'flying';if(S.mode==='globe')$('globeWrap').classList.remove('hidden');};
$('globeFromMenu').onclick=()=>{$('menu').classList.add('hidden');openGlobe();};
// quality
$('qualBtn').onclick=()=>{pixIdx=(pixIdx+1)%pixSteps.length;renderer.setPixelRatio(pixSteps[pixIdx]);
 $('qualBtn').textContent='Quality: '+['High','Med','Low','Min'][pixIdx];};
// menu city grid with search
function renderCityGrid(q){
 const grid=$('cityGrid');grid.innerHTML='';
 const ql=(q||'').trim().toLowerCase();
 const list=ql?CITIES.filter(c=>c.name.toLowerCase().includes(ql)||countryOf(c).toLowerCase().includes(ql)):CITIES;
 list.slice(0,80).forEach(c=>{const b=document.createElement('button');b.className='mc';
  b.innerHTML=`<span>${flagWrap(c)}</span>${c.name}<small>${countryOf(c)}${c.landmarkName?' · '+c.landmarkName:''}</small>`;
  b.onclick=()=>{$('menu').classList.add('hidden');travelTo(c.id,0);};
  grid.appendChild(b);});
}
renderCityGrid('');
$('menuSearch').addEventListener('input',e=>renderCityGrid(e.target.value));

addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);});

// ---------- adaptive quality ----------
let fpsAcc=0,fpsN=0,fpsT=0;
function adapt(dt){fpsAcc+=1/Math.max(dt,1e-4);fpsN++;fpsT+=dt;
 if(fpsT>2.5){S.fpsAvg=fpsAcc/fpsN;fpsAcc=0;fpsN=0;fpsT=0;
  if(S.fpsAvg<38&&pixIdx<pixSteps.length-1){pixIdx++;renderer.setPixelRatio(pixSteps[pixIdx]);}
  else if(S.fpsAvg>57&&pixIdx>0){pixIdx--;renderer.setPixelRatio(pixSteps[pixIdx]);}}}

// ---------- main loop ----------
const clock=new THREE.Clock();
let hudT=0;
function loop(){
 requestAnimationFrame(loop);
 const dt=Math.min(clock.getDelta(),0.05);
 const t=clock.elapsedTime;
 if(S.mode==='globe'){renderGlobe(t);return;}
 if(S.mode==='menu'||S.mode==='loading'){renderer.render(scene,camera);return;}
 stepFlight(dt);
 updatePlaneVisual(dt);
 sky.update(S.city.lat,S.city.lon,S.nowOverride||new Date(),S.weatherDim||0);
 if(S.fogNear){scene.fog.near=S.fogNear;scene.fog.far=S.fogFar*(1-sky.night*0.35);}
 weatherFx.update(dt,{x:S.pos.x,y:S.pos.y,z:S.pos.z},t);
 const nl=sky.night;S.nightMeshes.forEach(p=>{p.material.opacity=nl;p.visible=nl>0.03;});
 adapt(dt);
 hudT+=dt;if(hudT>0.12){hudT=0;
  $('speed').textContent=Math.round(S.speed*3.6);
  $('alt').textContent=Math.round(Math.max(0,S.pos.y-S.heightAt(S.pos.x,S.pos.z)));
  $('hdg').textContent=String(((Math.round(S.heading*180/Math.PI)%360)+360)%360).padStart(3,'0')+'°';
  $('thrFill').style.height=(S.throttle*100)+'%';
  S.calls=renderer.info.render.calls;
 }
 renderer.render(scene,camera);
}

// ---------- boot ----------
const tips=['Tip: pull back on the stick to climb','Tip: Shift/R = throttle up, Ctrl/F = down',
 'Tip: M opens the planet — tap any city to fly there','Tip: land slow, level and lined up with the runway',
 'Real local time and live weather in every city'];
$('tip').textContent=tips[(Math.random()*tips.length)|0];
let prog=0;const progTick=setInterval(()=>{prog=Math.min(90,prog+7);$('bar').style.width=prog+'%';},120);
async function boot(){
 const params=new URLSearchParams(location.search);
 const startCity=params.get('city')||'paris';
 S.city=CITIES.find(c=>c.id===startCity)||CITIES[0];
 buildCity(S.city);
 spawnOnRunway(0);
 updateLocPanel();
 sky.update(S.city.lat,S.city.lon,new Date(),0);
 fetchWeather(S.city);
 clearInterval(progTick);$('bar').style.width='100%';
 await new Promise(r=>setTimeout(r,350));
 $('loading').classList.add('hidden');
 $('hud').classList.remove('hidden');$('loc').classList.remove('hidden');
 S.mode='flying';
 // expose for testing
 window.__aero={S,renderer,CITIES,travelTo,openGlobe,spawnOnRunway,build:BUILD,setNow:d=>{S.nowOverride=d;}};
 loop();
}
boot();
