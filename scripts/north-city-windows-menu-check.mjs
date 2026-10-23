import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const output='output/north-city-windows-menu';await mkdir(output,{recursive:true});
const report={checks:[],errors:[],captures:[]};
const check=(condition,name,evidence)=>{report.checks.push({passed:!!condition,name,evidence});assert.ok(condition,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist']});
const context=await browser.newContext({viewport:{width:1440,height:1000},hasTouch:true,reducedMotion:'no-preference'});
const page=await context.newPage();page.setDefaultTimeout(60000);
page.on('pageerror',error=>report.errors.push(error.message));page.on('console',message=>{if(message.type()==='error')report.errors.push(message.text());});
try{
  await page.addInitScript(()=>{if(!sessionStorage.getItem('windows-menu-qa')){
    localStorage.setItem('north-city-holiday-v1','none');localStorage.setItem('north-city-environment-v1',JSON.stringify({season:'summer',timeOfDay:'day',weather:'rain'}));
    localStorage.setItem('north-city-ambience',JSON.stringify({muted:true,volume:.55,selections:{}}));
    localStorage.setItem('north-city-window-appearance-v1',JSON.stringify({shadowsPercent:40,illuminatedPercent:65,tvPercent:40}));sessionStorage.setItem('windows-menu-qa','1');
  }});
  await page.route(/\/src\/apartments\/room\.ts(?:\?.*)?$/,async route=>{const response=await route.fetch(),source=await response.text();await route.fulfill({response,body:source.replace('await room.ready;','await room.ready; window.__qaRoom=room;').replace('const rendering = createRoomRendering(renderer, room.scene, camera);','const rendering = createRoomRendering(renderer, room.scene, camera); window.__qaCamera=camera; window.__qaRendering=rendering; window.__qaGoTo=goTo;')});});
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded',timeout:120000});
  const ready=()=>page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:300000});await ready();console.log('Actual room ready');
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const advance=seconds=>page.evaluate(seconds=>window.advanceTime(seconds*1000),seconds);
  const show=async()=>{if(await page.locator('body').evaluate(el=>el.classList.contains('city-controls-collapsed')))await page.locator('#city-controls-toggle').click();};
  const hide=async()=>{if(!await page.locator('body').evaluate(el=>el.classList.contains('city-controls-collapsed')))await page.locator('#city-controls-toggle').click();};
  const close=async()=>{if((await state()).windowControls.panelOpen)await page.getByRole('button',{name:'Close windows controls',exact:true}).click();};
  const open=async()=>{if(!(await state()).windowControls.panelOpen){await show();await page.locator('#city-window-open').click();}};
  const go=async(position,target)=>page.evaluate(async({position,target})=>{const THREE=await import('/node_modules/three/build/three.module.js');window.__qaGoTo(new THREE.Vector3(...position),new THREE.Vector3(...target),'window-qa','Window interaction check');},{position,target});
  const view=async id=>{await close();await show();await page.locator('#room-menu-toggle').click();await page.locator(`[data-viewpoint="${id}"]`).click();await hide();};
  const capture=async name=>{await page.evaluate(()=>window.__qaRendering.render());await page.screenshot({path:`${output}/${name}.png`});report.captures.push(name);};
  const picking=()=>page.evaluate(async()=>{const THREE=await import('/node_modules/three/build/three.module.js'),ray=new THREE.Raycaster();window.__qaRoom.scene.updateMatrixWorld(true);window.__qaCamera.updateMatrixWorld(true);ray.far=25;ray.layers.mask=window.__qaCamera.layers.mask;ray.setFromCamera(new THREE.Vector2(),window.__qaCamera);return ray.intersectObject(window.__qaRoom.scene,true).slice(0,8).map(h=>({name:h.object.name,parent:h.object.parent?.name,distance:h.distance}));});
  const click=async name=>{await page.locator('#apartment-viewport canvas').click();check((await state()).windowControls.panelOpen,name,await picking());};
  check(!(await state()).windowControls.panelOpen&&await page.locator('#city-window-open').isVisible()&&await page.locator('#city-window-select').isHidden(),'Normal menu uses one Windows & balcony button');
  await capture('menu-button');await open();
  check(await page.locator('#city-window-select').inputValue()==='closed'&&await page.locator('#city-balcony-door-select').inputValue()==='open','Opening the menu mirrors the fixtures without changing them');
  check(!await page.locator('#city-window-appearance-details').evaluate(el=>el.open)&&!await page.locator('#city-window-sound-details').evaluate(el=>el.open),'Appearance and ambience start as compact expandable sections');
  await capture('desktop-controls');
  const position=(await state()).position;await page.keyboard.down('w');await page.waitForTimeout(250);await page.keyboard.up('w');
  check(JSON.stringify((await state()).position)===JSON.stringify(position),'Window dialog blocks room movement');
  await page.keyboard.press('Escape');check(!(await state()).windowControls.panelOpen&&await page.locator('#apartment-viewport canvas').evaluate(el=>el===document.activeElement),'Escape closes windows controls and restores room focus');
  await view('panorama');await capture('panorama-target');
  await page.mouse.move(720,500);await page.mouse.down();await page.mouse.move(750,523,{steps:4});await page.mouse.up();check(!(await state()).windowControls.panelOpen,'Dragging on the panorama only changes the view');
  await view('panorama');
  await page.evaluate(async()=>{const THREE=await import('/node_modules/three/build/three.module.js'),shield=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({color:'#112b3a',side:THREE.DoubleSide}));shield.position.copy(window.__qaCamera.position).add(window.__qaCamera.getWorldDirection(new THREE.Vector3()).multiplyScalar(1));shield.lookAt(window.__qaCamera.position);window.__qaRoom.scene.add(shield);window.__qaShield=shield;});
  await page.locator('#apartment-viewport canvas').click();check(!(await state()).windowControls.panelOpen,'Opaque scenery blocks selecting the window');
  await page.evaluate(()=>{window.__qaShield.removeFromParent();window.__qaShield.geometry.dispose();window.__qaShield.material.dispose();});
  await click('Clicking nearly transparent panorama glass opens the menu');await close();await view('window');await click('Clicking the closed operable window opens the same menu');
  await page.locator('#city-window-select').selectOption('open');await advance(2);let s=await state();
  check(s.windowFixture.mode==='open'&&!s.windowFixture.transitioning&&s.windowFixture.turnDegrees>89,'Open mode swings the actual window against the left wall',s.windowFixture);
  await page.locator('#city-window-select').selectOption('tilt');await advance(2);s=await state();
  check(s.windowFixture.mode==='tilt'&&!s.windowFixture.transitioning&&s.windowFixture.tiltDegrees>8,'Tilt mode opens the top of the actual sash',s.windowFixture);
  await close();await view('window');await capture('tilted-window');await click('The tilted window remains clickable');
  await page.locator('#city-window-select').selectOption('closed');await advance(2);s=await state();check(s.windowFixture.mode==='closed'&&s.windowFixture.turnDegrees===0&&s.windowFixture.tiltDegrees===0,'Close mode returns the sash to its frame',s.windowFixture);
  await page.locator('#city-balcony-door-select').selectOption('closed');await advance(2);s=await state();check(s.balconyDoor.openFraction===0&&s.balconyDoor.clearWidth===0,'Door closed mode moves both actual panes across the doorway',s.balconyDoor);
  await close();await hide();await go([2.85,1.65,1.5],[2.49,1.3,-.06]);await capture('closed-door-target');await click('Clicking the closed balcony door glass opens the menu');
  await page.locator('#city-balcony-door-select').selectOption('half');await advance(2);s=await state();check(s.balconyDoor.openFraction===.5&&s.balconyDoor.clearWidth>.7&&s.balconyDoor.clearWidth<.8,'Half-open mode preserves the walkable partial gap',s.balconyDoor);
  await close();await go([2.85,1.65,1.5],[(await state()).balconyDoor.leaves[0].x,1.3,-.06]);await click('The partly open moving door pane remains clickable');
  await page.locator('#city-balcony-door-select').selectOption('open');await advance(2);s=await state();check(s.balconyDoor.openFraction===1&&s.balconyDoor.clearWidth===1.5,'Fully open mode parks the panes clear of the doorway',s.balconyDoor);
  await close();await go([3.6,1.65,2],[4.04,1.3,-.06]);await capture('parked-door-target');await click('The parked open balcony door remains clickable from the room');
  await close();await go([2.85,1.65,-1.8],[2.075,1.31,-.26]);await capture('outside-door-target');await click('The balcony door frame opens the menu from outside');
  await go([2.85,1.65,-.1],[2.85,1.65,-3]);await page.locator('#city-balcony-door-select').selectOption('closed');await advance(3);s=await state();
  check(s.balconyDoor.obstructed&&s.balconyDoor.openFraction>0&&/paused/.test(await page.locator('#city-balcony-door-status').innerText()),'Door movement pauses safely while the doorway is occupied',s.balconyDoor);
  await go([2.85,1.65,1.5],[2.85,1.65,-3]);await advance(3);s=await state();check(!s.balconyDoor.obstructed&&s.balconyDoor.openFraction===0&&/Closed/.test(await page.locator('#city-balcony-door-status').innerText()),'Door movement resumes when the doorway is clear',s.balconyDoor);
  await page.locator('#city-balcony-door-select').selectOption('open');await advance(2);await close();await go([2.85,1.65,1.5],[2.85,1.65,-3]);await page.locator('#apartment-viewport canvas').click();check(!(await state()).windowControls.panelOpen,'An empty fully open doorway has no invisible click blocker');
  await open();await page.locator('#city-window-appearance-details > summary').click();
  for(const [id,key,value] of [['city-window-shadows','shadowsPercent',100],['city-window-illuminated','illuminatedPercent',100],['city-window-tv','tvPercent',0]]){
    await page.locator('#'+id).focus();await page.keyboard.press(value===100?'End':'Home');check((await state()).windowAppearance[key]===value&&await page.locator(`output[for="${id}"]`).innerText()===value+'%',`${key} slider updates the city and its percentage`);
  }
  await page.locator('#city-window-sound-details > summary').click();
  const choices=await page.locator('#city-sound-select option').evaluateAll(options=>options.map(o=>o.value));
  await page.locator('#city-sound-select').selectOption(choices[1]);await page.locator('#city-sound-volume').focus();await page.keyboard.press('Home');for(let i=0;i<37;i++)await page.keyboard.press('ArrowRight');
  s=await state();check(s.cityAudio.muted&&s.cityAudio.volume===.37&&s.cityAudio.selectedId===choices[1],'Moved ambience controls retain sound selection, volume and mute state',s.cityAudio);
  check(await page.locator('#city-sound-upload').count()===1,'Personal sound upload remains available inside ambience settings');await capture('desktop-expanded');
  await close();await open();check(await page.locator('#city-window-shadows').inputValue()==='100'&&await page.locator('#city-sound-volume').inputValue()==='37','Reopening the dialog synchronizes appearance and audio values');
  await close();await page.reload({waitUntil:'domcontentloaded',timeout:120000});await ready();s=await state();
  check(s.windowAppearance.shadowsPercent===100&&s.windowAppearance.illuminatedPercent===100&&s.windowAppearance.tvPercent===0&&s.cityAudio.volume===.37&&s.cityAudio.selectedId===choices[1],'Existing appearance and ambience persistence survives reload');
  await page.setViewportSize({width:390,height:844});await open();await capture('phone-controls');let box=await page.locator('#city-window-dialog').boundingBox();
  check(box.x>=0&&box.y>=0&&box.x+box.width<=390&&box.y+box.height<=844,'Primary window and door controls fit a phone viewport',box);
  await page.locator('#city-window-appearance-details > summary').click();await page.locator('#city-window-sound-details > summary').click();await page.locator('#city-sound-volume').scrollIntoViewIfNeeded();await capture('phone-expanded');box=await page.locator('#city-window-dialog').boundingBox();
  check(box.x>=0&&box.y>=0&&box.x+box.width<=390&&box.y+box.height<=844&&await page.locator('#city-sound-volume').isVisible(),'Expanded phone settings scroll inside the bounded dialog',box);
  await view('window');await page.touchscreen.tap(195,422);check((await state()).windowControls.panelOpen,'Touching window glass opens controls on a phone');
  await page.locator('#city-balcony-door-select').selectOption('closed');await advance(2);await close();await go([2.85,1.65,1.5],[2.49,1.3,-.06]);await page.touchscreen.tap(195,422);check((await state()).windowControls.panelOpen,'Touching balcony door glass opens controls on a phone');
  await page.locator('#city-balcony-door-select').selectOption('open');await advance(2);await close();await page.setViewportSize({width:1440,height:1000});
  for(const [id,key,name] of [['weather-station','weatherStation','Weather station'],['tv-remote','television','Bed TV remote'],['television','television','Bed TV'],['radio','radio','Lounge radio'],['bathtub','bath','Bathtub']]){
    await view(id);await page.locator('#apartment-viewport canvas').click();check((await state())[key].panelOpen,`${name} scene clicking still opens its own menu`);await page.keyboard.press('Escape');
  }
  await view('window');await click('Final window click opens the shared menu');await capture('final-window-menu');
  check(report.errors.length===0,'No browser or WebGL errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`,timeout:10000}).catch(()=>{});}
finally{await writeFile(output+'/results.json',JSON.stringify(report,null,2));await browser.close();}
console.log(JSON.stringify(report,null,2));assert.equal(report.failure,undefined);
