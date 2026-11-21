import * as THREE from 'three';
import type {CityMallVisitorLane} from './osCityMallVisitors';

export interface CityMallLift {id:number;x:number;y:number;frontZ:number;insideZ:number;level:number}
type Box=(material:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>void;

/** Gallery doors and the two ground-level lift lobbies share a compact moving-door batch. */
export function createCityMallLifts(lanes:CityMallVisitorLane[],materials:{frame:THREE.Material;dark:THREE.Material;signal:THREE.Material;floor:THREE.Material},box:Box){
  const portals:CityMallLift[]=lanes.slice(0,30).map((l,id)=>({id,x:l.x,y:l.y,frontZ:l.x===0?-4.65:4.92,insideZ:l.x===0?-5.2:4.32,level:Math.round(l.y/3.3)}));
  for(const side of [-1,1])portals.push({id:portals.length,x:side*3.5,y:.26,frontZ:5.72,insideZ:5.1,level:0});
  const group=new THREE.Group();group.name='Data Mall · connected gallery lifts';
  for(const p of portals){
    const back=p.frontZ-1.02;
    box(materials.dark,p.x,p.y+1.17,back,2.08,2.34,.045);
    for(const side of [-1,1]){
      box(materials.dark,p.x+side*1.02,p.y+1.17,p.frontZ-.59,.05,2.34,.84);
      box(materials.frame,p.x+side*1.03,p.y+1.19,p.frontZ+.08,.055,2.38,.07);
    }
    box(materials.frame,p.x,p.y+2.38,p.frontZ-.47,2.12,.08,1.1);
    box(materials.signal,p.x,p.y+2.45,p.frontZ+.09,1.78,.035,.035);
    if(p.id>=30)box(materials.floor,p.x,.13,5.25,2.1,.26,1.3);
  }
  const leaves=new THREE.InstancedMesh(new THREE.BoxGeometry(.87,2.30,.035),materials.frame,portals.length*2);
  leaves.name='Data Mall · sliding lift door leaves';leaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage);leaves.frustumCulled=false;group.add(leaves);
  const fractions=portals.map(()=>0),matrix=new THREE.Matrix4();let requested=new Set<number>();
  function update(delta:number,reducedMotion=false){
    if(document.hidden)return;
    portals.forEach((p,i)=>{
      const target=requested.has(p.id)?1:0;
      fractions[i]=reducedMotion?target:THREE.MathUtils.clamp(fractions[i]+Math.sign(target-fractions[i])*Math.min(Math.abs(target-fractions[i]),Math.max(0,delta)/.85),0,1);
      for(let side=0;side<2;side++){
        matrix.makeTranslation(p.x+(side?1:-1)*(.45+.95*THREE.MathUtils.smoothstep(fractions[i],0,1)),p.y+1.16,p.frontZ);
        leaves.setMatrixAt(i*2+side,matrix);
      }
    });leaves.instanceMatrix.needsUpdate=true;
  }
  update(0);
  return{group,portals,setRequested(ids:Iterable<number>){requested=new Set(ids);},ready:(id:number)=>fractions[id]>.97,update,
    snapshot:()=>({portals:portals.map((p,i)=>({...p,openFraction:fractions[i],requested:requested.has(p.id)})),doorInstances:leaves.count}),
    dispose:()=>leaves.dispose()};
}
