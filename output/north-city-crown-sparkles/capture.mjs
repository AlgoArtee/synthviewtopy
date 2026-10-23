import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const out='output/north-city-crown-sparkles/final';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.route('**/src/apartments/room.ts*',async route=>{
  const response=await route.fetch();const source=(await response.text()).replace('await room.ready;','await room.ready; window.__qaRoom=room;')
    .replace('loading.hidden = true;','window.__qaRenderer=renderer; window.__qaView=(p,t)=>goTo(new THREE.Vector3(...p),new THREE.Vector3(...t),"photo","Circuit garden"); loading.hidden = true;');
  await route.fulfill({response,body:source});
});
const shot=async(name,p,t)=>{await page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});await page.evaluate(({p,t})=>window.__qaView(p,t),{p,t});await page.waitForTimeout(450);await page.screenshot({path:`${out}/${name}.png`});console.log(name);};
try{
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:240000});
  await page.evaluate(()=>{if(!JSON.parse(window.render_game_to_text()).controlsCollapsed)document.querySelector('#city-controls-toggle').click();window.__qaRoom.environment.setTimeOfDay('day');window.__qaRoom.environment.setWeather('rain');});
  await shot('01-balcony-right-day',[4.55,1.65,-5],[70,-25,83]);
  await shot('02-balcony-far-right',[4.55,1.65,-3],[48,-31,97]);
  await page.evaluate(()=>window.__qaRoom.environment.setTimeOfDay('night'));
  await shot('03-balcony-right-night',[4.55,1.65,-5],[70,-25,83]);
  if(process.env.CITY_PARK_DETAIL==='1'){
    await shot('04-garden-detail',[25,-18,53],[60,-36,90]);
    await shot('05-ponds-and-bridges',[32,-30,72],[70,-36,99]);
    if(process.env.CITY_DATA_TREES==='1'){
      await shot('09-weeping-tree',[14,-31,54],[25,-32.5,68]);
      await shot('10-chrome-weeping-tree',[32,-31,50],[41,-32,67]);
      await shot('11-central-blossom-tree',[36,-22,67],[63,-27,82]);
      await shot('12-park-tree-overview',[23,-12,53],[63,-28,88]);
    }
    await page.evaluate(()=>{window.__qaRoom.environment.setTimeOfDay('day');window.__qaRoom.environment.setWeather('clear');});
    await shot('06-balcony-clear-day',[4.55,1.65,-5],[70,-25,83]);
    await page.evaluate(()=>{window.__qaRoom.environment.setSeason('winter');window.__qaRoom.environment.setWeather('snow');});
    await shot('07-balcony-snow',[4.55,1.65,-5],[70,-25,83]);
    await page.evaluate(()=>{window.__qaRoom.environment.setSeason('summer');window.__qaRoom.environment.setWeather('rain');});
    await shot('08-market-preserved',[4.55,1.65,-5],[44,-28,-5]);
  }
  await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(200);
  const frozenA=await page.evaluate(()=>JSON.parse(window.render_game_to_text()).balconyExterior.garden.trees.crownSparkles.animationTime);
  await page.waitForTimeout(300);
  const frozenB=await page.evaluate(()=>JSON.parse(window.render_game_to_text()).balconyExterior.garden.trees.crownSparkles.animationTime);
  await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForTimeout(300);
  const resumed=await page.evaluate(()=>JSON.parse(window.render_game_to_text()).balconyExterior.garden.trees.crownSparkles.animationTime);
  await writeFile(`${out}/motion-check.json`,JSON.stringify({frozen:frozenA===frozenB,resumed:resumed>frozenB}));
  const details=await page.evaluate(async()=>{
    const room=window.__qaRoom,park=room.scene.getObjectByName('Circuit Garden · southern balcony park');
    let meshes=0,triangles=0,invalid=0,lights=0;
    park?.traverse(o=>{if(o.isLight)lights++;if(o.isMesh){meshes++;const p=o.geometry.attributes.position;triangles+=(o.geometry.index?.count??p.count)/3*(o.isInstancedMesh?o.count:1);for(const n of p.array)if(!Number.isFinite(n))invalid++;}});
    const frames=[];let previous=performance.now();for(let i=0;i<32;i++){const now=await new Promise(requestAnimationFrame);frames.push(now-previous);previous=now;}
    frames.sort((a,b)=>a-b);
    return{park:park?.userData.snapshot?.(),meshes,triangles,invalid,lights,frameMedianMs:frames[16],render:window.__qaRenderer.info.render,ready:JSON.parse(window.render_game_to_text()).ready};
  });
  await writeFile(`${out}/capture.json`,JSON.stringify({errors,details},null,2));console.log(JSON.stringify({errors,details}));
}finally{await browser.close();}

