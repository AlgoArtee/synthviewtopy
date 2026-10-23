import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const output=process.env.CITY_TV_OUTPUT??'output/north-city-bed-tv';await mkdir(output,{recursive:true});
const report={checks:[],errors:[],captures:[]};
const check=(condition,name,evidence)=>{report.checks.push({passed:!!condition,name,evidence});assert.ok(condition,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist']});
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'no-preference',hasTouch:true});const page=await context.newPage();page.setDefaultTimeout(60000);
page.on('pageerror',error=>report.errors.push(error.message));page.on('console',message=>{if(message.type()==='error')report.errors.push(message.text());});
try{
  await page.addInitScript(()=>{if(!sessionStorage.getItem('tv-remote-qa')){localStorage.setItem('north-city-bed-tv-v1',JSON.stringify({channel:'news',paused:false,autoCycle:false}));localStorage.setItem('north-city-holiday-v1','none');localStorage.setItem('north-city-environment-v1',JSON.stringify({season:'summer',timeOfDay:'day',weather:'rain'}));sessionStorage.setItem('tv-remote-qa','1');}});
  await page.route(/\/src\/apartments\/room\.ts(?:\?.*)?$/,async route=>{const response=await route.fetch(),source=await response.text();await route.fulfill({response,body:source.replace('await room.ready;','await room.ready; window.__qaRoom = room;').replace('const rendering = createRoomRendering(renderer, room.scene, camera);','const rendering = createRoomRendering(renderer, room.scene, camera); window.__qaCamera=camera; window.__qaRenderer=renderer; window.__qaRendering=rendering; window.__qaGoTo=goTo;')});});
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded',timeout:120000});
  const ready=()=>page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:300000});await ready();console.log('Actual room ready');
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()).television);
  const advance=seconds=>page.evaluate(seconds=>window.advanceTime(seconds*1000),seconds);
  const show=async()=>{if(await page.locator('body').evaluate(el=>el.classList.contains('city-controls-collapsed')))await page.locator('#city-controls-toggle').click();};
  const openTV=async()=>{if(!(await state()).panelOpen){await show();await page.locator('#city-tv-open').click();}};
  const closeTV=async()=>{if((await state()).panelOpen)await page.getByRole('button',{name:'Close Bed TV',exact:true}).click();};
  const hide=async()=>{if(!await page.locator('body').evaluate(el=>el.classList.contains('city-controls-collapsed')))await page.locator('#city-controls-toggle').click();};
  const view=async id=>{await closeTV();await show();await page.locator('#room-menu-toggle').click();await page.locator(`[data-viewpoint="${id}"]`).click();};
  const capture=async name=>{await page.evaluate(()=>window.__qaRendering.render());await page.screenshot({path:`${output}/${name}.png`});report.captures.push(name);};
  check(!(await state()).panelOpen&&await page.locator('#city-tv-open').isVisible()&&await page.locator('#city-tv-channel').isHidden(),'Bed TV uses a menu button and closed channel dialog');
  await capture('menu-button');
  const support=await page.evaluate(()=>{
    const room=window.__qaRoom,remote=room.televisionFixture.remote;let sample;room.scene.traverse(o=>{if(o.userData.duvetHeightAt)sample=o.userData.duvetHeightAt;});room.scene.updateMatrixWorld(true);
    let minGap=Infinity,samples=0;remote.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){const v=o.position.clone().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);minGap=Math.min(minGap,v.y-sample(v.x,v.z));samples++;}});
    return {...remote.userData.remote,actualMinGap:minGap,vertexSamples:samples};
  });
  check(support.actualMinGap>=-.0005&&support.minSupportGap<.002&&support.maxSupportGap<.015,'Remote rests on the actual duvet without penetration or a floating gap',support);
  await view('bed-edge');await hide();await capture('bed-foot-remote');
  await view('sleep');await hide();await capture('bed-context-remote');
  await view('tv-remote');await hide();await capture('remote-closeup');
  await page.mouse.move(720,500);await page.mouse.down();await page.mouse.move(756,522,{steps:4});await page.mouse.up();
  check(!(await state()).panelOpen,'Dragging near the remote only changes the view');
  await view('tv-remote');await hide();
  await page.evaluate(async()=>{const THREE=await import('/node_modules/three/build/three.module.js');const remote=window.__qaRoom.televisionFixture.remote,shield=new THREE.Mesh(new THREE.PlaneGeometry(.4,.4),new THREE.MeshBasicMaterial({color:'#112b3a',side:THREE.DoubleSide}));shield.position.copy(remote.position).lerp(window.__qaCamera.position,.5);shield.lookAt(window.__qaCamera.position);window.__qaRoom.scene.add(shield);window.__qaShield=shield;});
  await page.locator('#apartment-viewport canvas').click();check(!(await state()).panelOpen,'Opaque scenery blocks selecting the remote');
  await page.evaluate(()=>{window.__qaShield.removeFromParent();window.__qaShield.geometry.dispose();window.__qaShield.material.dispose();});
  await page.locator('#apartment-viewport canvas').click();
  check((await state()).panelOpen&&(await state()).channel==='news','Clicking the physical remote opens channels without changing the broadcast');
  const position=await page.evaluate(()=>JSON.parse(window.render_game_to_text()).position);await page.keyboard.down('w');await page.waitForTimeout(250);await page.keyboard.up('w');
  check(JSON.stringify(await page.evaluate(()=>JSON.parse(window.render_game_to_text()).position))===JSON.stringify(position),'Channel dialog blocks room movement');
  await capture('channel-dialog');
  const remoteBefore=await page.evaluate(()=>window.__qaRoom.televisionFixture.remote.getObjectByName('TV remote · live channel display').material.map.image.toDataURL());
  await page.locator('#city-tv-channel').selectOption('orbit');
  const remoteAfter=await page.evaluate(()=>window.__qaRoom.televisionFixture.remote.getObjectByName('TV remote · live channel display').material.map.image.toDataURL());
  check((await state()).remote.channel==='orbit'&&remoteBefore!==remoteAfter,'Selecting a channel updates the remote OLED pixels');
  await page.keyboard.press('Escape');check(!(await state()).panelOpen&&await page.locator('#apartment-viewport canvas').evaluate(el=>el===document.activeElement),'Escape closes TV channels and restores room focus');
  await capture('remote-orbit-display');
  await view('television');await hide();await capture('tv-from-bed');await page.locator('#apartment-viewport canvas').click();
  const tvPicking=await page.evaluate(async()=>{const THREE=await import('/node_modules/three/build/three.module.js'),ray=new THREE.Raycaster();window.__qaRoom.scene.updateMatrixWorld(true);window.__qaCamera.updateMatrixWorld(true);ray.far=8;ray.layers.mask=window.__qaCamera.layers.mask;ray.setFromCamera(new THREE.Vector2(),window.__qaCamera);return ray.intersectObject(window.__qaRoom.scene,true).slice(0,10).map(h=>({name:h.object.name,parent:h.object.parent?.name,distance:h.distance,visible:h.object.visible,material:Array.isArray(h.object.material)?h.object.material.map(m=>({type:m.type,visible:m.visible,transparent:m.transparent,opacity:m.opacity})):h.object.material?{type:h.object.material.type,visible:h.object.material.visible,transparent:h.object.material.transparent,opacity:h.object.material.opacity}:null}));});
  check((await state()).panelOpen&&await page.locator('#city-tv-channel').inputValue()==='orbit','Clicking the holographic TV opens the same channel menu',tvPicking);
  await closeTV();await page.evaluate(async()=>{const THREE=await import('/node_modules/three/build/three.module.js');window.__qaGoTo(new THREE.Vector3(-1.65,2.37,-8.55),new THREE.Vector3(-9.6,2.12,-5.185),'tv-across-bed-qa','TV from opposite pillows');});
  await capture('tv-across-bed');await page.locator('#apartment-viewport canvas').click();
  check((await state()).panelOpen,'TV can be selected from the opposite side of the entire square bed');
  await closeTV();await openTV();check((await state()).channel==='orbit','Normal Bed TV button retains the selected channel');
  await page.locator('#city-tv-channel').selectOption('news');
  const select=async id=>{await openTV();await page.locator('#city-tv-channel').selectOption(id);};
  const pause=async value=>{if((await state()).paused!==value)await page.locator('#city-tv-pause').click();};
  const shot=async name=>{await closeTV();await hide();await capture(name);await openTV();};
  check((await state()).channel==='news','News is the initial channel');
  await pause(true);const frozen=(await state()).elapsed;await advance(5);check((await state()).elapsed===frozen,'Pause freezes the entire broadcast');
  const headlines=new Set();
  for(let i=0;i<4;i++){headlines.add((await state()).headline);await page.locator('#city-tv-next-story').click();}
  check(headlines.size===4,'Next story cycles all four distinct bulletins while paused',[...headlines]);
  await shot('news');await pause(false);const headline=(await state()).headline;await advance(15);
  check((await state()).headline!==headline,'News stories advance during playback');
  const textureBefore=await page.evaluate(()=>window.__qaRoom.scene.getObjectByName('TV · translucent animated art channel').material.uniforms.graphics.value.version);
  await advance(2);const textureAfter=await page.evaluate(()=>window.__qaRoom.scene.getObjectByName('TV · translucent animated art channel').material.uniforms.graphics.value.version);
  check(textureAfter>textureBefore,'News graphics upload new animated frames',{textureBefore,textureAfter});
  for(const channel of ['aurora','orbit','jellyfish','city']){
    await select(channel);const before=(await state()).elapsed;await advance(4);
    check((await state()).channel===channel&&(await state()).elapsed>before+3,`${channel} channel plays`);
    check(!await page.locator('#city-tv-next-story').isVisible(),`${channel} hides the news-only action`);
    await pause(true);await shot(channel);await pause(false);
  }
  await select('city');await page.locator('#city-tv-auto').check();await advance(30);await advance(30);
  check((await state()).channel==='news','Automatic channel cycling wraps back to news');
  check(await page.locator('#city-tv-channel').inputValue()==='news','Channel menu follows automatic changes');
  check((await state()).remote.channel==='news','Remote display follows automatic channel changes');
  await page.locator('#city-tv-auto').uncheck();await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(100);
  const reduced=(await state()).elapsed;await advance(25);
  check((await state()).elapsed===reduced&&!(await state()).playing,'Reduced motion freezes graphics, ticker and story rotation');
  check(!await page.locator('#city-tv-pause').isEnabled()&&!await page.locator('#city-tv-auto').isEnabled(),'Reduced-motion control state is clear');
  check((await state()).remote.reducedMotion,'Remote display follows reduced-motion playback state');
  const oldStory=(await state()).headline;await page.locator('#city-tv-next-story').click();check((await state()).headline!==oldStory,'Manual story navigation works with reduced motion');
  await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForTimeout(100);await select('orbit');await pause(true);
  await page.reload({waitUntil:'domcontentloaded',timeout:120000});await ready();
  check((await state()).channel==='orbit'&&(await state()).paused&&!(await state()).autoCycle&&(await state()).saved,'Channel and playback settings survive reload',await state());
  check((await state()).remote.channel==='orbit'&&(await state()).remote.paused,'Remote OLED restores saved channel and playback state');
  await page.setViewportSize({width:390,height:844});await openTV();await capture('mobile-controls');
  const panel=await page.locator('#city-tv-dialog').boundingBox();check(panel.x>=0&&panel.y>=0&&panel.x+panel.width<=390&&panel.y+panel.height<=844,'TV channel dialog fits a phone viewport',panel);
  await view('tv-remote');await hide();await page.touchscreen.tap(195,422);check((await state()).panelOpen,'Touching the remote opens channels on a phone');
  await view('television');await hide();await page.touchscreen.tap(195,422);check((await state()).panelOpen,'Touching the TV opens the same channels on a phone');
  await closeTV();await page.setViewportSize({width:1440,height:1000});
  for(const [id,key,name] of [['weather-station','weatherStation','Weather station'],['radio','radio','Lounge radio'],['bathtub','bath','Bathtub']]){
    await view(id);await hide();await page.locator('#apartment-viewport canvas').click();
    check(await page.evaluate(key=>JSON.parse(window.render_game_to_text())[key].panelOpen,key),`${name} scene clicking still works with transparent-layer picking`);await page.keyboard.press('Escape');
  }
  await view('tv-remote');await hide();await capture('final-remote');
  check(report.errors.length===0,'No browser or WebGL errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`,timeout:10000}).catch(()=>{});}
finally{await writeFile(output+'/results.json',JSON.stringify(report,null,2));await browser.close();}
console.log(JSON.stringify(report,null,2));assert.equal(report.failure,undefined);
