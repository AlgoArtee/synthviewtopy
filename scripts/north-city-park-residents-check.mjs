import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const output=process.env.CITY_OUTPUT??'output/north-city-park-residents/validation';await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
const report={checks:[],errors:[]},check=(pass,name,evidence)=>{report.checks.push({pass:!!pass,name,evidence});assert.ok(pass,name);console.log('PASS '+name);};
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
try{
 await page.route('**/park-resident-check',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><body>Park resident geometry checks</body>'}));
 await page.goto('http://127.0.0.1:5178/park-resident-check');
 const geometry=await page.evaluate(async()=>{
  const THREE=await import('/node_modules/three/build/three.module.js');
  const {createOsCityCircuitGarden}=await import('/src/apartments/osCityCircuitGarden.ts');
  const {createOsCityPlazaLife}=await import('/src/apartments/osCityPlazaLife.ts');
  const {createCityNeonAtmosphere}=await import('/src/apartments/osCityNeonAtmosphere.ts');
  const garden=createOsCityCircuitGarden(createCityNeonAtmosphere('Park people check'));
  const life=createOsCityPlazaLife(undefined,undefined,garden.visitorRoutes),baseline=createOsCityPlazaLife();
  window.__qaLife=life;window.__qaGarden=garden;
  const first=life.userData.snapshot(),park=life.userData.parkVisitorsSnapshot(),body=life.getObjectByName('Residents · varied coats');
  const retainedColors=JSON.stringify(Array.from(body.instanceColor.array))===JSON.stringify(Array.from(baseline.getObjectByName(body.name).instanceColor.array));
  const meshCount=g=>{let n=0;g.traverse(o=>{if(o.isMesh)n++;});return n;};
  // Project actual low landscape triangles into a spatial index. This checks
  // benches, roots, rocks, planters and bridge structure, not just route metadata.
  const cells=new Map(),transform=new THREE.Matrix4(),inverse=garden.group.matrixWorld.clone();garden.group.updateMatrixWorld(true);inverse.copy(garden.group.matrixWorld).invert();
  const p=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];let triangleCount=0;
  garden.group.traverse(mesh=>{
   if(!mesh.isMesh||mesh.isInstancedMesh)return;
   transform.multiplyMatrices(inverse,mesh.matrixWorld);const pos=mesh.geometry.attributes.position,idx=mesh.geometry.index,n=idx?.count??pos.count;
   for(let i=0;i<n;i+=3){
    for(let j=0;j<3;j++)p[j].fromBufferAttribute(pos,idx?idx.getX(i+j):i+j).applyMatrix4(transform);
    if(Math.max(...p.map(v=>v.y))<.20||Math.min(...p.map(v=>v.y))>2.0)continue;
    const t=p.map(v=>[v.x,v.z]);triangleCount++;
    for(let x=Math.floor(Math.min(...p.map(v=>v.x))-.4);x<=Math.floor(Math.max(...p.map(v=>v.x))+.4);x++)
     for(let z=Math.floor(Math.min(...p.map(v=>v.z))-.4);z<=Math.floor(Math.max(...p.map(v=>v.z))+.4);z++){
      const key=x+','+z,list=cells.get(key)??[];list.push({t,name:mesh.name});cells.set(key,list);
     }
   }
  });
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const seg=(p,a,b)=>{const x=b[0]-a[0],z=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z||1)));return Math.hypot(p[0]-a[0]-x*t,p[1]-a[1]-z*t);};
  const triangleDistance=(q,t)=>{const signs=t.map((v,i)=>cross(v,t[(i+1)%3],q));if(Math.abs(cross(...t))>1e-8&&(signs.every(n=>n>=0)||signs.every(n=>n<=0)))return 0;return Math.min(...t.map((v,i)=>seg(q,v,t[(i+1)%3])));};
  const outline=[[-42,-28],[22,-28],[46,-16],[46,27],[14,30],[-42,30]],collisions=[],water=[],boundary=[],feet=[],culling=[];
  const shoe=life.getObjectByName('Residents · walking shoes'),verts=shoe.geometry.attributes.position,matrix=new THREE.Matrix4();let samples=0,maxStep=0,minBodyClearance=Infinity;
  let previous=park.residents.map(v=>v.position),unchanged=true;
  for(let frame=0;frame<1800;frame++){
   life.userData.update(.1,frame*.1);baseline.userData.update(.1,frame*.1);
   const state=life.userData.snapshot(),residents=life.userData.parkVisitorsSnapshot().residents;
   unchanged&&=JSON.stringify(state.pedestrianPositions.slice(0,42))===JSON.stringify(baseline.userData.snapshot().pedestrianPositions.slice(0,42));
   for(const [i,resident] of residents.entries()){
    const [x,y,z]=resident.position,q=[x-58,z-88];samples++;maxStep=Math.max(maxStep,Math.hypot(x-previous[i][0],z-previous[i][2]));
    if(!resident.position.every(Number.isFinite)||Math.abs(y+13.958)>1e-8)feet.push({frame,id:resident.id,y});
    if(outline.some((a,i)=>seg(q,a,outline[(i+1)%outline.length])<.38))boundary.push({frame,q});
    for(const pond of [{x:-14,z:-7,rx:12,rz:8.8},{x:15,z:10,rx:13,rz:9.2}])if(((q[0]-pond.x)/(pond.rx+.85))**2+((q[1]-pond.z)/(pond.rz+.85))**2<1)water.push({frame,q});
    for(const {t,name} of cells.get(Math.floor(q[0])+','+Math.floor(q[1]))??[]){const d=triangleDistance(q,t);minBodyClearance=Math.min(minBodyClearance,d);if(d<.38&&!collisions.some(c=>c.id===resident.id&&c.name===name))collisions.push({frame,id:resident.id,q,name,d});}
    const soles=[];for(let foot=0;foot<2;foot++){
     shoe.getMatrixAt(resident.id*2+foot,matrix);let sole=Infinity;
     for(let n=0;n<verts.count;n++)sole=Math.min(sole,new THREE.Vector3().fromBufferAttribute(verts,n).applyMatrix4(matrix).y);
     soles.push(sole);
    }
    if(Math.abs(Math.min(...soles)+13.958)>.00002||soles.some(y=>y< -13.95802))feet.push({frame,id:resident.id,soles});
    if(!body.boundingSphere.containsPoint(new THREE.Vector3(x,y+1,z)))culling.push({frame,id:resident.id});
   }
   previous=residents.map(v=>v.position);
  }
  life.userData.setWeather('clear');const clear=life.userData.snapshot().umbrellaCount;life.userData.setWeather('rain');
  return {first,park,retainedColors,unchanged,sameMeshes:meshCount(life)===meshCount(baseline),triangleCount,samples,maxStep,minBodyClearance,collisions,water:water.slice(0,5),boundary:boundary.slice(0,5),feet:feet.slice(0,5),culling,clearUmbrellas:clear,rainUmbrellas:life.userData.snapshot().umbrellaCount};
 });
 report.geometry=geometry;
 check(geometry.first.walkerCount===48&&geometry.first.plazaWalkerCount===42&&geometry.first.parkWalkerCount===6,'Six existing walkers move from Plaza to park without increasing population');
 check(geometry.retainedColors&&geometry.unchanged&&geometry.sameMeshes,'Existing people, remaining Plaza walks and instance batches are preserved');
 check(!geometry.collisions.length&&!geometry.water.length&&!geometry.boundary.length,'Park walks clear actual landscape geometry, pond edges and paving boundaries',{collisions:geometry.collisions,water:geometry.water,boundary:geometry.boundary});
 check(!geometry.feet.length&&!geometry.culling.length&&geometry.maxStep<.1,'Actual shoes stay planted and residents remain within expanded culling bounds');
 check(geometry.clearUmbrellas===0&&geometry.rainUmbrellas===12,'Relocated residents retain weather-aware umbrellas');
 await page.emulateMedia({reducedMotion:'reduce'});
 const frozen=await page.evaluate(()=>{const a=window.__qaLife.userData.parkVisitorsSnapshot();window.__qaLife.userData.update(.1,500);return JSON.stringify(a)===JSON.stringify(window.__qaLife.userData.parkVisitorsSnapshot());});
 check(frozen,'Reduced motion freezes relocated residents');await page.emulateMedia({reducedMotion:'no-preference'});

 await page.route('**/src/apartments/room.ts*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('await room.ready;','await room.ready;window.__qaRoom=room;').replace('loading.hidden = true;','window.__qaView=(p,t)=>goTo(new THREE.Vector3(...p),new THREE.Vector3(...t),"photo","Park residents");loading.hidden = true;')});});
 await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:240000});
 const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
 const settle=()=>page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});
 await settle();check((await state()).balconyExterior.garden.visitors.walkingCount===6,'Full apartment exposes six rendered park residents');
 await page.evaluate(()=>{if(JSON.parse(window.render_game_to_text()).controlsCollapsed)document.querySelector('#city-controls-toggle').click();document.querySelector('#room-menu-toggle').click();document.querySelector('[data-viewpoint="balcony-garden"]').click();document.querySelector('#city-controls-toggle').click();});
 await page.screenshot({path:`${output}/balcony-day.png`});
 const before=(await state()).balconyExterior.garden.visitors;await page.waitForTimeout(1000);const after=(await state()).balconyExterior.garden.visitors;
 check(after.residents.filter(v=>v.kind==='walking').every((v,i)=>Math.hypot(v.position[0]-before.residents[i].position[0],v.position[2]-before.residents[i].position[2])>.2),'All six park residents visibly advance in the native animation loop');
 await page.evaluate(()=>{window.__qaRoom.environment.setTimeOfDay('day');window.__qaRoom.environment.setWeather('clear');window.__qaView([33,-31,72],[41,-37,96]);});await settle();await page.screenshot({path:`${output}/park-walkers-close.png`});
 await page.evaluate(()=>window.__qaView([24,-14,49],[59,-35,86]));await page.screenshot({path:`${output}/park-overview-day.png`});
 await page.evaluate(()=>{window.__qaRoom.environment.setTimeOfDay('night');window.__qaRoom.environment.setWeather('rain');window.__qaView([4.55,1.65,-5],[63,-26,84]);});await settle();await page.screenshot({path:`${output}/balcony-night.png`});
 check(report.errors.length===0,'No browser or WebGL errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`}).catch(()=>{});}
finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));await browser.close();}
assert.equal(report.failure,undefined,report.failure);console.log(JSON.stringify({checks:report.checks.length,output}));
