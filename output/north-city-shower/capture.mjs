import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const out=process.env.CITY_OUTPUT??'output/north-city-shower/review-1';await mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1100}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
await page.route('**/src/apartments/room.ts*',async route=>{
  const response=await route.fetch();const source=(await response.text()).replace('await room.ready;','await room.ready; window.__qaRoom=room;')
    .replace('loading.hidden = true;','window.__qaView=(p,t)=>goTo(new THREE.Vector3(...p),new THREE.Vector3(...t),"photo","Bathroom"); loading.hidden = true;');
  await route.fulfill({response,body:source});
});
const shot=async(name,p,t)=>{await page.evaluate(({p,t})=>window.__qaView(p,t),{p,t});await page.waitForTimeout(450);await page.screenshot({path:`${out}/${name}.png`});console.log(name);};
try{
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:180000});
  await page.evaluate(()=>{if(!JSON.parse(window.render_game_to_text()).controlsCollapsed)document.querySelector('#city-controls-toggle').click();window.__qaRoom.environment.setTimeOfDay('day');window.__qaRoom.environment.setWeather('rain');});
  await shot('01-bath-wall',[.15,1.75,-.18],[.09,1.43,-2.66]);
  await shot('02-stocked-shelves',[-.34,1.75,-1.20],[-.34,1.67,-2.8]);
  await shot('03-shower-head',[.93,2.02,-1.42],[.62,2.14,-2.60]);
  await page.evaluate(()=>{window.__qaRoom.bath.fill();window.advanceTime(3500);window.__qaRoom.bath.shower('rain');window.advanceTime(600);});
  await shot('04-rain-shower',[.15,1.75,-.18],[.09,1.43,-2.66]);
  await shot('05-shower-and-tub',[1.00,1.80,-1.12],[.18,1.34,-2.59]);
  await page.evaluate(()=>window.__qaRoom.bath.shower('hand'));
  await shot('06-hand-shower',[.34,1.5,-1.12],[.56,1.03,-2.62]);
  await page.evaluate(()=>{window.__qaRoom.bath.stop();window.__qaRoom.environment.setTimeOfDay('night');});
  await shot('07-night-bathroom',[.15,1.75,-.18],[.09,1.43,-2.66]);
  await writeFile(`${out}/capture.json`,JSON.stringify({errors,state:await page.evaluate(()=>JSON.parse(window.render_game_to_text()).bath)},null,2));
}finally{await browser.close();}
