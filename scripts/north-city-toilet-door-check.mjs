import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const output=process.env.CITY_OUTPUT??'output/north-city-toilet-door';await mkdir(output,{recursive:true});
const report={checks:[],errors:[],captures:[]};
const check=(condition,name,evidence)=>{report.checks.push({passed:!!condition,name,evidence});assert.ok(condition,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist']});
const context=await browser.newContext({viewport:{width:1440,height:1000},hasTouch:true,reducedMotion:'no-preference'});
const page=await context.newPage();page.setDefaultTimeout(60000);
page.on('pageerror',error=>report.errors.push(error.message));page.on('console',message=>{if(message.type()==='error')report.errors.push(message.text());});
try{
  await page.addInitScript(()=>{localStorage.setItem('north-city-holiday-v1','none');localStorage.setItem('north-city-environment-v1',JSON.stringify({season:'summer',timeOfDay:'day',weather:'rain'}));localStorage.setItem('north-city-ambience',JSON.stringify({muted:true,volume:.55,selections:{}}));});
  await page.route(/\/src\/apartments\/room\.ts(?:\?.*)?$/,async route=>{const response=await route.fetch(),source=await response.text();await route.fulfill({response,body:source.replace('await room.ready;','await room.ready; window.__qaRoom=room;').replace('const rendering = createRoomRendering(renderer, room.scene, camera);','const rendering = createRoomRendering(renderer, room.scene, camera); window.__qaCamera=camera; window.__qaRenderer=renderer; window.__qaRendering=rendering; window.__qaGoTo=goTo;')});});
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:300000});console.log('Actual room ready');
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const door=async()=>(await state()).toiletDoor;
  const advance=seconds=>page.evaluate(seconds=>window.advanceTime(seconds*1000),seconds);
  const show=async()=>{if((await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();};
  const hide=async()=>{if(!(await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();};
  const view=async id=>{await show();await page.locator('#room-menu-toggle').click();await page.locator(`[data-viewpoint="${id}"]`).click();await hide();};
  const go=async(position,target)=>page.evaluate(async({position,target})=>{const THREE=await import('/node_modules/three/build/three.module.js');window.__qaGoTo(new THREE.Vector3(...position),new THREE.Vector3(...target),'toilet-door-qa','Toilet privacy door');},{position,target});
  const capture=async name=>{await page.evaluate(()=>window.__qaRendering.render());await page.screenshot({path:`${output}/${name}.png`});report.captures.push(name);};
  const canvas=page.locator('#apartment-viewport canvas');
  const setMode=async mode=>{if((await door()).mode!==mode)await page.evaluate(()=>window.__qaRoom.bathroomDoor.toggle());await advance(1.7);};
  const walk=async seconds=>{await page.keyboard.down('w');await advance(seconds);await page.keyboard.up('w');return(await state()).position;};
  const plate=async(inside=false,touch=false)=>{
    await go(inside?[.50,1.65,-.65]:[.66,1.65,.80],[1.25,1.14,inside?-.2305:-.0695]);
    if(touch)await page.touchscreen.tap((await page.viewportSize()).width/2,(await page.viewportSize()).height/2);else await canvas.click();
  };
  const geometry=()=>page.evaluate(async()=>{
    const THREE=await import('/node_modules/three/build/three.module.js'),room=window.__qaRoom;room.scene.updateMatrixWorld(true);
    const leaf=room.scene.getObjectByName('Toilet door · sliding privacy leaf'),bounds=new THREE.Box3().setFromObject(leaf),skins=room.scene.getObjectsByProperty('name','Bathroom pocket wall skin').map(object=>new THREE.Box3().setFromObject(object));
    const collision=room.colliders.find(b=>Math.abs(b.min.z+.178)<1e-6&&Math.abs(b.max.z+.122)<1e-6);
    return{bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()},collision:{min:collision.min.toArray(),max:collision.max.toArray()},enclosed:collision.clone().expandByScalar(1e-6).containsBox(bounds),skinIntersections:skins.filter(skin=>skin.intersectsBox(bounds)).length,pocketFaceClearance:Math.min(bounds.min.z-(-.185),-.115-bounds.max.z),oldStaticLeaf:!!room.scene.getObjectByName('Bathroom sliding leaf parked in pocket')};
  });
  check((await door()).mode==='closed'&&(await door()).openFraction===0,'Privacy door starts closed in the existing bathroom entrance');
  let g=await geometry();check(!g.oldStaticLeaf&&g.enclosed&&g.skinIntersections===0&&g.pocketFaceClearance>.01,'Actual closed leaf fits its collider and clears both wall-pocket skins',g);
  await view('toilet-door');await capture('closed-outside');
  await page.mouse.move(720,500);await page.mouse.down();await page.mouse.move(751,522,{steps:4});await page.mouse.up();check((await door()).mode==='closed','Dragging across the door only changes the view');await view('toilet-door');
  await page.evaluate(async()=>{const THREE=await import('/node_modules/three/build/three.module.js'),camera=window.__qaCamera,shield=new THREE.Mesh(new THREE.PlaneGeometry(.6,.6),new THREE.MeshBasicMaterial({color:'#112b3a',side:THREE.DoubleSide}));shield.position.copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(1));shield.lookAt(camera.position);window.__qaRoom.scene.add(shield);window.__qaShield=shield;});
  await canvas.click();check((await door()).mode==='closed','Opaque scenery blocks clicking the toilet door');await page.evaluate(()=>{window.__qaShield.removeFromParent();window.__qaShield.geometry.dispose();window.__qaShield.material.dispose();});
  await canvas.click();check((await door()).mode==='open','Clicking the actual privacy panel opens the door directly');await advance(1.7);check((await door()).openFraction===1&&(await door()).clearWidth>.95,'Door retracts into its pocket and clears a full walking passage',await door());await capture('open-outside');
  g=await geometry();check(g.enclosed&&g.skinIntersections===0&&g.pocketFaceClearance>.01,'Open leaf and its pulls fit inside the actual wall pocket',g);
  await plate();check((await door()).mode==='closed','Outside touch plate closes the parked door');await advance(1.7);
  await go([.66,1.65,.8],[.66,1.65,-2]);let position=await walk(.75);check(position[2]>.10&&position[2]<.25,'Closed door physically blocks walking into the bathroom',position);
  await view('toilet-door');await canvas.click();await advance(1.7);await go([.66,1.65,.8],[.66,1.65,-2]);position=await walk(.6);check(position[2]<-.45,'Open door permits walking through the real bathroom entrance',position);
  await plate(true);check((await door()).mode==='closed','Inside touch plate closes the door from the bathroom');await advance(1.7);await go([.50,1.65,-.65],[.66,1.2,-.15]);await capture('closed-inside');
  await go([.50,1.65,-.65],[.50,1.65,1.5]);position=await walk(.5);check(position[2]<-.4,'Closed door also blocks walking out of the bathroom',position);
  await go([.50,1.65,-.65],[.66,1.2,-.15]);await canvas.click();check((await door()).mode==='open','Clicking the inside panel opens the door');await advance(1.7);await capture('open-inside');await go([.50,1.65,-.65],[.50,1.65,1.5]);position=await walk(.6);check(position[2]>.4,'Open door permits walking back into the living room',position);
  await go([.66,1.65,-.15],[.66,1.65,1]);await page.evaluate(()=>window.__qaRoom.bathroomDoor.toggle());await advance(2);let s=await door();check(s.mode==='closed'&&s.obstructed&&s.openFraction>0&&s.transitioning,'Closing pauses safely when the doorway is occupied',s);
  g=await geometry();const dx=Math.max(g.collision.min[0]-.66,0,.66-g.collision.max[0]),dz=Math.max(g.collision.min[2]+.15,0,-.15-g.collision.max[2]);check(Math.hypot(dx,dz)>=.24,'Paused leaf collider does not overlap the player body',g);
  await go([.66,1.65,.8],[.66,1.2,-.15]);await advance(1.7);s=await door();check(!s.obstructed&&s.openFraction===0&&!s.transitioning,'Door finishes closing once the doorway is clear',s);
  await page.evaluate(()=>window.__qaRoom.bathroomDoor.toggle());await advance(.12);const reversal=await page.evaluate(()=>{const door=window.__qaRoom.bathroomDoor,before=door.getSnapshot();door.toggle();return{before,after:door.getSnapshot()};});check(reversal.before.openFraction>0&&reversal.before.openFraction<1&&reversal.before.openFraction===reversal.after.openFraction&&reversal.after.mode==='closed','A second click reverses motion without snapping the leaf',reversal);await advance(1.7);
  await page.emulateMedia({reducedMotion:'reduce'});await view('toilet-door');await canvas.click();await advance(.05);check((await door()).openFraction===1&&!(await door()).transitioning,'Live reduced motion opens the door without a slide animation');
  await go([.66,1.65,-.15],[.66,1.65,1]);await page.evaluate(()=>window.__qaRoom.bathroomDoor.toggle());await advance(.05);check((await door()).obstructed&&(await door()).openFraction===1,'Reduced motion still prevents closing through the player');await go([.66,1.65,.8],[.66,1.2,-.15]);await advance(.05);check((await door()).openFraction===0,'Reduced-motion closure completes after the doorway clears');await page.emulateMedia({reducedMotion:'no-preference'});
  await page.setViewportSize({width:390,height:844});await view('toilet-door');await capture('phone-closed');await page.touchscreen.tap(195,422);check((await door()).mode==='open','Tapping the privacy door opens it on a phone');await advance(1.7);await capture('phone-open');await plate(false,true);check((await door()).mode==='closed','Tapping the outside plate closes the open door on a phone');await advance(1.7);await plate(true,true);check((await door()).mode==='open','Tapping the inside plate opens the door on a phone');await advance(1.7);
  await page.setViewportSize({width:1440,height:1000});await view('bathroom');await capture('bathroom-with-door-open');await view('bathroom-toilet');await capture('toilet-access');
  const toilet=(await state()).toilet;check(toilet.hollowBowl&&toilet.openSeat&&toilet.raisedLid,'The existing smart WC remains intact and accessible');
  for(const [id,key,name] of [['bathtub','bath','Soaking tub'],['window','windowControls','Window'],['weather-station','weatherStation','Weather station'],['tv-remote','television','Bed TV remote'],['radio','radio','Lounge radio']]){await view(id);await canvas.click();check((await state())[key].panelOpen,`${name} still opens its own menu`);await page.keyboard.press('Escape');}
  await setMode('closed');await view('toilet-door');await capture('final-door');check(report.errors.length===0,'No browser or WebGL errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`,timeout:10000}).catch(()=>{});}
finally{await writeFile(output+'/results.json',JSON.stringify(report,null,2));await browser.close();}
console.log(JSON.stringify({checks:report.checks.length,passed:report.checks.filter(c=>c.passed).length,errors:report.errors,failure:report.failure,captures:report.captures},null,2));assert.equal(report.failure,undefined);
