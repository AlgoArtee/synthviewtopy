import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const variant=process.env.CITY_EFFECT_VARIANT??'after';
const out=`output/north-city-balcony-effects/${variant}`;await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.route('**/src/apartments/room.ts*',async route=>{
  const response=await route.fetch(),source=(await response.text()).replace('await room.ready;','await room.ready; window.__qaRoom=room;')
    .replace('loading.hidden = true;','window.__qaRenderer=renderer;window.__qaView=(p,t)=>goTo(new THREE.Vector3(...p),new THREE.Vector3(...t),"photo","Balcony effect comparison");loading.hidden = true;');
  await route.fulfill({response,body:source});
});
for(const [file,before,uniform,key] of [
  ['osCityCrownSparkles','crowns-before','crownSparkleTime','__qaCrowns'],
  ['osCityTreeStreams','streams-before','treeStreamTime','__qaStreams'],
])await page.route(`**/src/apartments/${file}.ts*`,async route=>{
  const response=await route.fetch(variant==='before'?{url:`http://127.0.0.1:5178/output/north-city-balcony-effects/${before}.ts`}:{});
  const source=(await response.text()).replace(`shader.uniforms.${uniform} = time;`,`shader.uniforms.${uniform} = time; window.${key}=shader;`);
  await route.fulfill({response,body:source});
});
const settle=()=>page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});
async function phase(time,name){
  await page.evaluate(t=>{window.__qaCrowns.uniforms.crownSparkleTime.value=t;window.__qaStreams.uniforms.treeStreamTime.value=t;},time);
  await page.waitForTimeout(100);await page.screenshot({path:`${out}/${name}.png`,scale:'css'});console.log(name);
}
try{
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:240000});await settle();
  await page.evaluate(()=>{if(!JSON.parse(window.render_game_to_text()).controlsCollapsed)document.querySelector('#city-controls-toggle').click();window.__qaRoom.environment.setTimeOfDay('day');window.__qaRoom.environment.setWeather('rain');window.__qaView([4.55,1.65,-5],[63,-26,84]);});await settle();
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(200);
  await phase(2,'01-balcony-day');await phase(2.6,'02-balcony-day-next');
  await page.evaluate(()=>window.__qaRoom.environment.setTimeOfDay('night'));await settle();
  await phase(2,'03-balcony-night');await phase(2.6,'04-balcony-night-next');
  if(process.env.CITY_EFFECT_RECORD==='1'){
    await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForTimeout(250);
    const movie=await page.evaluate(async()=>{
      const stream=document.querySelector('canvas').captureStream(30),chunks=[];
      const recorder=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:6000000});
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      const stopped=new Promise(resolve=>recorder.onstop=resolve);recorder.start();await new Promise(resolve=>setTimeout(resolve,6500));recorder.stop();await stopped;stream.getTracks().forEach(track=>track.stop());
      return new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(chunks,{type:recorder.mimeType}));});
    });
    await writeFile(`${out}/balcony-dataflow.webm`,Buffer.from(movie,'base64'));await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(150);
  }
  await page.evaluate(()=>window.__qaView([14,-31,54],[25,-32.5,68]));await phase(2,'05-willow-close');
  await page.evaluate(()=>window.__qaView([23,-12,53],[63,-28,88]));await phase(2,'06-park-overview');
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>window.__qaView([4.55,1.65,-5],[63,-26,84]));await phase(2,'07-mobile');
  const frozenA=await page.evaluate(()=>[window.__qaCrowns.uniforms.crownSparkleTime.value,window.__qaStreams.uniforms.treeStreamTime.value]);await page.waitForTimeout(300);
  const frozenB=await page.evaluate(()=>[window.__qaCrowns.uniforms.crownSparkleTime.value,window.__qaStreams.uniforms.treeStreamTime.value]);
  await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForTimeout(300);
  const resumed=await page.evaluate(()=>[window.__qaCrowns.uniforms.crownSparkleTime.value,window.__qaStreams.uniforms.treeStreamTime.value]);
  const report=await page.evaluate(()=>({ready:JSON.parse(window.render_game_to_text()).ready,pixelRatio:window.__qaRenderer.getPixelRatio(),
    crowns:JSON.parse(window.render_game_to_text()).balconyExterior.garden.trees.crownSparkles,
    streams:JSON.parse(window.render_game_to_text()).balconyExterior.garden.trees.streams,
    points:['Data Park · white crown sparkles','Data Park · travelling sparkle streams'].map(name=>{const p=window.__qaRoom.scene.getObjectByName(name);return{name,count:p.geometry.attributes.position.count,finite:Object.values(p.geometry.attributes).every(a=>Array.from(a.array).every(Number.isFinite)),depthTest:p.material.depthTest};})}));
  const motion={frozen:JSON.stringify(frozenA)===JSON.stringify(frozenB),resumed:resumed.every((t,i)=>t!==frozenB[i])};
  await writeFile(`${out}/results.json`,JSON.stringify({errors,...report,motion},null,2));console.log(JSON.stringify({errors,...report,motion}));
}finally{await browser.close();}
