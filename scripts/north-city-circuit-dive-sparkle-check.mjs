import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const output=process.env.CITY_OUTPUT??'output/north-city-circuit-dive-sparkle';await mkdir(output,{recursive:true});
const report={checks:[],errors:[],captures:[]},check=(ok,name,evidence)=>{report.checks.push({passed:!!ok,name,evidence});assert.ok(ok,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});page.setDefaultTimeout(60000);
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
try{
  await page.addInitScript(()=>{localStorage.setItem('north-city-environment-v1',JSON.stringify({season:'summer',timeOfDay:'night',weather:'rain'}));localStorage.setItem('north-city-holiday-v1','none');localStorage.setItem('north-city-ambience',JSON.stringify({muted:true,volume:.5,selections:{}}));});
  await page.route(/\/src\/apartments\/room\.ts(?:\?.*)?$/,async route=>{const response=await route.fetch(),source=await response.text();await route.fulfill({response,body:source.replace('await room.ready;','await room.ready; window.__qaRoom=room;').replace('const rendering = createRoomRendering(renderer, room.scene, camera);','const rendering = createRoomRendering(renderer, room.scene, camera); window.__qaRendering=rendering; window.__qaRenderer=renderer; window.__qaGoTo=goTo;')});});
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded',timeout:120000});await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:300000});console.log('Actual room ready');
  await page.evaluate(()=>{window.__qaRenderer.setAnimationLoop(null);window.__qaRoom.scene.traverse(o=>{if(o.userData.circuitDive)window.__qaDive=o.userData.circuitDive;});});
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const sparkle=()=>page.evaluate(()=>window.__qaDive.snapshot().sparkle);
  const step=async(seconds,reduced=false)=>page.evaluate(({seconds,reduced})=>{const steps=Math.ceil(seconds/.025);for(let i=0;i<steps;i++)window.__qaDive.update(seconds/steps,reduced);window.__qaRendering.render();},{seconds,reduced});
  const go=async(position,target,zoom=0)=>{await page.evaluate(async({position,target})=>{const THREE=await import('/node_modules/three/build/three.module.js');window.__qaGoTo(new THREE.Vector3(...position),new THREE.Vector3(...target),'dive-sparkle-qa','Circuit Dive warm sparkle');if(!JSON.parse(window.render_game_to_text()).controlsCollapsed)document.querySelector('#city-controls-toggle').click();},{position,target});if(zoom){await page.mouse.move(700,450);await page.mouse.wheel(0,zoom);await page.waitForTimeout(100);}await page.evaluate(()=>window.__qaRendering.render());};
  const capture=async name=>{await page.screenshot({path:`${output}/${name}.png`});report.captures.push(name);};
  let s=await state();report.initial=s;
  check(s.balconyExterior.circuitDive.sparkle.nodes===198&&s.balconyExterior.circuitDive.sparkle.warmForms===120&&s.balconyExterior.circuitDive.drawCalls===25,'All warm nodes and forms animate within the existing material batches',s.balconyExterior.circuitDive.sparkle);
  const geometry=await page.evaluate(()=>{let triangles=0;const tagged=[];window.__qaDive.group.traverse(o=>{if(!o.isMesh)return;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;const a=o.geometry.getAttribute('diveSparkle');if(a){let min=Infinity,max=-Infinity;const phases=new Set();for(let i=0;i<a.count;i++){phases.add(Math.round(a.getX(i)*1e6));if(a.getZ(i)===1){min=Math.min(min,a.getY(i));max=Math.max(max,a.getY(i));}}tagged.push({name:o.material.name,count:a.count,phases:phases.size,progressRange:[min,max]});}});return{triangles,tagged};});
  check(geometry.triangles===38330&&geometry.tagged.length===2&&geometry.tagged.every(t=>t.phases>=198)&&geometry.tagged.some(t=>t.progressRange[1]-t.progressRange[0]>.9),'Independent point phases and continuous form progress use the original geometry',geometry);
  await go([40.5,-8,11.5],[40.5,-34.5,40],-360);await capture('warm-sparkle-a');
  await page.evaluate(()=>{const canvas=document.querySelector('canvas'),copy=document.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;window.__qaPixelCanvas=copy;const context=copy.getContext('2d');context.drawImage(canvas,0,0);window.__qaPixels=context.getImageData(180,185,1080,370).data;});
  const compare=()=>page.evaluate(()=>{const c=window.__qaPixelCanvas,ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(document.querySelector('canvas'),0,0);const pixels=ctx.getImageData(180,185,1080,370).data,old=window.__qaPixels;let total=0,changed=0;for(let i=0;i<pixels.length;i+=4){const delta=Math.abs(pixels[i]-old[i])+Math.abs(pixels[i+1]-old[i+1])+Math.abs(pixels[i+2]-old[i+2]);total+=delta;if(delta>12)changed++;}return{changed,meanDifference:total/(pixels.length/4)};});
  await page.evaluate(()=>window.__qaRendering.render());const still=await compare();
  const before=await sparkle();await step(1.65);const moving=await compare();report.pixelChange={still,moving};await capture('warm-sparkle-b');
  check((await sparkle()).timeSeconds-before.timeSeconds>1.64&&moving.changed>300&&moving.changed>still.changed*3+100,'Actual rendered warm lights visibly change between phases',report.pixelChange);
  await step(1.4);await capture('warm-sparkle-c');await go([4.775,1.65,-5],[40.5,-32.5,40.5],-300);await capture('balcony-sparkle-night');
  const beforeDay=(await sparkle()).timeSeconds;await page.evaluate(()=>window.__qaRoom.environment.setTimeOfDay('day'));await step(.2);await go([40.5,-8,11.5],[40.5,-34.5,40],-360);await capture('warm-sparkle-day');
  check((await sparkle()).timeSeconds>beforeDay&&(await state()).balconyExterior.circuitDive.timeOfDay==='day','Sparkle survives scene-time and atmospheric lighting changes');
  await page.emulateMedia({reducedMotion:'reduce'});const frozen=(await sparkle()).timeSeconds;await page.evaluate(()=>window.advanceTime(1000));
  check((await sparkle()).timeSeconds===frozen&&!(await sparkle()).animated,'Actual reduced-motion preference freezes the sparkle');
  await page.emulateMedia({reducedMotion:'no-preference'});await page.evaluate(()=>window.advanceTime(500));check((await sparkle()).timeSeconds>frozen&&(await sparkle()).animated,'Sparkle resumes when reduced motion is disabled');
  const visible=(await sparkle()).timeSeconds;await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});window.__qaDive.update(.05);});check((await sparkle()).timeSeconds===visible,'Hidden documents do not advance the sparkle');await page.evaluate(()=>{delete document.hidden;});
  await page.evaluate(()=>window.__qaDive.setEntranceOpen(true));await step(1.2);check((await state()).balconyExterior.circuitDive.automaticDoors.openFraction===1,'Automatic visitor doors retain their opening animation');await page.evaluate(()=>window.__qaDive.setEntranceOpen(false));await step(1.2);check((await state()).balconyExterior.circuitDive.automaticDoors.openFraction===0,'Automatic doors close independently of the sparkle');
  s=await state();check(s.balconyExterior.circuitDive.traffic.targetCount===20&&s.balconyExterior.socialGroups.groupedResidents===24&&s.balconyExterior.market.count===10,'Visitor routine, conversation groups and relocated stalls remain present');
  await page.evaluate(()=>window.__qaRoom.environment.setTimeOfDay('night'));await go([40.5,-27,23],[40.5,-35,34]);await capture('facade-sparkle-night');
  await page.setViewportSize({width:390,height:844});await go([4.775,1.65,-5],[40.5,-32.5,40.5]);await capture('phone-sparkle');
  check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Sparkle scene fits a phone viewport');
  report.final=await state();check(report.errors.length===0,'No browser, WebGL or shader errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`,timeout:10000}).catch(()=>{});}
finally{await writeFile(output+'/results.json',JSON.stringify(report,null,2));await browser.close();}
console.log(JSON.stringify({checks:report.checks.length,passed:report.checks.filter(c=>c.passed).length,failure:report.failure,errors:report.errors,captures:report.captures},null,2));assert.equal(report.failure,undefined);
