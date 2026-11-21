import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const output='output/north-city-laptop-cord/details';await mkdir(output,{recursive:true});const report={checks:[],errors:[],captures:[]};
const check=(ok,name,evidence)=>{report.checks.push({pass:!!ok,name,evidence});assert.ok(ok,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1600,height:1100}});page.setDefaultTimeout(60000);page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
try{
 await page.route(/\/src\/apartments\/room\.ts(?:\?.*)?$/,async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('await room.ready;','await room.ready;window.__qaRoom=room;').replace('const rendering = createRoomRendering(renderer, room.scene, camera);','const rendering = createRoomRendering(renderer, room.scene, camera);window.__qaRenderer=renderer;window.__qaRendering=rendering;window.__qaCamera=camera;window.__qaGoTo=goTo;')});});
 await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:300000});await page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});await page.evaluate(()=>window.__qaRenderer.setAnimationLoop(null));
 await page.locator('#city-controls-toggle').click();
 const view=async(p,t)=>page.evaluate(async({p,t})=>{const T=await import('/node_modules/three/build/three.module.js'),g=window.__qaRoom.bedDesk.group.getObjectByName('Laptop · Aster ultralight neural computer');g.updateWorldMatrix(true,true);window.__qaGoTo(g.localToWorld(new T.Vector3(...p)),g.localToWorld(new T.Vector3(...t)),'laptop-cord-qa','Laptop cord detail');window.__qaRendering.render();},{p,t});
 const capture=async name=>{await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await page.evaluate(()=>window.__qaRendering.render());await page.screenshot({path:`${output}/${name}.png`});report.captures.push(name);};
 const settle=async state=>page.evaluate(state=>{const d=window.__qaRoom.bedDesk;if(state)d.setLaptopState(state);for(let i=0;i<180;i++)d.update(1/60,undefined,false);},state);
 await view([.52,.35,.68],[.065,.115,-.035]);await capture('01-cord-supported-display');
 await view([.51,.18,.17],[.29,.085,-.12]);await capture('02-cord-fittings-detail');
 await view([.48,.21,-.46],[.28,.12,-.15]);await capture('03-rear-cord-route');
 report.motion=await page.evaluate(async()=>{
  const T=await import('/node_modules/three/build/three.module.js'),d=window.__qaRoom.bedDesk,g=d.group,base=g.getObjectByName('Laptop · Aster ultralight neural computer'),panel=g.getObjectByName('Laptop · thin transparent OLED glass').parent,cord=g.getObjectByName('Laptop · flexible auxiliary cord assembly'),tube=g.getObjectByName('Laptop · malleable ribbed cord sheath'),samples=[];
  const sample=()=>{base.updateWorldMatrix(true,true);const curve=cord.userData.getCurve(),s=d.getSnapshot(),start=base.worldToLocal(g.getObjectByName('Laptop · crimped base cord ferrule').localToWorld(new T.Vector3(0,.008,0))),end=base.worldToLocal(panel.localToWorld(new T.Vector3(0,-.112,0)));let finite=true;for(const key of ['position','normal'])for(const value of tube.geometry.attributes[key].array)if(!Number.isFinite(value))finite=false;
   let bendRadius=Infinity;for(let i=1;i<200;i++){const a=curve.getTangentAt((i-1)/200),b=curve.getTangentAt((i+1)/200),angle=a.angleTo(b);if(angle>.001)bendRadius=Math.min(bendRadius,curve.getLength()*.01/angle);}
   samples.push({lid:s.laptop.lidAngle,auxiliary:s.laptop.auxiliaryAngle,length:curve.getLength(),startError:curve.getPoint(0).distanceTo(start),endError:curve.getPoint(1).distanceTo(end),bendRadius,finite});};
  sample();for(const state of ['closed','open']){d.setLaptopState(state);for(let i=0;i<180;i++){d.update(1/60,undefined,false);sample();}}return samples;
 });
 check(report.motion.every(s=>s.finite),'Deforming cord has finite positions and normals across both animation directions');
 check(report.motion.every(s=>s.startError<1e-6&&s.endError<1e-6),'Cord endpoints stay seated in the base and panel ferrules',Math.max(...report.motion.map(s=>Math.max(s.startError,s.endError))));
 check(report.motion.every(s=>Math.abs(s.length-.280)<.001),'Cord retains its 280 mm material length through stowing',report.motion.reduce((r,s)=>[Math.min(r[0],s.length),Math.max(r[1],s.length)],[Infinity,0]));
 check(report.motion.every(s=>s.bendRadius>.0096),'Bends stay wider than three cord radii during folding',Math.min(...report.motion.map(s=>s.bendRadius)));
 report.hardware=await page.evaluate(()=>{const d=window.__qaRoom.bedDesk,g=d.group,keys=g.getObjectByName('Laptop · precision ISO-DE keycaps'),tube=g.getObjectByName('Laptop · malleable ribbed cord sheath');return{snapshot:d.getSnapshot(),keyCount:keys.userData.keycaps.length,roughness:tube.material.roughness,ribs:g.getObjectByName('Laptop · flexible cord reinforcing ribs').count,boots:g.getObjectByName('Laptop · molded cord strain relief').count,oldBrackets:g.getObjectsByProperty('name','Laptop · auxiliary hinge mounting bracket').length};});
 check(report.hardware.keyCount===80&&report.hardware.ribs===48&&report.hardware.boots===12&&report.hardware.roughness>.6&&report.hardware.oldBrackets===0,'Refined keyboard remains, with a matte ribbed cord and tapered strain relief');
 await settle('closed');check(await page.evaluate(()=>!window.__qaRoom.bedDesk.getSnapshot().transitioning),'Closed capture reaches the fully stowed pose');await view([.52,.35,.68],[.065,.08,-.035]);await capture('04-stowed-cord-loop');
 await page.evaluate(()=>{const d=window.__qaRoom.bedDesk;d.setLaptopState('open');for(let i=0;i<6;i++)d.update(1/60);});await capture('05-lid-opening');await page.evaluate(()=>{for(let i=0;i<27;i++)window.__qaRoom.bedDesk.update(1/60);});await capture('06-sidecar-deploying');await settle();
 await page.evaluate(()=>{window.__qaRoom.bedDesk.setLocation('balcony');window.advanceTime(2200);});await view([.52,.35,.68],[.065,.115,-.035]);await capture('07-balcony-cord-supported-display');
 report.final=await page.evaluate(()=>JSON.parse(window.render_game_to_text()));check(report.final.bedDesk.laptop.state==='open'&&!report.final.bedDesk.transitioning,'Cord-supported display deploys completely at the balcony');check(report.errors.length===0,'No browser or WebGL errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`}).catch(()=>{});}
finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));await browser.close();}
assert.equal(report.failure,undefined,report.failure);console.log(JSON.stringify({checks:report.checks.length,output}));
