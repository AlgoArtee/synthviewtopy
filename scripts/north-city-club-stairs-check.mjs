import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const output=process.env.CITY_OUTPUT??'output/north-city-club-stairs/final';await mkdir(output,{recursive:true});
const report={checks:[],errors:[]},check=(pass,name,evidence)=>{report.checks.push({pass:!!pass,name,evidence});assert.ok(pass,name);console.log('PASS '+name);};
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'no-preference'});page.setDefaultTimeout(60000);
page.on('pageerror',e=>report.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
try{
 await page.route('**/src/apartments/room.ts*',async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text()).replace('await room.ready;','await room.ready;window.__qaRoom=room;').replace('loading.hidden = true;','window.__qaView=(p,t)=>goTo(new THREE.Vector3(...p),new THREE.Vector3(...t),"photo","Club stairs");loading.hidden = true;')});});
 await page.goto('http://127.0.0.1:5178/room.html?id=os-city-apartment',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:240000});
 const settle=()=>page.waitForFunction(()=>!JSON.parse(window.render_game_to_text()).performance.environmentPending,null,{timeout:120000});await settle();
 const geometry=await page.evaluate(async()=>{
  const THREE=await import('/node_modules/three/build/three.module.js'),root=window.__qaRoom.neonClub.group,stairs=root.getObjectByName('Neon Loop Club · connected stairs and dance terraces'),layout=stairs.userData.layout;
  window.__qaRoom.scene.updateMatrixWorld(true);const ray=new THREE.Raycaster(),point=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),down=new THREE.Vector3(0,-1,0);
  const localHit=(p,dir,objects,max=100)=>{point.set(...p);root.localToWorld(point);ray.set(point,dir);ray.far=max;const hit=ray.intersectObjects(objects,true)[0];return hit?{point:root.worldToLocal(hit.point.clone()).toArray(),distance:hit.distance}:null;};
  let maxTreadError=0,treadSamples=0,minHeadroom=Infinity,maxDeckError=0,deckSamples=0,missingGuards=0;
  const route=[];
  const supported=(x,y,z)=>{const hit=localHit([x,y+.08,z],down,[stairs],.4);if(!hit)throw new Error('Missing walking support at '+[x,y,z]);return Math.abs(hit.point[1]-y);};
  for(const flight of layout.flights){
   for(const tread of flight.treads){
    for(const offset of [-.45,0,.45]){maxTreadError=Math.max(maxTreadError,supported(tread.x+offset,tread.top,(tread.minZ+tread.maxZ)/2));treadSamples++;}
    const x=tread.x,y=tread.top,z=(tread.minZ+tread.maxZ)/2,hit=localHit([x,y+.12,z],up,[stairs],10);if(hit)minHeadroom=Math.min(minHeadroom,hit.distance+.12);route.push([x,y,z]);
   }
  }
  for(const deck of [...layout.terraces,...layout.turns,layout.roofLanding])for(let x=deck.minX+.32;x<deck.maxX-.25;x+=.36)for(let z=deck.minZ+.30;z<deck.maxZ-.25;z+=.36){maxDeckError=Math.max(maxDeckError,supported(x,deck.floor,z));deckSamples++;const hit=localHit([x,deck.floor+.12,z],up,[stairs],10);if(hit)minHeadroom=Math.min(minHeadroom,hit.distance+.12);}
  // Follow a continuous route through both turn gates and back across each terrace.
  const links=[];
  for(let level=0;level<layout.turns.length;level++){
   const a=layout.flights[level*2],b=layout.flights[level*2+1],mid=layout.turns[level],terrace=layout.terraces[level]??layout.roofLanding;
   const line=(p,q)=>{const n=Math.ceil(Math.hypot(q[0]-p[0],q[2]-p[2])/.1);for(let i=0;i<=n;i++){const t=i/Math.max(1,n),x=THREE.MathUtils.lerp(p[0],q[0],t),z=THREE.MathUtils.lerp(p[2],q[2],t);maxDeckError=Math.max(maxDeckError,supported(x,p[1],z));}};
   line([a.end[0],mid.floor,mid.minZ+.06],[a.end[0],mid.floor,mid.minZ+.8]);line([a.end[0],mid.floor,mid.minZ+.8],[b.start[0],mid.floor,mid.minZ+.8]);line([b.start[0],mid.floor,mid.minZ+.8],[b.start[0],mid.floor,mid.minZ+.06]);
   line([b.end[0],terrace.floor,terrace.maxZ-.06],[b.end[0],terrace.floor,terrace.maxZ-.65]);line([b.end[0],terrace.floor,terrace.maxZ-.65],[a.start[0],terrace.floor,terrace.maxZ-.65]);
   links.push({level,rise:a.end[1]-a.start[1]+b.end[1]-b.start[1],expected:terrace.floor-layout.floors[level],bottomGap:Math.abs(a.end[2]-mid.minZ),topGap:Math.abs(b.end[2]-terrace.maxZ)});
  }
  for(const rail of layout.rails){const p=rail.a.map((v,i)=>(v+rail.b[i])/2);p[1]+=rail.height;const dx=rail.b[0]-rail.a[0],dz=rail.b[2]-rail.a[2],normal=new THREE.Vector3(dz,0,-dx).normalize();const start=p.map((v,i)=>v+normal.getComponent(i)*.2);if(!localHit(start,normal.negate(),[stairs],.5))missingGuards++;}
  const facade=root.children.filter(o=>o!==stairs&&o.name!=='Neon Loop Club · optional plaza disco'),wallSamples=[];
  for(const x of [3.7,6.85,8.65])for(const y of [1,3,5,7,9,11,13,15]){const hit=localHit([x,y,8.4],new THREE.Vector3(0,0,-1),facade,2);wallSamples.push({x,y,hit:hit?.point??null});}
  const footprint=JSON.parse(window.render_game_to_text()).balconyExterior.life.pedestrianObstacles;
  const corners=[[layout.footprint.minX,layout.footprint.minZ],[layout.footprint.maxX,layout.footprint.maxZ]].map(([x,z])=>[x+root.position.x,z+root.position.z]);
  // Trace adult-width walking links through the actual gates and out onto the roof.
  const architecture=root.children.filter(o=>!o.isInstancedMesh&&o.name!=='Neon Loop Club · optional plaza disco');
  const blockages=[],clearLinks=(p,q,label)=>{
   const direction=new THREE.Vector3(q[0]-p[0],0,q[2]-p[2]),length=direction.length();direction.normalize();const side=new THREE.Vector3(-direction.z,0,direction.x);
   for(const offset of [-.26,0,.26])for(const height of [.25,.6,1.1,1.75]){const start=[p[0]+side.x*offset,p[1]+height,p[2]+side.z*offset],hit=localHit(start,direction,architecture,length);if(hit&&hit.distance<length-.025)blockages.push({label,height,offset,hit});}
  };
  for(let level=0;level<layout.turns.length;level++){
   const a=layout.flights[level*2],b=layout.flights[level*2+1],mid=layout.turns[level],terrace=layout.terraces[level]??layout.roofLanding;
   clearLinks([a.end[0],mid.floor,mid.minZ-.03],[a.end[0],mid.floor,mid.minZ+.8],`turn ${level} entrance`);
   clearLinks([a.end[0],mid.floor,mid.minZ+.8],[b.start[0],mid.floor,mid.minZ+.8],`turn ${level} cross`);
   clearLinks([b.start[0],mid.floor,mid.minZ+.8],[b.start[0],mid.floor,mid.minZ-.03],`turn ${level} exit`);
   clearLinks([b.end[0],terrace.floor,terrace.maxZ+.03],[b.end[0],terrace.floor,terrace.maxZ-.65],`landing ${level} entrance`);
   if(level<3)clearLinks([b.end[0],terrace.floor,terrace.maxZ-.65],[a.start[0],terrace.floor,terrace.maxZ-.65],`terrace ${level} cross`);
  }
  const roof=root.getObjectByName('Neon Loop Club · rooftop neon lounge').userData.layout;
  const roofRoute=[[5.85,roof.floor,10.4],[5.85,roof.floor,8],[5.85,roof.floor,6],[5.85,roof.floor,4.35],[4.75,roof.floor,4.35],[3.75,roof.stage.floor,4.35]];
  let roofRouteSamples=0,maxRoofSupportError=0,maxRoofStep=0;
  for(let i=1;i<roofRoute.length;i++){
   const p=roofRoute[i-1],q=roofRoute[i];clearLinks(p,q,`roof access ${i}`);const direction=new THREE.Vector3(q[0]-p[0],0,q[2]-p[2]),length=direction.length(),side=new THREE.Vector3(-direction.z,0,direction.x).normalize(),n=Math.ceil(length/.08);let previous;
   for(let j=0;j<=n;j++)for(const offset of [-.26,0,.26]){const t=j/n,x=THREE.MathUtils.lerp(p[0],q[0],t)+side.x*offset,z=THREE.MathUtils.lerp(p[2],q[2],t)+side.z*offset,hit=localHit([x,roof.stage.floor+.16,z],down,architecture,.4);if(!hit)throw new Error('Unsupported roof approach '+[x,z]);const y=hit.point[1];maxRoofSupportError=Math.max(maxRoofSupportError,Math.min(Math.abs(y-roof.floor),Math.abs(y-roof.stage.floor)));if(offset===0){if(previous!==undefined)maxRoofStep=Math.max(maxRoofStep,Math.abs(y-previous));previous=y;}roofRouteSamples++;}
  }
  // The roof rail must leave an adult-width opening, and the unused ascent gate must be closed.
  for(const x of [5.55,5.85,6.15])clearLinks([x,roof.floor,7.4],[x,roof.floor,6.6],'roof perimeter opening');
  const closedUnusedGate=!!localHit([4.05,roof.floor+1.12,layout.roofLanding.maxZ+.20],new THREE.Vector3(0,0,-1),[stairs],.4);
  return {layout,maxTreadError,treadSamples,maxDeckError,deckSamples,minHeadroom,missingGuards,links,wallSamples,corners,footprint,routeSamples:route.length,roof,blockages,roofRouteSamples,maxRoofSupportError,maxRoofStep,closedUnusedGate};
 });report.geometry=geometry;
 check(geometry.layout.flights.length===8&&geometry.layout.flights.slice(0,6).every(f=>f.risers===12&&Math.abs(f.riser-.175)<1e-8&&Math.abs(f.treadDepth-.28)<1e-8&&f.width===1.35)&&geometry.layout.flights.slice(6).every(f=>f.risers===10&&Math.abs(f.riser-.152)<1e-8&&Math.abs(f.treadDepth-.336)<1e-8&&f.width===1.35),'Eight normal-pitch flights reach the exact roof height, retaining the six original flights');
 check(geometry.maxTreadError<.013&&geometry.treadSamples===276,'Every tread supports left, center and right foot placements against actual rendered triangles',{samples:geometry.treadSamples,maxError:geometry.maxTreadError});
 check(geometry.maxDeckError<.013&&geometry.deckSamples>300&&geometry.links.every(l=>l.bottomGap<1e-8&&l.topGap<1e-8&&Math.abs(l.rise-l.expected)<1e-8),'Flights meet their decks flush and all switchback turns connect through open gates',{samples:geometry.deckSamples,maxError:geometry.maxDeckError,links:geometry.links});
 check(geometry.minHeadroom>2.05,'Walking surfaces have room for a standing adult beneath upper flights and decks',geometry.minHeadroom);
 check(geometry.layout.terraces.length===3&&geometry.layout.terraces.every(t=>t.area>21&&((t.danceArea.maxX-t.danceArea.minX)*(t.danceArea.maxZ-t.danceArea.minZ))>5.8),'Each enlarged terrace has over 21 square metres and a separate clear dancing pocket');
 check(geometry.missingGuards===0&&geometry.layout.rails.length===60,'All exposed deck edges and both sides of all eight flights have real rail geometry',{rails:geometry.layout.rails.length,missing:geometry.missingGuards});
 check(geometry.wallSamples.every(p=>p.hit&&p.hit[2]>7.4),'Masonry remains continuous behind the complete staircase at every sampled height',geometry.wallSamples);
 check(geometry.corners.every(([x,z])=>geometry.footprint.some(o=>Math.abs(x-o.x)<=o.halfWidth&&Math.abs(z-o.z)<=o.halfDepth)),'Resident reservations cover the enlarged staircase and its supports');
 check(geometry.layout.roofLanding.floor===geometry.roof.floor&&geometry.layout.roofLanding.minZ===geometry.roof.boundary.maxZ&&geometry.links.length===4,'Broad final landing joins the roof at the same height with a fourth switchback turn',geometry.layout.roofLanding);
 check(geometry.blockages.length===0,'Adult-width paths pass through every turn, landing and open roof railing without hitting architecture',geometry.blockages);
 check(geometry.roofRouteSamples>150&&geometry.maxRoofSupportError<.065&&geometry.maxRoofStep<.10,'Continuous supported walking route leads from final stairs onto the rooftop dance court',{samples:geometry.roofRouteSamples,maxSupportError:geometry.maxRoofSupportError,maxStep:geometry.maxRoofStep});
 check(geometry.closedUnusedGate,'Final landing closes the unused ascent gate while keeping the arriving flight open');
 const view=async(p,t,name)=>{await page.evaluate(({p,t})=>window.__qaView(p,t),{p,t});await page.waitForTimeout(800);await page.screenshot({path:`${output}/${name}.png`});};
 await page.evaluate(()=>{window.__qaRoom.environment.setWeather('clear');window.__qaRoom.environment.setTimeOfDay('day');if(!JSON.parse(window.render_game_to_text()).controlsCollapsed)document.querySelector('#city-controls-toggle').click();});await settle();
 await view([78,-27,-16],[72.3,-31.2,-35.3],'stairs-day');
 await view([81,-16,-19],[72,-23.5,-35.4],'roof-stairs-day');
 await view([76,-18,-27],[72.35,-22.55,-36],'roof-landing-day');
 await view([76.3,-30.3,-27.5],[72.4,-32,-35.6],'terrace-close');
 await view([55,-30,-12],[66.5,-30,-42],'club-day');
 await view([4.775,1.65,-5],[66.5,-27,-46.8],'balcony-day');
 await page.evaluate(()=>{window.__qaRoom.environment.setWeather('rain');window.__qaRoom.environment.setTimeOfDay('night');window.__qaRoom.neonClub.setProjection(true);window.__qaRoom.neonClub.setAmount(64);});await settle();
 await view([78,-27,-16],[72.3,-31.2,-35.3],'stairs-night');await view([4.775,1.65,-5],[66.5,-27,-46.8],'balcony-night');
 await page.evaluate(()=>window.__qaRoom.neonClub.setDancers(true));
 await view([81,-16,-19],[72,-23.5,-35.4],'roof-stairs-night');await view([54,-13,-21],[66,-22,-46],'roof-party-connected-night');
 check(report.errors.length===0,'No browser or WebGL errors',report.errors);
}catch(error){report.failure=error.stack;await page.screenshot({path:`${output}/failure.png`}).catch(()=>{});}
finally{await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));await browser.close();}
assert.equal(report.failure,undefined,report.failure);console.log(JSON.stringify({checks:report.checks.length,output}));

