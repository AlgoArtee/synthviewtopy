import { chromium } from 'playwright';
import { writeFile } from 'node:fs/promises';
const output='output/playwright/north-city-lounge-radio/relocated';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
try {
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment');
  await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:120000});
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  for(const view of ['lounge','bookshelf']) {
    if((await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();
    await page.locator('#room-menu-toggle').click();await page.locator(`[data-viewpoint="${view}"]`).click();
    await page.locator('#city-controls-toggle').click();await page.screenshot({path:`${output}/${view}.png`});
  }
  await writeFile(`${output}/capture.json`,JSON.stringify({ready:(await state()).ready,errors},null,2));
  console.log(JSON.stringify({ready:(await state()).ready,errors}));
} finally {await browser.close();}
