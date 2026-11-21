import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const output='output/north-city-bed-desk/refined';await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist']});const page=await browser.newPage({viewport:{width:1440,height:1000}});
try{
 await page.route(/\/src\/apartments\/room\.ts(?:\?.*)?$/,async route=>{const response=await route.fetch(),source=await response.text();await route.fulfill({response,body:source.replace('await room.ready;','await room.ready;window.__qaRoom=room;').replace('const rendering = createRoomRendering(renderer, room.scene, camera);','const rendering = createRoomRendering(renderer, room.scene, camera);window.__qaRenderer=renderer;window.__qaRendering=rendering;window.__qaCamera=camera;window.__qaGoTo=goTo;')});});
 await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:300000});await page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});
 const report=await page.evaluate(async()=>{
  const THREE=await import('/node_modules/three/build/three.module.js');window.__qaRenderer.setAnimationLoop(null);const room=window.__qaRoom,g=room.wallTable.group;
  window.__qaGoTo(g.localToWorld(new THREE.Vector3(-1.85,1.65,2)),g.localToWorld(new THREE.Vector3(-1.99,1.40,.20)),'pillow-preflight','Smooth binary pillow');window.__qaRendering.render();
  const trace=[[370,833],[379,855],[429,883],[568,874]].map(([x,y])=>{const ray=new THREE.Raycaster();ray.layers.mask=window.__qaCamera.layers.mask;ray.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),window.__qaCamera);return{pixel:[x,y],hits:ray.intersectObject(room.scene,true).filter(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true;}).slice(0,3).map(h=>({name:h.object.name,point:h.point.toArray()}))};});
  const module=await import('/src/apartments/osCityBedDesk.ts'),testColliders=[],test=module.createCityBedDesk(room.scene.getObjectByName('O’s City Apartment · bespoke furniture').userData.duvetHeightAt,testColliders),geometries=new Set(),materials=new Set(),textures=new Set(),instances=new Set(),counts={geometry:0,material:0,texture:0,instance:0};
  for(const root of [test.group,test.balconyGroup])root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{materials.add(m);Object.values(m).forEach(v=>{if(v?.isTexture)textures.add(v);});});if(o.isInstancedMesh)instances.add(o);});
  geometries.forEach(v=>v.addEventListener('dispose',()=>counts.geometry++));materials.forEach(v=>v.addEventListener('dispose',()=>counts.material++));textures.forEach(v=>v.addEventListener('dispose',()=>counts.texture++));instances.forEach(v=>v.addEventListener('dispose',()=>counts.instance++));test.dispose();test.dispose();
  return{trace,disposal:{counts,expected:{geometry:geometries.size,material:materials.size,texture:textures.size,instance:instances.size},collidersRemaining:testColliders.length}};
 });
 await writeFile(`${output}/preflight.json`,JSON.stringify(report,null,2));assert.deepEqual(report.disposal.counts,report.disposal.expected);assert.equal(report.disposal.collidersRemaining,0);assert.equal(report.disposal.expected.texture,10);console.log(JSON.stringify(report));
}finally{await browser.close();}
