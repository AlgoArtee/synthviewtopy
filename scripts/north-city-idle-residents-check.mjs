import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const output=process.env.CITY_OUTPUT??'output/north-city-plaza-crowd/final';await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
const report={checks:[],errors:[]},check=(pass,name,evidence)=>{report.checks.push({pass:!!pass,name,evidence});assert.ok(pass,name);console.log('PASS '+name);};
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
try{
 await page.route('**/idle-resident-check',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body>Idle resident checks</body>'}));
 await page.goto('http://127.0.0.1:5178/idle-resident-check');
 const geometry=await page.evaluate(async()=>{
  const THREE=await import('/node_modules/three/build/three.module.js');
  const {createOsCityCircuitGarden}=await import('/src/apartments/osCityCircuitGarden.ts');
  const {createOsCityStandingResidents}=await import('/src/apartments/osCityStandingResidents.ts');
  const {createCityNeonAtmosphere}=await import('/src/apartments/osCityNeonAtmosphere.ts');
  const {gardenClearance}=await import('/scripts/north-city-garden-clearance.mjs');
  const neon=createCityNeonAtmosphere('Idle test'),garden=createOsCityCircuitGarden(neon),clearance=gardenClearance(THREE,garden);
  const descriptors=Array.from({length:145},(_,id)=>({id,area:id<130?'plaza':'park',height:1.50+(id%29)*.01,heading:id<130?id*.7:garden.standingSpots[id-130].heading,position:id<130?new THREE.Vector3(id%10*2,-14.018,Math.floor(id/10)*2):garden.standingSpots[id-130].position})).filter(r=>r.id>=130||![2,5,8].includes(r.id%10));
  const idle=createOsCityStandingResidents(descriptors,neon),mesh=name=>idle.group.getObjectByName('Idle residents · '+name),torsos=mesh('breathing coats'),shoes=mesh('planted shoes'),heads=mesh('heads and hands'),limbs=mesh('resting arms and legs');
  const start={body:torsos.instanceMatrix.array.slice(),feet:shoes.instanceMatrix.array.slice(),head:heads.instanceMatrix.array.slice(),limbs:limbs.instanceMatrix.array.slice()};
  const matrix=new THREE.Matrix4(),point=new THREE.Vector3(),rotation=new THREE.Quaternion(),scale=new THREE.Vector3();let maxShift=0,maxStep=0,maxSoleError=0,bounds=true,feetFixed=true;
  let previous=torsos.instanceMatrix.array.slice();
  const handBounds=descriptors.map(()=>[new THREE.Box3(),new THREE.Box3()]);let maxArmLengthError=0;
  for(let frame=0;frame<1800;frame++){
   idle.update(1/30);
   for(let i=0;i<descriptors.length;i++){
    torsos.getMatrixAt(i,matrix);matrix.decompose(point,rotation,scale);const r=descriptors[i];
    maxShift=Math.max(maxShift,Math.hypot(point.x-r.position.x,point.z-r.position.z));
    maxStep=Math.max(maxStep,Math.hypot(point.x-previous[i*16+12],point.y-previous[i*16+13],point.z-previous[i*16+14]));
    bounds&&=torsos.boundingSphere.containsPoint(point);
    for(let side=0;side<2;side++){
     heads.getMatrixAt(i*4+side+1,matrix);handBounds[i][side].expandByPoint(point.setFromMatrixPosition(matrix));
     for(let part=0;part<2;part++){
      limbs.getMatrixAt(i*8+side*4+2+part,matrix);matrix.decompose(point,rotation,scale);
      maxArmLengthError=Math.max(maxArmLengthError,Math.abs(scale.y-r.height*(part===0?.19:.18)));
     }
    }
    for(let foot=0;foot<2;foot++){
     shoes.getMatrixAt(i*2+foot,matrix);const verts=shoes.geometry.attributes.position;let sole=Infinity;
     for(let j=0;j<verts.count;j++)sole=Math.min(sole,point.fromBufferAttribute(verts,j).applyMatrix4(matrix).y);
     maxSoleError=Math.max(maxSoleError,Math.abs(sole-r.position.y));
    }
   }
   feetFixed&&=shoes.instanceMatrix.array.every((v,i)=>v===start.feet[i]);previous=torsos.instanceMatrix.array.slice();
  }
  const changed=(array,old,index)=>Array.from(array.slice(index*16,index*16+16)).some((v,i)=>Math.abs(v-old[index*16+i])>1e-6);
  const everyoneMoves=descriptors.every((r,i)=>changed(torsos.instanceMatrix.array,start.body,i)&&changed(heads.instanceMatrix.array,start.head,i*4)&&changed(limbs.instanceMatrix.array,start.limbs,i*8+3));
  const paused=torsos.instanceMatrix.array.slice();idle.update(30,true);const freezes=torsos.instanceMatrix.array.every((v,i)=>v===paused[i]);idle.update(1/30);
  const resumed=torsos.instanceMatrix.array.some((v,i)=>v!==paused[i]);
  const placements=garden.standingSpots.map(s=>({q:[s.position.x-58,s.position.z-88],...clearance.measure([s.position.x-58,s.position.z-88])}));
  const minSeparation=Math.min(...placements.flatMap((p,i)=>placements.slice(i+1).map(q=>Math.hypot(p.q[0]-q.q[0],p.q[1]-q.q[1]))));
  idle.setWeather('clear','day','summer');const clear=mesh('rain umbrellas').visible;idle.setWeather('rain','night','summer');const rain=mesh('rain umbrellas').visible;
  const snapshot=idle.snapshot();idle.dispose();const disposed=torsos.instanceMatrix.array.slice();idle.update(1);const stopped=torsos.instanceMatrix.array.every((v,i)=>v===disposed[i]);
  const minHandExcursion=Math.min(...handBounds.map(pair=>Math.max(...pair.map(box=>box.getSize(new THREE.Vector3()).length()))));
  return {snapshot,triangleCount:clearance.triangleCount,placements,minSeparation,maxShift,maxStep,maxSoleError,maxArmLengthError,minHandExcursion,feetFixed,bounds,everyoneMoves,freezes,resumed,clear,rain,stopped};
 });
 report.geometry=geometry;
 check(geometry.snapshot.count===106&&geometry.snapshot.drawCalls===7,'106 standing residents use seven instanced batches');
 check(geometry.placements.every(p=>p.inside&&p.dry&&p.landscape>=.68&&p.boundary>=1&&p.walker>=1.15)&&geometry.minSeparation>=1.5,'Fifteen park positions clear actual landscape, water, walkers and each other');
 check(geometry.everyoneMoves&&geometry.maxShift>.09&&geometry.maxShift<.15&&geometry.maxStep<.003,'All remaining people have larger, slow head, torso and arm activity over a full minute');
 check(geometry.minHandExcursion>.20&&geometry.maxArmLengthError<.00001,'Each person has readable hand movement with fixed-length arms');
 check(geometry.feetFixed&&geometry.maxSoleError<.00001&&geometry.bounds,'Actual shoe matrices remain fixed on paving and body bounds cover both areas');
 check(geometry.freezes&&geometry.resumed&&geometry.stopped,'Reduced motion freezes and resumes poses; disposal stops updates');
 check(!geometry.clear&&geometry.rain,'Standing visitors carry umbrellas only in rain');
 await page.route('**/src/apartments/room.ts*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('await room.ready;','await room.ready;window.__qaRoom=room;').replace('loading.hidden = true;','window.__qaCamera=camera;window.__qaView=(p,t)=>goTo(new THREE.Vector3(...p),new THREE.Vector3(...t),"photo","Park visitors");loading.hidden = true;')});});
 await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:240000});
 const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text())),settle=()=>page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});
 await settle();const s=await state();report.population={park:s.balconyExterior.garden.visitors,plazaStanding:s.balconyExterior.life.standingResidents.length,totalStanding:s.balconyExterior.life.idleResidents.count};
 check(s.balconyExterior.garden.visitors.count===21&&s.balconyExterior.garden.visitors.standingCount===15&&s.balconyExterior.garden.visitors.walkingCount===6&&s.balconyExterior.life.standingResidents.length===83&&s.balconyExterior.life.idleResidents.seatedCount===8&&s.balconyExterior.life.idleResidents.count===106,'Actual room has 83 Plaza standing residents, eight seated and 21 park visitors');
 await page.evaluate(()=>{window.__qaRoom.environment.setTimeOfDay('day');window.__qaRoom.environment.setWeather('clear');if(JSON.parse(window.render_game_to_text()).controlsCollapsed)document.querySelector('#city-controls-toggle').click();document.querySelector('#room-menu-toggle').click();document.querySelector('[data-viewpoint="balcony-garden"]').click();document.querySelector('#city-controls-toggle').click();});await settle();
 await page.screenshot({path:`${output}/balcony-day.png`});
 const nativePose=()=>page.evaluate(()=>{const scene=window.__qaRoom.scene;return ['breathing coats','planted shoes'].map(n=>Array.from(scene.getObjectByName('Idle residents · '+n).instanceMatrix.array));});
 const before=await nativePose();await page.waitForTimeout(2500);const after=await nativePose();
 check(before[0].some((v,i)=>v!==after[0][i])&&before[1].every((v,i)=>v===after[1][i]),'Native scene animation changes standing poses without moving feet');
 await page.evaluate(()=>window.__qaView([4.775,1.65,-5],[44,-28,-5]));
 await page.screenshot({path:`${output}/plaza-balcony-before.png`});
 const projected=()=>page.evaluate(async()=>{
  const THREE=await import('/node_modules/three/build/three.module.js'),scene=window.__qaRoom.scene,camera=window.__qaCamera;
  const heads=scene.getObjectByName('Idle residents · heads and hands'),matrix=new THREE.Matrix4(),point=new THREE.Vector3();scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  return Array.from({length:91},(_,i)=>[0,1,2].map(n=>{heads.getMatrixAt(i*4+n,matrix);point.setFromMatrixPosition(matrix).applyMatrix4(heads.matrixWorld).project(camera);return [(point.x+1)*innerWidth/2,(1-point.y)*innerHeight/2,point.z];}));
 });
 const projectionFrames=[await projected()];for(let n=0;n<7;n++){await page.waitForTimeout(1000);projectionFrames.push(await projected());}
 const screenMotion=projectionFrames[0].map((points,i)=>({visible:points[0][0]>0&&points[0][0]<1440&&points[0][1]>0&&points[0][1]<1000&&points[0][2]<1,
  pixels:Math.max(...points.map((_,j)=>{const p=projectionFrames.map(f=>f[i][j]);return Math.hypot(Math.max(...p.map(p=>p[0]))-Math.min(...p.map(p=>p[0])),Math.max(...p.map(p=>p[1]))-Math.min(...p.map(p=>p[1])));} ))})).filter(p=>p.visible).map(p=>p.pixels).sort((a,b)=>a-b);
 report.balconyMotion={visibleResidents:screenMotion.length,medianPixels:screenMotion[Math.floor(screenMotion.length/2)],minimumPixels:screenMotion[0],maximumPixels:screenMotion.at(-1)};
 check(screenMotion.length>10&&report.balconyMotion.medianPixels>1.2,'Standing gestures move visibly across pixels in the actual balcony view',report.balconyMotion);
 await page.screenshot({path:`${output}/plaza-balcony-after.png`});
 await page.evaluate(()=>window.__qaView([24,-14,49],[59,-35,86]));await page.screenshot({path:`${output}/park-overview-day.png`});
 await page.evaluate(()=>window.__qaView([24,-34.5,70],[30,-37,78]));await page.screenshot({path:`${output}/park-standing-close.png`});
 await page.waitForTimeout(3500);await page.screenshot({path:`${output}/park-standing-close-later.png`});
 await page.evaluate(()=>{const s=JSON.parse(window.render_game_to_text()),r=s.balconyExterior.life.idleResidents.residents[0],p=r.position;window.__qaView([p[0]-4,p[1]-21,p[2]-6],[p[0],p[1]-23,p[2]]);});await page.screenshot({path:`${output}/plaza-idle-close.png`});
 await page.waitForTimeout(3500);await page.screenshot({path:`${output}/plaza-idle-close-later.png`});
 await page.evaluate(()=>{window.__qaRoom.environment.setTimeOfDay('night');window.__qaRoom.environment.setWeather('rain');window.__qaView([4.55,1.65,-5],[63,-26,84]);});await settle();await page.screenshot({path:`${output}/balcony-night.png`});
 check(report.errors.length===0,'No browser or WebGL errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`}).catch(()=>{});}
finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));await browser.close();}
assert.equal(report.failure,undefined,report.failure);console.log(JSON.stringify({checks:report.checks.length,output}));
