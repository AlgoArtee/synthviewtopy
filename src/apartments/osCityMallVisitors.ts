import * as THREE from 'three';
import { createCityStreamClock } from './osCityStreamClock';

export interface CityMallVisitorLane {
  x:number; y:number; z:number; halfLength:number; radius:number;
  count:number; seed:number;
}
export interface CityMallResidentMotion {
  position:THREE.Vector3;heading:number;walking:boolean;hidden:boolean;gait:number;phase:string;
  supportHeight:(x:number,z:number)=>number;
}
export interface CityMallResident {
  id:number;laneIndex:number;lane:CityMallVisitorLane;position:THREE.Vector3;heading:number;height:number;baseSpeed:number;
}

/** Independent shopping strolls, confined between shop glazing and terrace rails. */
export function createOsCityMallVisitors(lanes:CityMallVisitorLane[],clothes:THREE.Material,skin:THREE.Material,dark:THREE.Material){
  const group=new THREE.Group();group.name='Data Mall · walking gallery visitors';
  const visitors=lanes.flatMap((lane,laneIndex)=>Array.from({length:lane.count},(_,i)=>{
    let seed=(lane.seed+1)*7919+(i+1)*104729;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    // Separate browsing areas leave personal space even when shoppers turn back.
    const span=lane.halfLength*2/lane.count;
    const minX=lane.x-lane.halfLength+i*span+.42,maxX=minX+span-.84;
    const point=()=>new THREE.Vector3(THREE.MathUtils.lerp(minX,maxX,random()),lane.y,lane.z+(random()-.5)*lane.radius*1.44);
    const start=point(),baseSpeed=.42+random()*.48;
    return {lane,laneIndex,random,point,minX,maxX,baseSpeed,height:1.45+random()*.20,
      position:start.clone(),heading:0,route:new THREE.QuadraticBezierCurve3(start,start.clone(),start.clone()),
      routeLength:0,duration:0,pause:0,legTime:0,completedDistance:0,distance:0,speed:0,routeCount:0,
    };
  }));
  function nextWalk(v:typeof visitors[number]){
    const start=v.route.v2.clone();let end=v.point();
    for(let attempt=0;attempt<8&&start.distanceTo(end)<1.25;attempt++)end=v.point();
    if(start.distanceTo(end)<1.25)end.x=start.x<(v.minX+v.maxX)/2?v.maxX:v.minX;
    const bend=v.point();bend.x=(start.x+end.x)/2;
    v.route=new THREE.QuadraticBezierCurve3(start,bend,end);v.route.arcLengthDivisions=32;
    v.routeLength=v.route.getLength();v.duration=v.routeLength/(v.baseSpeed*(.8+v.random()*.35));
    v.pause=.7+v.random()*3.2;v.routeCount++;
  }
  visitors.forEach(v=>{nextWalk(v);v.legTime=v.random()*v.duration;});
  const count=visitors.length,meshes:THREE.InstancedMesh[]=[];
  function instances(name:string,geometry:THREE.BufferGeometry,material:THREE.Material,n:number){
    const mesh=new THREE.InstancedMesh(geometry,material,n);mesh.name='Data Mall · '+name;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // All animated instances stay in the mall; avoid stale initial-pose bounds.
    mesh.frustumCulled=false;meshes.push(mesh);group.add(mesh);return mesh;
  }
  const torsos=instances('walking coats',new THREE.CapsuleGeometry(.16,.4,2,6),clothes,count);
  const heads=instances('walking faces and hands',new THREE.SphereGeometry(1,7,5),skin,count*3);
  const limbs=instances('articulated arms and legs',new THREE.CylinderGeometry(1,1,1,5),clothes,count*8);
  const shoes=instances('walking shoes',new THREE.BoxGeometry(.14,.10,.26),dark,count*2);
  const hair=instances('visitor hair',new THREE.SphereGeometry(.13,7,4,0,Math.PI*2,0,Math.PI*.54),dark,count);
  const coatColors=['#263541','#4c5660','#574553','#294d59','#6b6260','#384355'];
  const skinColors=['#c99e7e','#a57860','#76523e','#d7b595'];
  visitors.forEach((v,i)=>{
    const coat=new THREE.Color(coatColors[(i+v.lane.seed)%coatColors.length]);torsos.setColorAt(i,coat);
    for(let n=0;n<8;n++)limbs.setColorAt(i*8+n,coat);
    for(let n=0;n<3;n++)heads.setColorAt(i*3+n,new THREE.Color(skinColors[i%skinColors.length]));
  });
  // This clock deliberately stays at 1x: the circuit-speed control is unrelated to shoppers.
  const clock=createCityStreamClock(),root=new THREE.Quaternion(),localRotation=new THREE.Quaternion();
  let lastTime=0;
  let sampleMotion:((index:number)=>CityMallResidentMotion|undefined)|undefined;
  const position=new THREE.Vector3(),scale=new THREE.Vector3(),matrix=new THREE.Matrix4();
  const up=new THREE.Vector3(0,1,0),a=new THREE.Vector3(),b=new THREE.Vector3(),direction=new THREE.Vector3();
  function place(mesh:THREE.InstancedMesh,index:number,v:typeof visitors[number],x:number,y:number,z:number,sx=1,sy=1,sz=1){
    position.set(x,y,z).applyQuaternion(root).add(v.position);scale.set(sx,sy,sz);
    matrix.compose(position,root,scale);mesh.setMatrixAt(index,matrix);
  }
  function bone(index:number,v:typeof visitors[number],from:number[],to:number[],radius:number){
    a.set(...from as [number,number,number]);b.set(...to as [number,number,number]);
    direction.subVectors(b,a);const length=direction.length();
    localRotation.setFromUnitVectors(up,direction.divideScalar(length)).premultiply(root);
    position.copy(a).add(b).multiplyScalar(.5).applyQuaternion(root).add(v.position);
    scale.set(radius,length,radius);matrix.compose(position,localRotation,scale);limbs.setMatrixAt(index,matrix);
  }
  function update(elapsed:number,reducedMotion=false){
    const t=clock.step(elapsed,reducedMotion),delta=t-lastTime;lastTime=t;
    visitors.forEach((v,i)=>{
      const motion=sampleMotion?.(i);
      if(motion?.hidden){
        matrix.makeScale(0,0,0);for(const mesh of meshes){const perVisitor=mesh.count/count;for(let j=0;j<perVisitor;j++)mesh.setMatrixAt(i*perVisitor+j,matrix);}return;
      }
      if(!motion){
      v.legTime+=delta;
      while(v.legTime>=v.duration+v.pause){
        v.legTime-=v.duration+v.pause;v.completedDistance+=v.routeLength;nextWalk(v);
      }
      // Ease into each destination, pause to browse, then choose a fresh walk.
      const phase=Math.min(1,v.legTime/v.duration),progress=(1-Math.cos(Math.PI*phase))/2;
      v.route.getPointAt(progress,v.position);v.route.getTangentAt(progress,direction);
      const heading=Math.atan2(direction.x,direction.z);
      const turn=THREE.MathUtils.euclideanModulo(heading-v.heading+Math.PI,Math.PI*2)-Math.PI;
      v.heading=t===0?heading:v.heading+turn*(1-Math.exp(-delta*7));
      v.distance=v.completedDistance+progress*v.routeLength;
      v.speed=phase===1?0:v.routeLength/v.duration*Math.PI/2*Math.sin(Math.PI*phase);
      }
      const pose=motion?{...v,position:motion.position,heading:motion.heading}:v;
      root.setFromAxisAngle(up,pose.heading);
      const h=v.height,gait=motion?.gait??v.distance*8.8+i*1.73,weight=motion?(motion.walking?1:0):Math.min(1,v.speed/.45),bob=.012*(1-Math.cos(gait*2))*weight;
      place(torsos,i,pose,0,h*.61+bob,0,1,h*.38/.72,.78);
      place(heads,i*3,pose,0,h-.135+bob,.015,.125,.135,.12);
      place(hair,i,pose,0,h-.13+bob,.015);
      for(let side=0;side<2;side++){
        const sign=side?1:-1,swing=Math.sin(gait+side*Math.PI)*weight;
        let lift=Math.max(0,Math.cos(gait+side*Math.PI))*.085*weight;
        if(motion){
          let support=-Infinity;const sin=Math.sin(pose.heading),cos=Math.cos(pose.heading);
          for(const x of [-.07,.07])for(const z of [-.13,0,.13]){
            const lx=sign*.10+x,lz=swing*.23+.045+z;
            support=Math.max(support,motion.supportHeight(pose.position.x+cos*lx+sin*lz,pose.position.z-sin*lx+cos*lz));
          }
          lift+=support-pose.position.y;
        }
        const hip=[sign*.095,h*.43+bob,0],knee=[sign*.10,h*.23+lift*.45,swing*.12+.035],ankle=[sign*.10,.09+lift,swing*.23];
        bone(i*8+side*4,pose,hip,knee,.066);bone(i*8+side*4+1,pose,knee,ankle,.055);
        const shoulder=[sign*.19,h*.75+bob,0],elbow=[sign*.225,h*.59+bob,-swing*.12],hand=[sign*.23,h*.45+bob,.035-swing*.19];
        bone(i*8+side*4+2,pose,shoulder,elbow,.052);bone(i*8+side*4+3,pose,elbow,hand,.045);
        place(heads,i*3+side+1,pose,hand[0],hand[1],hand[2],.05,.063,.05);
        place(shoes,i*2+side,pose,ankle[0],.05+lift,ankle[2]+.045);
      }
    });
    meshes.forEach(mesh=>{mesh.instanceMatrix.needsUpdate=true;});
  }
  update(0);
  return {group,count,update,
    setMotionSampler(sample:typeof sampleMotion){sampleMotion=sample;},
    getResidents:():CityMallResident[]=>visitors.map((v,id)=>({id,laneIndex:v.laneIndex,lane:v.lane,position:v.position.clone(),heading:v.heading,height:v.height,baseSpeed:v.baseSpeed})),
    resumeResident(id:number,position:THREE.Vector3,heading:number){const v=visitors[id];if(!v)return;v.position.copy(position);v.heading=heading;v.route.v2.copy(position);nextWalk(v);v.legTime=0;v.speed=0;},
    snapshot:()=>({count,visibleCount:visitors.filter((_,i)=>!sampleMotion?.(i)?.hidden).length,animated:true,elapsedSeconds:clock.snapshot().elapsedSeconds,
    lanes:lanes.map(lane=>({...lane})),positions:visitors.map((v,i)=>(sampleMotion?.(i)?.position??v.position).toArray()),drawCalls:meshes.length,
    walkers:visitors.map((v,i)=>({id:i,visible:!sampleMotion?.(i)?.hidden,phase:sampleMotion?.(i)?.phase??'browsing',baseSpeed:v.baseSpeed,speed:v.speed,paused:v.legTime>=v.duration,distance:v.distance,routeCount:v.routeCount,destination:v.route.v2.toArray(),heading:sampleMotion?.(i)?.heading??v.heading}))}),
    dispose:()=>meshes.forEach(mesh=>mesh.dispose())};
}
