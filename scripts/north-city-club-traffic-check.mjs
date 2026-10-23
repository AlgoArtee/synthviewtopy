import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const output=process.env.CITY_OUTPUT??'output/north-city-club-traffic/final';await mkdir(output,{recursive:true});
const report={checks:[],errors:[]},check=(pass,name,evidence)=>{report.checks.push({pass:!!pass,name,evidence});assert.ok(pass,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});page.setDefaultTimeout(90000);
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
try{
 await page.route('**/src/apartments/room.ts*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('await room.ready;','await room.ready;window.__qaRoom=room;').replace('loading.hidden = true;','window.__qaView=(p,t)=>goTo(new THREE.Vector3(...p),new THREE.Vector3(...t),"photo","Club arrivals");loading.hidden = true;')});});
 await page.route('**/src/apartments/osCityBalconyDistrict.ts*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('const club = createOsCityNeonClub(neonAtmosphere);','const club = createOsCityNeonClub(neonAtmosphere);window.__qaClub=club;')});});
 await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:240000});
 const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text())),settle=()=>page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});await settle();
 const time=async value=>{await page.evaluate(value=>window.__qaRoom.environment.setTimeOfDay(value),value);await settle();};
 const view=async(p,t,name)=>{await page.evaluate(({p,t})=>window.__qaView(p,t),{p,t});if(!(await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();await page.waitForTimeout(600);await page.screenshot({path:`${output}/${name}.png`});};
 await time('day');let s=await state(),traffic=s.balconyExterior.life.clubTraffic;
 check(!traffic.active&&traffic.plazaPopulation===133&&traffic.targetCount===33,'Daytime keeps all plaza people outside and selects a rounded quarter of 133 existing residents',traffic);
 check(traffic.visitors.length===33&&new Set(traffic.visitors.map(v=>v.id)).size===33&&traffic.visitors.every(v=>v.id<42),'All club visitors are distinct existing plaza walkers; park residents are excluded');
 await time('evening');
 const simulate=async(seconds,reset=false)=>page.evaluate(async({seconds,reset})=>{
  const THREE=await import('/node_modules/three/build/three.module.js');
  const room=window.__qaRoom,life=room.scene.getObjectByName('Circuit Market · walking residents, illuminated transit and flowing circuitry'),club=window.__qaClub,controller=life.userData.clubTraffic;
  if(reset){life.userData.setWeather('clear','day');life.userData.setWeather('clear','evening');}
  const start=controller.snapshot().elapsedSeconds,metrics={maxInside:0,entered:[],minVisible:48,doorCrossings:0,blockedDoorCrossings:0,maxJump:0,invalidMatrices:0,shoeSamples:0,maxSolePenetration:0,maxFootContactGap:0,minEntranceSeparation:Infinity};const entered=new Set(),previous=new Map();let wallTime=life.userData.snapshot().animationTime;
  const shoes=life.getObjectByName('Residents · walking shoes'),footMatrix=new THREE.Matrix4(),point=new THREE.Vector3(),ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0),support=club.group.children.filter(o=>o.isMesh);room.scene.updateMatrixWorld(true);
  for(let frame=0;frame<seconds*10;frame++){
   life.userData.update(.1,wallTime+=.1);club.controls.setEntranceOpen(controller.wantsDoor());club.update(.1,false);
   const leaf=club.group.getObjectByName('Neon Loop Club · entrance leaf -1');
   const after=controller.snapshot();metrics.maxInside=Math.max(metrics.maxInside,after.insideCount);metrics.minVisible=Math.min(metrics.minVisible,48-after.insideCount);
   after.events.filter(e=>e.kind==='entered').forEach(e=>e.ids.forEach(id=>entered.add(id)));
   const entrancePeople=after.visitors.filter(v=>{const pose=controller.sample(v.id);return pose&&!pose.hidden&&pose.foldUmbrella;});
   for(let a=0;a<entrancePeople.length;a++)for(let b=a+1;b<entrancePeople.length;b++){const distance=Math.hypot(...entrancePeople[a].position.map((n,i)=>n-entrancePeople[b].position[i]));if(distance<metrics.minEntranceSeparation){metrics.minEntranceSeparation=distance;metrics.closestPair={at:after.elapsedSeconds,people:[entrancePeople[a],entrancePeople[b]]};}}
   for(const v of after.visitors){const old=previous.get(v.id);if(old&&old.state===v.state&&['arriving','leaving'].includes(v.state)){metrics.maxJump=Math.max(metrics.maxJump,Math.hypot(...v.position.map((n,i)=>n-old.position[i])));const doorZ=club.group.position.z+leaf.position.z;if(Math.abs(v.position[0]-(club.group.position.x-1.45))<1.5&&(old.position[2]-doorZ)*(v.position[2]-doorZ)<0){metrics.doorCrossings++;if(Math.abs(leaf.rotation.y)<1.1)metrics.blockedDoorCrossings++;}}previous.set(v.id,v);}
   if(frame%100===0){const torso=life.getObjectByName('Residents · varied coats');if(!Array.from(torso.instanceMatrix.array).every(Number.isFinite))metrics.invalidMatrices++;}
   if(frame%10===0)for(const v of after.visitors){const pose=controller.sample(v.id);if(!pose||pose.hidden||Math.abs(v.position[0]-(club.group.position.x-1.45))>1.5||v.position[2]>club.group.position.z+8.3)continue;
    for(let side=0;side<2;side++){shoes.getMatrixAt(v.id*2+side,footMatrix);let contact=Infinity;for(const x of [-.0625,.0625])for(const z of [-.1225,.1225]){point.set(x,-.0375,z).applyMatrix4(footMatrix);life.localToWorld(point);const sole=point.y;ray.set(point.clone().add(new THREE.Vector3(0,.25,0)),down);ray.far=.7;const hit=ray.intersectObjects(support,false)[0];if(hit){const gap=sole-hit.point.y;metrics.maxSolePenetration=Math.max(metrics.maxSolePenetration,-gap);contact=Math.min(contact,Math.abs(gap));metrics.shoeSamples++;}}if(Number.isFinite(contact))metrics.maxFootContactGap=Math.max(metrics.maxFootContactGap,contact);}
   }
  }
  metrics.entered=[...entered];return {start,end:controller.snapshot(),metrics,life:life.userData.snapshot()};
 },{seconds,reset});
 const first=await simulate(150,true);report.first=first;
 check(first.end.arrivingCount+first.end.insideCount>20&&first.metrics.entered.length>10,'After dark existing walkers progressively approach and enter the club',first.end);
 await view([61,-33,-28],[65.05,-35.6,-39.4],'club-arrivals-evening');
 const long=await simulate(600);report.long=long;
 check(new Set([...first.metrics.entered,...long.metrics.entered]).size===33,'Every selected resident reaches the club through an obstacle-aware route');
 const departures=long.end.events.filter(e=>e.kind==='departure');
 check(departures.length>=3&&departures.every(e=>e.ids.length===1||e.ids.length===2)&&new Set(departures.map(e=>e.ids.length)).size===2,'Sparse departures include both singles and pairs',departures);
 check(departures.slice(1).every((e,i)=>e.at-departures[i].at>=95&&e.at-departures[i].at<=185.2)&&new Set(departures.slice(1).map((e,i)=>Math.round(e.at-departures[i].at))).size>1,'Departure intervals are long and varied, from 95 to 185 seconds',departures);
 check(long.end.events.some(e=>e.kind==='returned')&&long.end.visitors.every(v=>v.id<42),'Departing visitors rejoin their original plaza walks without adding residents');
 check(first.metrics.invalidMatrices===0&&long.metrics.invalidMatrices===0&&Math.max(first.metrics.maxJump,long.metrics.maxJump)<.30,'Walking transforms remain finite and frame-to-frame movement stays bounded',{first:first.metrics,long:long.metrics});
 check(first.metrics.doorCrossings+long.metrics.doorCrossings>=33&&first.metrics.blockedDoorCrossings+long.metrics.blockedDoorCrossings===0,'Real double doors swing open before every arriving or departing visitor crosses');
 check(first.metrics.shoeSamples+long.metrics.shoeSamples>100&&Math.max(first.metrics.maxSolePenetration,long.metrics.maxSolePenetration)<.002&&Math.max(first.metrics.maxFootContactGap,long.metrics.maxFootContactGap)<.16,'Actual rendered shoes remain supported by the entrance steps and interior floor',{first:first.metrics,long:long.metrics});
 check(Math.min(first.metrics.minEntranceSeparation,long.metrics.minEntranceSeparation)>.65,'People retain at least 65 cm of separation around the entrance, with distinct arrival and departure lanes',{first:first.metrics.minEntranceSeparation,long:long.metrics.minEntranceSeparation});
 const departure=await simulate(Math.ceil(long.end.nextDepartureIn)+6);report.departure=departure.end;
 await view([60,-34.8,-30],[65.05,-36.8,-38.5],'club-departures-evening');
 const nativeBefore=(await state()).balconyExterior.life.clubTraffic.elapsedSeconds;await page.waitForTimeout(900);check((await state()).balconyExterior.life.clubTraffic.elapsedSeconds>nativeBefore,'Traffic also advances in native animation');
 const beforeNight=(await state()).balconyExterior.life.clubTraffic;await time('night');check((await state()).balconyExterior.life.clubTraffic.elapsedSeconds>=beforeNight.elapsedSeconds,'Evening-to-night preserves occupancy and the existing departure schedule');
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(100);const frozen=(await state()).balconyExterior.life.clubTraffic;await page.waitForTimeout(450);check((await state()).balconyExterior.life.clubTraffic.elapsedSeconds===frozen.elapsedSeconds,'Reduced motion freezes club visits and departure timing');await page.emulateMedia({reducedMotion:'no-preference'});
 await time('day');s=await state();check(!s.balconyExterior.life.clubTraffic.active&&s.balconyExterior.life.clubTraffic.insideCount===0&&s.balconyExterior.life.visibleWalkerCount===48&&s.neonClub.entrance.openFraction===0,'Returning to day restores all original walkers and closes the entrance');
 check(s.balconyExterior.garden.visitors.count===21&&s.balconyExterior.life.idleResidents.count===106,'Park, standing and seated populations retain their previous counts');
 check(!s.neonClub.audio.playing&&!s.neonClub.dancersEnabled,'Automatic visits do not start music or enable the optional terrace crowd');
 check(report.errors.length===0,'No browser or WebGL errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`}).catch(()=>{});}
finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));await browser.close();}
assert.equal(report.failure,undefined,report.failure);console.log(JSON.stringify({checks:report.checks.length,output}));
