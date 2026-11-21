import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const out=process.env.CITY_OUTPUT??'output/north-city-smooth-mug/lighting';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
try{
  await page.route(/\/src\/apartments\/roomRendering\.ts(?:\?.*)?$/,async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('composer.addPass(ao);','composer.addPass(ao);window.__qaAO=ao;')});});
  await page.route(/\/src\/apartments\/room\.ts(?:\?.*)?$/,async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('await room.ready;','await room.ready;window.__qaRoom=room;').replace('const rendering = createRoomRendering(renderer, room.scene, camera);','const rendering = createRoomRendering(renderer, room.scene, camera);window.__qaRenderer=renderer;window.__qaRendering=rendering;window.__qaCamera=camera;window.__qaGoTo=goTo;')});});
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:300000});await page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});
  await page.evaluate(async()=>{const T=await import('/node_modules/three/build/three.module.js'),g=window.__qaRoom.wallTable.group;window.__qaRenderer.setAnimationLoop(null);window.__qaRoom.wallTable.setMode('full');window.advanceTime(3000);window.__qaGoTo(g.localToWorld(new T.Vector3(-.99,1.78,1.32)),g.localToWorld(new T.Vector3(-.73,1.54,.84)),'mug-qa','Glazed ceramic mug');window.__qaMug=g.getObjectByName('Tea · rounded ceramic cup');window.__qaMugMaterial=window.__qaMug.material;window.__qaRendering.render();});
  if(!JSON.parse(await page.evaluate(()=>window.render_game_to_text())).controlsCollapsed)await page.locator('#city-controls-toggle').click();
  for(const mode of ['baseline','bounce-off','tea-forward']){
    const info=await page.evaluate(async mode=>{const g=window.__qaRoom.wallTable.group,light=window.__qaRoom.scene.getObjectByName('White room-side window bounce');window.__qaAO.enabled=true;light.visible=mode!=='bounce-off';g.getObjectByName('Wall table · chamomile tea service').position.z=mode==='tea-forward'?1:.84;window.__qaRenderer.shadowMap.needsUpdate=true;window.__qaRendering.render();return{mode,normalCount:window.__qaMug.geometry.attributes.normal.count,radialSegments:window.__qaMug.geometry.parameters.segments,light:light.position.toArray()};},mode);
    await page.screenshot({path:`${out}/${mode}.png`});console.log(info);
  }
  await writeFile(`${out}/errors.json`,JSON.stringify(errors));
}finally{await browser.close();}
