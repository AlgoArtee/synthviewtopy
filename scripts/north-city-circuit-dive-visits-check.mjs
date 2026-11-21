import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const output=process.env.CITY_OUTPUT??'output/north-city-circuit-dive-visits/final';await mkdir(output,{recursive:true});
const report={checks:[],errors:[],captures:[]},check=(ok,name,evidence)=>{report.checks.push({passed:!!ok,name,evidence});assert.ok(ok,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});page.setDefaultTimeout(60000);
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
try{
  await page.addInitScript(()=>{
    window.__qaWall=Number(sessionStorage.getItem('qaDiveWall'))||Date.now();Date.now=()=>window.__qaWall;
    if(!sessionStorage.getItem('qaDiveBoot')){localStorage.removeItem('north-city-circuit-dive-visits-v1');sessionStorage.setItem('qaDiveBoot','1');}
    localStorage.setItem('north-city-holiday-v1','none');localStorage.setItem('north-city-environment-v1',JSON.stringify({season:'summer',timeOfDay:'day',weather:'rain'}));
    localStorage.setItem('north-city-ambience',JSON.stringify({muted:true,volume:.5,selections:{}}));
  });
  await page.route(/\/src\/apartments\/room\.ts(?:\?.*)?$/,async route=>{const response=await route.fetch(),source=await response.text();await route.fulfill({response,body:source.replace('await room.ready;','await room.ready; window.__qaRoom=room;').replace('const rendering = createRoomRendering(renderer, room.scene, camera);','const rendering = createRoomRendering(renderer, room.scene, camera); window.__qaRendering=rendering; window.__qaGoTo=goTo;')});});
  const ready=async()=>page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:300000});
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded',timeout:120000});await ready();console.log('Actual room ready');
  await page.evaluate(async()=>{window.__qaThree=await import('/node_modules/three/build/three.module.js');});
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const traffic=async()=>(await state()).balconyExterior.circuitDive.traffic;
  const capture=async(name,position=[40.5,-26,24.5],target=[40.5,-34.6,34.2])=>{
    await page.evaluate(async({position,target})=>{const THREE=await import('/node_modules/three/build/three.module.js');window.__qaGoTo(new THREE.Vector3(...position),new THREE.Vector3(...target),'dive-visits-qa','Circuit Dive visitors');if(!JSON.parse(window.render_game_to_text()).controlsCollapsed)document.querySelector('#city-controls-toggle').click();window.__qaRendering.render();},{position,target});
    await page.screenshot({path:`${output}/${name}.png`});report.captures.push(name);
  };
  const simulate=async(seconds,wall=true)=>page.evaluate(({seconds,wall})=>{
    let district;window.__qaRoom.scene.traverse(o=>{if(o.userData.circuitDiveTraffic)district=o;});
    const controller=district.userData.circuitDiveTraffic,bar=district.userData.circuitDive,THREE=window.__qaThree;
    const metrics={crossings:0,blockedCrossings:0,maxJump:0,minEntranceSeparation:Infinity,shoeSamples:0,maxSolePenetration:0,maxContactGap:0};
    const initial=controller.snapshot(),previous=new Map(initial.visitors.map(v=>[v.id,v]));
    const residents=JSON.parse(window.render_game_to_text()).balconyExterior.life.idleResidents.residents;
    const shoeMesh=district.getObjectByName('Idle residents · planted shoes'),shoeMatrix=new THREE.Matrix4(),point=new THREE.Vector3(),ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
    const support=bar.group.children.filter(o=>o.isMesh&&!o.material.transparent&&/stone|reveals|bronze|steel/.test(o.material.name));
    const steps=Math.ceil(seconds/.05),dt=seconds/steps;
    for(let frame=0;frame<steps;frame++){
      if(wall)window.__qaWall+=dt*1000;
      controller.update(dt);bar.setEntranceOpen(controller.wantsDoor());bar.update(dt);
      const s=controller.snapshot();
      for(const v of s.visitors){const old=previous.get(v.id);
        if(old&&old.state===v.state&&['arriving','leaving'].includes(v.state)){
          metrics.maxJump=Math.max(metrics.maxJump,Math.hypot(...v.position.map((n,i)=>n-old.position[i])));
          const z=bar.group.position.z-6.24;if((old.position[2]-z)*(v.position[2]-z)<0&&Math.abs(v.position[0]-bar.group.position.x)<1.25){metrics.crossings++;if(!bar.doorReady())metrics.blockedCrossings++;}
        }
        previous.set(v.id,v);
      }
      const near=s.visitors.filter(v=>['arriving','leaving'].includes(v.state)&&Math.abs(v.position[0]-bar.group.position.x)<2&&v.position[2]>bar.group.position.z-10);
      for(let a=0;a<near.length;a++)for(let b=a+1;b<near.length;b++)metrics.minEntranceSeparation=Math.min(metrics.minEntranceSeparation,Math.hypot(...near[a].position.map((n,i)=>n-near[b].position[i])));
      if(near.length&&frame%20===0){
        district.userData.update(0,0);district.updateWorldMatrix(true,true);
        for(const v of near){const index=residents.findIndex(r=>r.id===v.id);for(let side=0;side<2;side++){
          shoeMesh.getMatrixAt(index*2+side,shoeMatrix);let contact=Infinity;
          for(const x of [-.065,.065])for(const z of [-.12,.12]){
            point.set(x,-.045,z).applyMatrix4(shoeMatrix);shoeMesh.localToWorld(point);const sole=point.y;
            ray.set(point.clone().add(new THREE.Vector3(0,.25,0)),down);ray.far=.7;const hit=ray.intersectObjects(support,false)[0];
            if(hit){const gap=sole-hit.point.y;if(-gap>metrics.maxSolePenetration){metrics.maxSolePenetration=-gap;metrics.worstSole={gap,point:point.toArray(),surface:hit.object.name,id:v.id};}contact=Math.min(contact,Math.abs(gap));metrics.shoeSamples++;}
          }
          if(Number.isFinite(contact))metrics.maxContactGap=Math.max(metrics.maxContactGap,contact);
        }}
      }
    }
    district.userData.update(0,0);window.__qaRendering.render();return{initial,final:controller.snapshot(),metrics};
  },{seconds,wall});
  let s=await state(),e=s.balconyExterior,t=e.circuitDive.traffic;report.initial=s;
  check(t.targetCount===20&&new Set(t.visitors.map(v=>v.id)).size===20&&t.open24Hours,'Exactly 20 existing residents participate in the 24-hour bar routine');
  const selected=t.visitors.map(v=>v.id),idle=e.life.idleResidents.residents;
  check(selected.every(id=>idle.some(r=>r.id===id&&r.area==='plaza'&&!r.seat&&!r.socialGroup)),'Bar visits use ungrouped plaza residents, preserving park, seats and conversation groups');
  check(new Set(t.visitors.map(v=>Math.round(v.dueAt))).size===20&&Math.max(...t.visitors.map(v=>v.dueAt))-Math.min(...t.visitors.map(v=>v.dueAt))>600000,'Arrival times are independently scattered across the first 20 minutes');
  const stands=e.market.stalls.filter(v=>['SMART FABRIC','MEMORY DREAM','RETRO / VINYL'].includes(v.name));
  check(e.market.count===10&&stands.length===3&&stands.every(v=>v.x-v.width/2>52.4&&v.z>24),'All three original stands are retained on the spacious side opposite Neuralware');
  const layout=await page.evaluate(async()=>{
    const {createCityPlazaWalkingPaths}=await import('/src/apartments/osCityPlazaLife.ts');
    const e=JSON.parse(window.render_game_to_text()).balconyExterior,footprints=e.market.footprints,paths=createCityPlazaWalkingPaths();
    const moved=e.market.stalls.flatMap((s,i)=>['SMART FABRIC','MEMORY DREAM','RETRO / VINYL','SYNTH FRUIT','KURO · MECH'].includes(s.name)?[{...footprints[i],name:s.name}]:[]);
    let minRoute=Infinity,minStall=Infinity;
    for(const a of moved){for(const path of paths)for(const p of path.getSpacedPoints(1000))minRoute=Math.min(minRoute,Math.hypot(Math.max(0,Math.abs(p.x-a.x)-a.halfWidth),Math.max(0,Math.abs(p.z-a.z)-a.halfDepth)));for(const b of footprints)if(a.x!==b.x||a.z!==b.z)minStall=Math.min(minStall,Math.hypot(Math.max(0,Math.abs(a.x-b.x)-a.halfWidth-b.halfWidth),Math.max(0,Math.abs(a.z-b.z)-a.halfDepth-b.halfDepth)));}
    return{minRoute,minStall,forecourtClear:footprints.every(o=>Math.abs(o.x-40.5)>o.halfWidth+11.9||Math.abs(o.z-29)>o.halfDepth+2.4)};
  });report.layout=layout;
  check(layout.minRoute>.6&&layout.minStall>.8&&layout.forecourtClear,'Moved stands clear each other, full walking curves and the entire bar forecourt',layout);
  await capture('clear-forecourt');await capture('relocated-market',[67,-23,16],[64,-35.5,33]);
  await capture('market-facing-rows',[35,-7,7],[63,-36,32.5]);
  await capture('market-shopping-aisle',[80,-35.6,32.2],[62,-36.2,32.2]);
  if(!process.argv.includes('--layout-only')){
  const firstDue=Math.min(...t.visitors.map(v=>v.dueAt));await page.evaluate(firstDue=>{window.__qaWall=firstDue+1;},firstDue);
  let arrival=await simulate(6);report.arrival=arrival;
  check(arrival.final.arrivingCount>=1&&arrival.metrics.maxJump<.10,'Visitors begin walking from their own plaza locations with bounded steps');
  const arriving=arrival.final.visitors.find(v=>v.state==='arriving'),pos=arriving.position;
  await capture('walking-to-bar',[pos[0]-4,pos[1]+3-24,pos[2]-6],[pos[0],pos[1]+.9-24,pos[2]]);
  const early=await simulate(85);report.early=early;await capture('entrance-in-use');
  const allInside=await simulate(1300);report.allInside=allInside;
  check(allInside.final.insideCount===20,'All 20 residents reach the entrance and enter through valid walking routes',allInside.final.visitors.map(v=>({id:v.id,state:v.state})));
  check(allInside.final.visitors.every(v=>v.dwellMs>=7200000&&v.dwellMs<=10800000&&Math.abs(v.leaveAt-v.insideAt-v.dwellMs)<1),'Each actual entry starts a random two-to-three-hour stay');
  check(allInside.metrics.blockedCrossings+arrival.metrics.blockedCrossings+early.metrics.blockedCrossings===0&&allInside.metrics.crossings+arrival.metrics.crossings+early.metrics.crossings>=18,'Automatic doors clear the entrance before visitors cross',allInside.metrics);
  check(allInside.metrics.minEntranceSeparation>.65&&allInside.metrics.maxJump<.20,'Entrance traffic retains personal space and continuous walking over the steps',allInside.metrics);
  check(allInside.metrics.shoeSamples>100&&allInside.metrics.maxSolePenetration<.003&&allInside.metrics.maxContactGap<.15,'Actual rendered shoes clear the supported steps, threshold and entry mat',allInside.metrics);
  s=await state();check(s.balconyExterior.life.idleResidents.visibleCount===86&&s.balconyExterior.life.idleResidents.count===106,'Indoor occupancy hides those same identities without adding or duplicating people');
  check(s.balconyExterior.socialGroups.groupedResidents===24&&s.balconyExterior.garden.visitors.count===21,'Conversation groups and park visitors remain intact');
  const occupancy=(await traffic()).visitors.map(v=>({id:v.id,insideAt:v.insideAt,leaveAt:v.leaveAt}));
  for(const time of ['night','morning','day','evening'])await page.evaluate(time=>window.__qaRoom.environment.setTimeOfDay(time),time);
  check((await traffic()).insideCount===20&&(await traffic()).visitors.every(v=>occupancy.find(o=>o.id===v.id).leaveAt===v.leaveAt),'All four scene times preserve occupancy and real-hour departure dates');
  await page.evaluate(()=>sessionStorage.setItem('qaDiveWall',String(window.__qaWall)));await page.reload({waitUntil:'domcontentloaded'});await ready();
  await page.evaluate(async()=>{window.__qaThree=await import('/node_modules/three/build/three.module.js');});
  t=await traffic();check(t.restored&&t.insideCount===20&&t.visitors.every(v=>occupancy.find(o=>o.id===v.id)?.leaveAt===v.leaveAt),'Reload preserves all inside residents and their original departure deadlines');
  const firstExit=Math.min(...t.visitors.map(v=>v.leaveAt));await page.evaluate(firstExit=>{window.__qaWall=firstExit-1;},firstExit);await simulate(.05,false);
  check((await traffic()).insideCount===20,'Nobody leaves before the assigned two-to-three-hour deadline');
  await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>{window.__qaWall+=4000;});await page.evaluate(()=>window.advanceTime(2000));
  check((await traffic()).insideCount===20&&(await traffic()).leavingCount===0,'Reduced motion freezes travel while the real-hour schedule can become due');await page.emulateMedia({reducedMotion:'no-preference'});
  const leaving=await simulate(3);report.leaving=leaving;check(leaving.final.leavingCount>=1,'Overdue visitors begin a visible departure when motion resumes');
  await capture('leaving-the-bar');
  await page.evaluate(()=>{const e=JSON.parse(window.render_game_to_text()).balconyExterior.circuitDive.traffic;window.__qaWall=Math.max(...e.visitors.map(v=>v.leaveAt))+1;});
  const returned=await simulate(900);report.returned=returned;
  check(returned.final.visitors.every(v=>v.cycles>=1),'Every one of the 20 visitors eventually returns to the plaza',returned.final.visitors.map(v=>({id:v.id,state:v.state,cycles:v.cycles})));
  check(returned.final.events.filter(e=>e.kind==='leaving').every(event=>event.at>=occupancy.find(o=>o.id===event.id).leaveAt),'Completed departures respect their saved real-hour deadlines');
  check(returned.metrics.blockedCrossings===0&&returned.metrics.maxJump<.20,'Returning visitors pass through open doors and keep bounded movement',returned.metrics);
  await page.setViewportSize({width:390,height:844});await capture('phone-clear-forecourt',[4.775,1.65,-5],[40.5,-32.5,40.5]);
  check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Updated scene fits a phone viewport');
  }else{
    await page.setViewportSize({width:390,height:844});await capture('phone-market',[35,-7,7],[63,-36,32.5]);
    check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Market view fits a phone viewport');
  }
  check(report.errors.length===0,'No browser or WebGL errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`,timeout:10000}).catch(()=>{});}
finally{await writeFile(output+'/results.json',JSON.stringify(report,null,2));await browser.close();}
console.log(JSON.stringify({checks:report.checks.length,passed:report.checks.filter(c=>c.passed).length,failure:report.failure,errors:report.errors,captures:report.captures},null,2));assert.equal(report.failure,undefined);
