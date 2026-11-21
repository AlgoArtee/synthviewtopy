import * as THREE from 'three';
import type {CityMallResident,CityMallResidentMotion} from './osCityMallVisitors';
import type {CityMallLift} from './osCityMallLifts';
import type {CityStandingResident} from './osCityStandingResidents';
import {createCityPedestrianRouter,type CityPedestrianObstacle} from './osCityPedestrianRouting';
import {CITY_MALL_DOOR_Z} from './osCityMall';

export const CITY_MALL_RESIDENTS_KEY='north-city-data-mall-residents-v1';
const MINUTE=60000,HOUR=60*MINUTE;
type Phase='browsing'|'toLift'|'liftOut'|'exiting'|'plaza'|'returning'|'liftIn'|'fromLift';
export interface CityMallResidentServices{
  getResidents:()=>CityMallResident[];
  setMotionSampler:(sample:(id:number)=>CityMallResidentMotion|undefined)=>void;
  resumeResident:(id:number,position:THREE.Vector3,heading:number)=>void;
  lifts:CityMallLift[];liftReady:(id:number)=>boolean;requestLifts:(ids:Iterable<number>)=>void;
}
interface Options{
  center:THREE.Vector3;obstacles:CityPedestrianObstacle[];plazaResidents:CityStandingResident[];
  mall:CityMallResidentServices;supportHeight:(x:number,z:number)=>number;doorReady:()=>boolean;
  peers:()=>{id:number;position:THREE.Vector3}[];walkingPaths?:THREE.Vector3[][];
  now?:()=>number;random?:()=>number;storage?:Storage|null;
}
interface Saved{
  id:number;phase:Phase;deadline:number;dwellMs:number;plazaStayMs:number;cycles:number;
  target:number[];home:number[];homeHeading:number;
}
interface Resident extends Saved{
  descriptor:CityMallResident;position:THREE.Vector3;heading:number;route:THREE.Vector3[];lengths:number[];
  distance:number;totalDistance:number;transfer:number;retryAt:number;blockedSeconds:number;
}

