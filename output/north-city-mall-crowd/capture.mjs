import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const output='output/north-city-mall-crowd/live';await mkdir(output,{recursive:true});
const report={checks:[],errors:[]},check=(pass,name)=>{report.checks.push({pass,name});assert.ok(pass,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
await page.route('**/src/apartments/room.ts*',async route=>{
 const response=await route.fetch(),source=(await response.text()).replace('await room.ready;','await room.ready; window.__qaRoom=room;')
 .replace('loading.hidden = true;','window.__qaMallView=(p,t)=>{const mall=room.scene.getObjectByName("Data Mall · ten-level circuit atrium");goTo(mall.localToWorld(new THREE.Vector3(...p)),mall.localToWorld(new THREE.Vector3(...t)),"photo","Mall crowd verification");};loading.hidden = true;');
 await route.fulfill({response,body:source});
});
const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
const show=async()=>{if((await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();};
const hide=async()=>{if(!(await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();};
const settle=()=>page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});
const shot=async name=>{await page.waitForTimeout(200);await page.screenshot({path:`${output}/${name}.png`});};
try{
 await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:240000});await settle();
 check((await state()).balconyExterior.dataMall.visitorCount===42,'Actual room renders the reduced mall crowd');
 await show();await page.locator('#city-time-select').selectOption('day');await page.locator('#city-weather-select').selectOption('clear');await settle();
 if(!(await state()).menuOpen)await page.locator('#room-menu-toggle').click();await page.locator('[data-viewpoint="balcony-mall"]').click();await hide();await shot('balcony-day');
 await page.evaluate(()=>window.__qaMallView([0,18,65],[0,16,0]));await shot('mall-overview-day');
 await page.evaluate(()=>window.__qaMallView([-16,11.7,14.5],[-17,11,5.7]));await shot('gallery-close-a');
 await page.waitForTimeout(2500);await shot('gallery-close-b');
 await show();await page.locator('#city-stream-speed').evaluate(input=>{input.value='0';input.dispatchEvent(new Event('input',{bubbles:true}));});await hide();
 const before=await state();await page.waitForTimeout(1700);const after=await state();
 check(before.balconyExterior.dataMall.stream.elapsedSeconds===after.balconyExterior.dataMall.stream.elapsedSeconds&&JSON.stringify(before.balconyExterior.dataMall.visitors.positions)!==JSON.stringify(after.balconyExterior.dataMall.visitors.positions),'Native shoppers keep walking while mall circuit flow is paused');
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(150);
 const poses=()=>page.evaluate(()=>{const result=[];window.__qaRoom.scene.getObjectByName('Data Mall · walking gallery visitors').traverse(o=>{if(o.isInstancedMesh)result.push(Array.from(o.instanceMatrix.array));});return result;});
 const frozen=await poses();await page.waitForTimeout(500);check(JSON.stringify(frozen)===JSON.stringify(await poses()),'Reduced motion freezes actual rendered bodies and limbs');
 await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForTimeout(500);check(JSON.stringify(frozen)!==JSON.stringify(await poses()),'Native shopper motion resumes');
 await page.evaluate(()=>window.__qaMallView([0,18,65],[0,16,0]));
 const movie=await page.evaluate(async()=>{
  const stream=document.querySelector('canvas').captureStream(24),chunks=[],recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:5000000});
  recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};const done=new Promise(resolve=>recorder.onstop=resolve);recorder.start();await new Promise(resolve=>setTimeout(resolve,10000));recorder.stop();await done;stream.getTracks().forEach(t=>t.stop());
  return new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks,{type:recorder.mimeType}));});
 });await writeFile(`${output}/mall-walkers.webm`,Buffer.from(movie,'base64'));
 await show();await page.locator('#city-time-select').selectOption('night');await settle();await hide();await shot('mall-overview-night');
 report.final=(await state()).balconyExterior.dataMall.visitors;
 check(report.errors.length===0,'No browser or WebGL errors');
}catch(error){report.failure=error.stack;await shot('failure').catch(()=>{});}
finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));await browser.close();}
assert.equal(report.failure,undefined,report.failure);console.log(JSON.stringify({checks:report.checks.length,output}));
