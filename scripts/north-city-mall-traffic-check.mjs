import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const output=process.env.CITY_OUTPUT??'output/north-city-mall-traffic/final';await mkdir(output,{recursive:true});
const report={checks:[],errors:[],captures:[]},check=(ok,name,evidence)=>{report.checks.push({passed:!!ok,name,evidence});assert.ok(ok,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});page.setDefaultTimeout(60000);
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
try{
  await page.addInitScript(()=>{
    window.__qaWall=Number(sessionStorage.getItem('qaMallWall'))||Date.now();Date.now=()=>window.__qaWall;
    if(!sessionStorage.getItem('qaMallBoot')){localStorage.removeItem('north-city-circuit-dive-visits-v1');localStorage.removeItem('north-city-data-mall-visits-v1');sessionStorage.setItem('qaMallBoot','1');}
    localStorage.setItem('north-city-holiday-v1','none');localStorage.setItem('north-city-environment-v1',JSON.stringify({season:'summer',timeOfDay:'day',weather:'rain'}));
    localStorage.setItem('north-city-ambience',JSON.stringify({muted:true,volume:.5,selections:{}}));
  });
  await page.route(/\/src\/apartments\/room\.ts(?:\?.*)?$/,async route=>{const response=await route.fetch(),source=await response.text();await route.fulfill({response,body:source.replace('await room.ready;','await room.ready; window.__qaRoom=room;').replace('const rendering = createRoomRendering(renderer, room.scene, camera);','const rendering = createRoomRendering(renderer, room.scene, camera); window.__qaRendering=rendering; window.__qaRenderer=renderer; window.__qaGoTo=goTo;')});});
  const ready=async()=>{
    await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:300000});
    await page.evaluate(async()=>{window.__qaRenderer.setAnimationLoop(null);window.__qaThree=await import('/node_modules/three/build/three.module.js');window.__qaRoom.scene.traverse(o=>{if(o.userData.mallTraffic)window.__qaDistrict=o;});});
  };
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded',timeout:120000});await ready();console.log('Actual room ready');
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const traffic=()=>page.evaluate(()=>window.__qaDistrict.userData.mallTraffic.snapshot());
  const capture=async(name,position=[62,-27,-5],target=[82,-33.7,-5])=>{
    await page.evaluate(({position,target})=>{const THREE=window.__qaThree;window.__qaGoTo(new THREE.Vector3(...position),new THREE.Vector3(...target),'mall-traffic-qa','Data Mall shoppers');if(!JSON.parse(window.render_game_to_text()).controlsCollapsed)document.querySelector('#city-controls-toggle').click();window.__qaRendering.render();},{position,target});
    await page.screenshot({path:`${output}/${name}.png`});report.captures.push(name);
  };
  const simulate=async(seconds,wall=true,stopAtEntrance=false)=>page.evaluate(({seconds,wall,stopAtEntrance})=>{
    const d=window.__qaDistrict,controller=d.userData.mallTraffic,mall=d.userData.mallEntrance,THREE=window.__qaThree,c=mall.group.position;
    const metrics={crossings:0,blockedCrossings:0,maxJump:0,minEntranceSeparation:Infinity,shoeSamples:0,maxSolePenetration:0,maxContactGap:0,fixtureConflicts:[]};
    const initial=controller.snapshot(),previous=new Map(initial.visitors.map(v=>[v.id,v]));
    const residents=d.userData.getSnapshot().life.idleResidents.residents,obstacles=d.userData.getSnapshot().life.pedestrianObstacles;
    const shoes=d.getObjectByName('Idle residents · planted shoes'),matrix=new THREE.Matrix4(),point=new THREE.Vector3(),ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
    const support=mall.group.children.filter(o=>o.isMesh&&['Data Mall · satin ceramic aluminium','Data Mall · gallery floors'].includes(o.material.name));
    const steps=Math.ceil(seconds/.05),dt=seconds/steps;
    for(let frame=0;frame<steps;frame++){
      if(wall)window.__qaWall+=dt*1000;controller.update(dt);mall.setEntranceOpen(controller.wantsDoor());mall.updateEntrance(dt);
      const s=controller.snapshot();
      for(const v of s.visitors){const old=previous.get(v.id);
        if(old&&old.state===v.state&&['arriving','leaving'].includes(v.state)){
          metrics.maxJump=Math.max(metrics.maxJump,Math.hypot(...v.position.map((n,i)=>n-old.position[i])));
          const x=c.x-mall.snapshot().automaticDoors.localDoorZ;if((old.position[0]-x)*(v.position[0]-x)<0){metrics.crossings++;if(!mall.doorReady())metrics.blockedCrossings++;}
          if(frame%20===0&&v.position[0]<c.x-10.8)for(const o of obstacles)if(Math.abs(v.position[0]-o.x)<o.halfWidth+.25&&Math.abs(v.position[2]-o.z)<o.halfDepth+.25&&metrics.fixtureConflicts.length<5)metrics.fixtureConflicts.push({id:v.id,p:v.position,o});
        }
        previous.set(v.id,v);
      }
      const near=s.visitors.filter(v=>['arriving','leaving'].includes(v.state)&&v.position[0]>c.x-12);
      for(let a=0;a<near.length;a++)for(let b=a+1;b<near.length;b++)metrics.minEntranceSeparation=Math.min(metrics.minEntranceSeparation,Math.hypot(...near[a].position.map((n,i)=>n-near[b].position[i])));
      if(near.length&&frame%20===0){
        d.userData.update(0,0);d.updateWorldMatrix(true,true);
        for(const v of near){const index=residents.findIndex(r=>r.id===v.id);for(let side=0;side<2;side++){
          shoes.getMatrixAt(index*2+side,matrix);let contact=Infinity;
          for(const x of [-.065,.065])for(const z of [-.12,.12]){
            point.set(x,-.045,z).applyMatrix4(matrix);shoes.localToWorld(point);const sole=point.y;
            ray.set(point.clone().add(new THREE.Vector3(0,.25,0)),down);ray.far=.7;const hit=ray.intersectObjects(support,false)[0];
            if(hit){const gap=sole-hit.point.y;if(-gap>metrics.maxSolePenetration){metrics.maxSolePenetration=-gap;metrics.worstSole={gap,point:point.toArray(),surface:hit.object.name,id:v.id};}contact=Math.min(contact,Math.abs(gap));metrics.shoeSamples++;}
          }
          if(Number.isFinite(contact))metrics.maxContactGap=Math.max(metrics.maxContactGap,contact);
        }}
      }
      if(stopAtEntrance&&near.some(v=>v.state==='arriving'&&v.position[0]>c.x-9.4&&v.position[0]<c.x-7.8))break;
    }
    d.userData.update(0,0);window.__qaRendering.render();return{initial,final:controller.snapshot(),metrics};
  },{seconds,wall,stopAtEntrance});
  let s=await state(),e=s.balconyExterior,t=e.dataMall.traffic;report.initial={mall:e.dataMall,bar:e.circuitDive.traffic,residents:e.life.idleResidents,socialGroups:e.socialGroups};
  check(t.targetCount===20&&new Set(t.visitors.map(v=>v.id)).size===20&&t.open24Hours,'Exactly 20 existing plaza shoppers participate at all scene times');
  const ids=t.visitors.map(v=>v.id),barIds=e.circuitDive.traffic.visitors.map(v=>v.id),idle=e.life.idleResidents.residents;
  check(ids.every(id=>!barIds.includes(id)&&idle.some(r=>r.id===id&&r.area==='plaza'&&!r.seat&&!r.socialGroup)),'Shopping identities are separate from bar, park, seated and grouped residents');
  check(new Set(t.visitors.map(v=>Math.round(v.dueAt))).size===20&&Math.max(...t.visitors.map(v=>v.dueAt))-Math.min(...t.visitors.map(v=>v.dueAt))>600000,'Mall arrivals are independently scattered across the first 20 minutes');
  check(e.dataMall.visitorCount===42&&e.dataMall.retailLevels===10&&e.dataMall.editableLabels===20&&e.socialGroups.groupedResidents===24,'Existing gallery shoppers, ten floors, signs and conversation groups remain present');
  const galleryContact=await page.evaluate(()=>{
    const THREE=window.__qaThree,m=window.__qaDistrict.userData.mallEntrance,shoes=m.group.getObjectByName('Data Mall · walking shoes'),matrix=new THREE.Matrix4(),p=new THREE.Vector3();
    const s=m.snapshot().visitors,indices=s.positions.flatMap((p,i)=>i>=40?[i]:[]);let maxGap=0,minEntryClearance=Infinity;
    for(let frame=0;frame<180;frame++){
      m.update(frame*.2);m.group.updateWorldMatrix(true,true);
      for(const i of indices)for(let side=0;side<2;side++){
        shoes.getMatrixAt(i*2+side,matrix);p.set(0,-.05,0).applyMatrix4(matrix);m.group.localToWorld(p);
        const gap=p.y-(m.supportHeight(p.x,p.z)-24);maxGap=Math.max(maxGap,Math.abs(gap));
      }
      const near=m.snapshot().visitors.positions.slice(40);for(const p of near)minEntryClearance=Math.min(minEntryClearance,6.85-p[2]);
    }
    return{maxGap,minEntryClearance};
  });check(galleryContact.maxGap<.09&&galleryContact.minEntryClearance>.6,'Existing vestibule browsers stay above the landing and behind the incoming shoppers',galleryContact);
  await capture('mall-entrance-closed');
  await page.evaluate(due=>{window.__qaWall=due+1;},Math.min(...t.visitors.map(v=>v.dueAt)));
  const walking=await simulate(6);report.walking=walking;check(walking.final.arrivingCount>=1&&walking.metrics.maxJump<.1,'Shoppers start at their own plaza positions and walk continuously');
  const v=walking.final.visitors.find(v=>v.state==='arriving'),p=v.position;await capture('walking-to-mall',[p[0]-4,p[1]-21,p[2]-5],[p[0],p[1]-23,p[2]]);
  const entry=await simulate(200,true,true);report.entry=entry;await capture('mall-entrance-in-use',[73,-32,-13],[81.5,-36.1,-7]);
  const geometry=await page.evaluate(()=>{
    const THREE=window.__qaThree,m=window.__qaDistrict.userData.mallEntrance;m.group.updateWorldMatrix(true,true);
    return{doors:m.snapshot().automaticDoors,leaves:m.group.children.filter(o=>o.name.includes('sliding door')).map(o=>{const box=new THREE.Box3().setFromObject(o).applyMatrix4(m.group.matrixWorld.clone().invert());return{x:o.position.x,min:box.min.toArray(),max:box.max.toArray()};})};
  });report.geometry=geometry;
  check(geometry.doors.openFraction===1&&geometry.leaves.every(o=>Math.abs(o.x)>5.5),'Automatic glass doors slide clear of both the arrival and exit lanes',geometry);
  check(geometry.leaves.every(o=>o.max[2]<7.135&&Math.max(Math.abs(o.min[0]),Math.abs(o.max[0]))<6.54),'Recessed tracks keep moving leaves behind fixed glazing and clear of the portal walls',geometry.leaves);
  const allInside=await simulate(1350);report.allInside=allInside;
  check(allInside.final.insideCount===20,'All 20 shoppers enter the mall through obstacle-aware plaza routes',allInside.final.visitors.map(v=>({id:v.id,state:v.state})));
  check(allInside.final.visitors.every(v=>v.dwellMs>=7200000&&v.dwellMs<=10800000&&Math.abs(v.leaveAt-v.insideAt-v.dwellMs)<1),'Each entry starts a random two-to-three-hour stay measured in real hours');
  const combined=[walking,entry,allInside].map(v=>v.metrics);
  check(combined.every(m=>m.blockedCrossings===0)&&combined.reduce((n,m)=>n+m.crossings,0)===20,'Every arriving shopper crosses only after the physical doors are open',combined);
  check(combined.every(m=>m.minEntranceSeparation>.65&&m.maxJump<.20&&!m.fixtureConflicts.length),'Visitors retain personal space and clear the plaza fixtures without jumps',combined);
  check(combined.reduce((n,m)=>n+m.shoeSamples,0)>100&&combined.every(m=>m.maxSolePenetration<.003&&m.maxContactGap<.15),'Rendered shoes remain supported by the actual steps and vestibule landing',combined);
  s=await state();check(s.balconyExterior.life.idleResidents.count===106&&s.balconyExterior.life.idleResidents.visibleCount===86-s.balconyExterior.circuitDive.traffic.insideCount,'Indoor shopping hides the same residents without duplicating or adding people');
  const occupancy=(await traffic()).visitors.map(v=>({id:v.id,insideAt:v.insideAt,leaveAt:v.leaveAt}));
  for(const time of ['night','morning','day','evening'])await page.evaluate(time=>window.__qaRoom.environment.setTimeOfDay(time),time);
  check((await traffic()).insideCount===20&&(await traffic()).visitors.every(v=>occupancy.find(o=>o.id===v.id).leaveAt===v.leaveAt),'All four time presets preserve occupancy and real-hour departure deadlines');
  await page.evaluate(()=>{window.__qaDistrict.userData.mallSigns.setLabel(7,'left','SHOP / LEVEL 07');sessionStorage.setItem('qaMallWall',String(window.__qaWall));});
  await page.reload({waitUntil:'domcontentloaded'});await ready();t=await traffic();
  check(t.restored&&t.insideCount===20&&t.visitors.every(v=>occupancy.find(o=>o.id===v.id)?.leaveAt===v.leaveAt),'Reload restores the same 20 shoppers and their original departure times');
  s=await state();check(s.mallSigns[6].left==='SHOP / LEVEL 07'&&s.balconyExterior.circuitDive.traffic.visitors.every(v=>barIds.includes(v.id)),'Mall visits preserve saved floor signs and Circuit Dive visitor identities');
  const firstExit=Math.min(...t.visitors.map(v=>v.leaveAt));await page.evaluate(at=>{window.__qaWall=at-1;},firstExit);await simulate(.05,false);check((await traffic()).insideCount===20,'Nobody exits before the assigned real-hour deadline');
  await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>{window.__qaWall+=4000;window.advanceTime(2000);});
  check((await traffic()).insideCount===20&&(await traffic()).leavingCount===0,'Reduced motion freezes overdue walking without losing the schedule');await page.emulateMedia({reducedMotion:'no-preference'});
  const leaving=await simulate(3);report.leaving=leaving;check(leaving.final.leavingCount>=1,'Overdue shoppers begin their exit when motion resumes');await capture('leaving-the-mall',[73,-32,3],[81.5,-36.1,-3]);
  await page.evaluate(()=>{window.__qaWall=Math.max(...window.__qaDistrict.userData.mallTraffic.snapshot().visitors.map(v=>v.leaveAt))+1;});
  const returned=await simulate(900);report.returned=returned;
  check(returned.final.visitors.every(v=>v.cycles>=1),'Every shopper completes the first return to their original plaza location',returned.final.visitors.map(v=>({id:v.id,state:v.state,cycles:v.cycles})));
  check(returned.final.events.filter(e=>e.kind==='leaving').every(e=>e.at>=occupancy.find(o=>o.id===e.id).leaveAt),'All departures respect the persisted two-to-three-hour deadlines');
  check(returned.metrics.blockedCrossings+leaving.metrics.blockedCrossings===0&&returned.metrics.crossings+leaving.metrics.crossings===20&&returned.metrics.maxJump<.20&&returned.metrics.minEntranceSeparation>.65,'Exit traffic clears the open doors and retains continuous, separated walking',{first:leaving.metrics,remainder:returned.metrics});
  const hidden=await traffic();await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});const d=window.__qaDistrict;for(let i=0;i<20;i++){window.__qaWall+=1000;d.userData.mallTraffic.update(.05);d.userData.mallEntrance.updateEntrance(.05);}});
  check((await traffic()).motionSeconds===hidden.motionSeconds,'Hidden tabs pause travel rather than teleporting returning shoppers');await page.evaluate(()=>{delete document.hidden;});
  const fallback=await page.evaluate(async()=>{
    const {createCityMallTraffic}=await import('/src/apartments/osCityMallTraffic.ts'),d=window.__qaDistrict,m=d.userData.mallEntrance;
    const residents=d.userData.getSnapshot().life.idleResidents.residents.map(r=>({...r,position:new window.__qaThree.Vector3(...r.position)}));
    const excludedIds=new Set(d.userData.circuitDiveTraffic.snapshot().visitors.map(v=>v.id));
    const storage={getItem(){throw new DOMException('Denied','SecurityError');},setItem(){throw new DOMException('Denied','SecurityError');}};
    const controller=createCityMallTraffic(residents,{center:m.group.position.clone(),obstacles:[],supportHeight:m.supportHeight,doorReady:m.doorReady,excludedIds,storage});
    const s=controller.snapshot();controller.dispose();return{count:s.targetCount,disjoint:s.visitors.every(v=>!excludedIds.has(v.id))};
  });check(fallback.count===20&&fallback.disjoint,'Unavailable storage retains an independent in-memory mall routine',fallback);
  await page.setViewportSize({width:390,height:844});await capture('mall-phone',[4.775,1.65,-5],[88.6,-24,-5]);
  check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Scene fits a phone viewport');
  report.final={mall:(await state()).balconyExterior.dataMall,traffic:await traffic()};check(report.errors.length===0,'No browser or WebGL errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`,timeout:10000}).catch(()=>{});}
finally{await writeFile(output+'/results.json',JSON.stringify(report,null,2));await browser.close();}
console.log(JSON.stringify({checks:report.checks.length,passed:report.checks.filter(c=>c.passed).length,failure:report.failure,errors:report.errors,captures:report.captures},null,2));assert.equal(report.failure,undefined);
