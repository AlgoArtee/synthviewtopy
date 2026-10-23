import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const output=process.env.CITY_OUTPUT??'output/north-city-club-roof/final';await mkdir(output,{recursive:true});
const report={checks:[],errors:[]},check=(pass,name,evidence)=>{report.checks.push({pass:!!pass,name,evidence});assert.ok(pass,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});page.setDefaultTimeout(60000);
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
try{
 await page.route('**/src/apartments/room.ts*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('await room.ready;','await room.ready;window.__qaRoom=room;').replace('loading.hidden = true;','window.__qaView=(p,t)=>goTo(new THREE.Vector3(...p),new THREE.Vector3(...t),"photo","Rooftop lounge");loading.hidden = true;')});});
 await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:240000});
 const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text())),settle=()=>page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});await settle();
 const time=async v=>{await page.evaluate(v=>window.__qaRoom.environment.setTimeOfDay(v),v);await settle();};
 const view=async(p,t,name)=>{await page.evaluate(({p,t})=>window.__qaView(p,t),{p,t});if(!(await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();await page.waitForTimeout(800);await page.screenshot({path:`${output}/${name}.png`});};
 const show=async()=>{if((await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();};
 await time('night');await show();await page.locator('#city-club-open').click();await page.locator('#city-club-dancers').check();await page.keyboard.press('Escape');
 let club=(await state()).neonClub;
 check(club.dancers.count===15&&club.dancers.terraceDancingCount===6&&club.dancers.relaxingCount===3&&club.dancers.roofDancingCount===6,'Optional crowd includes six terrace dancers, three relaxed guests and six rooftop dancers');
 check(club.stairs.lampIntensities.every(v=>v===26)&&club.roof.lampIntensities.length===3&&club.roof.lampIntensities.every(v=>v===26),'Terrace lights are brighter and three roof lamps light the new dance floor');
 const colorStates=[];for(let i=0;i<4;i++){await page.waitForTimeout(450);const s=(await state()).neonClub;colorStates.push({sign:s.color,stairs:s.stairs.neonColor,rim:s.stairs.rimColor,roof:s.roof.neonColor});}
 check(colorStates.every(s=>s.sign===s.stairs&&s.sign===s.rim&&s.sign===s.roof)&&new Set(colorStates.map(s=>s.sign)).size>1,'Sign, stairs, terrace rims and roof remain exactly color-matched while cycling',colorStates);
 const geometry=await page.evaluate(async()=>{
  const THREE=await import('/node_modules/three/build/three.module.js'),{createCityClubDancers}=await import('/src/apartments/osCityClubDancers.ts'),{createCityNeonAtmosphere}=await import('/src/apartments/osCityNeonAtmosphere.ts');
  const club=window.__qaRoom.neonClub,s=club.getSnapshot(),root=club.group,stairs=root.getObjectByName('Neon Loop Club · connected stairs and dance terraces'),roof=root.getObjectByName('Neon Loop Club · rooftop neon lounge'),rig=createCityClubDancers(s.stairs.terraces,createCityNeonAtmosphere('Roof verification'),s.roof.stage);rig.group.visible=true;
  const people=rig.snapshot().residents,feet=rig.group.getObjectByName('Club dancers · grounded shoes'),heads=rig.group.getObjectByName('Club dancers · heads necks and hands'),bodies=rig.group.getObjectByName('Club dancers · torsos'),fixed=feet.instanceMatrix.array.slice(),matrix=new THREE.Matrix4(),point=new THREE.Vector3(),ray=new THREE.Raycaster(),boxes=people.map(()=>new THREE.Box3());
  root.updateWorldMatrix(true,true);let minRoofMargin=Infinity,minEquipmentMargin=Infinity,minTerraceMargin=Infinity,minTurnMargin=Infinity,minPeopleGap=Infinity,maxFootGap=0,maxRelaxedWrist=0,maxRelaxedTorsoShift=0;
  const idleStarts=people.map((p,i)=>{bodies.getMatrixAt(i,matrix);return new THREE.Vector3().setFromMatrixPosition(matrix);});
  const distance=(a,b)=>Math.max(a.min.x-b.max.x,b.min.x-a.max.x,a.min.z-b.max.z,b.min.z-a.max.z);
  for(let frame=0;frame<600;frame++){
   rig.update(.05);boxes.forEach(b=>b.makeEmpty());
   for(let i=0;i<people.length;i++){
    const person=people[i];for(const mesh of rig.group.children){const per=mesh.count/people.length,verts=mesh.geometry.attributes.position;for(let n=0;n<per;n++){mesh.getMatrixAt(i*per+n,matrix);for(let v=0;v<verts.count;v++)boxes[i].expandByPoint(point.fromBufferAttribute(verts,v).applyMatrix4(matrix));}}
    const b=boxes[i];
    if(person.area==='roof'){
     minRoofMargin=Math.min(minRoofMargin,b.min.x-s.roof.stage.minX,s.roof.stage.maxX-b.max.x,b.min.z-s.roof.stage.minZ,s.roof.stage.maxZ-b.max.z);
     for(const e of [...s.roof.equipment,s.roof.headhouse])minEquipmentMargin=Math.min(minEquipmentMargin,Math.max(b.min.x-e.maxX,e.minX-b.max.x,b.min.z-e.maxZ,e.minZ-b.max.z));
    }else{
     minTerraceMargin=Math.min(minTerraceMargin,b.min.x-3.05,9.1-b.max.x,b.min.z-7.56,11.06-b.max.z);
     minTurnMargin=Math.min(minTurnMargin,person.activity==='relaxing'?10.4-b.max.z:b.min.x-6.55);
    }
    if(person.activity==='relaxing'){
     for(const n of [1,2]){heads.getMatrixAt(i*4+n,matrix);maxRelaxedWrist=Math.max(maxRelaxedWrist,matrix.elements[13]-person.position[1]);}
     bodies.getMatrixAt(i,matrix);maxRelaxedTorsoShift=Math.max(maxRelaxedTorsoShift,new THREE.Vector3().setFromMatrixPosition(matrix).distanceTo(idleStarts[i]));
    }
    if(frame===0)for(let side=0;side<2;side++){
     feet.getMatrixAt(i*2+side,matrix);point.setFromMatrixPosition(matrix);point.y-=.045;const expected=point.y;root.localToWorld(point);ray.set(point.clone().add(new THREE.Vector3(0,.06,0)),new THREE.Vector3(0,-1,0));const hit=ray.intersectObject(person.area==='roof'?roof:stairs,true)[0];maxFootGap=Math.max(maxFootGap,hit?Math.abs(root.worldToLocal(hit.point.clone()).y-expected):Infinity);
    }
   }
   for(let a=0;a<people.length;a++)for(let b=a+1;b<people.length;b++)if(people[a].area===people[b].area&&people[a].level===people[b].level)minPeopleGap=Math.min(minPeopleGap,distance(boxes[a],boxes[b]));
  }
  const feetFixed=feet.instanceMatrix.array.every((v,i)=>v===fixed[i]);
  const slow=createCityClubDancers(s.stairs.terraces,createCityNeonAtmosphere('Tempo verification'));slow.group.visible=true;for(let i=0;i<100;i++)slow.update(.05,false,96);const fiveSecondPhase=slow.snapshot().beatPhase;slow.dispose();
  let missingRoofGuards=0;for(const r of s.roof.guards){const x=(r.a[0]+r.b[0])/2,z=(r.a[1]+r.b[1])/2,normal=new THREE.Vector3(r.b[1]-r.a[1],0,r.a[0]-r.b[0]).normalize();point.set(x,s.roof.floor+s.roof.guardHeight,z).addScaledVector(normal,.2);root.localToWorld(point);ray.set(point,normal.negate());ray.far=.5;if(!ray.intersectObject(roof,true).length)missingRoofGuards++;}ray.far=Infinity;
  const neonVertices=roof.getObjectByName('Neon Loop Club · rooftop neon network').geometry.attributes.position.count;
  const materialColors=new Set();root.traverse(o=>{if(o.isMesh&&o.material?.userData.cityAtmosphere?.kind==='neon')materialColors.add(o.material.emissive.getHexString());});
  rig.dispose();return {people,feetFixed,maxFootGap,minRoofMargin,minEquipmentMargin,minTerraceMargin,minTurnMargin,minPeopleGap,maxRelaxedWrist,maxRelaxedTorsoShift,fiveSecondPhase,missingRoofGuards,neonVertices,materialColors:[...materialColors]};
 });report.geometry=geometry;
 check(geometry.feetFixed&&geometry.maxFootGap<.013,'Every stair guest and rooftop dancer stands on actual rendered deck geometry',geometry.maxFootGap);
 check(geometry.fiveSecondPhase>2.4&&geometry.fiveSecondPhase<3,'Five seconds of dance now advances less than three beats instead of the former eight',geometry.fiveSecondPhase);
 check(geometry.maxRelaxedWrist<1.15&&geometry.maxRelaxedTorsoShift<.08,'Relaxed guests keep low arms and quiet standing movement',geometry);
 check(geometry.minRoofMargin>.3&&geometry.minEquipmentMargin>.3&&geometry.minTerraceMargin>.09&&geometry.minTurnMargin>0&&geometry.minPeopleGap>0,'All thirty-second poses clear roof equipment, deck edges, guards, stair routes and each other',geometry);
 check(geometry.missingRoofGuards===0&&geometry.neonVertices>3000&&geometry.materialColors.length===1,'Roof perimeter guards and extensive neon network match every club neon material',geometry);
 await view([54,-13,-21],[66,-22,-46],'roof-party-night');
 await view([55,-28,-9],[66.5,-29,-44],'club-and-roof-night');
 await view([75.5,-31.2,-29],[74,-32.7,-37],'calmer-terrace-night');
 await view([67,-31.7,-35.8],[70.35,-32.8,-38],'relaxed-landing-night');
 await show();await page.locator('#room-menu-toggle').click();await page.locator('[data-viewpoint="balcony-club-roof"]').click();if(!(await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();await page.waitForTimeout(800);await page.screenshot({path:`${output}/balcony-roof-night.png`});
 check((await state()).view==='balcony-club-roof','Room guide opens the rooftop view from the existing balcony');
 await show();await page.locator('#city-club-open').click();check((await page.locator('#city-club-dancers-status').textContent()).includes('6 rooftop dancers'),'Menu explains the expanded crowd');
 await page.setViewportSize({width:390,height:844});await page.locator('#city-club-dancers').scrollIntoViewIfNeeded();await page.screenshot({path:`${output}/roof-crowd-menu-mobile.png`});
 check(await page.locator('#city-club-dialog').evaluate(el=>el.scrollWidth<=el.clientWidth),'Expanded crowd menu has no horizontal overflow');await page.keyboard.press('Escape');await page.setViewportSize({width:1440,height:1000});
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(100);const frozen=(await state()).neonClub;await page.waitForTimeout(500);club=(await state()).neonClub;check(frozen.phase===club.phase&&frozen.dancers.beatPhase===club.dancers.beatPhase,'Reduced motion freezes matched neon and the whole crowd');await page.emulateMedia({reducedMotion:'no-preference'});
 await time('day');club=(await state()).neonClub;check(club.dancers.count===0&&club.roof.neonEmission===0&&club.roof.lampIntensities.every(v=>v===0)&&club.stairs.lampIntensities.every(v=>v===0),'Daytime hides the new crowd and extinguishes roof and terrace lighting');
 await view([54,-13,-21],[66,-22,-46],'roof-day');await time('evening');check((await state()).neonClub.dancers.count===15,'Evening restores the selected rooftop and terrace crowd');
 check(report.errors.length===0,'No browser or WebGL errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`}).catch(()=>{});}
finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));await browser.close();}
assert.equal(report.failure,undefined,report.failure);console.log(JSON.stringify({checks:report.checks.length,output}));
