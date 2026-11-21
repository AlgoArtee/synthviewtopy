import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const output='output/north-city-gaming-chair/preflight';await mkdir(output,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'}),page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
try{
  await page.route('**/chair-preflight.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><html><body>Chair geometry preflight</body></html>'}));
  await page.goto('http://127.0.0.1:5178/chair-preflight.html');
  const report=await page.evaluate(async()=>{
    const T=await import('/node_modules/three/build/three.module.js'),f=await import('/src/apartments/osCityFurnishings.ts'),m=await import('/src/apartments/osCityGamingChair.ts'),furnishings=f.createOsCityFurnishings();await furnishings.userData.ready;furnishings.updateMatrixWorld(true);
    const obstacles=[];furnishings.traverse(o=>{if(o.isMesh&&/^Desk · (thin porcelain|lower shadow|concealed|second concealed|wall bracket|bracket cantilever)/.test(o.name))obstacles.push({name:o.name,box:new T.Box3().setFromObject(o).expandByScalar(-.001)});});
    const chair=m.createCityGamingChair([],obstacles.map(o=>o.box)),meshes=[];chair.group.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!(o.material instanceof T.ShaderMaterial))meshes.push(o);});
    const triangle=new T.Triangle(),bounds=new T.Box3(),p=new T.Vector3(),hits=[];let poses=0,minFloor=Infinity,blocked=0;
    for(const height of [.43,.58])for(const recline of [95,145])for(const swivel of [0,90,180,270])for(const tilt of [-5,10])for(const roll of [0,.45])for(const deployment of [0,.3,.65,1]){
      const pose={height,recline,swivel,tilt,roll,leftPanel:deployment,rightPanel:deployment,castersLocked:false,footrest:1,armHeight:.32,armWidth:.43,armAngle:20,headrest:.08};chair.setSettings(pose);chair.update(0,undefined,true);poses++;if(chair.getSnapshot().obstructed)blocked++;
      minFloor=Math.min(minFloor,new T.Box3().setFromObject(chair.group).min.y);
      outer:for(const mesh of meshes){bounds.setFromObject(mesh);for(const obstacle of obstacles){if(!bounds.intersectsBox(obstacle.box))continue;const a=mesh.geometry.attributes.position,ix=mesh.geometry.index;
        for(let k=0;k<(ix?.count??a.count);k+=3){for(let v=0;v<3;v++){p.fromBufferAttribute(a,ix?ix.getX(k+v):k+v).applyMatrix4(mesh.matrixWorld);[triangle.a,triangle.b,triangle.c][v].copy(p);}if(obstacle.box.intersectsTriangle(triangle)){hits.push({pose,chairPart:mesh.name,obstacle:obstacle.name,triangle:triangle.getMidpoint(new T.Vector3()).toArray()});break outer;}}
      }}
    }
    chair.preset('reset');chair.update(0,undefined,true);
    chair.setSettings({height:.43,recline:145,swivel:180,tilt:10,roll:0,castersLocked:false,headrest:.08});chair.update(0,undefined,true);const deskPauses=chair.getSnapshot().obstruction==='desk';
    chair.setSettings({roll:.60,castersLocked:false});chair.update(0,undefined,true);const deskResumes=!chair.getSnapshot().obstructed&&chair.getSnapshot().actual.recline===145&&chair.getSnapshot().actual.swivel===180;
    chair.preset('reset');chair.update(0,undefined,true);const listener={x:0,y:1.65,z:chair.getSnapshot().collider.min[2]-.28};chair.setSettings({recline:145});for(let i=0;i<90;i++)chair.update(.05,listener,false);const playerPauses=chair.getSnapshot().obstruction==='player';for(let i=0;i<100;i++)chair.update(.05,{x:2,y:1.65,z:2},false);const playerResumes=!chair.getSnapshot().obstructed&&chair.getSnapshot().actual.recline===145;
    chair.preset('reset');chair.update(0,undefined,true);
    const armBefore=chair.group.getObjectByName('Chair · right 4D armrest').position.x,headBefore=chair.group.getObjectByName('Chair · adjustable headrest').position.y;chair.setSettings({armWidth:.43,headrest:.08,tiltLocked:false,tension:0});chair.update(.05,undefined,true);
    const supportMoves=chair.group.getObjectByName('Chair · right 4D armrest').position.x>armBefore&&chair.group.getObjectByName('Chair · adjustable headrest').position.y>headBefore;
    chair.update(.05,undefined,false);const tiltBefore=chair.group.getObjectByName('Chair · synchronous tilt mechanism').rotation.x;for(let i=0;i<20;i++)chair.update(.05,undefined,false);const rocks=chair.group.getObjectByName('Chair · synchronous tilt mechanism').rotation.x!==tiltBefore;chair.setSettings({tiltLocked:true});chair.update(.05,undefined,false);const lockedBefore=chair.group.getObjectByName('Chair · synchronous tilt mechanism').rotation.x;for(let i=0;i<20;i++)chair.update(.05,undefined,false);const locks=chair.group.getObjectByName('Chair · synchronous tilt mechanism').rotation.x===lockedBefore;
    chair.dispose();return{poses,obstacles:obstacles.map(o=>({name:o.name,min:o.box.min.toArray(),max:o.box.max.toArray()})),hits,blocked,minFloor,supportMoves,rocks,locks,deskPauses,deskResumes,playerPauses,playerResumes};
  });
  report.errors=errors;await writeFile(`${output}/results.json`,JSON.stringify(report,null,2));console.log(JSON.stringify({poses:report.poses,hits:report.hits.length,blocked:report.blocked,minFloor:report.minFloor,supportMoves:report.supportMoves,rocks:report.rocks,locks:report.locks,errors}));
  assert.deepEqual(errors,[]);assert.equal(report.hits.length,0,'All admitted chair poses must clear actual desk triangles');assert.ok(report.minFloor>=-.002);assert.ok(report.supportMoves&&report.rocks&&report.locks);assert.ok(report.deskPauses&&report.deskResumes,'Desk obstruction pauses and resumes after pulling clear');assert.ok(report.playerPauses&&report.playerResumes,'Player obstruction pauses and resumes after stepping clear');
}finally{await browser.close();}
