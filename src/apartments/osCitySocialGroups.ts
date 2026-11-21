import * as THREE from 'three';
import type {CityStandingResident} from './osCityStandingResidents';
import {plazaX,plazaZ} from './osCityPlazaLayout';

interface Obstacle{x:number;z:number;halfWidth:number;halfDepth:number}
export function arrangeCitySocialGroups(residents:CityStandingResident[],obstacles:Obstacle[],routes:THREE.Curve<THREE.Vector3>[]){
  const samples=routes.flatMap(route=>route.getSpacedPoints(Math.ceil(route.getLength()/.25)));
  const groups:{id:string;center:number[];residentIds:number[]}[]=[];
  const eligible=residents.filter(r=>r.area==='plaza'&&!r.seat),used=new Set<number>();
  const desired=[[26,-20,3],[35,12,4],[44,10,2],[22,9,3],[48,-12,4],[39,-21,2],[30,19,3],[52,16,3]];
  const walkerClearance=(x:number,z:number)=>{let distance=Infinity;for(const p of samples){const dx=x-p.x,dz=z-p.z;distance=Math.min(distance,dx*dx+dz*dz);}return Math.sqrt(distance);};
  for(const [targetX,targetZ,size] of desired){
    const tx=plazaX(targetX),tz=plazaZ(targetZ);
    const members=eligible.filter(r=>!used.has(r.id)).sort((a,b)=>a.position.distanceToSquared(new THREE.Vector3(tx,a.position.y,tz))-b.position.distanceToSquared(new THREE.Vector3(tx,b.position.y,tz))).slice(0,size);
    if(members.length<size)continue;
    const ids=new Set(members.map(r=>r.id)),others=residents.filter(r=>r.area==='plaza'&&!ids.has(r.id));
    const radius=size===2?.69:size===3?.84:1.03,phase=groups.length*.93;
    let best:{x:number;z:number;positions:THREE.Vector3[]}|undefined,score=Infinity;
    for(let dx=-5.4;dx<=5.4;dx+=.6)for(let dz=-5.4;dz<=5.4;dz+=.6){
      const distance=dx*dx+dz*dz;if(distance>=score)continue;const x=tx+dx,z=tz+dz;
      const positions=members.map((r,i)=>{const a=phase+i/size*Math.PI*2;return new THREE.Vector3(x+Math.cos(a)*radius,r.position.y,z+Math.sin(a)*radius);});
      if(positions.some(p=>p.x<plazaX(14)||p.x>plazaX(60)||p.z<plazaZ(-29)||p.z>plazaZ(21)
        ||obstacles.some(o=>Math.abs(p.x-o.x)<o.halfWidth+.80&&Math.abs(p.z-o.z)<o.halfDepth+.80)
        ||others.some(r=>Math.hypot(p.x-r.position.x,p.z-r.position.z)<1.27)||walkerClearance(p.x,p.z)<1.45))continue;
      best={x,z,positions};score=distance;
    }
    if(!best)continue;
    const id='plaza-conversation-'+(groups.length+1);
    members.forEach((r,i)=>{r.position.copy(best!.positions[i]);r.heading=Math.atan2(best!.x-r.position.x,best!.z-r.position.z);r.socialGroup=id;used.add(r.id);});
    groups.push({id,center:[best.x,members[0].position.y,best.z],residentIds:members.map(r=>r.id)});
  }
  return{groups,groupedResidents:used.size,minimumWalkerClearance:Math.min(...residents.filter(r=>used.has(r.id)).map(r=>walkerClearance(r.position.x,r.position.z)))};
}
