import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';

const out = 'output/north-city-towel';
await mkdir(out, {recursive:true});
const browser = await chromium.launch({headless:true, channel:'msedge', args:['--enable-gpu','--ignore-gpu-blocklist']});
const page = await browser.newPage({viewport:{width:1100,height:1000}});
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('console', message => {if(message.type()==='error')errors.push(message.text());});
await page.route(/\/src\/apartments\/room\.ts(?:\?.*)?$/, async route => {
  const response = await route.fetch();
  const source = (await response.text())
    .replace('await room.ready;', 'await room.ready; window.__qaRoom = room;')
    .replace('loading.hidden = true;', 'window.__qaView = (p,t) => goTo(new THREE.Vector3(...p),new THREE.Vector3(...t),"towel","Towel"); loading.hidden = true;');
  await route.fulfill({response,body:source});
});
try {
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.render_game_to_text && JSON.parse(window.render_game_to_text()).ready,null,{timeout:180000});
  console.log('Room ready');
  await page.evaluate(()=>{
    const room = window.__qaRoom;
    room.environment.setTimeOfDay('day');
    room.environment.setWeather('rain');
    if(!JSON.parse(window.render_game_to_text()).controlsCollapsed)document.querySelector('#city-controls-toggle').click();
  });
  for(const [name,position,target] of [
    ['front',[.36,1.48,-1.72],[1.17,1.32,-1.71]],
    ['fold',[.77,1.73,-1.38],[1.17,1.50,-1.71]],
    ['side',[.83,1.42,-1.17],[1.18,1.35,-1.70]],
    ['bathroom',[-.25,1.64,-.58],[.8,1.05,-1.78]],
  ]) {
    await page.evaluate(({position,target})=>window.__qaView(position,target),{position,target});
    await page.waitForTimeout(500);
    await page.screenshot({path:`${out}/${name}.png`});
    console.log(`Captured ${name}`);
  }
  const details = await page.evaluate(()=>{
    const towel = window.__qaRoom.scene.getObjectByName('Bathroom · white terry hand towel');
    const cloth = towel.children[0], p = cloth.geometry.attributes.position;
    cloth.geometry.computeBoundingBox();
    return {spec:towel.userData.towel,vertices:p.count,triangles:cloth.geometry.index.count/3,
      finite:Array.from(p.array).every(Number.isFinite),bounds:cloth.geometry.boundingBox,
      color:cloth.material.color.getHexString(),roughness:cloth.material.roughness,
      ready:JSON.parse(window.render_game_to_text()).ready};
  });
  await writeFile(`${out}/capture.json`,JSON.stringify({details,errors},null,2));
  console.log(JSON.stringify({details,errors}));
} finally {
  await browser.close();
}
