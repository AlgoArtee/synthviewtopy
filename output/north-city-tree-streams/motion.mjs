import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const out='output/north-city-tree-streams/motion';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.route('**/src/apartments/room.ts*',async route=>{
  const response=await route.fetch();const source=(await response.text()).replace('await room.ready;','await room.ready; window.__qaRoom=room;')
    .replace('loading.hidden = true;','window.__qaView=(p,t)=>goTo(new THREE.Vector3(...p),new THREE.Vector3(...t),"photo","Tree stream motion"); loading.hidden = true;');
  await route.fulfill({response,body:source});
});
await page.route('**/src/apartments/osCityTreeStreams.ts*',async route=>{
  const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('shader.uniforms.treeStreamTime = time;','shader.uniforms.treeStreamTime = time; window.__qaStreamShader=shader;')});
});
try{
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:240000});
  await page.evaluate(()=>{if(!JSON.parse(window.render_game_to_text()).controlsCollapsed)document.querySelector('#city-controls-toggle').click();window.__qaRoom.environment.setTimeOfDay('night');window.__qaRoom.environment.setWeather('rain');window.__qaView([19,-26,51],[41,-29,74]);});
  await page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});
  await page.waitForTimeout(400);
  // Freeze the environment and change only the real stream shader clock for comparison.
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(200);
  for(const [index,time] of [0,.35,.70,1.05].entries()){
    await page.evaluate(time=>window.__qaStreamShader.uniforms.treeStreamTime.value=time,time);await page.waitForTimeout(100);
    await page.screenshot({path:`${out}/phase-${index}.png`});
  }
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>window.__qaView([23,-12,53],[63,-28,88]));await page.waitForTimeout(300);
  const clip=await page.evaluate(async()=>{
    const canvas=document.querySelector('canvas'),stream=canvas.captureStream(30);
    const chunks=[],recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:6000000});
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
    const finished=new Promise(resolve=>recorder.onstop=resolve);recorder.start();await new Promise(resolve=>setTimeout(resolve,6500));recorder.stop();await finished;stream.getTracks().forEach(track=>track.stop());
    const blob=new Blob(chunks,{type:recorder.mimeType});return new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(blob);});
  });
  await writeFile(`${out}/data-streams.webm`,Buffer.from(clip,'base64'));
  const report=await page.evaluate(()=>({ready:JSON.parse(window.render_game_to_text()).ready,streams:JSON.parse(window.render_game_to_text()).balconyExterior.garden.trees.streams}));
  await writeFile(`${out}/motion.json`,JSON.stringify({errors,...report},null,2));console.log(JSON.stringify({errors,...report}));
}finally{await browser.close();}
