// AEROLINE world — terrain, sky, cities, runways, weather, globe
'use strict';
function WORLD(THREE,mergeGeometries){
 const W={};
 // seeded rng
 function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
 // value noise
 function makeNoise(rng){const g=new Float32Array(256*256);for(let i=0;i<g.length;i++)g[i]=rng();
  return function(x,y){const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;
   const s=(a,b)=>g[((a&255)<<8)|(b&255)];const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
   return s(xi,yi)*(1-u)*(1-v)+s(xi+1,yi)*u*(1-v)+s(xi,yi+1)*(1-u)*v+s(xi+1,yi+1)*u*v;};}
 function fbm(noise,x,y,oct){let a=0,f=1,amp=1,tot=0;for(let i=0;i<oct;i++){a+=noise(x*f,y*f)*amp;tot+=amp;f*=2.1;amp*=.5;}return a/tot;}

 // ---------- Terrain ----------
 W.buildTerrain=function(city){
  const SIZE=48000,RES=140,rng=mulberry(city.seed*7919+13),noise=makeNoise(rng);
  const coast=city.coast; // bearing of water from center
  const coastDir=coast==null?null:[Math.sin(coast*Math.PI/180),-Math.cos(coast*Math.PI/180)]; // unit vec toward water (x east, z south)
  const coastDist=7000+(city.seed%5)*900;
  function rawH(x,z){
   const d=Math.hypot(x,z);
   let h=0;const b=city.biome;
   const n=fbm(noise,x*0.00012+50,z*0.00012+50,4);
   const n2=fbm(noise,x*0.00045+9,z*0.00045+9,3);
   if(b==='temperate')h=n*90+n2*25;
   else if(b==='desert'||b==='desertcoast')h=n*45+n2*14;
   else if(b==='desertmount')h=n*420+Math.max(0,n2-.45)*300;
   else if(b==='canyon')h=n*60+n2*18;
   else if(b==='coastcity')h=n*70+n2*20;
   else if(b==='tropicmount')h=n*720+Math.max(0,n2-.4)*420;
   else if(b==='dry')h=n*55+n2*16;
   else if(b==='snow')h=n*80+n2*22;
   else if(b==='tropics')h=n*120+n2*30;
   else h=n*380+Math.max(0,n2-.42)*260; // drymount
   h*=Math.min(1,d/5200); // flatten downtown bowl
   if(coastDir){const t=(x*coastDir[0]+z*coastDir[1])/coastDist; // >1 toward water
    if(t>0.55){const k=Math.min(1,(t-0.55)/0.5);h=h*(1-k)-(34*k);}}
   if(b==='canyon'){const cd=Math.hypot(x*0.9,z+400); if(cd<2600){const k=1-cd/2600;h+=k*k*260;}} // canyon walls around treasury
   return h;}
  // runway pads: flatten
  const pads=city.runways.map(r=>{const a=r.h*Math.PI/180;return{x:r.x*1000,z:r.z*1000,dx:Math.sin(a),dz:-Math.cos(a),len:2600,wid:70,y:0};});
  // first pass center height
  let base=rawH(0,0); for(const p of pads)p.y=rawH(p.x,p.z)*0.6+base*0.4+2;
  base=rawH(0,0);
  function heightAt(x,z){let h=rawH(x,z);
   const dC=Math.hypot(x,z); if(dC<2600){const k=1-dC/2600;const sm=k*k*(3-2*k);h=h*(1-sm)+(base+2)*sm;}
   for(const p of pads){const lx=(x-p.x)*p.dz-(z-p.z)*p.dx, lz=(x-p.x)*p.dx+(z-p.z)*p.dz; // lz along runway
    if(Math.abs(lz)<p.len/2+180&&Math.abs(lx)<p.wid/2+180){
     const kx=Math.max(0,1-Math.max(0,Math.abs(lx)-p.wid/2)/180),kz=Math.max(0,1-Math.max(0,Math.abs(lz)-p.len/2)/180);
     const k=Math.min(kx,kz);const sm=k*k*(3-2*k);h=h*(1-sm)+p.y*sm;}}
   return h;}
  const geo=new THREE.PlaneGeometry(SIZE,SIZE,RES,RES);geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position;const colors=new Float32Array(pos.count*3);
  const c=new THREE.Color(),c2=new THREE.Color();
  const pal={temperate:['#6f9a58','#87ac66','#5a8a4c'],desert:['#d9b878','#cfa968','#e2c488'],desertcoast:['#d9b878','#cfa968','#e2c488'],
   desertmount:['#c9a068','#a8845c','#d9b878'],canyon:['#c08055','#a96a42','#d99a6c'],
   coastcity:['#7fa060','#92b070','#6a9054'],tropicmount:['#5a8a4c','#4a7a40','#6f9a58'],
   dry:['#b89a68','#a88a58','#c8aa78'],drymount:['#a8906a','#98805c','#b8a078'],snow:['#dfe6ec','#cfd8e2','#eef2f6'],tropics:['#4f8a44','#5f9a50','#447a3c']}[city.biome];
  const water=city.coast!=null;
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);const h=heightAt(x,z);pos.setY(i,h);
   const n=fbm(noise,x*0.002,z*0.002,2);
   if(water&&h<0.5)c.set('#c2b490');else{c.set(pal[0]).lerp(c2.set(pal[1]),n);if(h>200)c.lerp(c2.set(pal[2]),Math.min(1,(h-200)/500));}
   if(h>700)c.lerp(c2.set('#e8e4da'),Math.min(1,(h-700)/400)); // snow caps
   colors[i*3]=c.r;colors[i*3+1]=c.g;colors[i*3+2]=c.b;}
  geo.setAttribute('color',new THREE.BufferAttribute(colors,3));geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));mesh.matrixAutoUpdate=false;
  return{mesh,heightAt,pads,water};
 };

 // ---------- City blocks ----------
 W.buildCity=function(city,heightAt){
  const rng=mulberry(city.seed*104729+7);const L=[],lights=[];
  const pal=city.biome==='snow'?['#e8e4da','#d8dce0','#c8d0d8','#b8c0c8']:city.biome.includes('desert')||city.biome==='canyon'||city.biome==='dry'
   ?['#d9c9a3','#c9b890','#e0d0a8','#b8a480']:['#e8e0cc','#d0c8b4','#c0d0d8','#a8b8c0','#d8cfc0'];
  const coastDir=city.coast==null?null:[Math.sin(city.coast*Math.PI/180),-Math.cos(city.coast*Math.PI/180)];
  const dense=city.biome==='coastcity';
  for(let gx=-14;gx<=14;gx++)for(let gz=-14;gz<=14;gz++){
   const x=gx*170+(rng()-.5)*60,z=gz*170+(rng()-.5)*60,d=Math.hypot(x,z);
   if(d>4700||d<380)continue; if(rng()<0.25)continue;
   if(coastDir&&(x*coastDir[0]+z*coastDir[1])>4300)continue;
   const h0=heightAt(x,z);if(h0<2)continue;
   const cen=1-d/4700;let hgt;
   if(dense)hgt=18+Math.pow(cen,2.2)*340*rng()+rng()*30;
   else hgt=10+Math.pow(cen,2)*120*rng()+rng()*16;
   const w=34+rng()*50,dep=34+rng()*50;
   const col=pal[(rng()*pal.length)|0];
   const g=new THREE.BoxGeometry(w,hgt,dep);g.rotateY(rng()*Math.PI);g.translate(x,h0+hgt/2-1,z);
   const c=new THREE.Color(col);const n=g.attributes.position.count;const arr=new Float32Array(n*3);
   for(let i=0;i<n;i++){arr[i*3]=c.r;arr[i*3+1]=c.g;arr[i*3+2]=c.b;}
   g.setAttribute('color',new THREE.BufferAttribute(arr,3));L.push(g);
   const nl2=1+((rng()*3)|0);
   for(let k=0;k<nl2;k++){const la=rng()*Math.PI*2,lr=w*0.42;lights.push([x+Math.cos(la)*lr,h0+hgt*(0.25+rng()*0.65),z+Math.sin(la)*lr]);}
  }
  if(!L.length)return null;
  const geo=mergeGeometries(L,false);L.forEach(g=>g.dispose());
  const mesh=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));mesh.matrixAutoUpdate=false;
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(lights.flat(),3));
  const pts=new THREE.Points(pg,new THREE.PointsMaterial({color:0xffd9a0,size:13,transparent:true,opacity:0,depthWrite:false}));
  mesh.userData.nightLights=pts;mesh.add(pts);return mesh;
 };

 // ---------- Runways ----------
 W.buildRunways=function(city,pads){
  const group=new THREE.Group();const L=[],mark=[],lights=[];
  pads.forEach((p,idx)=>{
   const g=new THREE.BoxGeometry(p.wid,1.2,p.len);g.translate(0,0.6,0);
   const c=new THREE.Color('#3f464d');const n=g.attributes.position.count;const arr=new Float32Array(n*3);
   for(let i=0;i<n;i++){arr[i*3]=c.r;arr[i*3+1]=c.g;arr[i*3+2]=c.b;}g.setAttribute('color',new THREE.BufferAttribute(arr,3));
   const rot=new THREE.Matrix4().makeRotationY(Math.atan2(p.dx,-p.dz));
   const tr=new THREE.Matrix4().makeTranslation(p.x,p.y,p.z);g.applyMatrix4(tr.multiply(rot));L.push(g);
   // markings in runway local space then transform
   const mk=[];for(let z=-p.len/2+120;z<p.len/2-100;z+=180){const m=new THREE.BoxGeometry(2.2,0.3,70);m.translate(0,1.4,z);mk.push(m);}
   [-1,1].forEach(e=>{const m=new THREE.BoxGeometry(p.wid*0.6,0.3,12);m.translate(0,1.4,e*(p.len/2-90));mk.push(m);
    for(let k=-2;k<=2;k++){const b=new THREE.BoxGeometry(3,0.3,26);b.translate(k*p.wid*0.11,1.4,e*(p.len/2-40));mk.push(b);}});
   mk.forEach(m=>{const cm=new THREE.Color('#e8e8e0');const nn=m.attributes.position.count;const aa=new Float32Array(nn*3);
    for(let i=0;i<nn;i++){aa[i*3]=cm.r;aa[i*3+1]=cm.g;aa[i*3+2]=cm.b;}m.setAttribute('color',new THREE.BufferAttribute(aa,3));
    m.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.atan2(p.dx,-p.dz)).premultiply(new THREE.Matrix4().makeTranslation(p.x,p.y,p.z)));mark.push(m);});
   for(let z=-p.len/2;z<=p.len/2;z+=130){[-1,1].forEach(s=>{
    const lx=s*(p.wid/2+3),wx=p.x+lx*p.dz+z*p.dx,wz=p.z-lx*p.dx+z*p.dz;lights.push([wx,p.y+2.5,wz]);});}
  });
  const geo=mergeGeometries(L,false);const m1=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));group.add(m1);
  const mg=mergeGeometries(mark,false);const m2=new THREE.Mesh(mg,new THREE.MeshBasicMaterial({vertexColors:true}));group.add(m2);
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(lights.flat(),3));
  const pts=new THREE.Points(pg,new THREE.PointsMaterial({color:0x9fd8ff,size:10,transparent:true,opacity:0,depthWrite:false}));
  pts.visible=false;group.userData.nightLights=pts;group.add(pts);
  [m1,m2,pts].forEach(m=>m.matrixAutoUpdate=false);
  return group;
 };

 // ---------- Sky / sun / stars ----------
 W.buildSky=function(scene){
  const cvs=document.createElement('canvas');cvs.width=4;cvs.height=256;const ctx=cvs.getContext('2d');
  const tex=new THREE.CanvasTexture(cvs);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(60000,20,14),new THREE.MeshBasicMaterial({map:tex,side:THREE.BackSide,fog:false,depthWrite:false}));
  sky.renderOrder=-10;scene.add(sky);
  const sun=new THREE.Mesh(new THREE.SphereGeometry(1800,12,10),new THREE.MeshBasicMaterial({color:0xfff2cc,fog:false}));
  scene.add(sun);
  const moon=new THREE.Mesh(new THREE.SphereGeometry(900,12,10),new THREE.MeshBasicMaterial({color:0xd8dce8,fog:false}));
  scene.add(moon);
  const stN=700,sp=new Float32Array(stN*3);const sr=mulberry(42);
  for(let i=0;i<stN;i++){const t=sr()*Math.PI*2,p=Math.acos(sr()*2-1),r=55000;
   sp[i*3]=r*Math.sin(p)*Math.cos(t);sp[i*3+1]=Math.abs(r*Math.cos(p))*0.9+3000;sp[i*3+2]=r*Math.sin(p)*Math.sin(t);}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
  const stars=new THREE.Points(sg,new THREE.PointsMaterial({color:0xffffff,size:90,sizeAttenuation:true,transparent:true,opacity:0,fog:false,depthWrite:false}));
  scene.add(stars);
  const dir=new THREE.DirectionalLight(0xffffff,1.1);scene.add(dir);scene.add(dir.target);
  const amb=new THREE.HemisphereLight(0xbfd8e8,0x8a7a5a,0.7);scene.add(amb);
  scene.fog=new THREE.Fog(0xcfe0ea,9000,42000);
  function lerp3(a,b,t){return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];}
  const api={night:0,sunElev:0};
  // civilDate: Date object shifted to city's civil time; lat/lon for sun geometry
  api.update=function(lat,lon,dateUTC,weatherDim){
   // solar geometry from UTC + longitude
   const doy=(Date.UTC(dateUTC.getUTCFullYear(),dateUTC.getUTCMonth(),dateUTC.getUTCDate())-Date.UTC(dateUTC.getUTCFullYear(),0,0))/864e5;
   const decl=-23.44*Math.cos((doy+10)/365*2*Math.PI)*Math.PI/180;
   const utcH=dateUTC.getUTCHours()+dateUTC.getUTCMinutes()/60+dateUTC.getUTCSeconds()/3600;
   const solarH=utcH+lon/15;const H=(solarH-12)*15*Math.PI/180;
   const phi=lat*Math.PI/180;
   const elev=Math.asin(Math.sin(phi)*Math.sin(decl)+Math.cos(phi)*Math.cos(decl)*Math.cos(H));
   const az=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(phi)-Math.tan(decl)*Math.cos(phi));
   api.sunElev=elev*180/Math.PI;
   const day=Math.min(1,Math.max(0,(elev+0.06)/0.25));
   const dusk=Math.max(0,1-Math.abs(elev+0.02)/0.14);
   api.night=1-day;
   // sky gradient
   let top=lerp3([0.05,0.08,0.16],[0.29,0.62,0.85],day),bot=lerp3([0.10,0.11,0.20],[0.75,0.87,0.93],day);
   if(dusk>0){top=lerp3(top,[0.35,0.25,0.45],dusk*0.7);bot=lerp3(bot,[0.98,0.62,0.35],dusk*0.85);}
   const dim=weatherDim||0;top=lerp3(top,[0.45,0.5,0.55],dim*day);bot=lerp3(bot,[0.62,0.66,0.68],dim*day);
   const gr=ctx.createLinearGradient(0,0,0,256);
   const hex=v=>'#'+v.map(x=>Math.round(Math.min(1,Math.max(0,x))*255).toString(16).padStart(2,'0')).join('');
   gr.addColorStop(0,hex(top));gr.addColorStop(0.55,hex(lerp3(top,bot,0.55)));gr.addColorStop(0.8,hex(bot));gr.addColorStop(1,hex(bot));
   ctx.fillStyle=gr;ctx.fillRect(0,0,4,256);tex.needsUpdate=true;
   const R=52000,sx=R*Math.cos(elev)*Math.sin(az+Math.PI),sy=R*Math.sin(elev),sz=R*Math.cos(elev)*Math.cos(az+Math.PI);
   sun.position.set(sx,Math.max(sy,-8000),sz);
   sun.material.color.setHex(dusk>0.25?0xffb060:0xfff2cc);
   moon.position.set(-sx,Math.max(-sy,-4000),-sz);
   stars.material.opacity=api.night*0.9*(1-(weatherDim||0));
   dir.position.set(sx*0.01,Math.max(sy*0.01,300),sz*0.01);
   dir.intensity=0.25+day*1.05;dir.color.setHex(dusk>0.3?0xffc890:0xfff4e0);
   amb.intensity=0.25+day*0.55;
   const fogC=lerp3([0.07,0.09,0.15],bot,day);
   scene.fog.color.setRGB(fogC[0],fogC[1],fogC[2]);
   return api;};
  api.sky=sky;return api;
 };

 // ---------- Weather visuals ----------
 W.buildWeather=function(scene){
  const group=new THREE.Group();scene.add(group);
  // clouds: soft puffs on shared sprite texture
  const cvs=document.createElement('canvas');cvs.width=cvs.height=128;const ctx=cvs.getContext('2d');
  const gr=ctx.createRadialGradient(64,64,8,64,64,62);gr.addColorStop(0,'rgba(255,255,255,0.95)');gr.addColorStop(0.6,'rgba(255,255,255,0.55)');gr.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gr;ctx.fillRect(0,0,128,128);
  const ctex=new THREE.CanvasTexture(cvs);
  const clouds=[];
  for(let i=0;i<46;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:ctex,transparent:true,opacity:0.85,depthWrite:false,fog:false}));
   const sc=900+Math.random()*1900;s.scale.set(sc,sc*0.42,1);
   s.position.set((Math.random()-.5)*46000,650+Math.random()*1250,(Math.random()-.5)*46000);
   s.userData.v=2+Math.random()*5;group.add(s);clouds.push(s);}
  // rain/snow points
  function precip(n,size,col,op){const p=new Float32Array(n*3);
   for(let i=0;i<n;i++){p[i*3]=(Math.random()-.5)*900;p[i*3+1]=Math.random()*700;p[i*3+2]=(Math.random()-.5)*900;}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));
   const m=new THREE.Points(g,new THREE.PointsMaterial({color:col,size,transparent:true,opacity:op,depthWrite:false}));
   m.visible=false;group.add(m);return m;}
  const rain=precip(1400,2.2,0xaac4dd,0.55),snow=precip(900,3.4,0xffffff,0.85);
  const api={clouds,rain,snow,group,kind:'clear',cover:0.3,wind:5,windDir:0,flash:0};
  api.set=function(kind,cover,wind,windDir){api.kind=kind;api.cover=cover;api.wind=wind;api.windDir=windDir;
   const show=Math.round(clouds.length*Math.min(1,cover*1.15+ (kind==='storm'?0.4:0)));
   clouds.forEach((c,i)=>{c.visible=i<show;
    c.material.color.setHex(kind==='storm'?0x8a8f9a:(kind==='rain'||kind==='snow'||kind==='drizzle')?0xbfc6cf:0xffffff);});
   rain.visible=(kind==='rain'||kind==='drizzle'||kind==='storm');
   snow.visible=(kind==='snow');};
  api.update=function(dt,cam,t){
   const wvx=Math.sin(api.windDir*Math.PI/180)*api.wind*0.28,wvz=-Math.cos(api.windDir*Math.PI/180)*api.wind*0.28;
   for(const c of clouds){if(!c.visible)continue;c.position.x+=(c.userData.v+wvx)*dt;c.position.z+=wvz*dt;
    if(c.position.x>24000)c.position.x=-24000;if(c.position.x<-24000)c.position.x=24000;
    if(c.position.z>24000)c.position.z=-24000;if(c.position.z<-24000)c.position.z=24000;}
   for(const m of [rain,snow]){if(!m.visible)continue;m.position.set(cam.x,(cam.y||400)-350,cam.z);
    const p=m.geometry.attributes.position;const spd=m===rain?-420:-60;
    for(let i=0;i<p.count;i++){let y=p.getY(i)+spd*dt;if(y<-40)y=700;p.setY(i,y);}p.needsUpdate=true;}
   if(api.kind==='storm'){api.flash-=dt;if(api.flash<0){api.flash=3+Math.random()*9;
     if(Math.random()<0.5){const f=new THREE.PointLight(0xcfd8ff,0,0,0);f.position.set(cam.x+(Math.random()-.5)*8000,2500,cam.z+(Math.random()-.5)*8000);
      f.intensity=8e7;group.add(f);setTimeout(()=>group.remove(f),130);}}}};
  return api;
 };

 // ---------- Globe (map screen) ----------
 W.globeTexture=function(rings){
  const cvs=document.createElement('canvas');cvs.width=2048;cvs.height=1024;const ctx=cvs.getContext('2d');
  const og=ctx.createLinearGradient(0,0,0,1024);
  og.addColorStop(0,'#8fc4d8');og.addColorStop(0.5,'#5f9ebe');og.addColorStop(1,'#8fc4d8');
  ctx.fillStyle=og;ctx.fillRect(0,0,2048,1024);
  const px=lon=>(lon+180)/360*2048, py=lat=>(90-lat)/180*1024;
  for(const ring of rings){
   ctx.beginPath();
   let prevLon=ring[0][0];ctx.moveTo(px(ring[0][0]),py(ring[0][1]));
   for(let i=1;i<ring.length;i++){const [lon,lat]=ring[i];
    if(Math.abs(lon-prevLon)>180){ // antimeridian jump: close along edge
     ctx.lineTo(px(prevLon>0?179.9:-179.9),py(lat));ctx.moveTo(px(lon>0?179.9:-179.9),py(lat));}
    ctx.lineTo(px(lon),py(lat));prevLon=lon;}
   ctx.closePath();
   ctx.fillStyle='#e8dcc0';ctx.fill();
   ctx.strokeStyle='rgba(120,100,70,0.55)';ctx.lineWidth=2;ctx.stroke();}
  // ice caps
  ctx.fillStyle='#f2f2ea';ctx.fillRect(0,0,2048,46);ctx.fillRect(0,978,2048,46);
  // subtle latitude desert band tint
  return cvs;
 };
 return W;}
