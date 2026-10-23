import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const output=process.env.CITY_OUTPUT??'output/north-city-window-shadows/final';await mkdir(output,{recursive:true});
const report={checks:[],errors:[]},check=(pass,name,evidence)=>{report.checks.push({pass:!!pass,name,evidence});assert.ok(pass,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});page.setDefaultTimeout(90000);
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
try{
 await page.route('**/shadow-fixture',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0;background:#121a24">Window silhouette shader verification</body>'}));
 await page.goto('http://127.0.0.1:5178/shadow-fixture');
 const fixture=await page.evaluate(async()=>{
  const THREE=await import('/node_modules/three/build/three.module.js'),{sampleCityWindowShadow:sample,createCityWindowTv}=await import('/src/apartments/osCityWindowTv.ts');
  let minInterval=Infinity,maxInterval=0,minDuration=Infinity,maxDuration=0,wrongQuiet=0,wrongReduced=0,maxDuty=0;const styles=new Set(),motions=new Set(),directions=new Set(),gallery=[];
  for(let id=0;id<240;id++){
   let start=sample(id,0).nextAppearanceSeconds,first=start,totalVisible=0;
   for(let visit=0;visit<20;visit++){
    const s=sample(id,start+1),mid=sample(id,start+s.durationSeconds*.5),next=sample(id,start+s.durationSeconds+1).nextAppearanceSeconds;
    minInterval=Math.min(minInterval,next-start);maxInterval=Math.max(maxInterval,next-start);minDuration=Math.min(minDuration,s.durationSeconds);maxDuration=Math.max(maxDuration,s.durationSeconds);totalVisible+=s.durationSeconds;
    if(sample(id,start-1).visible||sample(id,start+s.durationSeconds+1).visible)wrongQuiet++;
    if(sample(id,start+1,true).visible||sample(id,start+1,true).opacity!==0)wrongReduced++;
    styles.add(s.style);motions.add(s.motion);directions.add(s.direction);
    if(!gallery.some(g=>g.style===mid.style))gallery.push({id,time:start+s.durationSeconds*.5,start,duration:s.durationSeconds,...mid});start=next;
   }
   maxDuty=Math.max(maxDuty,totalVisible/(start-first));
  }
  gallery.sort((a,b)=>a.style-b.style);
  const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(1200,500);renderer.setPixelRatio(1);renderer.setClearColor('#13202b');renderer.toneMapping=THREE.NoToneMapping;document.body.append(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-3.6,3.6,1.5,-1.5,.1,10);camera.position.z=3;scene.add(new THREE.AmbientLight('#ffffff',.12));
  const sources=[],controllers=[],meshes=[];
  for(let i=0;i<6;i++){const controller=createCityWindowTv('Silhouette '+i),source=new THREE.MeshStandardMaterial({color:'#ffffff',emissive:'#fff0dc',emissiveIntensity:1,roughness:1}),mat=controller.material(source,'room'),g=controller.tagGeometry(new THREE.PlaneGeometry(.96,1.25),gallery[i].id,'room'),mesh=new THREE.Mesh(g,mat);mesh.position.x=(i-2.5)*1.15;scene.add(mesh);controller.setSettings({illuminatedPercent:100,shadowsPercent:100,tvPercent:0});controllers.push(controller);sources.push(source);meshes.push(mesh);}
  const pixels=()=>{const c=document.createElement('canvas');c.width=1200;c.height=500;c.getContext('2d').drawImage(renderer.domElement,0,0);return c.getContext('2d').getImageData(0,0,1200,500).data;};
  const render=()=>renderer.render(scene,camera),png=()=>renderer.domElement.toDataURL('image/png').split(',')[1];
  controllers.forEach((c,i)=>c.update(gallery[i].start-1,false,'night'));render();const quiet=pixels(),images={'six-figures-quiet':png()};
  controllers.forEach((c,i)=>c.update(gallery[i].time,false,'night'));render();const active=pixels();images['six-varied-figures']=png();
  const changed=Array.from({length:6},()=>0);let totalChanged=0;for(let y=0;y<500;y++)for(let x=0;x<1200;x++){const p=(y*1200+x)*4;if(Math.abs(active[p]-quiet[p])+Math.abs(active[p+1]-quiet[p+1])+Math.abs(active[p+2]-quiet[p+2])>20){changed[Math.max(0,Math.min(5,Math.floor(x/1200*6))) ]++;totalChanged++;}}
  controllers.forEach((c,i)=>c.update(gallery[i].start+gallery[i].duration+1,false,'night'));render();const after=pixels();let quietDifference=0;for(let i=0;i<quiet.length;i++)quietDifference=Math.max(quietDifference,Math.abs(quiet[i]-after[i]));
  controllers.forEach((c,i)=>c.update(gallery[i].time,true,'night'));render();const reduced=pixels();let reducedDifference=0;for(let i=0;i<quiet.length;i++)reducedDifference=Math.max(reducedDifference,Math.abs(quiet[i]-reduced[i]));
  controllers.forEach((c,i)=>{c.setSettings({shadowsPercent:0});c.update(gallery[i].time,false,'night');});render();const off=pixels();let disabledDifference=0;for(let i=0;i<quiet.length;i++)disabledDifference=Math.max(disabledDifference,Math.abs(quiet[i]-off[i]));
  // Verify the same timing code on atlas and picture-mounted full-opening materials.
  const layouts=[];scene.remove(...meshes);
  for(const [layout,fullOpening] of [['atlas',false],['room',true]]){
   const controller=createCityWindowTv('Layout '+layout),id=layout==='atlas'?7*192+12*8+3:17,face=layout==='atlas'?7:id,source=new THREE.MeshStandardMaterial({color:'#ffffff',emissive:'#fff0dc',emissiveIntensity:1}),mat=controller.material(source,layout,false,fullOpening),g=controller.tagGeometry(new THREE.PlaneGeometry(6,2.6),face,layout),mesh=new THREE.Mesh(g,mat);scene.add(mesh);controller.setSettings({illuminatedPercent:100,shadowsPercent:100,tvPercent:0});const a=sample(id,0),start=a.nextAppearanceSeconds,mid=sample(id,start+1);controller.update(start-1,false,'night');render();const p0=pixels();controller.update(start+mid.durationSeconds*.5,false,'night');render();const p1=pixels();let delta=0;for(let i=0;i<p0.length;i+=4)if(Math.abs(p0[i]-p1[i])+Math.abs(p0[i+1]-p1[i+1])+Math.abs(p0[i+2]-p1[i+2])>20)delta++;layouts.push({layout,fullOpening,changedPixels:delta});images[layout+'-appearance']=png();controller.setSettings({shadowsPercent:0,tvPercent:100});controller.update(0,false,'night');render();const tv0=pixels();controller.update(3.3,false,'night');render();const tv1=pixels();let tvDelta=0;for(let i=0;i<tv0.length;i+=4)if(Math.abs(tv0[i]-tv1[i])>10)tvDelta++;layouts.at(-1).tvChangedPixels=tvDelta;scene.remove(mesh);g.dispose();mat.dispose();source.dispose();
  }
  meshes.forEach((m,i)=>{m.geometry.dispose();m.material.dispose();sources[i].dispose();});renderer.dispose();
  return {minInterval,maxInterval,minDuration,maxDuration,wrongQuiet,wrongReduced,maxDuty,styles:[...styles],motions:[...motions],directions:[...directions],gallery,changed,totalChanged,quietDifference,reducedDifference,disabledDifference,layouts,images};
 });
 for(const [name,data] of Object.entries(fixture.images))await writeFile(`${output}/${name}.png`,Buffer.from(data,'base64'));delete fixture.images;report.fixture=fixture;
 check(fixture.minInterval>=300&&fixture.maxInterval<=600,'Each window appearance starts 5–10 minutes after the previous one',{min:fixture.minInterval,max:fixture.maxInterval});
 check(fixture.minDuration>=4&&fixture.maxDuration<=7&&fixture.maxDuty<.025,'People appear for only 4–7 seconds, with over 97.5% quiet time',fixture.maxDuty);
 check(fixture.wrongQuiet===0&&fixture.quietDifference===0,'Actual GPU pixels return completely to the unobstructed room between appearances');
 check(fixture.styles.length===6&&fixture.motions.length===3&&fixture.directions.length===2,'People vary in silhouette and use crossing, pause and glance motions in both directions');
 check(fixture.changed.every(n=>n>100),'All six CPU-timed appearances produce actual silhouette pixels in the GPU shader',fixture.changed);
 check(fixture.wrongReduced===0&&fixture.reducedDifference===0,'Reduced motion suppresses silhouettes instead of leaving a permanently frozen person');
 check(fixture.disabledDifference===0,'The zero-shadow setting removes every silhouette without altering room lighting');
 check(fixture.layouts.every(l=>l.changedPixels>5),'Atlas and picture-mounted window shaders also show brief appearances at the scheduled times',fixture.layouts);
 check(fixture.layouts.every(l=>l.tvChangedPixels>100),'Independent TV-light animation continues with human shadows disabled',fixture.layouts);
 // Capture actual running facades; time overrides are injected only into this QA response.
 await page.route('**/src/apartments/room.ts*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('await room.ready;','await room.ready;window.__qaRoom=room;').replace('loading.hidden = true;','window.__qaCamera=camera;window.__qaView=(p,t)=>goTo(new THREE.Vector3(...p),new THREE.Vector3(...t),"photo","Rare window silhouettes");loading.hidden = true;')});});
 await page.route('**/src/apartments/osCityWindowTv.ts*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('timeUniform.value = reduced ? 0 : elapsed;','timeUniform.value = reduced ? 0 : (window.__qaWindowTime ?? elapsed);')});});
 await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:240000});
 const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text())),settle=()=>page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});await settle();
 const initial=await state();check(initial.northWeather.tvWindows.shadowAppearances.styles===6&&initial.balconyExterior.tvWindows.shadowAppearances.intervalRangeSeconds[0]===300,'Both actual city districts use the rare varied silhouette schedule');
 await page.evaluate(()=>{window.__qaRoom.environment.setWeather('clear');window.__qaRoom.environment.setTimeOfDay('night');window.__qaRoom.windowAppearance.setSettings({illuminatedPercent:100,shadowsPercent:100,tvPercent:0});});await settle();
 await page.evaluate(()=>window.__qaView([0,1.65,-8.4],[-11,-8,-27]));if(!(await state()).controlsCollapsed)await page.locator('#city-controls-toggle').click();await page.waitForTimeout(600);await page.screenshot({path:`${output}/near-windows-night.png`});
 await page.evaluate(()=>window.__qaView([4.775,1.65,-5],[52,-15,-45]));await page.waitForTimeout(500);await page.screenshot({path:`${output}/balcony-windows-night.png`});
 const selected=await page.evaluate(async()=>{
  const THREE=await import('/node_modules/three/build/three.module.js'),{sampleCityWindowShadow:sample}=await import('/src/apartments/osCityWindowTv.ts'),root=window.__qaRoom.scene.getObjectByName('North City · behind the island'),candidates=new Map();root.updateWorldMatrix(true,true);
  root.traverse(mesh=>{if(!mesh.isMesh||mesh.material?.userData.cityWindowTv?.layout!=='room')return;const pos=mesh.geometry.attributes.position,normal=mesh.geometry.attributes.normal,face=mesh.geometry.attributes.cityTvFace;for(let i=0;i<pos.count;i++){const n=new THREE.Vector3().fromBufferAttribute(normal,i).transformDirection(mesh.matrixWorld);if(n.z<.99)continue;const id=Math.round(face.getX(i)),key=mesh.uuid+'/'+id,p=new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);let c=candidates.get(key);if(!c){c={id,min:p.clone(),max:p.clone()};candidates.set(key,c);}c.min.min(p);c.max.max(p);}});
  const c=[...candidates.values()].filter(c=>c.max.x-c.min.x>.3&&c.max.y-c.min.y>.4).sort((a,b)=>{const score=c=>{const p=c.min.clone().add(c.max).multiplyScalar(.5);return Math.abs(p.x+12)+Math.abs(p.y+8)+Math.abs(p.z+20)*.3;};return score(a)-score(b);})[0];
  const center=c.min.clone().add(c.max).multiplyScalar(.5),first=sample(c.id,0).nextAppearanceSeconds,mid=sample(c.id,first+1);return {id:c.id,min:c.min.toArray(),max:c.max.toArray(),center:center.toArray(),start:first,duration:mid.durationSeconds};
 });report.selected=selected;
 await page.evaluate(c=>window.__qaView([c.center[0]+.35,c.center[1]+.12,c.center[2]+3.4],c.center),selected);
 const actual=[];
 for(const [name,t] of [['before',selected.start-1],['during',selected.start+selected.duration*.5],['after',selected.start+selected.duration+1]]){
  await page.evaluate(t=>window.__qaWindowTime=t,t);await page.waitForTimeout(250);await page.screenshot({path:`${output}/actual-window-${name}.png`});
  actual.push(await page.evaluate(async c=>{const THREE=await import('/node_modules/three/build/three.module.js'),camera=window.__qaCamera;camera.updateMatrixWorld();const corners=[];for(const x of [c.min[0],c.max[0]])for(const y of [c.min[1],c.max[1]])corners.push(new THREE.Vector3(x,y,c.center[2]).project(camera));const canvas=document.querySelector('canvas'),scaleX=canvas.width/innerWidth,scaleY=canvas.height/innerHeight,x=Math.ceil(Math.min(...corners.map(p=>(p.x+1)*innerWidth/2))*scaleX)+2,y=Math.ceil(Math.min(...corners.map(p=>(1-p.y)*innerHeight/2))*scaleY)+2,w=Math.floor((Math.max(...corners.map(p=>p.x))-Math.min(...corners.map(p=>p.x)))*innerWidth/2*scaleX)-4,h=Math.floor((Math.max(...corners.map(p=>p.y))-Math.min(...corners.map(p=>p.y)))*innerHeight/2*scaleY)-4,out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;out.getContext('2d').drawImage(canvas,0,0);return Array.from(out.getContext('2d').getImageData(x,y,w,h).data);},selected));
 }
 await page.evaluate(()=>delete window.__qaWindowTime);
 const rms=(a,b)=>Math.sqrt(a.reduce((sum,n,i)=>sum+(i%4===3?0:(n-b[i])**2),0)/(a.length/4*3)),duringRms=rms(actual[0],actual[1]),afterRms=rms(actual[0],actual[2]);report.actualPixels={duringRms,afterRms};
 check(duringRms>1&&afterRms<duringRms*.5,'A real nearby window shows a brief silhouette and clears again, at the scheduled shader times',report.actualPixels);
 const before=(await state()).northWeather.tvWindows;await page.waitForTimeout(400);const later=(await state()).northWeather.tvWindows;check(later.elapsed>before.elapsed,'Actual window timing advances in native animation');
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(100);let frozen=(await state()).northWeather.tvWindows.samples;await page.waitForTimeout(400);check(JSON.stringify(frozen)===JSON.stringify((await state()).northWeather.tvWindows.samples),'Actual room samples remain stable under reduced motion');await page.emulateMedia({reducedMotion:'no-preference'});
 await page.evaluate(()=>window.__qaRoom.windowAppearance.setSettings({illuminatedPercent:100,shadowsPercent:0,tvPercent:40}));let s=await state();check(s.northWeather.tvWindows.shadowWindowCount===0&&s.balconyExterior.tvWindows.shadowWindowCount===0,'Existing shadow coverage control still applies across both districts');
 await page.evaluate(()=>window.__qaRoom.windowAppearance.setSettings({illuminatedPercent:0,shadowsPercent:100,tvPercent:100}));s=await state();check(s.northWeather.tvWindows.shadowWindowCount===0&&s.balconyExterior.tvWindows.animatedWindowCount===0,'Unlit rooms remain free of human shadows and TV light');
 check(report.errors.length===0,'No browser or WebGL shader errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`}).catch(()=>{});}
finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));await browser.close();}
assert.equal(report.failure,undefined,report.failure);console.log(JSON.stringify({checks:report.checks.length,output}));
