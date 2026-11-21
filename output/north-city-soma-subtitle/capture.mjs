import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const output='output/north-city-soma-subtitle';await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.route('**/src/apartments/room.ts*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('await room.ready;','await room.ready;window.__qaRoom=room;').replace('loading.hidden = true;','window.__qaView=(p,t)=>goTo(new THREE.Vector3(...p),new THREE.Vector3(...t),"photo","SOMA:WERK subtitle");loading.hidden = true;')});});
 await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:300000});
 await page.evaluate(()=>{window.__qaRoom.environment.setWeather('clear');window.__qaRoom.environment.setTimeOfDay('night');window.__qaView([40.5,-25,-22],[40.5,-27.5,-42]);if(!JSON.parse(window.render_game_to_text()).controlsCollapsed)document.querySelector('#city-controls-toggle').click();});
 await page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});await page.waitForTimeout(800);
 await page.screenshot({path:`${output}/klinikum.png`});
 const state=await page.evaluate(()=>{const s=JSON.parse(window.render_game_to_text());return {ready:s.ready,signs:s.balconyExterior.somaClinic.signs};});
 await writeFile(`${output}/state.json`,JSON.stringify({state,errors},null,2));console.log(JSON.stringify({state,errors}));
}finally{await browser.close();}
