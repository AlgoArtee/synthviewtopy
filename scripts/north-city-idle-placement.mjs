import {chromium} from 'playwright';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,channel:'msedge'});
try{
 const page=await browser.newPage();
 await page.route('**/idle-placement',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body>Placement check</body>'}));
 await page.goto('http://127.0.0.1:5178/idle-placement');
 const result=await page.evaluate(async()=>{
  const THREE=await import('/node_modules/three/build/three.module.js');
  const {createOsCityCircuitGarden}=await import('/src/apartments/osCityCircuitGarden.ts');
  const {createCityNeonAtmosphere}=await import('/src/apartments/osCityNeonAtmosphere.ts');
  const {gardenClearance}=await import('/scripts/north-city-garden-clearance.mjs');
  const garden=createOsCityCircuitGarden(createCityNeonAtmosphere('Placement')),clearance=gardenClearance(THREE,garden);
  const desired=[[-29,-11],[-28,-9],[-25,2],[-24,4],[-30,15],[-28,15],[-11,-18],[-9,-18],[10,-18],[23,-16],[29,-2],[32,6],[34,16],[1,15],[-5,15]];
  const chosen=[];
  for(const target of desired){
   let best,score=Infinity;
   for(let x=target[0]-6;x<=target[0]+6;x+=.5)for(let z=target[1]-6;z<=target[1]+6;z+=.5){
    const q=[x,z],d=Math.hypot(x-target[0],z-target[1]);if(d>=score||chosen.some(p=>Math.hypot(x-p.q[0],z-p.q[1])<1.5))continue;
    const m=clearance.measure(q);if(!m.inside||!m.dry||m.landscape<.68||m.boundary<1||m.walker<1.15)continue;
    best={q,m};score=d;
   }
   if(!best)throw Error('No safe place near '+target);chosen.push(best);
  }
  return {triangleCount:clearance.triangleCount,chosen};
 });
 await writeFile('output/north-city-idle-residents/placement.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}finally{await browser.close();}
