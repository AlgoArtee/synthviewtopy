import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
const output='output/north-city-bathroom/before';await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
try{
const page=await browser.newPage({viewport:{width:1440,height:1000}});
await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:180000});
for(const view of ['bathroom','lounge']){
if(view==='lounge'){await page.locator('#city-controls-toggle').click();await page.locator('#city-holiday-select').selectOption('halloween');}
await page.locator('#room-menu-toggle').click();await page.locator(`[data-viewpoint="${view}"]`).click();await page.locator('#city-controls-toggle').click();await page.waitForTimeout(700);await page.screenshot({path:`${output}/${view}.png`});
}
}finally{await browser.close();}
