import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const output=process.env.CITY_OUTPUT??'output/north-city-chip-seating/final';await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
const report={checks:[],errors:[]},check=(pass,name,evidence)=>{report.checks.push({pass:!!pass,name,evidence});assert.ok(pass,name);console.log('PASS '+name);};
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
try{
 await page.route('**/src/apartments/room.ts*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('await room.ready;','await room.ready;window.__qaRoom=room;').replace('loading.hidden = true;','window.__qaView=(p,t)=>goTo(new THREE.Vector3(...p),new THREE.Vector3(...t),"photo","Chip seating");loading.hidden = true;')});});
 await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:240000});
 const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text())),settle=()=>page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});await settle();
 const s=await state(),life=s.balconyExterior.life;report.population={standing:life.standingResidents.length,idle:life.idleResidents.count,seated:life.idleResidents.seatedCount,walkers:life.walkerCount,park:s.balconyExterior.garden.visitors.count};
 check(life.standingResidents.length===83&&life.idleResidents.seatedCount===8&&life.idleResidents.count===106&&life.walkerCount===48&&s.balconyExterior.garden.visitors.count===21,'Eight existing Plaza residents sit; total population and park visitors are retained');
 const geometry=await page.evaluate(async()=>{
  const THREE=await import('/node_modules/three/build/three.module.js');
  const {createOsCityStandingResidents}=await import('/src/apartments/osCityStandingResidents.ts');
  const {createCityNeonAtmosphere}=await import('/src/apartments/osCityNeonAtmosphere.ts');
  const snapshot=JSON.parse(window.render_game_to_text()).balconyExterior.life.idleResidents;
  const seated=snapshot.residents.filter(r=>r.pose==='seated'),descriptors=seated.map(r=>({...r,position:new THREE.Vector3(...r.position)}));
  const rig=createOsCityStandingResidents(descriptors,createCityNeonAtmosphere('Seating check'));
  const mesh=name=>rig.group.getObjectByName('Idle residents · '+name),torsos=mesh('breathing coats'),legs=mesh('resting arms and legs'),shoes=mesh('planted shoes');
  const scene=window.__qaRoom.scene;scene.updateMatrixWorld(true);
  const realGroup=scene.getObjectByName('City residents · quiet standing activity');
  const architecture=[];scene.traverse(o=>{if(o.isMesh&&o.name==='Circuit Market · batched dimensional architecture')architecture.push(o);});
  const ray=new THREE.Raycaster(),matrix=new THREE.Matrix4(),point=new THREE.Vector3(),feet=shoes.instanceMatrix.array.slice(),bodies=torsos.instanceMatrix.array.slice();
  const supports=seated.map(r=>{
   point.set(r.position[0],r.seat.surfaceY+1,r.position[2]).applyMatrix4(realGroup.matrixWorld);ray.set(point,new THREE.Vector3(0,-1,0));
   const hit=ray.intersectObjects(architecture,false)[0],expected=new THREE.Vector3(r.position[0],r.seat.surfaceY,r.position[2]).applyMatrix4(realGroup.matrixWorld);
   return {id:r.id,chip:r.seat.chipId,expectedY:expected.y,actualY:hit?.point.y,error:hit?Math.abs(hit.point.y-expected.y):Infinity};
  });
  let maxSoleError=0,minCalfClearance=Infinity,minChipClearance=Infinity,maxContactGap=0,feetFixed=true,maxStep=0;
  let previous=bodies.slice();
  const forVertices=(mesh,index,fn)=>{mesh.getMatrixAt(index,matrix);const verts=mesh.geometry.attributes.position;for(let v=0;v<verts.count;v++)fn(point.fromBufferAttribute(verts,v).applyMatrix4(matrix));};
  for(let frame=0;frame<1200;frame++){
   rig.update(.05);
   for(let i=0;i<descriptors.length;i++){
    const r=descriptors[i],face=r.position.x-.09,seatY=r.seat.surfaceY;let contact=Infinity;
    torsos.getMatrixAt(i,matrix);point.setFromMatrixPosition(matrix);maxStep=Math.max(maxStep,Math.hypot(point.x-previous[i*16+12],point.y-previous[i*16+13],point.z-previous[i*16+14]));
    const outsideChip=p=>{if(p.x<face)return;const top=p.x<face+.2275?seatY:seatY+.115;minChipClearance=Math.min(minChipClearance,p.y-top);};
    forVertices(torsos,i,outsideChip);
    for(let side=0;side<2;side++){
     forVertices(legs,i*8+side*4,p=>{if(p.x>=face){contact=Math.min(contact,p.y-seatY);outsideChip(p);}});
     forVertices(legs,i*8+side*4+1,p=>{minCalfClearance=Math.min(minCalfClearance,face-p.x);});
     let sole=Infinity;forVertices(shoes,i*2+side,p=>{sole=Math.min(sole,p.y);minCalfClearance=Math.min(minCalfClearance,face-p.x);});maxSoleError=Math.max(maxSoleError,Math.abs(sole-r.position.y));
    }
    maxContactGap=Math.max(maxContactGap,Math.abs(contact));
   }
   feetFixed&&=shoes.instanceMatrix.array.every((v,i)=>v===feet[i]);previous=torsos.instanceMatrix.array.slice();
  }
  const moving=descriptors.every((_,i)=>torsos.instanceMatrix.array.slice(i*16,i*16+16).some((v,j)=>Math.abs(v-bodies[i*16+j])>1e-6));
  const paused=torsos.instanceMatrix.array.slice();rig.update(10,true);const freezes=torsos.instanceMatrix.array.every((v,i)=>v===paused[i]);
  rig.setWeather('clear','day','summer');const clear=mesh('rain umbrellas').visible;rig.setWeather('rain','night','summer');const rain=mesh('rain umbrellas').visible;
  rig.dispose();return {seated,supports,maxSoleError,minCalfClearance,minChipClearance,maxContactGap,feetFixed,maxStep,moving,freezes,clear,rain,batches:rig.group.children.length};
 });report.geometry=geometry;
 check(new Set(geometry.seated.map(r=>r.seat.chipId)).size===4&&geometry.supports.every(s=>s.error<.0001),'Two residents sit on each surrounding chip with support confirmed against actual casing geometry',geometry.supports);
 check(geometry.maxContactGap<.001&&geometry.minChipClearance>-.001&&geometry.minCalfClearance>.3315,'Seated thighs touch the ledges; bodies, calves and shoes clear chip casing and projecting contacts',geometry);
 check(geometry.feetFixed&&geometry.maxSoleError<.00001,'All seated feet remain planted on actual plaza paving');
 check(geometry.moving&&geometry.maxStep<.003&&geometry.freezes&&geometry.batches===7,'Seated residents retain slow independent movement and reduced-motion support in existing batches');
 check(!geometry.clear&&geometry.rain,'Seated umbrella holder follows weather');
 await page.evaluate(()=>{window.__qaRoom.environment.setTimeOfDay('day');window.__qaRoom.environment.setWeather('clear');if(JSON.parse(window.render_game_to_text()).controlsCollapsed)document.querySelector('#city-controls-toggle').click();document.querySelector('#room-menu-toggle').click();document.querySelector('[data-viewpoint="balcony-plaza"]').click();document.querySelector('#city-controls-toggle').click();});await settle();
 await page.screenshot({path:`${output}/balcony-plaza-day.png`});
 const seated=geometry.seated;
 for(let chip=0;chip<4;chip++){
  const p=seated[chip*2].position,z=(p[2]+seated[chip*2+1].position[2])/2;
  await page.evaluate(({p,z})=>window.__qaView([p[0]-4,p[1]-21.5,z-3.4],[p[0],p[1]-23.25,z]),{p,z});await page.screenshot({path:`${output}/chip-${chip+1}-close.png`});
 }
 const pose=()=>page.evaluate(()=>{const scene=window.__qaRoom.scene;return ['breathing coats','planted shoes'].map(n=>Array.from(scene.getObjectByName('Idle residents · '+n).instanceMatrix.array));});
 const before=await pose();await page.waitForTimeout(3500);const after=await pose();await page.screenshot({path:`${output}/chip-4-close-later.png`});
 const indices=life.idleResidents.residents.map((r,i)=>r.pose==='seated'?i:-1).filter(i=>i>=0);
 check(indices.every(i=>before[0].slice(i*16,i*16+16).some((v,j)=>v!==after[0][i*16+j]))&&before[1].every((v,i)=>v===after[1][i]),'All eight seated people animate in the native scene without sliding feet');
 await page.evaluate(()=>{window.__qaRoom.environment.setTimeOfDay('night');window.__qaRoom.environment.setWeather('rain');window.__qaView([4.775,1.65,-5],[44,-28,-5]);});await settle();await page.screenshot({path:`${output}/balcony-plaza-night.png`});
 check(report.errors.length===0,'No browser or WebGL errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`}).catch(()=>{});}
finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));await browser.close();}
assert.equal(report.failure,undefined,report.failure);console.log(JSON.stringify({checks:report.checks.length,output}));
