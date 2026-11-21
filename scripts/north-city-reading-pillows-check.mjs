import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';

const output=process.env.CITY_OUTPUT??'output/north-city-reading-pillows';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000}}),report={errors:[],captures:[]};
page.on('pageerror',e=>report.errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
try{
  await page.route(/\/src\/apartments\/room\.ts(?:\?.*)?$/,async route=>{
    const response=await route.fetch(),source=await response.text();
    await route.fulfill({response,body:source.replace('await room.ready;','await room.ready;window.__qaRoom=room;').replace('const rendering = createRoomRendering(renderer, room.scene, camera);','const rendering = createRoomRendering(renderer, room.scene, camera);window.__qaRenderer=renderer;window.__qaRendering=rendering;window.__qaCamera=camera;window.__qaGoTo=goTo;')});
  });
  await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:300000});
  await page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});
  await page.evaluate(()=>window.__qaRenderer.setAnimationLoop(null));
  report.geometry=await page.evaluate(async()=>{
    const THREE=await import('/node_modules/three/build/three.module.js'),room=window.__qaRoom,g=room.wallTable.group;
    room.scene.updateMatrixWorld(true);
    const support=room.scene.getObjectByName('O’s City Apartment · bespoke furniture').userData.duvetHeightAt;
    const groups=['Reading nook · oversized fluffy pillow','Reading nook · small hexadecimal pillow'].map(name=>g.getObjectByName(name));
    const pillows=groups.map(group=>{
      const body=group.children[0],a=body.geometry.attributes.position,ix=body.geometry.index,p=new THREE.Vector3(),bounds=new THREE.Box3().setFromObject(group),edges=new Map();
      let minimumGap=Infinity,contactVertices=0,volume=0,seamGap=Infinity,bottomSeamGap=Infinity;
      for(let i=0;i<a.count;i++){
        p.fromBufferAttribute(a,i);body.localToWorld(p);const gap=p.y-support(p.x,p.z);minimumGap=Math.min(minimumGap,gap);if(gap<.02)contactVertices++;
      }
      const seam=group.children[1],sp=seam.geometry.attributes.position;
      for(let i=0;i<sp.count;i++){
        p.fromBufferAttribute(sp,i);seam.localToWorld(p);const gap=p.y-support(p.x,p.z);seamGap=Math.min(seamGap,gap);
        if(p.y<bounds.min.y+.2)bottomSeamGap=Math.min(bottomSeamGap,gap);
      }
      for(let i=0;i<ix.count;i+=3){
        const ids=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)],v=ids.map(j=>new THREE.Vector3().fromBufferAttribute(a,j));
        volume+=v[0].dot(v[1].clone().cross(v[2]))/6;
        for(let j=0;j<3;j++){const x=ids[j],y=ids[(j+1)%3],key=Math.min(x,y)+':'+Math.max(x,y);edges.set(key,(edges.get(key)??0)+1);}
      }
      const half=a.count/2,uv=body.geometry.attributes.uv;let mid=0;
      for(let i=0;i<half;i++)if(uv.getY(i)===0&&Math.abs(uv.getX(i)-group.userData.readingPillow.width/2)<Math.abs(uv.getX(mid)-group.userData.readingPillow.width/2))mid=i;
      p.fromBufferAttribute(a,mid).lerp(new THREE.Vector3().fromBufferAttribute(a,half+mid),.5);body.localToWorld(p);
      const centralBottomSeamGap=p.y-support(p.x,p.z);
      return{name:group.name,metadata:group.userData.readingPillow,minimumGap,contactVertices,seamGap,bottomSeamGap,centralBottomSeamGap,volume,nonManifoldEdges:[...edges.values()].filter(n=>n!==2).length,bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()},finite:Array.from(a.array).every(Number.isFinite)};
    });
    // Project the actual rear pillow triangles into its front plane to detect
    // interpenetration, including the hidden back of the smaller cushion.
    const rear=groups[0].children[0],a=rear.geometry.attributes.position,ix=rear.geometry.index,bins=new Map(),cell=.06;
    for(let k=0;k<ix.count;k+=3){
      const v=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(a,ix.getX(k+j))),[p,q,r]=v;
      const det=(q.y-r.y)*(p.x-r.x)+(r.x-q.x)*(p.y-r.y);if(Math.abs(det)<1e-10)continue;
      const tri={p,q,r,det};
      for(let x=Math.floor(Math.min(p.x,q.x,r.x)/cell);x<=Math.floor(Math.max(p.x,q.x,r.x)/cell);x++)for(let y=Math.floor(Math.min(p.y,q.y,r.y)/cell);y<=Math.floor(Math.max(p.y,q.y,r.y)/cell);y++){
        const key=x+':'+y;if(!bins.has(key))bins.set(key,[]);bins.get(key).push(tri);
      }
    }
    const small=groups[1].children[0].geometry.attributes.position;let overlapVertices=0,minimumPillowGap=Infinity;
    for(let i=0;i<small.count;i++){
      const x=small.getX(i),y=small.getY(i),z=small.getZ(i);let front=-Infinity,back=Infinity;
      for(const {p,q,r,det} of bins.get(Math.floor(x/cell)+':'+Math.floor(y/cell))??[]){
        const u=((q.y-r.y)*(x-r.x)+(r.x-q.x)*(y-r.y))/det,v=((r.y-p.y)*(x-r.x)+(p.x-r.x)*(y-r.y))/det;
        if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7){const depth=u*p.z+v*q.z+(1-u-v)*r.z;front=Math.max(front,depth);back=Math.min(back,depth);}
      }
      if(Number.isFinite(front)){minimumPillowGap=Math.min(minimumPillowGap,z-front);if(z<front-.002&&z>back+.002)overlapVertices++;}
    }
    return{pillows,overlapVertices,minimumPillowGap};
  });
  if(!JSON.parse(await page.evaluate(()=>window.render_game_to_text())).controlsCollapsed)await page.locator('#city-controls-toggle').click();
  for(const [name,p,t] of [
    ['front',[-1.92,1.65,2.25],[-1.96,1.44,.36]],
    ['low-contact',[-2.75,1.40,1.6],[-1.97,1.10,.42]],
    ['side',[-3.45,1.6,1.15],[-1.93,1.42,.35]],
    ['reading-nook',[-1.95,2.12,3.45],[-1.18,1.80,.24]],
  ]){
    await page.evaluate(async({p,t})=>{const THREE=await import('/node_modules/three/build/three.module.js'),g=window.__qaRoom.wallTable.group;window.__qaGoTo(g.localToWorld(new THREE.Vector3(...p)),g.localToWorld(new THREE.Vector3(...t)),'reading-pillows-qa','Layered reading pillows');window.__qaRendering.render();},{p,t});
    await page.screenshot({path:`${output}/${name}.png`});report.captures.push(name);
  }
  await page.evaluate(()=>{window.__qaRoom.wallTable.setMode('full');window.advanceTime(3000);});
  report.tea=await page.evaluate(async()=>{
    const THREE=await import('/node_modules/three/build/three.module.js'),g=window.__qaRoom.wallTable.group,tag=g.getObjectByName('Tea · chamomile flower tag'),saucer=g.getObjectByName('Tea · pearl porcelain saucer'),cup=g.getObjectByName('Tea · rounded ceramic cup'),liquid=g.getObjectByName('Tea · golden chamomile infusion'),p=new THREE.Vector3(),ray=new THREE.Raycaster(),a=tag.geometry.attributes.position;
    window.__qaRoom.scene.updateMatrixWorld(true);let minimumSaucerGap=Infinity,supportedVertices=0;
    for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i);tag.localToWorld(p);ray.set(new THREE.Vector3(p.x,p.y+.05,p.z),new THREE.Vector3(0,-1,0));const hit=ray.intersectObject(saucer)[0];if(hit){supportedVertices++;minimumSaucerGap=Math.min(minimumSaucerGap,p.y-hit.point.y);}}
    const cupBounds=new THREE.Box3().setFromObject(cup),liquidBounds=new THREE.Box3().setFromObject(liquid),saucerBounds=new THREE.Box3().setFromObject(saucer),trayBounds=new THREE.Box3().setFromObject(g.getObjectByName('Table · outer composite leaf'));
    const trayEdgeClearance=Math.min(saucerBounds.min.x-trayBounds.min.x,trayBounds.max.x-saucerBounds.max.x,saucerBounds.min.z-trayBounds.min.z,trayBounds.max.z-saucerBounds.max.z);
    const normal=cup.geometry.attributes.normal;let normalLengthError=0;for(let i=0;i<normal.count;i++)normalLengthError=Math.max(normalLengthError,Math.abs(new THREE.Vector3().fromBufferAttribute(normal,i).length()-1));
    return{minimumSaucerGap,supportedVertices,tagVertices:a.count,tag:tag.userData.paper,catTexture:cup.material.map.name,liquidRecess:cupBounds.max.y-liquidBounds.max.y,trayEdgeClearance,bouncePlaneClearance:-1.8-cupBounds.max.z,normalLengthError,flatShading:cup.material.flatShading,glaze:{roughness:cup.material.roughness,clearcoat:cup.material.clearcoat,clearcoatRoughness:cup.material.clearcoatRoughness},snapshot:window.__qaRoom.wallTable.getSnapshot().tea};
  });
  for(const [name,p,t] of [
    ['tea-cat-mug',[-.99,1.78,1.48],[-.73,1.54,1.00]],
    ['tea-tag',[-.40,1.70,1.36],[-.66,1.49,1.07]],
    ['relaxed-nook',[-1.95,2.12,3.45],[-1.18,1.80,.24]],
  ]){
    await page.evaluate(async({p,t})=>{const THREE=await import('/node_modules/three/build/three.module.js'),g=window.__qaRoom.wallTable.group;window.__qaGoTo(g.localToWorld(new THREE.Vector3(...p)),g.localToWorld(new THREE.Vector3(...t)),'tea-qa','Cat mug and chamomile tea');window.__qaRendering.render();},{p,t});
    await page.screenshot({path:`${output}/${name}.png`});report.captures.push(name);
    if(name==='tea-cat-mug'){
      const pixel=await page.evaluate(async()=>{const THREE=await import('/node_modules/three/build/three.module.js'),cup=window.__qaRoom.wallTable.group.getObjectByName('Tea · chamomile cup'),p=cup.localToWorld(new THREE.Vector3(0,.075,.08)).project(window.__qaCamera);return{x:(p.x+1)*innerWidth/2,y:(1-p.y)*innerHeight/2};});
      await page.mouse.click(pixel.x,pixel.y);assert.ok(JSON.parse(await page.evaluate(()=>window.render_game_to_text())).wallTable.panelOpen,'Moved mug still opens its object menu');await page.keyboard.press('Escape');
    }
  }
  report.state=JSON.parse(await page.evaluate(()=>window.render_game_to_text()));
  await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));
  for(const pillow of report.geometry.pillows){
    assert.ok(pillow.finite&&pillow.nonManifoldEdges===0&&pillow.volume>.03,'Closed, finite filled pillow');
    assert.ok(pillow.minimumGap>=.002&&pillow.minimumGap<.006,'Underside rests above actual duvet');
    assert.ok(pillow.contactVertices>30,'Broad contact under the lower lobe');
    assert.ok(pillow.seamGap>=.001&&pillow.centralBottomSeamGap>.025,'Rounded lower lobe below the visible bottom seam');
  }
  assert.equal(report.geometry.overlapVertices,0,'The layered cushions do not intersect');
  assert.ok(report.geometry.minimumPillowGap<.08,'The smaller cushion rests close to its carrier');
  assert.equal(report.geometry.pillows[1].metadata.leanBackDegrees,12,'Smaller cushion leans back against the binary pillow');
  assert.ok(report.tea.minimumSaucerGap>=.0004&&report.tea.supportedVertices>report.tea.tagVertices*.7,'Paper tag remains distinctly above the actual curved saucer');
  assert.ok(report.tea.liquidRecess>.015&&report.tea.liquidRecess<.025,'Tea stays below the rounded ceramic lip');
  assert.match(report.tea.catTexture,/same seated blue-magenta cat/);
  assert.ok(report.tea.trayEdgeClearance>.01,'The complete saucer remains safely inside the tray');
  assert.ok(report.tea.bouncePlaneClearance>.01,'Rounded mug clears the vertical bounce-light plane');
  assert.ok(!report.tea.flatShading&&report.tea.normalLengthError<1e-6,'Ceramic has continuous normalized smooth shading');
  assert.deepEqual(report.errors,[]);
  console.log(JSON.stringify({output,geometry:report.geometry,errors:report.errors}));
}finally{await browser.close();}
