import * as THREE from 'three';
import type { createCityNeonAtmosphere } from './osCityNeonAtmosphere';
import { getCityWeatherPreset, type OsCityWeather, type CityTimeOfDay, type CitySeason } from './osCityWeather';
import {createCityHalloweenCostumes} from './osCityHalloweenCostumes';

export interface CityStandingResident {
  id:number; area:'plaza'|'park'; position:THREE.Vector3; height:number; heading:number;
  seat?:{chipId:string;surfaceY:number};
  socialGroup?:string;
}
export interface CityResidentMotion{
  position:THREE.Vector3;heading:number;walking:boolean;hidden:boolean;foldUmbrella:boolean;gait:number;
  supportHeight:(x:number,z:number)=>number;
}

/** Slow silhouette-changing idle poses with independently timed gestures and grounded feet. */
export function createOsCityStandingResidents(residents:CityStandingResident[],neon:ReturnType<typeof createCityNeonAtmosphere>,sampleMotion?:(id:number)=>CityResidentMotion|undefined){
  const group=new THREE.Group();group.name='City residents · quiet standing activity';
  const material=(name:string,emissive:string,roughness=.92)=>{
    const m=new THREE.MeshStandardMaterial({color:'#ffffff',emissive,emissiveIntensity:.12,roughness,metalness:.02});m.name='Idle residents · '+name;
    return neon.register(m,'surface',m.name);
  };
  const cloth=material('coats','#101e29'),skin=material('skin','#6b5142',.87),hair=material('hair','#10151b');
  const dark=material('shoes and umbrellas','#09121a',.74),silver=material('umbrella shafts','#283b45',.38);
  dark.color.set('#10212c');silver.color.set('#8393a0');
  const meshes:THREE.InstancedMesh[]=[],count=residents.length;
  const bounds=new THREE.Box3().setFromPoints(residents.map(r=>r.position)).expandByScalar(2.7).getBoundingSphere(new THREE.Sphere());
  function instances(name:string,geometry:THREE.BufferGeometry,mat:THREE.Material,n:number){
    const mesh=new THREE.InstancedMesh(geometry,mat,n);mesh.name='Idle residents · '+name;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.boundingSphere=bounds;
    group.add(mesh);meshes.push(mesh);return mesh;
  }
  const torsos=instances('breathing coats',new THREE.CapsuleGeometry(.16,.4,2,6),cloth,count);
  const heads=instances('heads and hands',new THREE.SphereGeometry(1,7,5),skin,count*4);
  const hairCaps=instances('fitted hair',new THREE.SphereGeometry(.128,7,4,0,Math.PI*2,0,Math.PI*.60),hair,count);
  const limbs=instances('resting arms and legs',new THREE.CylinderGeometry(1,1,1,5),cloth,count*8);
  const shoes=instances('planted shoes',new THREE.BoxGeometry(.13,.09,.24),dark,count*2);
  const umbrellaCount=residents.filter(r=>r.id%7===0).length;
  const umbrellas=instances('rain umbrellas',new THREE.SphereGeometry(.64,10,4,0,Math.PI*2,0,Math.PI*.42),dark,umbrellaCount);
  const stems=instances('held umbrella shafts',new THREE.CylinderGeometry(1,1,1,5),silver,umbrellaCount);
  const skinColors=['#ae907b','#75584a','#cfac90'],hairColors=['#101824','#30251f','#756b63','#45334b'];
  const costumes=createCityHalloweenCostumes(count);group.add(costumes.group);
  residents.forEach((r,i)=>{
    const color=new THREE.Color(r.id%5?'#0d1b26':'#2c414c');torsos.setColorAt(i,color);
    for(let n=0;n<8;n++)limbs.setColorAt(i*8+n,color);
    for(let n=0;n<4;n++)heads.setColorAt(i*4+n,new THREE.Color(skinColors[r.id%3]));
    hairCaps.setColorAt(i,new THREE.Color(hairColors[r.id%4]));
  });
  const up=new THREE.Vector3(0,1,0),root=new THREE.Quaternion(),local=new THREE.Quaternion(),orientation=new THREE.Quaternion();
  const matrix=new THREE.Matrix4(),position=new THREE.Vector3(),scale=new THREE.Vector3(),a=new THREE.Vector3(),b=new THREE.Vector3(),direction=new THREE.Vector3();
  const euler=new THREE.Euler(),identity=new THREE.Quaternion();
  const upper=new THREE.Quaternion(),headRotation=new THREE.Quaternion(),upperPosition=new THREE.Vector3();
  const jointAxis=new THREE.Vector3(),jointBend=new THREE.Vector3(),jointPosition=new THREE.Vector3();
  let hipX=0,hipY=0,hipZ=0,bodyLift=0;
  let elapsed=0,disposed=false,hiddenResident=false;
  function place(mesh:THREE.InstancedMesh,index:number,r:CityStandingResident,x:number,y:number,z:number,sx=1,sy=1,sz=1,rotation=identity){
    position.set(x,y,z).applyQuaternion(root).add(r.position);orientation.copy(root).multiply(rotation);scale.set(sx,sy,sz);
    if(hiddenResident)scale.setScalar(0);matrix.compose(position,orientation,scale);mesh.setMatrixAt(index,matrix);
  }
  function bone(mesh:THREE.InstancedMesh,index:number,r:CityStandingResident,from:number[],to:number[],radius:number){
    a.fromArray(from);b.fromArray(to);direction.subVectors(b,a);const length=direction.length();
    local.setFromUnitVectors(up,direction.divideScalar(length)).premultiply(root);
    position.copy(a).add(b).multiplyScalar(.5).applyQuaternion(root).add(r.position);
    scale.set(radius,length,radius);if(hiddenResident)scale.setScalar(0);matrix.compose(position,local,scale);mesh.setMatrixAt(index,matrix);
  }
  function upperPoint(x:number,y:number,z:number){
    return upperPosition.set(x,y-hipY+bodyLift,z).applyQuaternion(upper).add(a.set(hipX,hipY,hipZ)).toArray();
  }
  // Two fixed-length arm bones follow each wrist without stretching as it rises.
  function elbowFor(shoulder:number[],hand:number[],sign:number,upperLength:number,lowerLength:number,walking=false){
    a.fromArray(shoulder);b.fromArray(hand);jointAxis.subVectors(b,a);
    const distance=THREE.MathUtils.clamp(jointAxis.length(),.08,upperLength+lowerLength-.001);jointAxis.normalize();
    b.copy(a).addScaledVector(jointAxis,distance);b.toArray(hand);
    jointBend.set(sign*(walking?.14:.8),walking?-.12:-.2,walking?-1:-.6).addScaledVector(jointAxis,-jointBend.dot(jointAxis)).normalize();
    const along=(upperLength*upperLength-lowerLength*lowerLength+distance*distance)/(2*distance);
    return jointPosition.copy(a).addScaledVector(jointAxis,along).addScaledVector(jointBend,Math.sqrt(Math.max(0,upperLength*upperLength-along*along))).toArray();
  }
  function pose(){
    let umbrella=0;
    residents.forEach((home,i)=>{
      const motion=sampleMotion?.(home.id),walking=motion?.walking??false;
      const r=motion?{...home,position:motion.position,heading:motion.heading}:home;
      hiddenResident=motion?.hidden??false;
      const phase=r.id*2.399963,pace=.32+(r.id%11)*.018,h=r.height;
      const shift=walking?0:.075*Math.sin(elapsed*pace+phase),breath=.009*Math.sin(elapsed*(.92+(r.id%7)*.045)+phase*.73);
      const settle=walking?0:.028*Math.sin(elapsed*pace*.71+phase*1.31),look=walking?0:.42*Math.sin(elapsed*(.27+(r.id%5)*.023)+phase);
      root.setFromAxisAngle(up,r.heading);
      const seated=!!r.seat;
      bodyLift=seated?r.seat!.surfaceY-r.position.y+.058-h*.43:0;
      hipX=seated?0:shift;hipY=h*.43+bodyLift;hipZ=seated?0:settle;
      upper.setFromEuler(euler.set(walking?.035:(seated?.10:0)+(seated?.02:.035)*Math.sin(elapsed*.28+phase),walking?0:(seated?.12:.22)*Math.sin(elapsed*.24+phase*.8),walking?.018*Math.sin(motion!.gait):-(seated?.025:.085)*Math.sin(elapsed*pace+phase)));
      let p=upperPoint(0,h*.62+breath,0);
      place(torsos,i,r,p[0],p[1],p[2],1+breath,h*.40/.72,.84,upper);
      headRotation.copy(upper).multiply(local.setFromEuler(euler.set(.075*Math.sin(elapsed*.34+phase),look,0)));
      p=upperPoint(0,h-.13+breath,.012);place(heads,i*4,r,p[0],p[1],p[2],.118,.13,.118,headRotation);
      p=upperPoint(0,h-.27+breath,.012);place(heads,i*4+3,r,p[0],p[1],p[2],.055,.09,.055,upper);
      p=upperPoint(0,h-.118+breath,.012);place(hairCaps,i,r,p[0],p[1],p[2],1,1,1,headRotation);
      for(let side=0;side<2;side++){
        const sign=side?1:-1,gait=(motion?.gait??0)+side*Math.PI,footZ=walking?.27*Math.sin(gait):side?.045:-.025;
        let footLift=walking?.10*Math.max(0,Math.cos(gait)):0;
        if(walking&&motion){
          const sin=Math.sin(r.heading),cos=Math.cos(r.heading);let support=-Infinity;
          for(const x of [-.065,.065])for(const z of [-.12,-.06,0,.06,.12]){
            const lx=sign*.115+x,lz=footZ+.035+z;
            support=Math.max(support,motion.supportHeight(r.position.x+cos*lx+sin*lz,r.position.z-sin*lx+cos*lz));
          }
          footLift+=support-r.position.y;
        }
        const hip=seated?[sign*.09,hipY,0]:[sign*.09+shift,h*.43,settle];
        // Knees clear the casing's projecting 0.3315 m electrical contacts.
        const knee=seated?[sign*.11,hipY,.48]:[sign*.108+shift*.45,h*.23+footLift*.45,walking?footZ*.52+.045:footZ+.025];
        const ankle=seated?[sign*.12,.09,.53]:[sign*.115,.09+footLift,footZ];
        bone(limbs,i*8+side*4,r,hip,knee,.058);bone(limbs,i*8+side*4+1,r,knee,ankle,.052);
        place(shoes,i*2+side,r,seated?sign*.12:sign*.115,.045+footLift,seated?.565:footZ+.035);
        const gesture=Math.pow(.5+.5*Math.sin(elapsed*(.28+(r.id%9)*.018)+phase+side*1.6),3)*(side===r.id%2?1:.35);
        const style=r.id%4,swing=.045*Math.sin(elapsed*.36+phase+side*2.1);
        const shoulder=upperPoint(sign*.18,h*.76+breath,0);
        const holdsUmbrella=r.id%7===0&&side===1;
        const hand=holdsUmbrella?upperPoint(.14,h*.64+breath,.12):walking?upperPoint(sign*.205,h*.45,.20*Math.sin(gait+Math.PI)):seated?upperPoint(sign*.16,h*.43+.08+breath+gesture*.10,.28+swing*.4):upperPoint(
          sign*(.235+gesture*(style===3?.16:.08)),h*.45+breath+gesture*(style===2?.38:.24),.045+swing+gesture*(style===1?.10:.24));
        const elbow=elbowFor(shoulder,hand,sign,h*.19,h*.18,walking);
        bone(limbs,i*8+side*4+2,r,shoulder,elbow,.049);bone(limbs,i*8+side*4+3,r,elbow,hand,.043);
        place(heads,i*4+side+1,r,hand[0],hand[1],hand[2],.048,.059,.047);
        if(holdsUmbrella){
          const top=[hand[0],h+.18+breath+bodyLift,hand[2]];
          const bodyHidden=hiddenResident;hiddenResident=bodyHidden||!!motion?.foldUmbrella;
          place(umbrellas,umbrella,r,top[0],top[1],top[2],1,.31,1);
          bone(stems,umbrella,r,hand,top,.011);hiddenResident=bodyHidden;umbrella++;
        }
      }
    });
    meshes.forEach(mesh=>{mesh.instanceMatrix.needsUpdate=true;});
    costumes.update(heads,4,torsos);
  }
  pose();
  return {group,
    setHalloween:(active:boolean)=>{costumes.setActive(active);residents.forEach((r,i)=>{const color=new THREE.Color(active?['#3c2055','#b45618','#181827','#701f44'][i%4]:r.id%5?'#0d1b26':'#2c414c');torsos.setColorAt(i,color);for(let j=0;j<8;j++)limbs.setColorAt(i*8+j,color);});torsos.instanceColor!.needsUpdate=limbs.instanceColor!.needsUpdate=true;pose();},
    update(delta:number,reducedMotion=false){if(disposed||reducedMotion)return;elapsed+=THREE.MathUtils.clamp(delta,0,.05);pose();},
    setWeather(weather:OsCityWeather,time:CityTimeOfDay,season:CitySeason){umbrellas.visible=stems.visible=getCityWeatherPreset(weather,time,season).precipitation==='rain';},
    snapshot:(area?:CityStandingResident['area'])=>({costumes:costumes.snapshot(),count:residents.filter(r=>!area||r.area===area).length,standingCount:residents.filter(r=>(!area||r.area===area)&&!r.seat).length,seatedCount:residents.filter(r=>(!area||r.area===area)&&r.seat).length,visibleCount:residents.filter(r=>(!area||r.area===area)&&!sampleMotion?.(r.id)?.hidden).length,animated:true,elapsedSeconds:elapsed,drawCalls:meshes.length,
      residents:residents.filter(r=>!area||r.area===area).map(r=>{const motion=sampleMotion?.(r.id);return{id:r.id,area:r.area,position:(motion?.position??r.position).toArray(),height:r.height,heading:motion?.heading??r.heading,pose:motion?.hidden?'inside':motion?.walking?'walking':r.seat?'seated':'standing',visible:!motion?.hidden,seat:r.seat,socialGroup:r.socialGroup};})}),
    dispose(){if(disposed)return;disposed=true;costumes.dispose();meshes.forEach(mesh=>mesh.dispose());},
  };
}
