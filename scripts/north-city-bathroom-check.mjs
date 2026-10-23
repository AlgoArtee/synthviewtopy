import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const output=process.env.CITY_OUTPUT??'output/north-city-bathroom/review-1';await mkdir(output,{recursive:true});
const report={checks:[],errors:[],screenshots:[]};
const check=(pass,name,evidence)=>{report.checks.push({pass:!!pass,name,evidence});assert.ok(pass,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();page.setDefaultTimeout(60000);
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
await page.route(/\/src\/apartments\/room\.ts(?:\?.*)?$/,async route=>{
  const response=await route.fetch();let source=await response.text();
  source=source.replace('await room.ready;','await room.ready; window.__qaRoom=room;').replace(/(const rendering\s*=\s*createRoomRendering\()/,'window.__qaCamera=camera; $1');
  await route.fulfill({response,body:source});
});
const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
const advance=ms=>page.evaluate(ms=>window.advanceTime(ms),ms);
const show=async()=>{if((await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();};
const hide=async()=>{if(!(await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();};
const view=async id=>{await show();await page.locator('#room-menu-toggle').click();await page.locator(`[data-viewpoint="${id}"]`).click();await hide();await advance(100);};
const capture=async name=>{await page.waitForTimeout(250);await page.screenshot({path:`${output}/${name}.png`});report.screenshots.push(name);};
const clickWater=async()=>{
  const point=await page.evaluate(()=>{const p=window.__qaRoom.bath.water.getWorldPosition(window.__qaRoom.bath.water.position.clone());p.project(window.__qaCamera);return {x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2};});
  await page.mouse.click(point.x,point.y);await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).bath.panelOpen);
};
const clickShower=async()=>{
  const point=await page.evaluate(()=>{const o=window.__qaRoom.scene.getObjectByName('Shower · mixer diverter');const p=o.getWorldPosition(o.position.clone()).project(window.__qaCamera);return{x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2};});
  await page.mouse.click(point.x,point.y);await page.waitForFunction(()=>JSON.parse(window.render_game_to_text()).bath.panelOpen);
};
try{
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:180000});console.log('Apartment ready');
  check((await state()).bath.level===0&&!(await state()).bath.streamVisible,'Tub starts empty with tap off');
  const storage=await page.evaluate(()=>{
    const scene=window.__qaRoom.scene,storage=scene.getObjectByName('Bathroom · bath and cleansing shelves');
    return{...storage.userData.storage,oldDisplay:!!scene.getObjectByName('Small wall-mounted bath display'),oldArt:!!scene.getObjectByName('Pastel rain artwork'),oldPlant:!!scene.getObjectByName('Glass succulent planter')};
  });
  check(storage.shelves===3&&['Shampoo','Conditioner','Hair cream','Peeling cream','Bath cleaner'].every(p=>storage.products.includes(p))&&!storage.oldDisplay&&!storage.oldArt&&!storage.oldPlant,'Three stocked bath shelves replace the panel, artwork and plant',storage);
  check(!(await state()).bath.shower.running,'Both shower outlets start off');
  await view('bath-shower');await capture('shelves-and-shower-off');
  await clickShower();check((await state()).bath.panelOpen,'Clicking the shower mixer opens shared bath controls');
  await page.locator('#city-bath-rain').click();await advance(2000);
  let showerState=(await state()).bath;
  check(showerState.outlet==='rain'&&showerState.shower.running&&showerState.shower.dropletCount>200&&!showerState.streamVisible&&showerState.level>.05,'Rain shower runs into the bathtub and raises its water level',showerState);
  check(await page.locator('#city-bath-rain').getAttribute('aria-pressed')==='true'&&!await page.locator('#city-bath-fill').isDisabled(),'Active outlet is accessible and tap can replace the shower');
  await page.keyboard.press('Escape');await capture('rain-shower-running');
  await clickShower();await page.locator('#city-bath-hand').click();await advance(1500);showerState=(await state()).bath;
  check(showerState.shower.outlet==='hand'&&showerState.shower.dropletCount===114&&!showerState.streamVisible,'Hand shower replaces rainfall with a spray directed into the tub');
  await page.keyboard.press('Escape');await capture('hand-shower-running');
  await clickShower();await page.locator('#city-bath-stop').click();const heldShower=(await state()).bath.level;await advance(1000);
  check(!(await state()).bath.shower.running&&(await state()).bath.level===heldShower,'Stop removes every shower jet and holds the water level');
  await page.locator('#city-bath-rain').click();await page.locator('#city-bath-fill').click();
  check((await state()).bath.streamVisible&&!(await state()).bath.shower.running&&(await state()).bath.outlet==='tap','Selecting Fill tub turns off the shower and runs only the tap');
  await page.locator('#city-bath-rain').click();await page.locator('#city-bath-drain').click();await advance(11000);
  check((await state()).bath.level===0&&!(await state()).bath.shower.running,'Drain turns off the shower and empties the basin');
  await page.locator('#city-bath-rain').click();await advance(23000);showerState=(await state()).bath;
  check(showerState.level===1&&showerState.flow==='idle'&&!showerState.shower.running&&!showerState.shower.dropletsVisible&&showerState.waterHeight<showerState.rimHeight-.07,'Rain shower stops automatically below the rim');
  check(await page.locator('#city-bath-rain').isDisabled()&&await page.locator('#city-bath-hand').isDisabled()&&await page.locator('#city-bath-status').textContent()==='Full · water off','Full state disables both shower outlets and reports completion');
  await page.locator('#city-bath-drain').click();await advance(11000);
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#city-bath-hand').click();await advance(1500);
  const impacts=await page.evaluate(()=>{
    const bath=window.__qaRoom.bath,s=bath.getSnapshot();const roots=[];bath.group.traverse(o=>{if(o.name==='Shower · water impact ripple'&&o.visible)roots.push(o);});
    return {count:roots.length,inside:roots.every(o=>(Math.abs(o.position.x)+.025)**2/s.waterRadius[0]**2+(Math.abs(o.position.z)+.025)**2/s.waterRadius[1]**2<1),finite:roots.every(o=>o.position.toArray().every(Number.isFinite))};
  });
  check((await state()).bath.reducedMotion&&(await state()).bath.shower.running&&impacts.count===8&&impacts.inside&&impacts.finite,'Reduced-motion hand spray stays inside the actual water boundary',impacts);
  await page.setViewportSize({width:390,height:844});await capture('shower-controls-mobile');
  check(await page.locator('#city-bath-dialog').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth;}),'Bath and shower controls fit a phone viewport');
  await page.locator('#city-bath-stop').click();await page.locator('#city-bath-hand').click();await advance(31000);
  check((await state()).bath.level===1&&!(await state()).bath.shower.running,'Hand shower also stops automatically when the tub is full');
  await page.locator('#city-bath-drain').click();await advance(11000);await page.keyboard.press('Escape');
  await page.emulateMedia({reducedMotion:'no-preference'});await page.setViewportSize({width:1440,height:1000});
  await view('bathroom');await capture('bathroom-overview');
  await view('bathroom-toilet');await capture('smart-toilet');
  const toilet=(await state()).toilet;
  check(toilet.hollowBowl&&toilet.openSeat&&toilet.raisedLid&&toilet.seatHeight===.48,'WC has a real cavity, separate seat, raised lid and human-scale seat height',toilet);
  await view('bathtub');await capture('tub-empty');await clickWater();
  check((await state()).bath.panelOpen,'Clicking the empty tub opens its controls');
  check(await page.locator('#city-bath-drain').isDisabled()&&await page.locator('#city-bath-stop').isDisabled(),'Empty state disables drain and stop');
  const before=(await state()).position;await page.keyboard.press('w');await advance(100);check(JSON.stringify((await state()).position)===JSON.stringify(before),'Modal controls suppress walking');
  await page.locator('#city-bath-fill').click();await advance(4000);await page.locator('#city-bath-stop').click();
  const partial=(await state()).bath;check(partial.level>.2&&partial.level<.7&&!partial.streamVisible&&partial.flow==='idle','Fill rises gradually; Stop holds a partial bath',partial);
  await advance(1200);check((await state()).bath.level===partial.level,'Stopped water level stays constant');
  await page.locator('[data-bath-color="lagoon"]').click();check((await state()).bath.color==='#45bfbd','Preset color immediately updates the water');
  await page.locator('#city-bath-fill').click();await page.keyboard.press('Escape');check(!(await state()).bath.panelOpen,'Escape closes bathtub controls');
  await advance(12000);let bath=(await state()).bath;check(bath.level===1&&bath.flow==='idle'&&!bath.streamVisible&&bath.waterHeight<bath.rimHeight-.07,'Filling finishes automatically below the overflow/rim',bath);
  await capture('tub-full-lagoon');await clickWater();check((await state()).bath.panelOpen,'Clicking filled water opens color and drain controls');
  await page.locator('[data-bath-color="rose"]').click();await page.keyboard.press('Escape');await advance(200);await capture('tub-rose');
  await clickWater();await page.locator('#city-bath-color').fill('#729fcd');
  check((await state()).bath.color==='#729fcd'&&await page.evaluate(()=>localStorage.getItem('north-city-bath-color-v1'))==='#729fcd','Custom color updates and is remembered');
  await capture('bath-controls-desktop');await page.locator('#city-bath-drain').click();await advance(3500);bath=(await state()).bath;
  check(bath.level>0&&bath.level<.8&&bath.flow==='draining'&&!bath.streamVisible,'Drain lowers water without running tap',bath);
  await page.locator('#city-bath-fill').click();await advance(1000);check((await state()).bath.flow==='filling','Fill reverses a running drain');
  await page.locator('#city-bath-drain').click();await advance(12000);bath=(await state()).bath;
  check(bath.level===0&&bath.flow==='idle'&&!bath.waterVisible&&!bath.streamVisible,'Draining finishes empty, with no floating water or running tap');
  check(await page.locator('#city-bath-status').textContent()==='Empty'&&await page.locator('#city-bath-stop').isDisabled()&&await page.locator('#city-bath-drain').isDisabled(),'Open panel reflects automatic drain completion');
  await page.keyboard.press('Escape');await capture('tub-drained');
  await page.emulateMedia({reducedMotion:'reduce'});await clickWater();await page.locator('#city-bath-fill').click();await advance(13000);bath=(await state()).bath;
  check(bath.level===1&&bath.reducedMotion,'Reduced motion still permits filling');
  check(await page.locator('#city-bath-status').textContent()==='Full · water off'&&await page.locator('#city-bath-stop').isDisabled()&&await page.locator('#city-bath-fill').isDisabled(),'Open panel reflects automatic fill completion');
  await page.keyboard.press('Escape');
  // A drag changes the view without activating the object under the cursor.
  await page.mouse.move(720,500);await page.mouse.down();await page.mouse.move(780,510,{steps:5});await page.mouse.up();
  check(!(await state()).bath.panelOpen,'Drag-look never opens bathtub controls');
  await show();await page.locator('#city-bath-open').click();await page.setViewportSize({width:390,height:844});await capture('bath-controls-mobile');
  const fits=await page.locator('#city-bath-dialog').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth;});
  check(fits,'Mobile panel fits viewport with all controls accessible');
  await page.locator('[data-bath-color="lavender"]').click();check((await state()).bath.color==='#b0a4dc','Mobile color button works');
  await page.locator('#city-bath-close').click();await page.waitForFunction(()=>document.activeElement===document.querySelector('#apartment-viewport canvas'));check(true,'Closing returns keyboard focus to room');
  await page.setViewportSize({width:1440,height:1000});await show();await page.locator('#city-holiday-select').selectOption('halloween');await view('halloween-wall');await capture('halloween-shelf-clearance');
  const clearance=await page.evaluate(()=>{
    const room=window.__qaRoom,shelf=room.scene.getObjectByName('Lounge bookshelf · liminality and systems'),sign=room.scene.getObjectByName('Halloween · holographic HALLOWEEN');
    const Box=room.colliders[0].constructor;room.scene.updateMatrixWorld(true);const a=new Box().setFromObject(shelf),b=new Box().setFromObject(sign);return {gap:b.min.z-a.max.z,intersects:a.intersectsBox(b),shelf:[a.min.toArray(),a.max.toArray()],sign:[b.min.toArray(),b.max.toArray()]};
  });check(!clearance.intersects&&clearance.gap>.3,'Entire Halloween sign is beside the shelf with over 30 cm clearance',clearance);
  await view('lounge');await capture('halloween-lounge');
  await view('radio');await page.locator('#apartment-viewport canvas').click();check((await state()).radio.panelOpen,'Shared picking still opens the lounge radio');await page.keyboard.press('Escape');
  const geometry=await page.evaluate(()=>{
    const room=window.__qaRoom,objects=[room.bath.group,room.scene.getObjectByName('Bathroom · wall-hung smart toilet')];let vertices=0,invalid=0;
    objects.forEach(root=>root.traverse(o=>{const p=o.geometry?.attributes.position;if(p){vertices+=p.count;for(const n of p.array)if(!Number.isFinite(n))invalid++;}}));return{vertices,invalid};
  });check(geometry.invalid===0&&geometry.vertices>1000,'New fixture geometry is finite',geometry);
  // Storage failure and invalid colors do not break a live bath.
  const optionalStorage=await page.evaluate(()=>{
    const bath=window.__qaRoom.bath,before=bath.getSnapshot().color; bath.setColor('not a color');const invalidIgnored=bath.getSnapshot().color===before;
    const original=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('Blocked','SecurityError');};
    try{bath.setColor('#87c5be');return{invalidIgnored,color:bath.getSnapshot().color};}finally{Storage.prototype.setItem=original;}
  });check(optionalStorage.invalidIgnored&&optionalStorage.color==='#87c5be','Invalid colors ignored; denied persistence does not block live color changes');
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:180000});
  const restored=(await state()).bath;check(restored.color==='#b0a4dc'&&restored.level===0&&restored.flow==='idle'&&!restored.shower.running,'Reload remembers color and starts with an empty tub, tap and shower off');
  check(report.errors.length===0,'No browser errors',report.errors);report.pass=true;
}catch(e){report.failure=e.stack;await page.screenshot({path:`${output}/failure.png`,timeout:10000}).catch(()=>{});}
finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));await browser.close();}
assert.equal(report.failure,undefined);console.log(`PASS: ${report.checks.length} checks`);
