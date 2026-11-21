import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const output=process.env.CITY_OUTPUT??'output/north-city-lounge-chair';
await mkdir(output,{recursive:true});
const report={checks:[],errors:[],captures:[]};
const check=(pass,name,evidence)=>{report.checks.push({pass:!!pass,name,evidence});assert.ok(pass,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000},hasTouch:true,reducedMotion:'no-preference'});
page.setDefaultTimeout(60000);page.on('pageerror',error=>report.errors.push(error.message));page.on('console',message=>{if(message.type()==='error')report.errors.push(message.text());});
try{
  await page.route(/\/src\/apartments\/room\.ts(?:\?.*)?$/,async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('await room.ready;','await room.ready;window.__qaRoom=room;').replace('const rendering = createRoomRendering(renderer, room.scene, camera);','const rendering = createRoomRendering(renderer, room.scene, camera);window.__qaRenderer=renderer;window.__qaRendering=rendering;window.__qaCamera=camera;window.__qaGoTo=goTo;')});});
  const ready=async()=>{await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:300000});await page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});await page.evaluate(()=>window.__qaRenderer.setAnimationLoop(null));};
  const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
  const advance=seconds=>page.evaluate(s=>window.advanceTime(s*1000),seconds);
  const go=async(p,t)=>page.evaluate(async({p,t})=>{const T=await import('/node_modules/three/build/three.module.js');window.__qaGoTo(new T.Vector3(...p),new T.Vector3(...t),'lounge-chair-qa','Glass lounge chair');window.__qaRendering.render();},{p,t});
  const hide=async()=>{if(!(await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();};
  const show=async()=>{if((await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();};
  const capture=async name=>{await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await page.evaluate(()=>window.__qaRendering.render());await page.screenshot({path:`${output}/${name}.png`});report.captures.push(name);};
  const close=async()=>{if((await state()).loungeChair.panelOpen)await page.keyboard.press('Escape');};
  const menu=async()=>{await show();await page.locator('#city-lounge-chair-open').click();};
  const localView=async(p=[1.45,1.35,2],t=[0,.94,0])=>page.evaluate(async({p,t})=>{const T=await import('/node_modules/three/build/three.module.js'),g=window.__qaRoom.loungeChair.group;g.updateMatrixWorld(true);window.__qaGoTo(g.localToWorld(new T.Vector3(...p)),g.localToWorld(new T.Vector3(...t)),'lounge-chair-qa','Glass lounge chair');window.__qaRendering.render();},{p,t});
  const pickPoint=async(local)=>page.evaluate(async local=>{const T=await import('/node_modules/three/build/three.module.js'),g=window.__qaRoom.loungeChair.group,p=g.localToWorld(new T.Vector3(...local)).project(window.__qaCamera);return{x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2};},local);
  const physicalClick=async(local,touch=false)=>{const p=await pickPoint(local);if(touch)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y);};
  const heading=async degrees=>page.locator('#city-lounge-chair-rotation').evaluate((el,value)=>{el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}));},degrees);
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});await ready();await hide();await localView();
  check((await state()).loungeChair.location==='rug','Fresh chair starts beside the rug');
  const glass=await page.evaluate(()=>{const g=window.__qaRoom.loungeChair.group,s=g.getObjectByName('Chair · transparent formed acrylic shell'),m=s.material;return{vertices:s.geometry.attributes.position.count,transmission:m.transmission,opacity:m.opacity,thickness:m.thickness,ior:m.ior,clearcoat:m.clearcoat,comfort:g.children.filter(o=>/lumbar|throw|back cushion|underside/.test(o.name)).map(o=>o.name)};});
  check(glass.vertices===3535&&glass.transmission===.88&&glass.opacity===.44&&glass.thickness===.028&&glass.ior===1.49,'Original transparent shell geometry and glass material are preserved',glass);
  check(glass.comfort.length>=5,'Plump cushions, lumbar support and woven throw are present',glass.comfort);
  await capture('cozy-chair-front');await localView([1.9,1.1,-1.3],[0,.88,0]);await capture('glass-shell-profile');
  await go([-1.35,1.45,4.1],[-3.4,.97,2.30]);await capture('chair-and-radio');
  const motion=await page.evaluate(()=>{const room=window.__qaRoom,samples=[];for(let i=0;i<=80;i++){const t=i*.2;room.loungeChair.update(t,false);room.radio.update(t);samples.push({chair:room.loungeChair.group.position.y,radio:room.radio.group.position.y});}return samples;});
  const span=key=>Math.max(...motion.map(s=>s[key]))-Math.min(...motion.map(s=>s[key]));
  check(span('chair')>.043&&span('chair')<.045&&span('radio')>.031&&span('radio')<.033,'Chair and complete radio table gently bob within their small amplitudes',{chairSpan:span('chair'),radioSpan:span('radio')});
  await page.emulateMedia({reducedMotion:'reduce'});await advance(.1);let s=await state();check(s.loungeChair.position[1]===.08&&s.radio.position[1]===0,'Reduced motion stops both hovering assemblies at their base heights');
  await page.emulateMedia({reducedMotion:'no-preference'});await advance(.2);await localView();
  await physicalClick([0,.98,-.22]);check((await state()).loungeChair.panelOpen,'Clicking a cushion opens the lounge chair menu');await capture('chair-menu');
  const before=(await state()).position;await page.keyboard.down('w');await advance(.35);await page.keyboard.up('w');check(JSON.stringify((await state()).position)===JSON.stringify(before),'Chair menu pauses walking');await close();check(!(await state()).loungeChair.panelOpen,'Escape closes the menu');
  await localView([1.9,1,-1.3],[0,.90,0]);await physicalClick([.32,.86,-.54]);check((await state()).loungeChair.panelOpen,'The transparent shell itself is selectable');await close();
  await page.evaluate(async()=>{const T=await import('/node_modules/three/build/three.module.js'),camera=window.__qaCamera,shield=new T.Mesh(new T.PlaneGeometry(5,5),new T.MeshBasicMaterial({color:'#112635',side:T.DoubleSide}));shield.position.copy(camera.position).add(camera.getWorldDirection(new T.Vector3()).multiplyScalar(.5));shield.lookAt(camera.position);window.__qaRoom.scene.add(shield);window.__qaShield=shield;});
  await physicalClick([.32,.86,-.54]);check(!(await state()).loungeChair.panelOpen,'Opaque scenery prevents selecting the chair through a wall');await page.evaluate(()=>{window.__qaShield.removeFromParent();window.__qaShield.geometry.dispose();window.__qaShield.material.dispose();});
  await go([.5,1.65,2],[1,1,2]);await menu();
  for(const id of ['reading','kitchen','bedside','rug']){
    await page.locator('#city-lounge-chair-'+id).check();s=await state();check(s.loungeChair.location===id&&!s.loungeChair.blocked,'Menu relocates to '+id,s.loungeChair.position);
    const clear=await page.evaluate(()=>{const room=window.__qaRoom,g=room.loungeChair.group,owned=room.colliders.find(b=>Math.abs(b.min.x-(g.position.x-.69))<1e-6&&Math.abs(b.min.z-(g.position.z-.69))<1e-6);return{owned:!!owned,overlaps:room.colliders.filter(b=>b!==owned&&owned.intersectsBox(b)).length};});check(clear.owned&&clear.overlaps===0,'Live navigation collider follows the chair at '+id,clear);
    await close();await hide();await localView();await capture('location-'+id);await go([.5,1.65,2],[1,1,2]);await menu();
  }
  await close();await go([2.55,1.65,3.05],[3,1,3.05]);await menu();await page.locator('#city-lounge-chair-kitchen').click();s=await state();check(s.loungeChair.location==='rug'&&s.loungeChair.blocked&&await page.locator('#city-lounge-chair-rug').isChecked(),'Occupied destination is refused and the radio selection reverts');check((await page.locator('#city-lounge-chair-status').textContent()).includes('occupied'),'Occupied destination explains how to proceed');
  await close();await go([.5,1.65,2],[1,1,2]);await menu();await page.locator('#city-lounge-chair-kitchen').check();check((await state()).loungeChair.location==='kitchen','Moving clear makes the previously occupied destination available');await close();
  await go([1.1,1.65,3.05],[2.55,1.1,3.05]);await page.keyboard.down('w');await advance(1);await page.keyboard.up('w');check((await state()).position[0]<1.63,'Walking stops at the relocated chair');
  await go([-2.15,1.65,1.69],[-3.4,1.1,1.69]);await page.keyboard.down('w');await advance(.6);await page.keyboard.up('w');check((await state()).position[0]<-3.25,'The former chair location becomes walkable');
  await go([.5,1.65,2],[1,1,2]);await menu();
  const rotation=page.locator('#city-lounge-chair-rotation');await rotation.focus();await page.keyboard.press('Home');check((await state()).loungeChair.heading===0,'Keyboard Home faces the chair north');await page.keyboard.press('End');await page.keyboard.press('ArrowLeft');check((await state()).loungeChair.heading===358,'Keyboard End and arrows provide precise rotation');
  const headings={rug:35,reading:145,kitchen:270,bedside:0};
  for(const [id,degrees] of Object.entries(headings)){
    await page.locator('#city-lounge-chair-'+id).check();await heading(degrees);await advance(.15);s=await state();
    const transform=await page.evaluate(()=>{const g=window.__qaRoom.loungeChair.group;return{rotation:g.rotation.y,position:g.position.toArray()};});
    check(s.loungeChair.heading===degrees&&Math.abs(transform.rotation-(180-degrees)*Math.PI/180)<1e-9,'Rotation updates the actual chair at '+id,{degrees,transform});
  }
  await page.locator('#city-lounge-chair-kitchen').check();check((await state()).loungeChair.heading===270&&(await rotation.inputValue())==='270','Switching locations restores that spot’s own direction');check((await page.locator('#city-lounge-chair-heading').textContent()).includes('270° · W'),'Rotation readout describes the selected compass direction');await capture('rotation-menu');await close();await hide();await localView([1.8,1.4,2.1]);await capture('rotated-kitchen-chair');
  await page.reload({waitUntil:'domcontentloaded'});await ready();s=await state();check(s.loungeChair.location==='kitchen'&&s.loungeChair.saved,'Selected location persists across reload');
  check(Object.entries(headings).every(([id,value])=>s.loungeChair.headings[id]===value)&&s.loungeChair.heading===270,'Every location’s direction survives reload independently');
  await hide();await localView();await physicalClick([0,.98,-.22],true);check((await state()).loungeChair.panelOpen,'Touch selection still works after relocation');
  await page.setViewportSize({width:390,height:844});await capture('phone-menu');check(await page.locator('#city-lounge-chair-dialog').evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&el.scrollWidth<=el.clientWidth;}),'Menu fits a phone with accessible location choices');
  await rotation.scrollIntoViewIfNeeded();const sliderBox=await rotation.boundingBox();await page.touchscreen.tap(sliderBox.x+sliderBox.width*.5,sliderBox.y+sliderBox.height*.5);s=await state();check(s.loungeChair.heading>150&&s.loungeChair.heading<210,'Touch adjusts the rotation slider');
  await page.locator('#city-lounge-chair-reading').tap();check((await state()).loungeChair.location==='reading'&&(await state()).loungeChair.heading===145,'Touch chooses another chair location and restores its direction');await page.locator('#city-lounge-chair-reset-direction').tap();s=await state();check(s.loungeChair.heading===90&&s.loungeChair.headings.rug===35&&s.loungeChair.headings.bedside===0,'Reset direction restores only the current spot’s original facing');await page.locator('[aria-label="Close lounge chair menu"]').tap();
  await page.setViewportSize({width:1440,height:1000});await go([.5,1.65,2],[1,1,2]);await menu();for(const id of ['reading','kitchen','bedside','rug']){await page.locator('#city-lounge-chair-'+id).check();await page.locator('#city-lounge-chair-reset-direction').click();}await close();await hide();await localView();await capture('final-cozy-chair');
  await show();await page.locator('#city-radio-open').click();check((await state()).radio.panelOpen,'Radio remains independently usable');await page.keyboard.press('Escape');
  report.final=await state();check(report.errors.length===0,'No browser or WebGL errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`}).catch(()=>{});}
finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));await browser.close();}
assert.equal(report.failure,undefined,report.failure);console.log(JSON.stringify({checks:report.checks.length,output}));
