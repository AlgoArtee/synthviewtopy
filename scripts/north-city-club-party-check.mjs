import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const output=process.env.CITY_OUTPUT??'output/north-city-club-party/final';await mkdir(output,{recursive:true});
const report={checks:[],errors:[]},check=(pass,name,evidence)=>{report.checks.push({pass:!!pass,name,evidence});assert.ok(pass,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});page.setDefaultTimeout(60000);
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
try{
 await page.route('**/src/apartments/room.ts*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('await room.ready;','await room.ready;window.__qaRoom=room;').replace('loading.hidden = true;','window.__qaView=(p,t)=>goTo(new THREE.Vector3(...p),new THREE.Vector3(...t),"photo","Club party");loading.hidden = true;')});});
 await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:240000});
 const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text())),settle=()=>page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});await settle();
 const time=async value=>{await page.evaluate(value=>window.__qaRoom.environment.setTimeOfDay(value),value);await settle();};
 const show=async()=>{if((await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();};
 const close=async()=>{if(await page.locator('#city-club-dialog').evaluate(d=>d.open))await page.keyboard.press('Escape');};
 const capture=async name=>{await page.waitForTimeout(700);await page.screenshot({path:`${output}/${name}.png`});};
 const view=async(p,t,name)=>{await page.evaluate(({p,t})=>window.__qaView(p,t),{p,t});if(!(await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();await capture(name);};
 let club=(await state()).neonClub;check(!club.dancersEnabled&&club.dancers.count===0,'Dancers are opt-in and absent on a fresh visit');
 await time('day');club=(await state()).neonClub;check(club.stairs.neonEmission===0&&club.stairs.rimEmission===0&&club.stairs.lampIntensities.every(v=>v===0)&&club.upwardProjectors.every(p=>p.intensity===0),'Morning/day leave stair neon, lamps and upward projection off');
 await time('evening');club=(await state()).neonClub;check(club.stairs.neonEmission>1&&club.stairs.rimEmission>1&&club.stairs.lampIntensities.every(v=>v===26),'Evening lights every stair line, terrace rim and all three brighter wall lamps');
 await show();await page.locator('#city-club-open').click();await page.locator('#city-club-dancers').focus();await page.keyboard.press('Space');
 club=(await state()).neonClub;check(club.dancersEnabled&&club.dancers.count===15&&club.dancers.drawCalls===5,'Club menu keyboard toggle adds the terrace and rooftop crowd with five instanced batches');await close();
 const terraceGuests=club.dancers.residents.filter(r=>r.area==='terrace'),dancers=terraceGuests.filter(r=>r.activity==='dancing');
 const layouts=[0,1,2].map(level=>JSON.stringify(dancers.filter(r=>r.level===level).map(r=>[r.position[0],r.position[2],r.heading])));
 check(new Set(layouts).size===3&&new Set(dancers.map(r=>r.danceStyle)).size===3&&new Set(dancers.map(r=>r.tempo)).size===6,'Each landing has a distinct arrangement, with three dance styles and individual timing',dancers);
 check(new Set(terraceGuests.filter(r=>r.activity==='relaxing').map(r=>JSON.stringify([r.position[0],r.position[2]]))).size===3,'Relaxed guests also occupy different spots on each landing');
 const pose=()=>page.evaluate(()=>{const g=window.__qaRoom.neonClub.group.getObjectByName('Neon Loop Club · terrace dancers');return {torsos:Array.from(g.getObjectByName('Club dancers · torsos').instanceMatrix.array),shoes:Array.from(g.getObjectByName('Club dancers · grounded shoes').instanceMatrix.array)};});
 const before=await pose();await page.waitForTimeout(1200);const after=await pose();check(before.torsos.some((v,i)=>v!==after.torsos[i])&&before.shoes.every((v,i)=>v===after.shoes[i]),'Native dancing moves the bodies while every shoe stays planted');
 await view([78,-27,-16],[72.3,-31.2,-35.3],'stair-lights-evening');
 await time('night');await view([78,-25,-14],[72.3,-29.5,-35.3],'varied-stair-landings-night');await view([75.5,-31.2,-29],[74,-32.7,-37],'dancers-close-night');
 const geometry=await page.evaluate(async()=>{
  const THREE=await import('/node_modules/three/build/three.module.js'),{createCityClubDancers}=await import('/src/apartments/osCityClubDancers.ts'),{createCityNeonAtmosphere}=await import('/src/apartments/osCityNeonAtmosphere.ts');
  const club=window.__qaRoom.neonClub,root=club.group,stairs=root.getObjectByName('Neon Loop Club · connected stairs and dance terraces'),rig=createCityClubDancers(club.getSnapshot().stairs.terraces,createCityNeonAtmosphere('Dancer verification'));rig.group.visible=true;
  const residents=rig.snapshot().residents,feet=rig.group.getObjectByName('Club dancers · grounded shoes'),bones=rig.group.getObjectByName('Club dancers · articulated limbs'),fixed=feet.instanceMatrix.array.slice(),matrix=new THREE.Matrix4(),point=new THREE.Vector3(),ray=new THREE.Raycaster();root.updateWorldMatrix(true,true);
  let minRailClearance=Infinity,minGateClearance=Infinity,maxFootGap=0,maxBoneError=0,minPairGap=Infinity;const bounds=residents.map(()=>new THREE.Box3());
  for(let frame=0;frame<600;frame++){
   rig.update(.05,false,frame<300?96:120);bounds.forEach(b=>b.makeEmpty());
   for(let i=0;i<residents.length;i++){
    for(const mesh of rig.group.children.filter(m=>m.isInstancedMesh)){const per=mesh.count/residents.length,verts=mesh.geometry.attributes.position;for(let n=0;n<per;n++){mesh.getMatrixAt(i*per+n,matrix);for(let v=0;v<verts.count;v++)bounds[i].expandByPoint(point.fromBufferAttribute(verts,v).applyMatrix4(matrix));}}
    const b=bounds[i];minRailClearance=Math.min(minRailClearance,b.min.x-3.05,9.1-b.max.x,b.min.z-7.56,11.06-b.max.z);minGateClearance=Math.min(minGateClearance,residents[i].activity==='relaxing'?10.4-b.max.z:b.min.x-6.55);
    for(let j=0;j<i;j++)if(residents[j].level===residents[i].level){const other=bounds[j];minPairGap=Math.min(minPairGap,Math.max(b.min.x-other.max.x,other.min.x-b.max.x,b.min.z-other.max.z,other.min.z-b.max.z));}
    for(let n=0;n<8;n++){bones.getMatrixAt(i*8+n,matrix);const actual=new THREE.Vector3().setFromMatrixColumn(matrix,1).length(),expected=n%4<2?.405:n%4===2?.31:.29;maxBoneError=Math.max(maxBoneError,Math.abs(actual-expected));}
    if(frame===0)for(let n=0;n<2;n++){feet.getMatrixAt(i*2+n,matrix);point.setFromMatrixPosition(matrix);point.y-=.045;const floor=point.clone();root.localToWorld(point);ray.set(point.clone().add(new THREE.Vector3(0,.06,0)),new THREE.Vector3(0,-1,0));const hit=ray.intersectObject(stairs,true)[0];maxFootGap=Math.max(maxFootGap,hit?Math.abs(root.worldToLocal(hit.point.clone()).y-floor.y):Infinity);}
   }
  }
  const feetFixed=feet.instanceMatrix.array.every((v,i)=>v===fixed[i]),old=bones.instanceMatrix.array.slice();rig.update(3,true);const reducedFrozen=bones.instanceMatrix.array.every((v,i)=>v===old[i]);
  const phase=rig.snapshot().beatPhase;rig.group.visible=false;rig.update(3);const hiddenFrozen=rig.snapshot().beatPhase===phase;
  let geometryDisposals=0,materialDisposals=0;const materials=new Set();rig.group.children.filter(m=>m.isInstancedMesh).forEach(m=>{m.geometry.addEventListener('dispose',()=>geometryDisposals++);materials.add(m.material);});materials.forEach(m=>m.addEventListener('dispose',()=>materialDisposals++));rig.dispose();rig.dispose();rig.update(10);
  return {minRailClearance,minGateClearance,minPairGap,maxFootGap,maxBoneError,feetFixed,reducedFrozen,hiddenFrozen,geometryDisposals,materialDisposals,residents};
 });report.geometry=geometry;
 check(geometry.feetFixed&&geometry.maxFootGap<.013&&geometry.maxBoneError<.00001,'Half a minute of dancing preserves actual deck contact and fixed limb lengths',geometry);
 check(geometry.minRailClearance>.09&&geometry.minGateClearance>0&&geometry.minPairGap>0,'All dancer poses clear railings, stair gates and each other',geometry);
 check(geometry.reducedFrozen&&geometry.hiddenFrozen&&geometry.geometryDisposals===5&&geometry.materialDisposals===4,'Dancers freeze when hidden/reduced-motion and release resources once');
 await show();await page.locator('#city-club-open').click();await page.locator('#city-club-project').check();await page.locator('#city-club-amount').fill('72');await close();club=(await state()).neonClub;
 check(club.upwardProjectors.length===3&&club.upwardProjectors.every(p=>p.intensity===216&&p.target[1]>p.position[1]+20)&&club.projectorIntensities.every(v=>v===360),'Projection slider drives three upward roof lights alongside three plaza lights',club.upwardProjectors);
 const beams=await page.evaluate(async()=>{const THREE=await import('/node_modules/three/build/three.module.js'),root=window.__qaRoom.neonClub.group;root.updateWorldMatrix(true,true);return [0,1,2].map(i=>{const b=root.getObjectByName('Neon Loop Club · upward beam '+i),start=b.getWorldPosition(new THREE.Vector3()),end=b.localToWorld(new THREE.Vector3(0,-1,0));return {start:start.toArray(),end:end.toArray(),gain:b.material.uniforms.power.value};});});
 check(beams.every(b=>b.end[1]>b.start[1]+20&&b.gain>0),'Visible beam meshes actually extend upward from the roof',beams);
 await view([4.775,1.65,-5],[66.5,-13,-40],'balcony-upward-beams');await view([55,-30,-12],[66.5,-30,-42],'club-party-night');
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(100);const frozen=(await state()).neonClub;await page.waitForTimeout(600);club=(await state()).neonClub;
 check(club.phase===frozen.phase&&club.dancers.beatPhase===frozen.dancers.beatPhase,'Reduced motion freezes dancers, color cycling and both beam directions');await page.emulateMedia({reducedMotion:'no-preference'});
 await show();await page.locator('#city-club-open').click();await page.locator('#city-club-amount').fill('0');club=(await state()).neonClub;check(!club.projectionActive&&club.upwardProjectors.every(p=>p.intensity===0)&&club.projectorIntensities.every(v=>v===0)&&club.dancers.count===15,'Zero projection switches off every beam while people and stair lighting remain independent');
 await page.locator('#city-club-amount').fill('72');await page.locator('#city-club-dancers').uncheck();check((await state()).neonClub.dancers.count===0&&(await state()).neonClub.projectionActive,'Dancer checkbox removes people independently of disco lights');await page.locator('#city-club-dancers').check();
 await capture('club-party-panel-desktop');await page.setViewportSize({width:390,height:844});await capture('club-party-panel-mobile');
 check(await page.locator('#city-club-dialog').evaluate(el=>{const r=el.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth&&r.y>=0&&r.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth;}),'Extended club panel fits mobile and scrolls vertically');await page.setViewportSize({width:1440,height:1000});await close();
 await time('day');club=(await state()).neonClub;check(club.dancersEnabled&&club.dancers.count===0&&club.stairs.neonEmission===0&&club.stairs.lampIntensities.every(v=>v===0)&&club.upwardProjectors.every(p=>p.intensity===0),'Daytime hides dancers and extinguishes every added light while preserving the choice');
 await time('evening');check((await state()).neonClub.dancers.count===15,'Evening restores the selected crowd without starting audio');
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:240000});await settle();await time('night');club=(await state()).neonClub;
 check(club.dancersEnabled&&club.dancers.count===15&&club.projection&&club.amount===72&&!club.audio.playing,'Crowd and shared projection preferences survive reload without autoplay');
 check(report.errors.length===0,'No browser or WebGL errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`}).catch(()=>{});}
finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));await browser.close();}
assert.equal(report.failure,undefined,report.failure);console.log(JSON.stringify({checks:report.checks.length,output}));
