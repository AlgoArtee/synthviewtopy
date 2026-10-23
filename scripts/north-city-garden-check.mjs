import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const output=process.env.CITY_OUTPUT??'output/north-city-data-trees/validation';await mkdir(output,{recursive:true});
const report={checks:[],errors:[],performance:{}};
const check=(pass,name,evidence)=>{report.checks.push({pass:!!pass,name,evidence});assert.ok(pass,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000}});page.setDefaultTimeout(60000);
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
await page.route('**/src/apartments/room.ts*',async route=>{
  const response=await route.fetch(),source=(await response.text()).replace('await room.ready;','await room.ready; window.__qaRoom=room;')
    .replace('loading.hidden = true;','window.__qaRenderer=renderer;window.__qaView=(p,t)=>goTo(new THREE.Vector3(...p),new THREE.Vector3(...t),"photo","Garden verification");loading.hidden = true;');
  await route.fulfill({response,body:source});
});
await page.route('**/src/apartments/osCityTreeStreams.ts*',async route=>{
  const response=await route.fetch(),source=(await response.text()).replace('shader.uniforms.treeStreamTime = time;','shader.uniforms.treeStreamTime = time; window.__qaTreeStreamShader=shader;');
  await route.fulfill({response,body:source});
});
const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
const settle=()=>page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});
const show=async()=>{if((await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();};
const hide=async()=>{if(!(await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();};
const view=async id=>{await show();await page.locator('#room-menu-toggle').click();await page.locator(`[data-viewpoint="${id}"]`).click();await hide();};
const shot=async name=>{await settle();await page.waitForTimeout(150);await page.screenshot({path:`${output}/${name}.png`});};
const appearance=()=>page.evaluate(()=>{
  const g=window.__qaRoom.scene.getObjectByName('Circuit Garden · southern balcony park'),m=name=>g.children.find(o=>o.material?.name===name)?.material;
  const paving=m('Circuit Garden · wet basalt paving'),moss=m('Circuit Garden · moss and planting islands'),water=m('Circuit Garden · rippling reflecting pools');
  return{paving:paving.roughness,planting:moss.color.getHexString(),waterOffset:water.normalMap.offset.toArray(),petalMatrix:Array.from(g.getObjectByName('Data Park · drifting pink petals').instanceMatrix.array.slice(0,16)),streamTime:window.__qaTreeStreamShader.uniforms.treeStreamTime.value,wetReflection:g.getObjectByName('Circuit Garden · shared wet paving reflections').visible,
    light:g.getObjectByName('Circuit Garden · soft canopy and path lighting').intensity};
});
try{
  const started=performance.now();await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:240000});await settle();
  report.performance.readyMs=performance.now()-started;
  const initial=await state(),garden=initial.balconyExterior.garden;
  check(initial.ready&&garden&&!garden.disposed,'Full apartment loads with integrated garden');
  const geometry=await page.evaluate(()=>{
    const g=window.__qaRoom.scene.getObjectByName('Circuit Garden · southern balcony park');let vertices=0,invalid=0,triangles=0,meshes=0,lights=0,reflectors=0;
    g.traverse(o=>{if(o.isLight)lights++;if(o.isReflector)reflectors++;if(o.isMesh){meshes++;const p=o.geometry.attributes.position;vertices+=p.count;triangles+=(o.geometry.index?.count??p.count)/3*(o.isInstancedMesh?o.count:1);for(const n of p.array)if(!Number.isFinite(n))invalid++;if(o.isInstancedMesh)for(const n of o.instanceMatrix.array)if(!Number.isFinite(n))invalid++;}});
    return{vertices,invalid,triangles,meshes,lights,reflectors,worldY:g.getWorldPosition(g.position.clone()).y,pondTarget:g.children.find(o=>o.isReflector).getRenderTarget().width,
      oldLeaves:!!g.getObjectByName('Circuit Garden · layered evergreen leaves'),blossoms:g.getObjectByName('Data Park · central pink blossom canopy').count+g.getObjectByName('Data Park · central cyan blossom canopy').count,
      circuitColors:[0,1,2,3].map(i=>g.getObjectByName(`Data Park · plaza circuit color ${i}`).material.emissive.getHexString())};
  });
  check(geometry.invalid===0&&geometry.vertices>0,'All park geometry has finite vertices',geometry);
  check(Math.abs(geometry.worldY+38)<.001,'Garden rests on the existing street elevation');
  check(geometry.meshes<=30&&geometry.triangles<850000&&geometry.lights<=1&&geometry.reflectors===1&&geometry.pondTarget===512,'Park stays within bounded geometry, lighting and reflection budgets');
  check(!geometry.oldLeaves&&garden.trees.willowCount+1===garden.treeCount&&geometry.blossoms>20000,'Every old park canopy is replaced by willows or the central blossom tree');
  check(garden.trees.palette.every(color=>garden.trees.willows.some(t=>t.color===color))&&garden.trees.willows.some(t=>t.type.includes('chrome')),'Grove includes cyan, pink, violet and mixed chrome reference forms');
  check(garden.trees.center.height>Math.max(...garden.trees.willows.map(t=>t.height))*1.8,'Central blossom tree is substantially taller than the surrounding willows');
  const streams=await page.evaluate(()=>{
    const points=window.__qaRoom.scene.getObjectByName('Data Park · travelling sparkle streams'),shader=window.__qaTreeStreamShader;
    const texture=shader.uniforms.treeStreamPaths.value.image;
    return {points:points.geometry.attributes.position.count,visible:points.visible,depthTest:points.material.depthTest,depthWrite:points.material.depthWrite,
      invalid:[...Object.values(points.geometry.attributes).flatMap(attribute=>Array.from(attribute.array)),...texture.data].filter(n=>!Number.isFinite(n)).length,
      pathRows:texture.height,clock:shader.uniforms.treeStreamTime.value,atmosphere:points.material.userData.cityAtmosphere.kind};
  });
  check(streams.visible&&streams.points>1000&&streams.points<15000&&streams.invalid===0&&streams.pathRows===garden.trees.streams.paths&&streams.depthTest&&!streams.depthWrite&&streams.atmosphere==='neon','Compiled sparkle effect has finite paths, depth occlusion and a bounded particle batch',streams);
  check(garden.trees.streams.trees===garden.treeCount&&Object.values(garden.trees.streams.parts).every(count=>count>0),'Data streams reach every tree, from roots to the willow strands and central canopy');
  check(geometry.circuitColors.join(',')==='168aff,48b3ff,ff389f,ff79c7'&&garden.circuits.routeCount>100,'Dense paving network uses the Data Plaza palette in rendered materials');
  const conflicts=initial.balconyExterior.outerMarket.vendors.filter(v=>v.x>garden.bounds.minX-2&&v.x<garden.bounds.maxX+2&&v.z>garden.bounds.minZ-2&&v.z<garden.bounds.maxZ+2);
  check(conflicts.length===0,'Market vendor geometry stays outside the park',conflicts);
  const towerConflicts=initial.balconyExterior.transitGuideway.nearTowerFootprints.filter(([x,z,w,d])=>garden.ponds.some(p=>Math.abs(x-p.x)<w/2+p.radiusX+.6&&Math.abs(z-p.z)<d/2+p.radiusZ+.6));
  check(towerConflicts.length===0,'Ponds and coping do not intersect existing towers',towerConflicts);
  const hero=garden.trees.center,hx=hero.x+58,hz=hero.z+88;
  check(garden.ponds.every(p=>Math.hypot(Math.max(0,Math.abs(hx-p.x)-hero.rootRadius)/p.radiusX,Math.max(0,Math.abs(hz-p.z)-hero.rootRadius)/p.radiusZ)>1),'Central tree roots remain on the dry island outside both ponds');
  check([garden.stream.start,garden.stream.end].every(([x,z],i)=>{const p=garden.ponds[i];return ((x-p.x)/p.radiusX)**2+((z-p.z)/p.radiusZ)**2<.98;})&&garden.stream.openCoping,'Stream overlaps both water surfaces through open coping');
  check(initial.balconyExterior.transitGuideway.routePoints.length>3&&initial.balconyExterior.market&&initial.balconyExterior.dataMall,'Existing transit, market and Data Mall remain present');
  await view('balcony-garden');let current=await state();
  check(current.position[0]===4.55&&current.position[1]===1.65&&current.look.yaw!==initial.look.yaw,'Garden guide view stays on the balcony at eye height');
  await shot('guide-day');
  await view('balcony-right');check((await state()).position[0]===3.8,'Existing right-hand balcony guide remains usable');
  await show();await page.locator('#city-time-select').selectOption('night');await settle();await hide();
  await page.evaluate(()=>window.__qaView([4.55,1.65,-5],[70,-25,83]));await shot('balcony-night');
  const night=await appearance();check((await state()).balconyExterior.garden.timeOfDay==='night'&&night.light>0,'Night selection updates park lighting');
  report.performance.balcony=await page.evaluate(async()=>{
    const times=[];let prev=performance.now();for(let i=0;i<62;i++){const now=await new Promise(requestAnimationFrame);if(i>1)times.push(now-prev);prev=now;}times.sort((a,b)=>a-b);
    return{medianMs:times[30],p95Ms:times[57],render:window.__qaRenderer.info.render};
  });
  await show();await page.locator('#city-weather-select').selectOption('clear');await settle();const dry=await appearance();
  await page.locator('#city-weather-select').selectOption('rain');await settle();const wet=await appearance();
  check(dry.paving>wet.paving&&!dry.wetReflection&&wet.wetReflection,'Rain changes paving roughness and enables shared wet reflections',{dry,wet});
  await page.locator('#city-season-select').selectOption('autumn');await settle();const autumn=await appearance();
  await page.locator('#city-season-select').selectOption('winter');await page.locator('#city-weather-select').selectOption('snow');await settle();const snow=await appearance();
  check(snow.planting!==autumn.planting&&(await state()).balconyExterior.garden.season==='winter','Planting islands follow independent season and snow settings');
  await hide();await shot('balcony-snow');
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(100);const still=await appearance();await page.waitForTimeout(300);
  const frozen=await appearance();check(JSON.stringify(still.waterOffset)===JSON.stringify(frozen.waterOffset)&&JSON.stringify(still.petalMatrix)===JSON.stringify(frozen.petalMatrix)&&still.streamTime===frozen.streamTime,'Reduced motion freezes water, drifting petals and the rendered sparkle shader');
  await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForTimeout(300);
  const resumed=await appearance();check(JSON.stringify(still.waterOffset)!==JSON.stringify(resumed.waterOffset)&&JSON.stringify(still.petalMatrix)!==JSON.stringify(resumed.petalMatrix)&&resumed.streamTime>frozen.streamTime,'Water, petals and rendered sparkle streams resume when reduced motion is disabled');
  await show();await page.locator('#city-season-select').selectOption('summer');await page.locator('#city-weather-select').selectOption('rain');await page.locator('#city-time-select').selectOption('day');await settle();await hide();
  await page.setViewportSize({width:390,height:844});await view('balcony-garden');await shot('guide-mobile');
  check(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth),'Garden guide remains usable without mobile overflow');
  await page.setViewportSize({width:1440,height:1000});await view('balcony');await shot('plaza-regression');
  check((await state()).balconyExterior.market&&(await state()).balconyExterior.transitGuideway.length>100,'Original plaza guide and transit remain operational');
  check(report.errors.length===0,'No browser or WebGL errors',report.errors);
}finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));await browser.close();}
