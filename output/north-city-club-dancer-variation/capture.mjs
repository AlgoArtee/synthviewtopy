import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const output='output/north-city-club-dancer-variation/visual';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1100},reducedMotion:'no-preference'}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
try{
 await page.route(/\/src\/apartments\/room\.ts(?:\?.*)?$/,async route=>{const response=await route.fetch(),source=await response.text();await route.fulfill({response,body:source.replace('await room.ready;','await room.ready;window.__qaRoom=room;').replace('const rendering = createRoomRendering(renderer, room.scene, camera);','const rendering = createRoomRendering(renderer, room.scene, camera);window.__qaGoTo=goTo;')});});
 await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:300000});
 await page.evaluate(()=>{window.__qaRoom.environment.setTimeOfDay('night');window.__qaRoom.environment.setWeather('clear');window.__qaRoom.neonClub.setDancers(true);if(!JSON.parse(window.render_game_to_text()).controlsCollapsed)document.querySelector('#city-controls-toggle').click();});
 await page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});
 const view=async(p,t,name,local=false)=>{
  await page.evaluate(async({p,t,local})=>{const THREE=await import('/node_modules/three/build/three.module.js'),root=window.__qaRoom.neonClub.group,a=new THREE.Vector3(...p),b=new THREE.Vector3(...t);if(local){root.localToWorld(a);root.localToWorld(b);}window.__qaGoTo(a,b,'qa','Varied club landings');},{p,t,local});
  await page.waitForTimeout(900);await page.screenshot({path:`${output}/${name}.png`});
 };
 await view([78,-25,-14],[72.3,-29.5,-35.3],'three-landings-night');
 await page.waitForTimeout(1600);await page.screenshot({path:`${output}/three-landings-later.png`});
 const club=await page.evaluate(()=>window.__qaRoom.neonClub.getSnapshot());
 for(const [i,t] of club.stairs.terraces.entries())await view([11.5,t.floor+3.1,18],[6.5,t.floor+.9,9.3],`landing-${i+1}`,true);
 await writeFile(`${output}/state.json`,JSON.stringify({club,errors},null,2));
 console.log(JSON.stringify({output,errors}));
}finally{await browser.close();}
