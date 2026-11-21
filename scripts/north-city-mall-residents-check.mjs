import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const output=process.env.CITY_OUTPUT??'output/north-city-mall-residents/final';await mkdir(output,{recursive:true});
const report={checks:[],errors:[],captures:[]},check=(ok,name,evidence)=>{report.checks.push({passed:!!ok,name,evidence});assert.ok(ok,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});page.setDefaultTimeout(120000);
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
try{
  await page.addInitScript(()=>{
    window.__qaWall=Number(sessionStorage.qaResidentWall)||Date.now();Date.now=()=>window.__qaWall;
    if(!sessionStorage.qaResidentBoot){for(const key of ['north-city-data-mall-residents-v1','north-city-data-mall-visits-v1','north-city-circuit-dive-visits-v1'])localStorage.removeItem(key);sessionStorage.qaResidentBoot='1';}
    localStorage.setItem('north-city-holiday-v1','none');localStorage.setItem('north-city-environment-v1',JSON.stringify({season:'summer',timeOfDay:'day',weather:'rain'}));
    localStorage.setItem('north-city-ambience',JSON.stringify({muted:true,volume:.5,selections:{}}));
  });
  await page.route(/\/src\/apartments\/room\.ts(?:\?.*)?$/,async route=>{const response=await route.fetch(),s=await response.text();await route.fulfill({response,body:s.replace('await room.ready;','await room.ready; window.__qaRoom=room;').replace('const rendering = createRoomRendering(renderer, room.scene, camera);','const rendering = createRoomRendering(renderer, room.scene, camera); window.__qaRendering=rendering; window.__qaRenderer=renderer; window.__qaGoTo=goTo;')});});
  const ready=async()=>{
    await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:300000});
    await page.evaluate(async()=>{window.__qaRenderer.setAnimationLoop(null);window.__qaThree=await import('/node_modules/three/build/three.module.js');window.__qaRoom.scene.traverse(o=>{if(o.userData.mallTraffic)window.__qaDistrict=o;});window.__qaElapsed=0;});
  };
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded',timeout:120000});await ready();console.log('Actual room ready');
  const snapshot=()=>page.evaluate(()=>window.__qaDistrict.userData.mallTraffic.snapshot());
  const capture=async(name,pos=[71,-29,-5],target=[82,-35.3,-5])=>{
    // With the renderer loop stopped, let resize observers finish before drawing the capture.
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await page.evaluate(({pos,target})=>{const T=window.__qaThree;window.__qaGoTo(new T.Vector3(...pos),new T.Vector3(...target),'mall-resident-qa','Mall resident circulation');if(!JSON.parse(window.render_game_to_text()).controlsCollapsed)document.querySelector('#city-controls-toggle').click();window.__qaRendering.render();},{pos,target});
    await page.screenshot({path:`${output}/${name}.png`});report.captures.push(name);
  };
  const simulate=(seconds,wall=true)=>page.evaluate(({seconds,wall})=>{
    const d=window.__qaDistrict,t=d.userData.mallTraffic,m=d.userData.mallEntrance,T=window.__qaThree;
    const metrics={crossings:0,closedCrossings:0,maxJump:0,minStreetSeparation:Infinity,soleSamples:0,maxSolePenetration:0,maxSoleGap:0,phases:{},visited:[],returned:[]};
    const visited=new Set(),returned=new Set(),previous=new Map(t.residentRoutine.snapshot().residents.map(v=>[v.id,v]));
    const shoes=m.group.getObjectByName('Data Mall · walking shoes'),matrix=new T.Matrix4(),p=new T.Vector3(),ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
    const supports=m.group.children.filter(o=>o.isMesh&&['Data Mall · gallery floors','Data Mall · satin ceramic aluminium'].includes(o.material.name));
    const steps=Math.ceil(seconds/.05),dt=seconds/steps;
    for(let frame=0;frame<steps;frame++){
      if(wall)window.__qaWall+=dt*1000;window.__qaElapsed+=dt;
      t.update(dt);m.setEntranceOpen(t.wantsDoor());m.updateEntrance(dt);m.updateLifts(dt);m.updateResidents(window.__qaElapsed);
      const s=t.residentRoutine.snapshot();
      for(const v of s.residents){
        metrics.phases[v.phase]=(metrics.phases[v.phase]??0)+1;if(v.phase==='plaza'||v.cycles>0)visited.add(v.id);if(v.cycles>0)returned.add(v.id);
        const old=previous.get(v.id);if(old?.visible&&v.visible&&old.phase===v.phase&&v.phase!=='browsing')metrics.maxJump=Math.max(metrics.maxJump,new T.Vector3(...v.position).distanceTo(new T.Vector3(...old.position)));
        if(old?.visible&&v.visible&&['exiting','returning'].includes(old.phase)&&old.phase===v.phase&&(old.localPosition[2]-7.06)*(v.localPosition[2]-7.06)<0){metrics.crossings++;if(!m.doorReady())metrics.closedCrossings++;}
        previous.set(v.id,v);
      }
      if(frame%10===0){
        const moving=s.residents.filter(v=>v.visible&&['exiting','plaza','returning'].includes(v.phase));
        const peers=t.travelers(),measure=(a,b,p)=>{const distance=new T.Vector3(...a.position).distanceTo(p);if(distance<metrics.minStreetSeparation){metrics.minStreetSeparation=distance;metrics.closest={a,b,owner:s.entranceOwner};}};
        for(const a of moving){for(const b of moving)if(a.id<b.id)measure(a,b,new T.Vector3(...b.position));for(const b of peers)measure(a,{id:'plaza-'+b.id,position:b.position.toArray()},b.position);}
      }
      if(frame%20===0){
        d.updateWorldMatrix(true,true);
        for(const v of s.residents.filter(v=>v.visible&&v.phase!=='browsing'&&v.phase!=='plaza'))for(let side=0;side<2;side++){
          shoes.getMatrixAt(v.id*2+side,matrix);let contact=Infinity;
          for(const x of [-.07,.07])for(const z of [-.13,.13]){
            p.set(x,-.05,z).applyMatrix4(matrix);shoes.localToWorld(p);const sole=p.y;
            ray.set(p.clone().add(new T.Vector3(0,.28,0)),down);ray.far=.6;const hit=ray.intersectObjects(supports,false)[0];
            if(hit){const gap=sole-hit.point.y;metrics.soleSamples++;metrics.maxSolePenetration=Math.max(metrics.maxSolePenetration,-gap);contact=Math.min(contact,Math.abs(gap));}
          }if(Number.isFinite(contact))metrics.maxSoleGap=Math.max(metrics.maxSoleGap,contact);
        }
      }
    }
    metrics.visited=[...visited];metrics.returned=[...returned];d.userData.update(0,window.__qaElapsed);window.__qaRendering.render();return{metrics,state:t.snapshot()};
  },{seconds,wall});
  let initial=await snapshot();report.initial=initial;
  check(initial.targetCount===20&&initial.combinedTargetCount===62&&initial.residentRoutine.targetCount===42,'All original 42 mall residents join the existing 20 plaza visitors');
  check(initial.residentRoutine.browsingCount===42&&new Set(initial.residentRoutine.residents.map(v=>v.identity)).size===42,'The 42 original gallery identities begin by browsing inside');
  const geometry=await page.evaluate(()=>{const m=window.__qaDistrict.userData.mallEntrance,l=m.liftSnapshot();return{lifts:l.portals.length,levels:new Set(l.portals.map(p=>p.level)).size,doorInstances:l.doorInstances,coats:m.group.getObjectByName('Data Mall · walking coats').count,draws:m.snapshot().visitors.drawCalls};});
  check(geometry.lifts===32&&geometry.levels===10&&geometry.doorInstances===64&&geometry.coats===42&&geometry.draws===5,'All ten floors have lift access while retaining the same 42 instanced residents',geometry);
  const targets=initial.residentRoutine.residents.map(v=>v.target),spacing=Math.min(...targets.flatMap((a,i)=>targets.slice(i+1).map(b=>Math.hypot(a[0]-b[0],a[2]-b[2]))));
  check(spacing>=2&&new Set(initial.residentRoutine.residents.map(v=>v.deadline)).size===42,'Distinct plaza spaces and random departure times spread residents around the square',{spacing});
  if(process.argv.includes('--capture-only')){
    await capture('mall-lift-detail',[78,-6,8],[83.7,-6.8,12]);
    await page.setViewportSize({width:390,height:844});await capture('mall-resident-entrance-phone');
    const pixels=await page.evaluate(()=>{const source=document.querySelector('canvas'),copy=document.createElement('canvas');copy.width=source.width;copy.height=source.height;const c=copy.getContext('2d');c.drawImage(source,0,0);const p=c.getImageData(0,0,copy.width,copy.height).data;let min=765,max=0;for(let i=0;i<p.length;i+=128){const l=p[i]+p[i+1]+p[i+2];min=Math.min(min,l);max=Math.max(max,l);}return{min,max,range:max-min};});
    check(pixels.range>120,'The phone canvas contains the rendered mall after resize',pixels);
    check(report.errors.length===0,'No browser errors during final capture review',report.errors);
  }else{
  await capture('mall-with-connected-lifts',[57,-5,-5],[88.6,-21,-5]);
  await page.evaluate(at=>{window.__qaWall=at+1;},Math.max(...initial.residentRoutine.residents.map(v=>v.deadline)));
  const early=await simulate(230);report.early=early;
  check(early.state.residentRoutine.browsingCount<42&&early.state.residentRoutine.plazaCount>0,'Gallery residents descend, visibly leave the street doors and reach the plaza',early.metrics);
  await capture('mall-residents-leaving');
  const outdoor=early.state.residentRoutine.residents.find(v=>v.phase==='plaza'),p=outdoor.position;
  await capture('original-mall-resident-on-plaza',[p[0]-4,p[1]-21,p[2]-5],[p[0],p[1]-23,p[2]]);
  const occupancy=early.state.residentRoutine.residents.filter(v=>v.phase==='plaza').map(v=>({id:v.id,deadline:v.deadline,target:v.target}));
  check(occupancy.length>0&&early.state.residentRoutine.residents.every(v=>v.plazaStayMs>=900000&&v.plazaStayMs<=2700000),'Plaza stays last a random 15–45 real minutes');
  await page.evaluate(()=>{sessionStorage.qaResidentWall=String(window.__qaWall);window.dispatchEvent(new Event('pagehide'));});await page.reload({waitUntil:'domcontentloaded'});await ready();
  let restored=await snapshot();check(restored.residentRoutine.restored&&occupancy.every(o=>{const v=restored.residentRoutine.residents[o.id];return v.phase==='plaza'&&v.deadline===o.deadline&&JSON.stringify(v.target)===JSON.stringify(o.target); }),'Reload preserves plaza residents, their destinations and original return deadlines');
  const firstReturn=Math.min(...occupancy.map(o=>o.deadline));await page.evaluate(at=>{window.__qaWall=at-1;},firstReturn);await simulate(.05,false);
  check((await snapshot()).residentRoutine.residents[occupancy.find(o=>o.deadline===firstReturn).id].phase==='plaza','A plaza resident waits until their real return deadline');
  await page.emulateMedia({reducedMotion:'reduce'});const frozen=(await snapshot()).residentRoutine.motionSeconds;await page.evaluate(()=>{window.__qaWall+=5000;window.advanceTime(2000);});
  check((await snapshot()).residentRoutine.motionSeconds===frozen,'Reduced motion pauses resident travel even when a return becomes due');await page.emulateMedia({reducedMotion:'no-preference'});
  const after=await simulate(1500);report.after=after;
  check(after.state.residentRoutine.residents.every(v=>v.phase==='plaza'||v.cycles>0||['returning','liftIn','fromLift'].includes(v.phase)),'Every original mall resident reaches the plaza during the first cycle',after.state.residentRoutine.residents.map(v=>({id:v.id,phase:v.phase,cycles:v.cycles})));
  await page.evaluate(()=>{const s=window.__qaDistrict.userData.mallTraffic.residentRoutine.snapshot();window.__qaWall=Math.max(window.__qaWall,...s.residents.filter(v=>v.phase==='plaza').map(v=>v.deadline))+1;});
  const returns=await simulate(1500);report.returns=returns;
  check(returns.state.residentRoutine.residents.every(v=>v.cycles>=1),'All 42 return through the entrance and lifts to resume their own gallery browsing',returns.state.residentRoutine.residents.map(v=>({id:v.id,phase:v.phase,cycles:v.cycles})));
  check(returns.state.residentRoutine.residents.every(v=>v.dwellMs>=7200000&&v.dwellMs<=10800000),'Each return starts a new random two-to-three-hour indoor stay');
  check(returns.state.visitors.every(v=>v.state==='inside'||v.cycles>0),'The original 20 plaza visitors continue their mall routine alongside the 42 residents');
  const metrics=[early.metrics,after.metrics,returns.metrics];check(metrics.every(m=>m.closedCrossings===0&&m.maxJump<.20),'Visible travel stays continuous and every observed street crossing uses open doors',metrics);
  check(metrics.every(m=>m.minStreetSeparation>.60),'Mall residents and plaza visitors retain personal space while sharing the entrance',metrics.map(m=>m.minStreetSeparation));
  check(metrics.reduce((n,m)=>n+m.soleSamples,0)>100&&metrics.every(m=>m.maxSolePenetration<.008&&m.maxSoleGap<.15),'The same rendered shoes stay supported on galleries, lift floors and entrance steps',metrics);
  const conserved=await page.evaluate(()=>{const d=window.__qaDistrict,m=d.userData.mallEntrance,s=m.snapshot().visitors,mesh=m.group.getObjectByName('Data Mall · walking coats'),matrix=new window.__qaThree.Matrix4();let visible=0;for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,matrix);if(matrix.elements[0]**2+matrix.elements[1]**2+matrix.elements[2]**2>.1)visible++;}return{count:mesh.count,visible,reported:s.visibleCount,standing:d.userData.getSnapshot().life.idleResidents.count};});
  check(conserved.count===42&&conserved.visible===conserved.reported&&conserved.standing===106,'The routine reuses the original 42 bodies with no duplicate plaza residents',conserved);
  const before=(await snapshot()).residentRoutine.residents.map(v=>({id:v.id,deadline:v.deadline,cycles:v.cycles}));for(const time of ['night','morning','day','evening'])await page.evaluate(t=>window.__qaRoom.environment.setTimeOfDay(t),time);
  check((await snapshot()).residentRoutine.residents.every(v=>v.deadline===before[v.id].deadline&&v.cycles===before[v.id].cycles),'Scene-time presets preserve the complete resident cycle');
  await capture('returned-gallery-residents',[66,-4,-5],[88.6,-21,-5]);await page.setViewportSize({width:390,height:844});await capture('mall-resident-entrance-phone');
  check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'The updated entrance fits a phone viewport');
  report.final=await snapshot();check(report.errors.length===0,'No browser, WebGL or shader errors',report.errors);
  }
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`,timeout:10000}).catch(()=>{});}
finally{await writeFile(output+(process.argv.includes('--capture-only')?'/capture-results.json':'/results.json'),JSON.stringify(report,null,2));await browser.close();}
console.log(JSON.stringify({checks:report.checks.length,passed:report.checks.filter(c=>c.passed).length,failure:report.failure,errors:report.errors,captures:report.captures},null,2));assert.equal(report.failure,undefined);