/** The original 42 gallery identities use lifts, street doors and reserved plaza spaces. */
export function createCityMallResidentTraffic(options:Options){
  const c=options.center,now=options.now??Date.now,random=options.random??Math.random,start=now(),mall=options.mall;
  const descriptors=mall.getResidents(),floor=c.y-.018;
  const toLocal=(p:THREE.Vector3)=>new THREE.Vector3(p.z-c.z,p.y-c.y,c.x-p.x);
  const toDistrict=(p:THREE.Vector3)=>new THREE.Vector3(c.x-p.z,c.y+p.y,c.z+p.x);
  const point=(x:number,z:number)=>new THREE.Vector3(x,options.supportHeight(c.x-z,c.z+x)-c.y,z);
  const approach=(leaving:boolean)=>point(leaving?3.5:-3.5,10.8);
  const portal=(id:number)=>mall.lifts[id];
  const inside=(id:number)=>{const p=portal(id);return new THREE.Vector3(p.x,p.y,p.insideZ);};
  const entranceRegion=(p:THREE.Vector3)=>Math.abs(p.x)<5.4&&p.z>4.6&&p.z<14;
  let storage:Storage|null=options.storage??null;
  if(options.storage===undefined)try{storage=window.localStorage;}catch{/* Visits remain usable in memory. */}
  const allowed:Phase[]=['browsing','toLift','liftOut','exiting','plaza','returning','liftIn','fromLift'];
  let saved:Saved[]=[];
  try{
    const data=JSON.parse(storage?.getItem(CITY_MALL_RESIDENTS_KEY)??'null');
    if(data?.version===1&&Array.isArray(data.residents)&&data.residents.length===descriptors.length
      &&new Set(data.residents.map((v:Saved)=>v.id)).size===descriptors.length
      &&data.residents.every((v:Saved)=>Number.isInteger(v.id)&&!!descriptors[v.id]&&allowed.includes(v.phase)
        &&[v.deadline,v.dwellMs,v.plazaStayMs,v.cycles,v.homeHeading].every(Number.isFinite)
        &&v.deadline>=0&&v.cycles>=0&&Number.isInteger(v.cycles)&&v.dwellMs>=2*HOUR&&v.dwellMs<=3*HOUR
        &&v.plazaStayMs>=15*MINUTE&&v.plazaStayMs<=45*MINUTE&&Array.isArray(v.target)&&v.target.length===3&&v.target.every(Number.isFinite)
        &&Array.isArray(v.home)&&v.home.length===3&&v.home.every(Number.isFinite)
        &&Math.abs(v.home[1]-descriptors[v.id].lane.y)<.01
        &&Math.abs(v.home[0]-descriptors[v.id].lane.x)<=descriptors[v.id].lane.halfLength+descriptors[v.id].lane.radius
        &&Math.abs(v.home[2]-descriptors[v.id].lane.z)<=descriptors[v.id].lane.radius))saved=data.residents;
  }catch{/* Discard malformed saves without affecting the established plaza visitors. */}
  const restored=saved.length>0,bySaved=new Map(saved.map(v=>[v.id,v]));
  const obstacles=[...options.obstacles,...options.plazaResidents.map(r=>({x:r.position.x,z:r.position.z,halfWidth:.34,halfDepth:.34}))];
  const targets:THREE.Vector3[]=[];let seed=847129;
  const layoutRandom=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const targetClear=(p:THREE.Vector3)=>p.x>8&&p.x<80&&p.z>-75&&p.z<40
    &&!obstacles.some(o=>Math.abs(p.x-o.x)<o.halfWidth+.9&&Math.abs(p.z-o.z)<o.halfDepth+.9)
    &&!targets.some(q=>q.distanceTo(p)<2.4)
    &&!options.walkingPaths?.some(path=>path.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<1.15))
    &&[approach(false),approach(true)].every(q=>toDistrict(q).distanceTo(p)>3.5);
  for(const d of descriptors){
    const old=bySaved.get(d.id);let p=old?new THREE.Vector3(...old.target as [number,number,number]):undefined;
    if(!p||!targetClear(p)){
      p=undefined;for(let attempt=0;attempt<50000;attempt++){
        const q=new THREE.Vector3(attempt<10000?50+layoutRandom()*28:12+layoutRandom()*67,floor,attempt<10000?-26+layoutRandom()*48:-72+layoutRandom()*108);
        if(targetClear(q)){p=q;break;}
      }
    }
    if(!p)throw new Error('No clear plaza space for Data Mall resident '+d.id);
    p.y=floor;targets.push(p);
  }
  const plazaObstacles=targets.map(p=>({x:p.x,z:p.z,halfWidth:.55,halfDepth:.55}));
  const router=createCityPedestrianRouter(obstacles,[...targets,...options.plazaResidents.map(r=>r.position),toDistrict(approach(false)),toDistrict(approach(true))],floor);
  const residents:Resident[]=descriptors.map(d=>{
    const old=bySaved.get(d.id),home=old?.home??d.position.toArray();let phase=old?.phase??'browsing';
    if(phase==='toLift'||phase==='liftOut')phase='liftOut';
    if(phase==='liftIn'||phase==='fromLift')phase='returning';
    const position=phase==='plaza'||phase==='returning'?toLocal(targets[d.id]):phase==='liftOut'||phase==='exiting'?inside(31):new THREE.Vector3(...home as [number,number,number]);
    return{id:d.id,phase,deadline:old?.deadline??start+(d.id===0?20+random()*20:60+random()*5340)*1000,
      dwellMs:old?.dwellMs??(2+random())*HOUR,plazaStayMs:old?.plazaStayMs??(15+random()*30)*MINUTE,cycles:old?.cycles??0,
      target:targets[d.id].toArray(),home,homeHeading:old?.homeHeading??d.heading,descriptor:d,position,heading:d.heading,
      route:[],lengths:[],distance:0,totalDistance:0,transfer:1,retryAt:0,blockedSeconds:0};
  });
  let lastNow=start,motionSeconds=0,nextDispatchAt=start,owner:number|null=null,disposed=false,lastSave=start;
  const events:{id:number;kind:string;at:number}[]=[];
  const record=(kind:string,v:Resident)=>{events.push({id:v.id,kind,at:lastNow});if(events.length>168)events.shift();};
  const save=()=>{try{storage?.setItem(CITY_MALL_RESIDENTS_KEY,JSON.stringify({version:1,residents:residents.map(({id,phase,deadline,dwellMs,plazaStayMs,cycles,target,home,homeHeading})=>({id,phase,deadline,dwellMs,plazaStayMs,cycles,target,home,homeHeading}))}));lastSave=lastNow;}catch{/* Keep travelling when storage is unavailable. */}};
  const extras=(v:Resident)=>plazaObstacles.filter((_,i)=>i!==v.id);
  function route(v:Resident,points:THREE.Vector3[]){
    v.route=points.filter((p,i)=>i===0||p.distanceTo(points[i-1])>1e-6);v.lengths=[0];
    for(let i=1;i<v.route.length;i++)v.lengths.push(v.lengths[i-1]+v.route[i].distanceTo(v.route[i-1]));
    v.distance=0;v.position.copy(v.route[0]);
  }
  function acquire(v:Resident){
    if(owner===v.id)return true;if(owner!==null)return false;
    if(options.peers().some(p=>entranceRegion(toLocal(p.position))))return false;
    owner=v.id;return true;
  }
  function streetRoute(v:Resident,returning:boolean,startPosition?:THREE.Vector3){
    const ground=v.descriptor.laneIndex===30,side=ground?(v.home[0]<0?-3.5:3.5):returning?-3.5:3.5;
    const outside=toDistrict(point(side,10.8)),target=targets[v.id];
    const path=router.route(returning?target:outside,returning?outside:target,extras(v));
    if(!path){if(owner===v.id)owner=null;v.retryAt=lastNow+15000;return false;}
    const points=path.map(toLocal);
    if(returning){
      if(ground)points.push(point(side,6.1),new THREE.Vector3(...v.home as [number,number,number]));
      else points.push(inside(30));
    }else if(startPosition)points.unshift(startPosition.clone(),point(side,6.1));
    else if(ground)points.unshift(point(side,6.1));
    else points.unshift(inside(31));
    route(v,points);v.phase=returning?'returning':'exiting';return true;
  }
  function beginDeparture(v:Resident){
    const d=mall.getResidents()[v.id];v.home=d.position.toArray();v.homeHeading=d.heading;v.position.copy(d.position);
    v.plazaStayMs=(15+random()*30)*MINUTE;
    if(d.laneIndex===30){if(!acquire(v)||!streetRoute(v,false,d.position))return false;}
    else{
      const p=portal(d.laneIndex);
      route(v,[d.position.clone(),new THREE.Vector3(p.x,d.lane.y,d.lane.z),inside(p.id)]);v.phase='toLift';
    }
    record('departed-gallery',v);save();return true;
  }
  function resume(v:Resident){
    mall.resumeResident(v.id,new THREE.Vector3(...v.home as [number,number,number]),v.homeHeading);
    v.phase='browsing';v.cycles++;v.dwellMs=(2+random())*HOUR;v.deadline=lastNow+v.dwellMs;
    if(owner===v.id)owner=null;record('resumed-browsing',v);save();
  }
  function rerouteAround(v:Resident,others:THREE.Vector3[]){
    const returning=v.phase==='returning',ground=v.descriptor.laneIndex===30,side=ground?(v.home[0]<0?-3.5:3.5):returning?-3.5:3.5;
    const end=returning?toDistrict(point(side,10.8)):targets[v.id];
    const dynamic=others.filter(p=>p.distanceToSquared(v.position)<64).map(p=>{const q=toDistrict(p);return{x:q.x,z:q.z,halfWidth:.18,halfDepth:.18};});
    const path=router.route(toDistrict(v.position),end,[...extras(v),...dynamic]);if(!path)return;
    const points=path.map(toLocal);
    if(returning){if(ground)points.push(point(side,6.1),new THREE.Vector3(...v.home as [number,number,number]));else points.push(inside(30));}
    route(v,points);v.blockedSeconds=0;
  }
  function move(v:Resident,dt:number){
    const length=v.lengths.at(-1);if(length===undefined||v.route.length<2)return;
    const distance=Math.min(length,v.distance+(.80+v.descriptor.baseSpeed*.4)*dt);
    let segment=1;while(segment<v.lengths.length-1&&v.lengths[segment]<distance)segment++;
    const a=v.route[segment-1],b=v.route[segment],p=a.clone().lerp(b,(distance-v.lengths[segment-1])/(v.lengths[segment]-v.lengths[segment-1]||1));
    const street=v.phase==='exiting'||v.phase==='returning';
    if(street){
      p.y=options.supportHeight(c.x-p.z,c.z+p.x)-c.y;
      // An exiting resident releases the lobby once clear of the street steps.
      if(v.phase==='exiting'&&p.z>9.4&&owner===v.id)owner=null;
      if(entranceRegion(p)&&!(v.phase==='exiting'&&p.z>9.4)&&!acquire(v))return;
      if(!options.doorReady()&&(v.position.z-CITY_MALL_DOOR_Z)*(p.z-CITY_MALL_DOOR_Z)<=0)return;
      const lobby=portal(v.phase==='exiting'?31:30);
      if(v.descriptor.laneIndex!==30&&!mall.liftReady(lobby.id)&&(v.position.z-lobby.frontZ)*(p.z-lobby.frontZ)<=0)return;
      const others=[...options.peers().map(o=>toLocal(o.position)),...residents.filter(o=>o!==v&&['exiting','plaza','returning'].includes(o.phase)).map(o=>o.position)];
      if(others.some(o=>o.distanceToSquared(p)<.95**2&&o.distanceToSquared(p)<o.distanceToSquared(v.position))){
        v.blockedSeconds+=dt;if(v.blockedSeconds>1&&(!entranceRegion(v.position)||v.position.z>9.4)){v.blockedSeconds=0;rerouteAround(v,others);}return;
      }
      v.blockedSeconds=0;
    }else{
      const lift=portal(v.descriptor.laneIndex);
      if(!mall.liftReady(lift.id)&&(v.position.z-lift.frontZ)*(p.z-lift.frontZ)<=0)return;
    }
    if(residents.some(o=>o!==v&&!['browsing','liftOut','liftIn'].includes(o.phase)&&o.position.distanceToSquared(p)<.8**2
      &&o.position.distanceToSquared(p)<o.position.distanceToSquared(v.position)
      &&(o.id<v.id||o.phase==='plaza')))return;
    v.totalDistance+=Math.max(0,distance-v.distance);v.distance=distance;v.position.copy(p);v.heading=Math.atan2(b.x-a.x,b.z-a.z);
    if(owner===v.id&&!entranceRegion(v.position))owner=null;
    if(distance===length){
      if(v.phase==='toLift'){v.phase='liftOut';v.transfer=7+portal(v.descriptor.laneIndex).level*2.8;}
      else if(v.phase==='exiting'){v.phase='plaza';v.deadline=lastNow+v.plazaStayMs;if(owner===v.id)owner=null;record('reached-plaza',v);}
      else if(v.phase==='returning'){
        if(v.descriptor.laneIndex===30)resume(v);
        else{v.phase='liftIn';v.transfer=7+portal(v.descriptor.laneIndex).level*2.8;if(owner===v.id)owner=null;}
      }else if(v.phase==='fromLift')resume(v);
      save();
    }
  }
  for(const v of residents){if(v.phase==='exiting')v.phase='liftOut';if(v.phase==='returning'){v.phase='plaza';v.deadline=Math.min(v.deadline,start);}}
  function requestedLifts(){
    const ids=new Set<number>();for(const v of residents){
      if(v.phase==='toLift'||v.phase==='fromLift')ids.add(v.descriptor.laneIndex);
      if(v.phase==='exiting'||v.phase==='liftOut'&&v.transfer<2)ids.add(31);
      if(v.phase==='returning')ids.add(30);
    }return ids;
  }
  const onHide=()=>save();window.addEventListener('pagehide',onHide);save();
  return{
    plazaObstacles,
    update(delta:number,reducedMotion=false){
      if(disposed)return;lastNow=Math.max(lastNow,now());if(reducedMotion||document.hidden)return;
      const dt=THREE.MathUtils.clamp(delta,0,.05);motionSeconds+=dt;
      if(lastNow>=nextDispatchAt&&residents.filter(v=>!['browsing','plaza'].includes(v.phase)).length<6){
        const due=residents.filter(v=>['browsing','plaza'].includes(v.phase)&&v.deadline<=lastNow&&v.retryAt<=lastNow).sort((a,b)=>a.deadline-b.deadline)[0];
        if(due){const success=due.phase==='browsing'?beginDeparture(due):streetRoute(due,true);
          if(success){if(due.phase==='returning'){record('returning',due);save();}nextDispatchAt=lastNow+(12+random()*12)*1000;}}
      }
      for(const v of residents){
        if(v.phase==='liftOut'||v.phase==='liftIn'){
          v.transfer=Math.max(0,v.transfer-dt);if(v.transfer===0){
            if(v.phase==='liftOut'){if(v.retryAt<=lastNow&&acquire(v))streetRoute(v,false);}
            else{const p=portal(v.descriptor.laneIndex);route(v,[inside(p.id),new THREE.Vector3(p.x,p.y,v.descriptor.lane.z),new THREE.Vector3(...v.home as [number,number,number])]);v.phase='fromLift';save();}
          }
        }else if(['toLift','exiting','returning','fromLift'].includes(v.phase))move(v,dt);
      }
      mall.requestLifts(requestedLifts());if(lastNow-lastSave>30000)save();
    },
    sample(id:number):CityMallResidentMotion|undefined{
      const v=residents[id];if(!v||v.phase==='browsing')return;
      const street=['exiting','plaza','returning'].includes(v.phase);
      return{position:v.position,heading:v.heading,walking:v.phase!=='plaza',hidden:v.phase==='liftOut'||v.phase==='liftIn',gait:v.totalDistance*8.8+id*1.73,phase:v.phase,
        supportHeight:street?(x,z)=>options.supportHeight(c.x-z,c.z+x)-c.y:()=>v.descriptor.lane.y};
    },
    canAdvance:(from:THREE.Vector3,to:THREE.Vector3)=>{
      const p=toLocal(to),old=toLocal(from);if(owner!==null&&entranceRegion(p))return false;
      return !residents.some(v=>['exiting','plaza','returning'].includes(v.phase)&&v.position.distanceToSquared(p)<.95**2&&v.position.distanceToSquared(p)<v.position.distanceToSquared(old));
    },
    wantsDoor:()=>residents.some(v=>['exiting','returning'].includes(v.phase)&&entranceRegion(v.position)),
    snapshot:()=>{const current=mall.getResidents();return({targetCount:residents.length,timeBasis:'real wall-clock hours',insideHours:[2,3],plazaMinutes:[15,45],restored,now:lastNow,motionSeconds,entranceOwner:owner,
      browsingCount:residents.filter(v=>v.phase==='browsing').length,plazaCount:residents.filter(v=>v.phase==='plaza').length,
      transitCount:residents.filter(v=>v.phase==='liftOut'||v.phase==='liftIn').length,events:events.map(e=>({...e})),
      residents:residents.map(v=>({id:v.id,identity:'mall-resident-'+v.id,phase:v.phase,level:v.descriptor.laneIndex===30?0:portal(v.descriptor.laneIndex).level,
        localPosition:(v.phase==='browsing'?current[v.id].position:v.position).toArray(),position:toDistrict(v.phase==='browsing'?current[v.id].position:v.position).toArray(),
        target:v.target,home:v.home,deadline:v.deadline,dwellMs:v.dwellMs,plazaStayMs:v.plazaStayMs,cycles:v.cycles,visible:v.phase!=='liftOut'&&v.phase!=='liftIn',route:v.route.map(p=>p.toArray())}))});},
    dispose(){if(disposed)return;save();disposed=true;window.removeEventListener('pagehide',onHide);},
  };
}
