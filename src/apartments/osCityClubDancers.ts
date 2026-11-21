import * as THREE from 'three';
import type {createCityNeonAtmosphere} from './osCityNeonAtmosphere';
import {createCityHalloweenCostumes} from './osCityHalloweenCostumes';

export interface ClubDanceTerrace {floor:number;danceArea:{minX:number;maxX:number;minZ:number;maxZ:number}}
export interface ClubRoofDanceFloor {floor:number;minX:number;maxX:number;minZ:number;maxZ:number}
export const CLUB_DANCE_SPEED=.35;
type DanceStyle='sway'|'groove'|'hands-up';

// Different compositions on the stacked landings, measured inside each dance pocket.
const terraceLayouts:{x:number;z:number;heading:number;style:DanceStyle}[][]=[
  [{x:.20,z:.70,heading:-.36,style:'sway'},{x:.70,z:.25,heading:.55,style:'groove'}],
  [{x:.25,z:.21,heading:.48,style:'hands-up'},{x:.70,z:.73,heading:-.52,style:'sway'}],
  [{x:.45,z:.19,heading:1.05,style:'groove'},{x:.56,z:.73,heading:-.95,style:'hands-up'}],
];

/** A small articulated crowd keeps planted feet inside the terraces' dancing pockets. */
export function createCityClubDancers(terraces:ClubDanceTerrace[],neon:ReturnType<typeof createCityNeonAtmosphere>,roof?:ClubRoofDanceFloor){
  const group=new THREE.Group();group.name='Neon Loop Club · terrace dancers';group.visible=false;
  const terraceDancers=terraces.flatMap((t,level)=>terraceLayouts[level%terraceLayouts.length].map((layout,side)=>({id:level*2+side,level,area:'terrace' as const,activity:'dancing' as 'dancing'|'relaxing',position:new THREE.Vector3(THREE.MathUtils.lerp(t.danceArea.minX,t.danceArea.maxX,layout.x),t.floor+.012,THREE.MathUtils.lerp(t.danceArea.minZ,t.danceArea.maxZ,layout.z)),heading:layout.heading,danceStyle:layout.style,tempo:[.94,1.06,1.02,.91,.98,1.08][(level*2+side)%6],height:1.69+(level%2)*.06+side*.035})));
  const relaxed=terraces.map((t,level)=>{const spot=[[3.85,8.45],[4.65,8.25],[3.9,9.5]][level%3];return {id:terraceDancers.length+level,level,area:'terrace' as const,activity:'relaxing' as 'dancing'|'relaxing',position:new THREE.Vector3(spot[0],t.floor+.012,spot[1]),heading:.45-level*.35,danceStyle:'sway' as DanceStyle,tempo:1,height:1.72};});
  const roofDancers=roof?[-6,-2,2,-6,-2,2].map((x,i)=>({id:terraceDancers.length+relaxed.length+i,level:terraces.length,area:'roof' as const,activity:'dancing' as 'dancing'|'relaxing',position:new THREE.Vector3(x,roof.floor+.012,i<3?1.7:4.35),heading:(i%3-1)*.28,danceStyle:'sway' as DanceStyle,tempo:1,height:1.68+(i%3)*.035})):[];
  const residents=[...terraceDancers,...relaxed,...roofDancers];
  const materials:THREE.Material[]=[],meshes:THREE.InstancedMesh[]=[];
  const material=(name:string,color:string,emission:string,amount:number)=>{const m=new THREE.MeshStandardMaterial({color,emissive:emission,emissiveIntensity:amount,roughness:.82,metalness:.02});m.name='Club dancers · '+name;materials.push(m);return neon.register(m,'surface',m.name);};
  const cloth=material('clothes','#ffffff','#9d91ac',.45),skin=material('skin','#ffffff','#c6a18e',.40),hair=material('hair','#ffffff','#4e4857',.22),dark=material('shoes','#18202b','#191f28',.20);
  const bounds=new THREE.Box3().setFromPoints(residents.map(r=>r.position)).expandByScalar(2).getBoundingSphere(new THREE.Sphere());
  const instances=(name:string,geometry:THREE.BufferGeometry,mat:THREE.Material,count:number)=>{const mesh=new THREE.InstancedMesh(geometry,mat,count);mesh.name='Club dancers · '+name;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.boundingSphere=bounds;group.add(mesh);meshes.push(mesh);return mesh;};
  const torsos=instances('torsos',new THREE.CapsuleGeometry(.17,.38,3,8),cloth,residents.length),limbs=instances('articulated limbs',new THREE.CylinderGeometry(1,1,1,6),cloth,residents.length*8);
  const heads=instances('heads necks and hands',new THREE.SphereGeometry(1,8,6),skin,residents.length*4),hairCaps=instances('hair',new THREE.SphereGeometry(.132,8,5,0,Math.PI*2,0,Math.PI*.61),hair,residents.length),shoes=instances('grounded shoes',new THREE.BoxGeometry(.15,.09,.27),dark,residents.length*2);
  const coats=['#c0bdc3','#6e6481','#9da7af','#665365','#d1c7b8','#647f86'],skins=['#b38e78','#d7ad91','#765b4e'],hairs=['#22202b','#62504a','#393543'];
  const costumes=createCityHalloweenCostumes(residents.length);group.add(costumes.group);
  residents.forEach((r,i)=>{const c=new THREE.Color(coats[i%coats.length]);torsos.setColorAt(i,c);for(let j=0;j<8;j++)limbs.setColorAt(i*8+j,c);for(let j=0;j<4;j++)heads.setColorAt(i*4+j,new THREE.Color(skins[i%3]));hairCaps.setColorAt(i,new THREE.Color(hairs[i%3]));});
  const up=new THREE.Vector3(0,1,0),root=new THREE.Quaternion(),rotation=new THREE.Quaternion(),torsoRotation=new THREE.Quaternion(),headRotation=new THREE.Quaternion(),euler=new THREE.Euler();
  const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),scale=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),axis=new THREE.Vector3(),bend=new THREE.Vector3(),joint=new THREE.Vector3();
  let phase=0,elapsed=0,disposed=false;
  const place=(mesh:THREE.InstancedMesh,index:number,r:typeof residents[number],p:number[],size:number[],q?:THREE.Quaternion)=>{position.fromArray(p).applyQuaternion(root).add(r.position);rotation.copy(root);if(q)rotation.multiply(q);matrix.compose(position,rotation,scale.fromArray(size));mesh.setMatrixAt(index,matrix);};
  const bone=(index:number,r:typeof residents[number],from:number[],to:number[],radius:number)=>{a.fromArray(from);b.fromArray(to);axis.subVectors(b,a);const length=axis.length();rotation.setFromUnitVectors(up,axis.divideScalar(length)).premultiply(root);position.copy(a).add(b).multiplyScalar(.5).applyQuaternion(root).add(r.position);matrix.compose(position,rotation,scale.set(radius,length,radius));limbs.setMatrixAt(index,matrix);};
  const elbow=(from:number[],to:number[],upper:number,lower:number,side:number,leg=false)=>{a.fromArray(from);axis.fromArray(to).sub(a);const distance=THREE.MathUtils.clamp(axis.length(),.08,upper+lower-.001);axis.normalize();b.copy(a).addScaledVector(axis,distance);b.toArray(to);bend.set(leg?0:side,leg?0:-.12,leg?1:.35).addScaledVector(axis,-bend.dot(axis)).normalize();const along=(upper*upper-lower*lower+distance*distance)/(2*distance);return joint.copy(a).addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,upper*upper-along*along))).toArray();};
  function pose(){
    for(const [i,r] of residents.entries()){
      const relaxing=r.activity==='relaxing',groove=r.danceStyle==='groove',handsUp=r.danceStyle==='hands-up',t=(relaxing?elapsed*.45:phase*Math.PI*2*r.tempo)+r.id*1.91,h=r.height,sway=(relaxing?.015:groove?.085:.055)*Math.sin(t*.5),bob=(relaxing?.003:groove?.045:.025)*Math.sin(t*2),hipY=(relaxing?.90:.77)+bob,hipZ=(relaxing?.008:.025)*Math.cos(t*.5);
      root.setFromAxisAngle(up,r.heading);torsoRotation.setFromEuler(euler.set((relaxing?.01:groove?.045:.025)*Math.cos(t),(relaxing?.035:groove?.20:.12)*Math.sin(t*.5),-(relaxing?.018:.10)*Math.sin(t*.5)));
      const upper=(x:number,y:number,z:number)=>new THREE.Vector3(x,y-hipY,z).applyQuaternion(torsoRotation).add(new THREE.Vector3(sway,hipY,hipZ)).toArray();
      place(torsos,i,r,upper(0,1.11+bob,0),[1,.88, .89],torsoRotation);
      headRotation.copy(torsoRotation).multiply(rotation.setFromAxisAngle(up,(relaxing?.10:.22)*Math.sin(t*.33)));
      place(heads,i*4,r,upper(0,h-.14+bob,.012),[.123,.14,.123],headRotation);place(heads,i*4+3,r,upper(0,h-.29+bob,.012),[.057,.09,.057],torsoRotation);
      place(hairCaps,i,r,upper(0,h-.12+bob,.012),[1,1,1],headRotation);
      for(let side=0;side<2;side++){
        const sign=side?1:-1,hip=[sway+sign*.10,hipY,hipZ],ankle=[sign*.14,.10,side?.04:-.045],knee=elbow(hip,ankle,.405,.405,sign,true);
        bone(i*8+side*4,r,hip,knee,.061);bone(i*8+side*4+1,r,knee,ankle,.052);place(shoes,i*2+side,r,[sign*.14,.045,ankle[2]+.045],[1,1,1]);
        const shoulder=upper(sign*.185,1.36+bob,0),hand=relaxing?upper(sign*.235,.94+bob+.018*Math.sin(t*.5+side),.06+.025*Math.cos(t+side)):
          handsUp?upper(sign*(.27+.045*Math.sin(t+side)),1.68+bob+.09*Math.sin(t*.5+side),.10+.07*Math.cos(t+side)):
          groove?upper(sign*(.28+.045*Math.sin(t+side)),1.06+bob+.18*Math.sin(t+side*1.8),.25+.10*Math.cos(t*.5+side)):
          upper(sign*(.34+.06*Math.sin(t+side)),1.18+bob+.40*Math.sin(t*.5+side*1.6),.17+.12*Math.cos(t+side)),arm=elbow(shoulder,hand,.31,.29,sign);
        bone(i*8+side*4+2,r,shoulder,arm,.049);bone(i*8+side*4+3,r,arm,hand,.043);place(heads,i*4+side+1,r,hand,[.048,.06,.047]);
      }
    }
    meshes.forEach(m=>m.instanceMatrix.needsUpdate=true);
    costumes.update(heads,4,torsos);
  }
  pose();
  return {group,
    setHalloween:(active:boolean)=>{costumes.setActive(active);residents.forEach((_,i)=>{const c=new THREE.Color((active?['#3c2055','#b45618','#181827','#701f44']:coats)[i%(active?4:coats.length)]);torsos.setColorAt(i,c);for(let j=0;j<8;j++)limbs.setColorAt(i*8+j,c);});torsos.instanceColor!.needsUpdate=limbs.instanceColor!.needsUpdate=true;pose();},
    update:(delta:number,reducedMotion=false,bpm=96)=>{if(disposed||!group.visible||reducedMotion)return;const dt=THREE.MathUtils.clamp(delta,0,.05);elapsed+=dt;phase+=dt*bpm/60*CLUB_DANCE_SPEED;pose();},
    snapshot:()=>({selectedCount:residents.length,count:group.visible?residents.length:0,active:group.visible,costumes:costumes.snapshot(),beatPhase:phase,speedMultiplier:CLUB_DANCE_SPEED,terraceDancingCount:group.visible?terraceDancers.length:0,relaxingCount:group.visible?relaxed.length:0,roofDancingCount:group.visible?roofDancers.length:0,drawCalls:meshes.length,residents:residents.map(r=>({id:r.id,level:r.level,area:r.area,activity:r.activity,position:r.position.toArray(),height:r.height,heading:r.heading,danceStyle:r.danceStyle,tempo:r.tempo}))}),
    dispose:()=>{if(disposed)return;disposed=true;costumes.dispose();meshes.forEach(m=>{m.dispose();m.geometry.dispose();});materials.forEach(m=>m.dispose());},
  };
}
