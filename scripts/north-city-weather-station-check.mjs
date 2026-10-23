import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const output = process.env.CITY_STATION_OUTPUT ?? 'output/north-city-weather-station/clock-holidays';
await mkdir(output, {recursive:true});
const report = {checks:[], errors:[], captures:[]};
const check = (pass, name, evidence) => {report.checks.push({passed:!!pass,name,evidence}); assert.ok(pass,name); console.log('PASS ' + name);};
const browser = await chromium.launch({headless:true, executablePath:process.env.PLAYWRIGHT_CHROME_EXECUTABLE ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const context = await browser.newContext({viewport:{width:1440,height:1000},hasTouch:true});
const page = await context.newPage(); page.setDefaultTimeout(60000);
page.on('pageerror', e => report.errors.push(e.message));
page.on('console', m => {if(m.type()==='error')report.errors.push(m.text());});
try {
  await page.addInitScript(() => {
    if (!sessionStorage.getItem('weather-station-seeded')) {
      localStorage.setItem('north-city-environment-v1', JSON.stringify({season:'summer',timeOfDay:'day',weather:'rain'}));
      localStorage.setItem('north-city-holiday-v1','none'); sessionStorage.setItem('weather-station-seeded','1');
    }
  });
  // Keep test-only access out of the production app and exercise its real UI.
  await page.route(/\/src\/apartments\/room\.ts(?:\?.*)?$/, async route => {
    const response = await route.fetch(), source = await response.text();
    await route.fulfill({response, body:source.replace('await room.ready;', 'await room.ready; window.__qaRoom=room;')
      .replace('const rendering = createRoomRendering(renderer, room.scene, camera);', 'const rendering = createRoomRendering(renderer, room.scene, camera); window.__qaCamera=camera; window.__qaRenderer=renderer; window.__qaRendering=rendering;')});
  });
  const ready = () => page.waitForFunction(() => window.render_game_to_text && JSON.parse(window.render_game_to_text()).ready, null, {timeout:600000});
  const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()));
  const capture = async name => {await page.evaluate(() => window.__qaRendering.render()); await page.screenshot({path:`${output}/${name}.png`}); report.captures.push(`${output}/${name}.png`);};
  const show = async () => {if ((await state()).controlsCollapsed) await page.locator('#city-controls-toggle').click();};
  const view = async id => {await show(); await page.locator('#room-menu-toggle').click(); await page.locator(`[data-viewpoint="${id}"]`).click();};
  const hide = async () => {if (!(await state()).controlsCollapsed) await page.locator('#city-controls-toggle').click();};
  const settings = async (season,time,weather) => {
    await page.locator('#city-season-select').selectOption(season);
    await page.locator('#city-time-select').selectOption(time);
    await page.locator('#city-weather-select').selectOption(weather);
  };
  console.log('Loading actual apartment…');
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment', {waitUntil:'domcontentloaded',timeout:120000});
  await ready(); console.log('Apartment ready');
  const initial = await state();
  check(!initial.weatherStation.panelOpen && await page.locator('#city-weather-panel').isHidden(), 'Environment selectors start inside a closed dialog');
  check(await page.locator('#city-weather-open').isVisible(), 'Normal menu contains a Weather station button');
  check(initial.weatherStation.season==='summer' && initial.weatherStation.timeOfDay==='day' && initial.weatherStation.weather==='rain', 'Station shows restored live city conditions', initial.weatherStation);
  check(await page.locator('#city-weather-dialog #city-holiday-select').count()===1 && await page.locator('.city-control-stack #city-holiday-select').count()===0,'Holidays is integrated into the station dialog with no separate menu panel');
  await page.waitForFunction(()=>{const s=JSON.parse(window.render_game_to_text());return Date.now()-s.weatherStation.clockSecond*1000<1500;});
  const clockBefore=await state();
  await page.waitForFunction(second=>JSON.parse(window.render_game_to_text()).weatherStation.clockSecond>second,clockBefore.weatherStation.clockSecond);
  const liveClock=await state();
  check(/^\d{2}:\d{2}:\d{2}$/.test(liveClock.weatherStation.actualTime)&&liveClock.weatherStation.actualTime===liveClock.workstation.conditions.actualTime&&liveClock.weatherStation.clockSecond===liveClock.workstation.conditions.clockSecond&&liveClock.weatherStation.timeZone==='Europe/Berlin','Both clocks tick together every real second while the dialog is closed',liveClock.weatherStation);
  await capture('01-initial-menu');
  await view('weather-station'); await hide(); await capture('02-balcony-station');
  await page.mouse.move(720,500);await page.mouse.down();await page.mouse.move(760,520,{steps:4});await page.mouse.up();
  check(!(await state()).weatherStation.panelOpen,'Dragging to look near the station does not open its dialog');
  await view('weather-station');await hide();
  await page.locator('#apartment-viewport canvas').click();
  await page.waitForFunction(() => JSON.parse(window.render_game_to_text()).weatherStation.panelOpen);
  check((await state()).weatherStation.panelOpen, 'Clicking the physical station opens controls while normal UI is hidden');
  await settings('winter','evening','snow');
  await page.locator('#city-holiday-select').selectOption('halloween');
  const festive=await state();
  check(festive.holidays.active&&festive.weatherStation.holiday==='halloween'&&festive.workstation.conditions.holiday==='halloween'&&festive.weatherStation.holidayLabel==='Halloween','Holiday selection updates decorations and both displays');
  check((await page.locator('#city-weather-summary').innerText()).includes('Halloween'),'Dialog summary includes the selected holiday');
  await page.locator('#city-holiday-select').selectOption('none');
  const everyday=await state();
  check(!everyday.holidays.active&&everyday.weatherStation.holiday==='none'&&everyday.workstation.conditions.holidayLabel==='None','None removes holiday decorations and updates both displays');
  await page.locator('#city-holiday-select').selectOption('halloween');
  const changed = await state();
  check(changed.weather.season==='winter' && changed.weather.timeOfDay==='evening' && changed.weather.mode==='snow', 'Dialog changes actual season, lighting and weather');
  check(changed.weatherStation.season==='winter' && changed.workstation.conditions.season==='winter' && changed.weatherStation.timeOfDay==='evening' && changed.workstation.conditions.timeOfDay==='evening' && changed.weatherStation.weather==='snow' && changed.workstation.conditions.weather==='snow', 'Outdoor display and indoor projection update together', changed.workstation.conditions);
  const beforeMove = changed.position;
  await page.keyboard.down('w');await page.waitForTimeout(250);await page.keyboard.up('w');
  check(JSON.stringify((await state()).position)===JSON.stringify(beforeMove), 'Dialog keyboard input cannot move the player');
  await capture('03-weather-dialog');
  await page.keyboard.press('Escape');
  check(!(await state()).weatherStation.panelOpen && await page.locator('#apartment-viewport canvas').evaluate(el => el===document.activeElement), 'Escape closes dialog and returns focus to the room');
  await capture('04-station-winter-snow');
  await show(); await page.locator('#city-weather-open').click();
  check(await page.locator('#city-season-select').inputValue()==='winter', 'Menu button opens the same station settings');
  for (const [season,time,weather] of [['spring','morning','clear'],['summer','day','cloudy'],['autumn','night','academic-foggy-night'],['winter','evening','snow']]) {
    await settings(season,time,weather);
    const s=await state();
    check(s.weatherStation.season===season && s.weatherStation.timeOfDay===time && s.weatherStation.weather===weather && s.workstation.conditions.weather===weather, `${season} / ${time} / ${weather} stays synchronized`);
  }
  const weatherValues = await page.locator('#city-weather-select option').evaluateAll(options=>options.map(o=>o.value));
  for (const value of weatherValues) {
    await page.locator('#city-weather-select').selectOption(value);
    const s=await state(); assert.equal(s.weatherStation.weather,value); assert.equal(s.workstation.conditions.weather,value);
    assert.equal(s.weatherStation.weatherLabel,s.workstation.conditions.weatherLabel);
  }
  check(weatherValues.length===10,'All ten weather options, including Dark Academia, update both displays');
  await settings('winter','evening','snow');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('north-city-environment-v1')));
  check(saved.season==='winter'&&saved.timeOfDay==='evening'&&saved.weather==='snow','New controls retain existing environment persistence',saved);
  check(await page.evaluate(()=>localStorage.getItem('north-city-holiday-v1'))==='halloween','Integrated holiday selection retains its existing persistence');
  await page.getByRole('button',{name:'Close weather station',exact:true}).click();
  await view('study'); await hide(); await capture('05-workstation-evening');
  const checkProjectionFit=async name=>{
    const bounds=await page.evaluate(()=>{
      window.__qaRoom.scene.updateMatrixWorld(true);window.__qaCamera.updateMatrixWorld(true);
      const rows=[];window.__qaRoom.scene.traverse(o=>{
        if(!o.userData.wallProjection)return;
        const {width,height}=o.geometry.parameters;
        const corners=[[-width/2,-height/2],[-width/2,height/2],[width/2,-height/2],[width/2,height/2]].map(([x,y])=>o.position.clone().set(x,y,0).applyMatrix4(o.matrixWorld).project(window.__qaCamera));
        rows.push({name:o.name,visible:corners.every(p=>Math.abs(p.x)<.99&&Math.abs(p.y)<.99&&p.z>-1&&p.z<1)});
      });return rows;
    });
    check(bounds.length===9&&bounds.every(b=>b.visible),name,bounds);
  };
  await checkProjectionFit('All nine wall projections fit the workstation guide viewport');
  await page.setViewportSize({width:1920,height:810});await capture('09-ultrawide-workstation');
  await checkProjectionFit('All nine projections also fit an ultrawide viewport');
  await page.setViewportSize({width:1440,height:1000});
  const geometry=await page.evaluate(()=>{
    const scene=window.__qaRoom.scene,conditions=scene.getObjectByName('Hologram · live city conditions');
    conditions.updateWorldMatrix(true,false);
    const panel=conditions.userData.wallProjection;
    return {y:conditions.position.y,height:conditions.geometry.parameters.height,wallZ:panel.wallZ,clearance:panel.clearance,panelZ:conditions.matrixWorld.elements[14],screenTop:2.64};
  });
  check(geometry.y-geometry.height/2>geometry.screenTop && geometry.y+geometry.height/2<3.5 && Math.abs(geometry.wallZ-geometry.panelZ-.038)<1e-6,'Conditions strip fits above all screens with the same wall clearance',geometry);
  const clearDecor=await page.evaluate(()=>{
    const room=window.__qaRoom,B=room.colliders[0].constructor,panels=[],webs=[];
    room.scene.traverse(o=>{if(o.userData.wallProjection)panels.push(new B().setFromObject(o));if(o.name==='Halloween · circuit spiderweb'&&Math.abs(o.position.z-6.12)<.01)webs.push(new B().setFromObject(o));});
    return webs.length===1&&webs.every(w=>panels.every(p=>w.max.x<p.min.x||w.min.x>p.max.x||w.max.y<p.min.y||w.min.y>p.max.y));
  });
  check(clearDecor,'Halloween wall decorations stay clear of all nine projection readouts');
  await page.evaluate(()=>window.__qaRenderer.setAnimationLoop(null));
  const clockChecks=await page.evaluate(()=>{
    const room=window.__qaRoom,station=room.scene.getObjectByName('Balcony local status screen'),projection=room.scene.getObjectByName('Hologram · live city conditions');
    const realNow=Date.now;
    try {
      let now=Date.UTC(2026,9,23,12,34,56);Date.now=()=>now;room.update(10);
      const summer=JSON.parse(window.render_game_to_text()),before=[station.material.map.image.toDataURL(),projection.material.map.image.toDataURL()];
      const versions=[station.material.map.version,projection.material.map.version];room.update(10.1);
      const throttled=station.material.map.version===versions[0]&&projection.material.map.version===versions[1];
      now+=2000;room.update(10.2);const tick=JSON.parse(window.render_game_to_text());
      const pixelsChanged=before[0]!==station.material.map.image.toDataURL()&&before[1]!==projection.material.map.image.toDataURL();
      window.advanceTime(10000);const simulated=JSON.parse(window.render_game_to_text());
      now=Date.UTC(2026,0,15,12,34,56);room.update(10.3);const winter=JSON.parse(window.render_game_to_text());
      return {summer:summer.weatherStation,indoor:summer.workstation.conditions,tick:tick.weatherStation,simulated:simulated.weatherStation,winter:winter.weatherStation,throttled,pixelsChanged};
    } finally {Date.now=realNow;room.update(11);}
  });
  check(clockChecks.summer.actualTime==='14:34:56'&&clockChecks.indoor.actualTime==='14:34:56'&&clockChecks.summer.timeZoneLabel==='CEST'&&clockChecks.winter.actualTime==='13:34:56'&&clockChecks.winter.timeZoneLabel==='CET','Clock uses actual Berlin time and handles daylight saving correctly',clockChecks);
  check(clockChecks.tick.actualTime==='14:34:58'&&clockChecks.pixelsChanged,'Actual clock pixels on both displays change when seconds advance');
  check(clockChecks.simulated.actualTime==='14:34:58'&&clockChecks.simulated.timeOfDay==='evening','Simulated time and selected lighting do not change the actual clock');
  check(clockChecks.throttled,'Clock updates reuse textures and avoid redrawing within the same second');
  const pixels=await page.evaluate(()=>{
    const room=window.__qaRoom,screenObjects=[];room.scene.traverse(o=>{if(/^Hologram · wall computer panel [0-7]$/.test(o.name))screenObjects.push(o);});
    const read=()=>screenObjects.map(o=>o.material.map.image.toDataURL());
    room.update(20);const before=read();room.update(25.5);const after=read();window.__qaRendering.render();
    window.__qaScreens=screenObjects;
    return screenObjects.map((o,i)=>({name:o.name,changed:before[i]!==after[i]}));
  });
  check(pixels.length===8&&pixels.every(p=>p.changed),'Actual pixels animate on all eight computer screens',pixels);
  await capture('06-workstation-animation');
  const textureCount=await page.evaluate(()=>window.__qaRenderer.info.memory.textures);
  await page.evaluate(()=>{for(let i=0;i<8;i++){window.__qaRoom.update(30+i*.2);window.__qaRendering.render();}});
  check(await page.evaluate(()=>window.__qaRenderer.info.memory.textures)===textureCount,'Animation reuses GPU textures');
  await page.emulateMedia({reducedMotion:'reduce'});
  const reduced=await page.evaluate(()=>{
    const read=()=>window.__qaScreens.map(o=>o.material.map.image.toDataURL());
    window.__qaRoom.update(45);const a=read();window.__qaRoom.update(55);const b=read();
    return {stable:a.every((v,i)=>v===b[i]),animation:JSON.parse(window.render_game_to_text()).workstation.animation};
  });
  check(reduced.stable&&reduced.animation.reducedMotion&&reduced.animation.timeSeconds===0,'Reduced motion freezes screen content without removing displays',reduced);
  const reducedClock=await page.evaluate(()=>{
    const realNow=Date.now;try{let now=Date.UTC(2026,9,23,12,34,56);Date.now=()=>now;window.__qaRoom.update(55);now+=1000;window.__qaRoom.update(56);const s=JSON.parse(window.render_game_to_text());return {outdoor:s.weatherStation.actualTime,indoor:s.workstation.conditions.actualTime,motion:s.workstation.animation};}finally{Date.now=realNow;window.__qaRoom.update(56);}
  });
  check(reducedClock.outdoor==='14:34:57'&&reducedClock.indoor==='14:34:57'&&reducedClock.motion.reducedMotion,'Actual clocks continue ticking with reduced motion enabled',reducedClock);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>window.__qaRoom.update(57));
  check((await state()).workstation.animation.timeSeconds===57,'Screen animation resumes when reduced motion is turned off');
  await page.setViewportSize({width:390,height:844});await show();await page.locator('#city-weather-open').click();
  const fit=await page.locator('#city-weather-dialog').evaluate(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:innerWidth,height:innerHeight};});
  check(fit.x>=0&&fit.y>=0&&fit.right<=fit.width&&fit.bottom<=fit.height,'Weather dialog fits a phone viewport',fit);
  await capture('07-phone-dialog');
  await page.getByRole('button',{name:'Close weather station',exact:true}).click();
  await view('weather-station');await hide();await page.evaluate(()=>window.__qaRendering.render());
  await page.touchscreen.tap(195,422);
  check((await state()).weatherStation.panelOpen,'Touching the physical station opens the dialog on a phone');
  await page.keyboard.press('Escape');
  await page.setViewportSize({width:1440,height:1000});
  console.log('Reloading to verify persistence…');await page.reload({waitUntil:'domcontentloaded'});await ready();
  const restored=await state();
  check(restored.weatherStation.season==='winter'&&restored.weatherStation.timeOfDay==='evening'&&restored.weatherStation.weather==='snow'&&restored.workstation.conditions.weather==='snow','Reload restores the station, city and wall projection together');
  check(restored.holidays.active&&restored.weatherStation.holiday==='halloween'&&restored.workstation.conditions.holiday==='halloween','Reload restores the chosen holiday and both holiday readouts');
  await view('study');await hide();await capture('08-final-workstation');
  check(report.errors.length===0,'No JavaScript, console or WebGL errors',report.errors);
  report.final={weatherStation:restored.weatherStation,workstation:restored.workstation};
} finally {
  await writeFile(`${output}/report.json`,JSON.stringify(report,null,2));await browser.close();
}
