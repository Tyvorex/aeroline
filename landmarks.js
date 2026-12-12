// AEROLINE landmarks — handcrafted low-poly, merged vertex-colored meshes
'use strict';
function LM(THREE,mergeGeometries){
 const lib={};
 function paint(geo,hex){const c=new THREE.Color(hex);const n=geo.attributes.position.count;const arr=new Float32Array(n*3);
  for(let i=0;i<n;i++){arr[i*3]=c.r;arr[i*3+1]=c.g;arr[i*3+2]=c.b;}geo.setAttribute('color',new THREE.BufferAttribute(arr,3));return geo;}
 function box(list,w,h,d,x,y,z,hex,ry=0,rz=0,rx=0){const g=new THREE.BoxGeometry(w,h,d);if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);if(ry)g.rotateY(ry);g.translate(x,y,z);list.push(paint(g,hex));return g;}
 function cyl(list,rt,rb,h,x,y,z,hex,seg=10){const g=new THREE.CylinderGeometry(rt,rb,h,seg);g.translate(x,y,z);list.push(paint(g,hex));return g;}
 function cone(list,r,h,x,y,z,hex,seg=10){const g=new THREE.ConeGeometry(r,h,seg);g.translate(x,y,z);list.push(paint(g,hex));return g;}
 function sph(list,r,x,y,z,hex,sx=1,sy=1,sz=1,phiS=0,phiL=Math.PI*2,thS=0,thL=Math.PI){const g=new THREE.SphereGeometry(r,14,10,phiS,phiL,thS,thL);g.scale(sx,sy,sz);g.translate(x,y,z);list.push(paint(g,hex));return g;}
 function finish(list,night){const geo=mergeGeometries(list,false);list.forEach(g=>g.dispose());
  const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));m.matrixAutoUpdate=false;
  if(night&&night.length){const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(night.flat(),3));
   const pm=new THREE.Points(pg,new THREE.PointsMaterial({color:0xffd9a0,size:14,sizeAttenuation:true,transparent:true,opacity:0,depthWrite:false}));
   pm.matrixAutoUpdate=false;m.userData.nightLights=pm;m.add(pm);}return m;}
 const sand='#c8a878',sand2='#b8956a',cream='#efe6d0',white='#f2efe8',grey='#9aa3ab',dark='#3a4148';

 // ---- Eiffel Tower (330m) ----
 lib.eiffel=(S=1)=>{const L=[],N=[],iron='#6b5844',iron2='#7a6850';
  const leg=(sx,sz)=>{for(let i=0;i<3;i++){const t=i/2,spread=(1-t*.55)*57*S,h=(57+57*i)*S;
   box(L,14*S*(1-t*.5),120*S,14*S*(1-t*.5),sx*spread,h,sz*spread,iron,0,sx*(0.16-t*.06),sz*(0.16-t*.06));}};
  leg(1,1);leg(1,-1);leg(-1,1);leg(-1,-1);
  box(L,150*S,10*S,150*S,0,57*S,0,iron2);box(L,90*S,9*S,90*S,0,115*S,0,iron2);box(L,44*S,8*S,44*S,0,180*S,0,iron2);
  for(let i=0;i<4;i++){const t=i/3,w=(40-9*t)*S,h=(120+50*i)*S;box(L,w,52*S,w,0,h,0,i%2?iron:iron2);}
  cyl(L,2*S,4*S,60*S,0,330*S,0,iron,6);
  N.push([0,330*S,0],[0,57*S,40*S],[0,57*S,-40*S],[40*S,57*S,0],[-40*S,57*S,0]);
  return finish(L,N);};

 // ---- Big Ben + Parliament (96m) ----
 lib.bigben=(S=1)=>{const L=[],N=[],stone='#cbb287';
  box(L,180*S,26*S,40*S,60*S,13*S,0,'#c3ab7f');box(L,60*S,34*S,50*S,-70*S,17*S,10*S,'#c3ab7f');
  for(let i=0;i<8;i++)box(L,4*S,30*S,4*S,-40*S+i*20*S,28*S,0,'#b89d72');
  box(L,24*S,86*S,24*S,0,43*S,0,stone);
  box(L,28*S,14*S,28*S,0,90*S,0,'#b89d72');
  const f=[[0,0,12.6],[0,0,-12.6],[12.6,0,0],[-12.6,0,0]];
  f.forEach((p,i)=>{const g=new THREE.CylinderGeometry(8*S,8*S,2*S,20);g.rotateX(Math.PI/2);
   if(i>1){g.rotateY(Math.PI/2);}g.translate(p[0]*S,88*S,p[2]*S);L.push(paint(g,'#f5efdc'));});
  box(L,20*S,10*S,20*S,0,102*S,0,'#8a9a5b');cone(L,13*S,26*S,0,120*S,0,'#7d8c50',4);cyl(L,.8*S,1.6*S,14*S,0,138*S,0,'#6b5844',6);
  N.push([0,88*S,13*S],[0,88*S,-13*S],[13*S,88*S,0],[-13*S,88*S,0]);
  return finish(L,N);};

 // ---- Abraj Al-Bait clock tower (601m) + Kaaba ----
 lib.abraj=(S=1)=>{const L=[],N=[],beige='#d9c9a3',beige2='#c9b890',green='#1f6f54',gold='#d4af37';
  box(L,120*S,60*S,120*S,0,30*S,0,beige2);box(L,96*S,120*S,96*S,0,120*S,0,beige);
  box(L,72*S,200*S,72*S,0,300*S,0,beige);box(L,56*S,120*S,56*S,0,460*S,0,beige2);
  box(L,66*S,90*S,66*S,0,545*S,0,white);
  const f=[[0,0,33.5],[0,0,-33.5],[33.5,0,0],[-33.5,0,0]];
  f.forEach((p,i)=>{const g=new THREE.CylinderGeometry(24*S,24*S,3*S,24);g.rotateX(Math.PI/2);if(i>1)g.rotateY(Math.PI/2);
   g.translate(p[0]*S,548*S,p[2]*S);L.push(paint(g,'#f8f4e6'));
   const r=new THREE.TorusGeometry(24*S,2*S,8,24);if(i>1)r.rotateY(Math.PI/2);r.translate(p[0]*S,548*S,p[2]*S);L.push(paint(r,gold));});
  cone(L,30*S,60*S,0,625*S,0,green,4);cyl(L,1.5*S,3*S,40*S,0,670*S,0,gold,6);
  const c=new THREE.TorusGeometry(14*S,3*S,8,20,Math.PI*1.35);c.rotateZ(Math.PI*0.82);c.translate(0,706*S,0);L.push(paint(c,gold));
  box(L,15,15,15,0,7.5,120,'#141414');box(L,15.6,2.4,15.6,0,11,120,gold);
  box(L,120*S,2,120*S,0,1,120,'#e8e0cc');
  N.push([0,548*S,34*S],[0,548*S,-34*S],[34*S,548*S,0],[-34*S,548*S,0],[0,706*S,0]);
  return finish(L,N);};

 // ---- Petra Treasury (carved cliff) ----
 lib.petra=(S=1)=>{const L=[],N=[],rock='#c08055',rock2='#a96a42',rose='#d99a6c';
  for(let i=0;i<7;i++){const t=i/6;box(L,(160-40*t)*S,(60)*S,50*S,(i-3)*30*S,30*S+((i%2)*14-7)*S,-30*S-((i%3)*8)*S,i%2?rock:rock2,0.05*(i-3));}
  box(L,60*S,8*S,26*S,0,4*S,10*S,rock2);
  box(L,44*S,50*S,8*S,0,25*S,-2*S,rose);
  for(let i=0;i<4;i++)cyl(L,2.6*S,3*S,34*S,-15*S+i*10*S,25*S,5*S,cream,8);
  box(L,48*S,5*S,10*S,0,45*S,4*S,cream);
  const p=new THREE.CylinderGeometry(0,26*S,12*S,4);p.rotateY(Math.PI/4);p.translate(0,56*S,2*S);L.push(paint(p,rose));
  cyl(L,5*S,5*S,10*S,0,62*S,0,rose,8);sph(L,4*S,0,70*S,0,rose);
  box(L,20*S,30*S,4*S,0,22*S,6.5*S,'#5a3a28');
  N.push([0,50*S,8*S],[-15*S,25*S,8*S],[15*S,25*S,8*S]);
  return finish(L,N);};

 // ---- Pyramids of Giza + Sphinx ----
 lib.pyramids=(S=1)=>{const L=[],N=[],st='#d9b878',st2='#c9a868';
  const pyr=(x,z,h,w,c)=>{const g=new THREE.ConeGeometry(w,h,4);g.rotateY(Math.PI/4);g.translate(x,h/2,z);L.push(paint(g,c));
   const t=new THREE.ConeGeometry(w*.35,h*.12,4);t.rotateY(Math.PI/4);t.translate(x,h*.96,z);L.push(paint(t,'#e8d5a0'));};
  pyr(-120*S,-60*S,139*S,150*S,st);pyr(80*S,40*S,136*S,140*S,st2);pyr(200*S,120*S,65*S,70*S,st);
  box(L,60*S,18*S,20*S,160*S,9*S,-120*S,st2);sph(L,10*S,135*S,22*S,-120*S,st,1,1.1,1);
  box(L,14*S,10*S,14*S,131*S,26*S,-120*S,st);
  N.push([-120*S,139*S,-60*S],[80*S,136*S,40*S]);
  return finish(L,N);};

 // ---- Statue of Liberty (93m) ----
 lib.liberty=(S=1)=>{const L=[],N=[],cop='#6fae9e',cop2='#5f9e8e',stone='#b0a58c';
  box(L,60*S,12*S,60*S,0,6*S,0,stone);box(L,40*S,24*S,40*S,0,24*S,0,stone);box(L,30*S,16*S,30*S,0,44*S,0,stone);
  cone(L,16*S,52*S,0,76*S,0,cop,10);cyl(L,4*S,7*S,20*S,0,106*S,0,cop2,8);
  sph(L,6*S,0,118*S,0,cop);
  for(let i=0;i<7;i++){const a=i/7*Math.PI*2;const g=new THREE.ConeGeometry(1.2*S,10*S,4);
   g.rotateZ(0.5);g.rotateY(a);g.translate(Math.cos(a)*5*S,126*S,Math.sin(a)*5*S);L.push(paint(g,cop2));}
  cyl(L,2.4*S,2.4*S,26*S,10*S,118*S,0,cop,6).rotateZ?0:0;
  box(L,4*S,4*S,4*S,16*S,132*S,0,'#e8b34a');sph(L,3.4*S,16*S,136*S,0,'#f0c35a');
  box(L,10*S,14*S,3*S,-12*S,96*S,6*S,cop2,0.4);
  N.push([16*S,136*S,0]);
  return finish(L,N);};

 // ---- CN Tower (553m) ----
 lib.cntower=(S=1)=>{const L=[],N=[],conc='#cfc8b8';
  cyl(L,9*S,22*S,340*S,0,170*S,0,conc,12);
  cyl(L,34*S,26*S,26*S,0,356*S,0,'#b8b0a0',14);cyl(L,26*S,34*S,10*S,0,374*S,0,conc,14);
  cyl(L,4*S,7*S,150*S,0,450*S,0,conc,8);cyl(L,1*S,2*S,40*S,0,540*S,0,'#8a8a8a',6);
  box(L,50*S,20*S,50*S,0,10*S,0,'#a8a090');
  N.push([0,356*S,0],[0,540*S,0]);return finish(L,N);};

 // ---- Christ the Redeemer (38m on pedestal) ----
 lib.christ=(S=1)=>{const L=[],N=[],w='#e8e4da';
  cyl(L,10*S,14*S,16*S,0,8*S,0,'#9a8f7c',8);
  cyl(L,5*S,9*S,26*S,0,28*S,0,w,8);box(L,34*S,5*S,6*S,0,38*S,0,w);
  cyl(L,4*S,5*S,12*S,0,44*S,0,w,8);sph(L,3.6*S,0,54*S,0,w);
  N.push([0,54*S,0]);return finish(L,N);};

 // ---- Sydney Opera House ----
 lib.opera=(S=1)=>{const L=[],N=[],sh='#f5f0e4',base='#c9b890';
  box(L,140*S,8*S,80*S,0,4*S,0,base);
  const sail=(x,z,r,ry)=>{const g=new THREE.SphereGeometry(r,12,10,0,Math.PI,0,Math.PI/2);
   g.scale(1,1.35,0.55);g.rotateY(ry);g.translate(x,8*S,z);L.push(paint(g,sh));};
  sail(-30*S,-14*S,34*S,0.5);sail(-4*S,-16*S,28*S,0.35);sail(22*S,-12*S,21*S,0.2);
  sail(-26*S,18*S,26*S,Math.PI-0.5);sail(4*S,20*S,19*S,Math.PI-0.3);
  N.push([-30*S,50*S,-14*S]);return finish(L,N);};

 // ---- Burj Khalifa (828m) ----
 lib.burj=(S=1)=>{const L=[],N=[],gl='#a8bfd0',gl2='#93aec4';
  box(L,80*S,10*S,80*S,0,5*S,0,'#c9b890');
  let y=10*S;const tiers=[[54,120],[46,110],[40,100],[34,90],[28,80],[22,70],[16,60],[11,50]];
  tiers.forEach((t,i)=>{const w=t[0]*S,h=t[1]*S;box(L,w,h,w,0,y+h/2,0,i%2?gl:gl2,Math.PI/4*(i%2));y+=h;});
  cyl(L,2*S,6*S,120*S,0,y+60*S,0,gl2,8);cyl(L,.8*S,1.4*S,50*S,0,y+140*S,0,'#8a8a8a',6);
  N.push([0,y+140*S,0],[30*S,300*S,30*S]);return finish(L,N);};

 // ---- Tokyo Tower (333m) ----
 lib.tokyotower=(S=1)=>{const L=[],N=[],or='#e07038',wt='#f0ece0';
  const leg=(sx,sz)=>{box(L,10*S,90*S,10*S,sx*40*S,45*S,sz*40*S,or,0,sx*0.38,sz*0.38);
   box(L,7*S,90*S,7*S,sx*16*S,130*S,sz*16*S,wt,0,sx*0.13,sz*0.13);};
  leg(1,1);leg(1,-1);leg(-1,1);leg(-1,-1);
  box(L,64*S,8*S,64*S,0,20*S,0,or);box(L,40*S,10*S,40*S,0,145*S,0,or);box(L,22*S,8*S,22*S,0,240*S,0,or);
  for(let i=0;i<4;i++){const t=i/3;box(L,(34-8*t)*S,46*S,(34-8*t)*S,0,(170+46*i)*S,0,i%2?wt:or);}
  cyl(L,1.5*S,3*S,50*S,0,330*S,0,or,6);
  N.push([0,330*S,0],[0,145*S,20*S]);return finish(L,N);};

 // ---- Taj Mahal ----
 lib.taj=(S=1)=>{const L=[],N=[],m='#f2eee2',m2='#e6e0d0';
  box(L,110*S,10*S,110*S,0,5*S,0,m2);box(L,60*S,34*S,60*S,0,27*S,0,m);
  box(L,20*S,26*S,20*S,0,52*S,0,m);
  sph(L,17*S,0,70*S,0,m,1,1.15,1);cyl(L,.8*S,1.4*S,10*S,0,92*S,0,'#d4af37',6);
  [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(p=>{cyl(L,3*S,4*S,44*S,p[0]*46*S,32*S,p[1]*46*S,m,8);
   sph(L,4.4*S,p[0]*46*S,58*S,p[1]*46*S,m,1,1.2,1);});
  [[-1,0],[1,0],[0,-1],[0,1]].forEach(p=>{sph(L,6*S,p[0]*22*S,48*S,p[1]*22*S,m2,1,1.1,1);});
  N.push([0,70*S,0]);return finish(L,N);};

 // ---- Colosseum ----
 lib.colosseum=(S=1)=>{const L=[],N=[],tr='#d0b088',tr2='#c0a078';
  const R=80*S,n=26;
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2,x=Math.cos(a)*R,z=Math.sin(a)*R*.8;
   for(let lv=0;lv<3;lv++){if(i%7===0&&lv===2)continue;
    box(L,14*S,16*S,6*S,x,(8+lv*16)*S,z,lv%2?tr:tr2,-a);}}
  box(L,120*S,4*S,90*S,0,2*S,0,'#c9b890');
  N.push([0,50*S,0]);return finish(L,N);};

 // ---- Golden Gate Bridge ----
 lib.goldengate=(S=1)=>{const L=[],N=[],or='#c05038',or2='#a84430';
  box(L,2400*S,8*S,26*S,0,70*S,0,or2);
  [-420,420].forEach(x=>{box(L,18*S,230*S,18*S,x*S,115*S,-9*S,or);box(L,18*S,230*S,18*S,x*S,115*S,9*S,or);
   box(L,20*S,10*S,30*S,x*S,160*S,0,or);box(L,20*S,10*S,30*S,x*S,220*S,0,or);});
  for(let i=0;i<=24;i++){const t=i/24,x=(-840+1680*t)*S;
   const sag=1-Math.pow((t-.5)*2,2);const y=(235-160*sag)*S;
   box(L,4*S,4*S,60*S,x,y,0,or,0,0,(t<.5?1:-1)*0.12*Math.cos((t-.5)*Math.PI));}
  for(let i=0;i<40;i++){const t=i/39,x=(-840+1680*t)*S;const sag=1-Math.pow((t-.5)*2,2);
   const yTop=(235-160*sag)*S;box(L,1.6*S,(yTop-72*S),1.6*S,x,(yTop+72*S)/2,12*S,or);}
  N.push([-420*S,230*S,0],[420*S,230*S,0]);return finish(L,N);};

 // ---- Great Wall ----
 lib.greatwall=(S=1)=>{const L=[],N=[],st='#b09878',st2='#a08868';
  for(let i=0;i<30;i++){const t=i/29,x=(t-.5)*2600*S,z=Math.sin(t*Math.PI*3)*260*S;
   const y=Math.sin(t*Math.PI*2)*60*S+40*S;
   box(L,100*S,14*S,10*S,x,y,z,i%2?st:st2,Math.cos(t*Math.PI*3)*0.3);
   if(i%4===0)box(L,20*S,26*S,20*S,x,y+18*S,z,st2);}
  N.push([0,80*S,0]);return finish(L,N);};

 // ---- Table Mountain ----
 lib.tablemountain=(S=1)=>{const L=[],N=[],rk='#8a7f6e',rk2='#9a8f7c',grn='#6a8a5a';
  for(let i=0;i<6;i++){const t=i/5;
   box(L,(2400-300*t)*S,180*S,(1400-160*t)*S,0,(90+170*i)*S,0,i<2?rk:rk2,0.03*i);}
  box(L,1900*S,30*S,1150*S,0,1100*S,0,grn);
  box(L,700*S,500*S,700*S,1500*S,250*S,300*S,rk,0.4);
  N.push([0,1120*S,0]);return finish(L,N);};

 return lib;}
