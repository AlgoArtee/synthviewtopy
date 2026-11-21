import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const output=process.env.CITY_OUTPUT??'output/north-city-circuit-dive';await mkdir(output,{recursive:true});
const report={checks:[],errors:[],captures:[]},check=(condition,name,evidence)=>{report.checks.push({passed:!!condition,name,evidence});assert.ok(condition,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});page.setDefaultTimeout(60000);
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
try{
  await page.addInitScript(()=>{localStorage.setItem('north-city-environment-v1',JSON.stringify({season:'summer',timeOfDay:'day',weather:'rain'}));localStorage.setItem('north-city-holiday-v1','none');localStorage.setItem('north-city-ambience',JSON.stringify({muted:true,volume:.5,selections:{}}));});
  await page.route(/\/src\/apartments\/room\.ts(?:\?.*)?$/,async route=>{const response=await route.fetch(),source=await response.text();await route.fulfill({response,body:source.replace('await room.ready;','await room.ready; window.__qaRoom=room;').replace('const rendering = createRoomRendering(renderer, room.scene, camera);','const rendering = createRoomRendering(renderer, room.scene, camera); window.__qaCamera=camera; window.__qaRendering=rendering; window.__qaGoTo=goTo;')});});
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded',timeout:120000});await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:300000});console.log('Actual room ready');
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const advance=seconds=>page.evaluate(seconds=>window.advanceTime(seconds*1000),seconds);
  const go=async(position,target,zoom=0)=>{await page.evaluate(async({position,target})=>{const THREE=await import('/node_modules/three/build/three.module.js');window.__qaGoTo(new THREE.Vector3(...position),new THREE.Vector3(...target),'circuit-dive-qa','Circuit Dive reference review');},{position,target});if(zoom){await page.mouse.move(700,450);await page.mouse.wheel(0,zoom);}};
  const capture=async name=>{await page.evaluate(()=>window.__qaRendering.render());await page.screenshot({path:`${output}/${name}.png`});report.captures.push(name);};
  const hide=async()=>{if(!(await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();};
  const environment=async(time,weather='rain')=>{await page.evaluate(({time,weather})=>{window.__qaRoom.environment.setTimeOfDay(time);window.__qaRoom.environment.setWeather(weather);},{time,weather});await advance(.2);};
  let s=await state(),e=s.balconyExterior,d=e.circuitDive;report.initial={bar:d,groups:e.socialGroups,counts:e.life.idleResidents};
  check(d.style==='Reference glass circuit-roof pavilion'&&d.roof.panes===32&&d.roof.transparent&&!d.roof.opaqueSlab,'Dedicated Circuit Dive has the reference glass roof and no opaque roof slab',d);
  const geometry=await page.evaluate(()=>{const root=window.__qaRoom.scene.getObjectByName('Circuit Dive · glass circuit-roof bar');let triangles=0;const materials=[];root.traverse(o=>{if(o.isMesh){triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;materials.push({name:o.material.name,transparent:o.material.transparent,opacity:o.material.opacity});}});return{triangles,materials};});
  check(geometry.triangles<80000&&d.drawCalls<=26,'Detailed pavilion stays within its geometry and draw-call budget',geometry);
  check(geometry.materials.some(m=>m.name.includes('structural roof')&&m.transparent&&m.opacity<.8)&&geometry.materials.some(m=>m.name.includes('warm cursive'))&&geometry.materials.some(m=>m.name.includes('LIVE Music')),'Real glazing and both separate illuminated sign treatments are present');
  check(d.circuitSegments>200&&d.terminalCount>80,'Roof and facade carry fine cyan circuits with warm pin lights',{segments:d.circuitSegments,terminals:d.terminalCount});
  check(e.socialGroups.groups.length>=6&&e.socialGroups.groupedResidents>=18,'A subset of plaza residents forms pairs and small conversation circles',e.socialGroups);
  const residents=e.life.idleResidents.residents,plaza=residents.filter(r=>r.area==='plaza'),grouped=plaza.filter(r=>r.socialGroup);
  check(residents.length===106&&plaza.length===91&&plaza.filter(r=>r.pose==='seated').length===8&&residents.filter(r=>r.area==='park').length===15&&e.life.plazaWalkerCount===42,'Neighborhood, seat, park and walking populations remain unchanged');
  const memberIds=e.socialGroups.groups.flatMap(g=>g.residentIds);check(new Set(memberIds).size===memberIds.length&&grouped.length===memberIds.length&&plaza.filter(r=>!r.socialGroup&&r.pose==='standing').length>40,'Groups reuse existing people and leave a broad spread of individual residents');
  let minPair=Infinity,minObstacle=Infinity,minFacing=1;
  for(const p of grouped){const g=e.socialGroups.groups.find(g=>g.id===p.socialGroup),dx=g.center[0]-p.position[0],dz=g.center[2]-p.position[2];minFacing=Math.min(minFacing,(Math.sin(p.heading)*dx+Math.cos(p.heading)*dz)/Math.hypot(dx,dz));for(const q of residents.filter(q=>q.area==='plaza'&&q.id!==p.id))minPair=Math.min(minPair,Math.hypot(p.position[0]-q.position[0],p.position[2]-q.position[2]));for(const o of e.life.pedestrianObstacles)minObstacle=Math.min(minObstacle,Math.hypot(Math.max(0,Math.abs(p.position[0]-o.x)-o.halfWidth),Math.max(0,Math.abs(p.position[2]-o.z)-o.halfDepth)));}
  check(minFacing>.99,'Grouped residents face each other instead of random directions',{minFacing});check(minPair>=1.26&&minObstacle>=.79&&e.socialGroups.minimumWalkerClearance>=1.44,'Grouped people clear neighbors, fixtures and the full walking routes',{minPair,minObstacle,walker:e.socialGroups.minimumWalkerClearance});
  await page.locator('#room-menu-toggle').click();await page.locator('[data-viewpoint="balcony-circuit-dive"]').click();const guided=await state();check(guided.view==='balcony-circuit-dive'&&!guided.menuOpen&&Math.abs(guided.position[0]-4.775)<.001,'Room guide opens the new Circuit Dive balcony viewpoint');
  await hide();await go([4.775,1.65,-5],[40.5,-32.5,40.5],-300);await capture('balcony-day');
  await go([40.5,-8,11.5],[40.5,-34.5,40.0],-360);await capture('reference-day-rain');
  await environment('night');await capture('reference-night-rain');
  await go([40.5,-31.1,20.5],[40.5,-34.7,34.5],-200);await capture('entrance-night');
  await go([40.5,-26,26.9],[40.5,-35.2,34.2],240);await capture('entrance-unobscured');
  await go([4.775,1.65,-5],[40.5,-32.5,40.5],-300);await capture('balcony-night');
  await environment('day','clear');await go([40.5,-8,11.5],[40.5,-34.5,40.0],-360);await capture('reference-day-clear');
  await go([4.775,1.65,-5],[43,-37,-5],-270);await capture('groups-balcony-overview');
  for(let i=0;i<Math.min(3,e.socialGroups.groups.length);i++){const center=e.socialGroups.groups[i].center,x=center[0],y=center[1]-24,z=center[2];await go([x-4.8,y+3.0,z-6.5],[x,y+.85,z]);await capture('conversation-'+(i+1));}
  const pose=()=>page.evaluate(()=>{const scene=window.__qaRoom.scene,residents=JSON.parse(window.render_game_to_text()).balconyExterior.life.idleResidents.residents,indices=residents.flatMap((r,i)=>r.socialGroup?[i]:[]);return['breathing coats','planted shoes'].map((n,part)=>{const array=scene.getObjectByName('Idle residents · '+n).instanceMatrix.array;return indices.flatMap(i=>Array.from(array.slice(i*16*(part?2:1),(i+1)*16*(part?2:1))));});});
  const before=await pose();await advance(1.6);const after=await pose();check(before[0].some((v,i)=>v!==after[0][i])&&before[1].every((v,i)=>v===after[1][i]),'Social groups retain independent gestures and grounded feet');
  await page.emulateMedia({reducedMotion:'reduce'});const frozen=await pose();await advance(1);const still=await pose();check(frozen[0].every((v,i)=>v===still[0][i]),'Reduced motion freezes resident gestures');await page.emulateMedia({reducedMotion:'no-preference'});
  await environment('day','snow');s=await state();check(s.balconyExterior.snowAccumulation.visible&&s.balconyExterior.circuitDive.weather==='snow','New pavilion follows the shared weather and roof-snow system');await go([40.5,-8,11.5],[40.5,-34.5,40.0],-360);await capture('roof-snow');
  await environment('night','rain');await page.setViewportSize({width:390,height:844});await go([4.775,1.65,-5],[40.5,-32.5,40.5]);await capture('phone-balcony');check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Updated plaza fits a phone viewport');
  await page.setViewportSize({width:1440,height:1000});await go([40.5,-8,11.5],[40.5,-34.5,40.0],-360);await capture('final-reference-night');
  report.final=await state();check(report.errors.length===0,'No browser or WebGL errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`,timeout:10000}).catch(()=>{});}
finally{await writeFile(output+'/results.json',JSON.stringify(report,null,2));await browser.close();}
console.log(JSON.stringify({checks:report.checks.length,passed:report.checks.filter(c=>c.passed).length,errors:report.errors,failure:report.failure,captures:report.captures},null,2));assert.equal(report.failure,undefined);
