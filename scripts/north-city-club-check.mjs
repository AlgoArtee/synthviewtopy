import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const output=process.env.CITY_OUTPUT??'output/north-city-neon-club/final';await mkdir(output,{recursive:true});
const report={checks:[],errors:[]},check=(pass,name,evidence)=>{report.checks.push({pass:!!pass,name,evidence});assert.ok(pass,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});page.setDefaultTimeout(60000);
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
try{
 await page.route('**/src/apartments/room.ts*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('await room.ready;','await room.ready;window.__qaRoom=room;').replace('loading.hidden = true;','window.__qaCamera=camera;window.__qaView=(p,t)=>goTo(new THREE.Vector3(...p),new THREE.Vector3(...t),"photo","Neon Loop Club");loading.hidden = true;')});});
 await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:240000});
 const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text())),settle=()=>page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});await settle();
 const time=async value=>{await page.evaluate(value=>window.__qaRoom.environment.setTimeOfDay(value),value);await settle();};
 const close=async()=>{if(await page.locator('#city-club-dialog').evaluate(el=>el.open))await page.keyboard.press('Escape');};
 const show=async()=>{if((await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();};
 const capture=async name=>{await page.waitForTimeout(700);await page.screenshot({path:`${output}/${name}.png`});};
 const initial=await state();report.shell=initial.balconyExterior.neonClub;
 check(report.shell.width===18.4&&report.shell.depth===14.4&&report.shell.height===15.4,'Club is moderately enlarged in all three dimensions',report.shell);
 await time('day');await show();
 check(!(await state()).neonClub.enabled&&await page.locator('#city-club-open').isDisabled(),'Daytime disables club controls without starting audio');
 await page.evaluate(()=>window.__qaView([55,-30,-12],[66.5,-30,-42]));await page.locator('#city-controls-toggle').click();await capture('club-day');
 await time('night');await capture('club-night');
 const phase=(await state()).neonClub;await page.waitForTimeout(2600);const later=(await state()).neonClub;
 check(later.phase>phase.phase&&later.color!==phase.color,'Sign and doorway cycle color in native night animation',{before:phase.color,after:later.color});
 const clickPoint=await page.evaluate(async()=>{const THREE=await import('/node_modules/three/build/three.module.js');window.__qaCamera.updateMatrixWorld();const p=new THREE.Vector3(-1.45,10.7,8.2);window.__qaRoom.neonClub.group.localToWorld(p);p.project(window.__qaCamera);return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2};});
 await page.mouse.click(clickPoint.x,clickPoint.y);
 check((await state()).neonClub.panelOpen&&!(await state()).neonClub.audio.playing,'Clicking the actual 3D sign opens the club panel without autoplay',clickPoint);
 await capture('club-panel-desktop');
 await page.locator('#city-club-project').check();await page.locator('#city-club-amount').fill('78');await close();await capture('club-disco-78');
 let club=(await state()).neonClub;
 check(club.projectionActive&&club.projectorIntensities.every(v=>v===390),'Projection toggle and slider drive real plaza lights',club);
 await show();await page.locator('#city-club-open').click();await page.locator('#city-club-amount').fill('0');
 check(!(await state()).neonClub.projectionActive&&(await state()).neonClub.projectorIntensities.every(v=>v===0),'Zero intensity fully extinguishes the projection');
 await page.locator('#city-club-amount').fill('45');await page.locator('#city-club-project').uncheck();
 check(!(await state()).neonClub.projectionActive,'Disabling projection leaves the neon sign available');
 await page.locator('input[name="city-club-track"][value="pulse"]').check();await page.locator('#city-club-play').click();await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).neonClub.audio.playing);await page.waitForTimeout(500);
 check((await state()).neonClub.audio.level>.001,'Selected club music produces actual audio output');
 await page.locator('#city-club-volume').fill('0');await page.waitForTimeout(400);check((await state()).neonClub.audio.level<.0001,'Volume zero silences generated music');
 await page.locator('#city-club-volume').fill('37');
 for(const id of ['afterhours','noir']){await page.locator(`input[name="city-club-track"][value="${id}"]`).check();await page.waitForFunction(id=>{const s=JSON.parse(window.render_game_to_text()).neonClub.audio;return s.selected===id&&s.playing;},id);}
 await close();check((await state()).neonClub.audio.playing,'Closing the panel keeps the chosen track playing');
 await time('day');club=(await state()).neonClub;
 check(!club.enabled&&!club.audio.playing&&!club.projectionActive&&club.projectorIntensities.every(v=>v===0),'Returning to day stops playback, cycling and every club projector',club);
 const stoppedPhase=club.phase;await page.waitForTimeout(600);check((await state()).neonClub.phase===stoppedPhase,'Daytime freezes the club color clock');
 await time('evening');check((await state()).neonClub.enabled&&!(await state()).neonClub.audio.playing,'Evening enables controls without resuming music automatically');
 await show();await page.locator('#city-club-open').click();await page.locator('#city-club-project').check();await page.locator('#city-club-amount').fill('64');
 await page.setViewportSize({width:390,height:844});await capture('club-panel-mobile');
 check(await page.locator('#city-club-dialog').evaluate(el=>{const r=el.getBoundingClientRect();return r.x>=0&&r.right<=innerWidth&&r.y>=0&&r.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth;}),'Mobile panel fits without horizontal overflow');
 await page.setViewportSize({width:1440,height:1000});await close();await time('night');
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(100);const frozen=(await state()).neonClub.phase;await page.waitForTimeout(500);check((await state()).neonClub.phase===frozen,'Reduced motion freezes color cycling and disco sweeps');await page.emulateMedia({reducedMotion:'no-preference'});
 await page.evaluate(()=>window.__qaView([4.775,1.65,-5],[66.5,-27,-46.8]));if(!(await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();await capture('balcony-club-night');
 const balconyPoint=await page.evaluate(async()=>{const THREE=await import('/node_modules/three/build/three.module.js');window.__qaCamera.updateMatrixWorld();const p=new THREE.Vector3(-1.45,10.7,8.2);window.__qaRoom.neonClub.group.localToWorld(p);p.project(window.__qaCamera);return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2};});await page.mouse.click(balconyPoint.x,balconyPoint.y);
 check((await state()).neonClub.panelOpen,'Club is selectable from the actual apartment balcony',balconyPoint);await close();
 await page.mouse.move(720,500);await page.mouse.down();await page.mouse.move(770,510,{steps:5});await page.mouse.up();check(!(await state()).neonClub.panelOpen,'Dragging to look around does not select the club');
 await page.evaluate(()=>{const root=window.__qaRoom.neonClub.group,projection=root.getObjectByName('Neon Loop Club · optional plaza disco'),pool=projection.children.find(o=>o.isMesh&&o.geometry.type==='PlaneGeometry'),p=pool.position.clone();projection.localToWorld(p);window.__qaView([p.x,p.y+8,p.z+1],p.toArray());});await page.waitForTimeout(700);await page.locator('#apartment-viewport canvas').click();
 check(!(await state()).neonClub.panelOpen,'Projected light on the plaza does not become a club click target');
 await page.evaluate(()=>window.__qaView([4.775,1.65,-5],[44,-28,-5]));await capture('balcony-plaza-night');
 await show();await page.locator('#city-club-open').click();
 const wav=Buffer.alloc(44+24000*2);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(24000,24);wav.writeUInt32LE(48000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(wav.length-44,40);for(let i=0;i<24000;i++)wav.writeInt16LE(Math.round(Math.sin(i/24000*Math.PI*440*2)*1500),44+i*2);
 await page.locator('#city-club-file').setInputFiles({name:'Personal track.wav',mimeType:'audio/wav',buffer:wav});await page.locator('#city-club-play').click();await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).neonClub.audio.playing);await page.waitForTimeout(400);
 check((await state()).neonClub.audio.selected==='local'&&(await state()).neonClub.audio.localTime>0,'Personal audio file plays locally through the club controls');
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
 check(!(await state()).neonClub.audio.playing,'Switching away from the tab stops club music');await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
 await page.locator('input[name="city-club-track"][value="noir"]').check();await close();
 // Reload exercises persisted preferences without autoplay.
 await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:240000});await settle();
 club=(await state()).neonClub;check(club.projection&&club.amount===64&&club.audio.selected==='noir'&&club.audio.volume===37&&!club.audio.playing,'Light, track and volume choices persist without autoplay',club);
 await time('morning');check(!(await state()).neonClub.enabled,'Morning also gates the club controls');
 if(!(await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();
 for(const [id,property] of [['radio','radio'],['bathtub','bath']]){
  await page.evaluate(id=>{const v=window.__qaRoom.viewpoints.find(v=>v.id===id);window.__qaView(v.position.toArray(),v.target.toArray());},id);await page.waitForTimeout(700);await page.locator('#apartment-viewport canvas').click();
  check((await state())[property].panelOpen,'Existing '+id+' remains selectable after the shared picking change');await page.keyboard.press('Escape');
 }
 await page.evaluate(()=>{const club=window.__qaRoom.neonClub.group,p=club.position.clone();p.y+=10.7;p.z+=8.2;window.__qaView(window.__qaRoom.spawn.toArray(),p.toArray());});await page.waitForTimeout(700);await page.locator('#apartment-viewport canvas').click();
 check(!(await state()).neonClub.panelOpen,'Apartment walls block club selection from inside');
 check(report.errors.length===0,'No browser or WebGL errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`}).catch(()=>{});}
finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));await browser.close();}
assert.equal(report.failure,undefined,report.failure);console.log(JSON.stringify({checks:report.checks.length,output}));

