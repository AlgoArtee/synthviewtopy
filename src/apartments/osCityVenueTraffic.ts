import * as THREE from 'three';
import type {CityStandingResident,CityResidentMotion} from './osCityStandingResidents';
import {createCityPedestrianRouter,type CityPedestrianObstacle} from './osCityPedestrianRouting';

const HOUR=3600000;
type VisitState='plaza'|'arriving'|'inside'|'leaving';
interface SavedVisit{id:number;state:VisitState;dueAt:number;insideAt:number;leaveAt:number;dwellMs:number;cycles:number}
interface Visit extends SavedVisit{
  home:CityStandingResident;position:THREE.Vector3;tangent:THREE.Vector3;route:THREE.Vector3[];
  lengths:number[];distance:number;started:number;retryAt:number;speed:number;
}
export interface CityVenueTrafficOptions{
  center:THREE.Vector3;obstacles:CityPedestrianObstacle[];
  supportHeight:(x:number,z:number)=>number;doorReady:()=>boolean;
  storageKey:string;excludedIds?:ReadonlySet<number>;
  entrance:{approach:(leaving:boolean)=>THREE.Vector3;interior:(leaving:boolean)=>THREE.Vector3;
    contains:(position:THREE.Vector3)=>boolean;crossesDoor:(from:THREE.Vector3,to:THREE.Vector3)=>boolean};
  now?:()=>number;random?:()=>number;storage?:Storage|null;
  canAdvance?:(from:THREE.Vector3,to:THREE.Vector3)=>boolean;
}

/** Twenty existing plaza identities take independently scheduled, real-hour visits. */
export function createCityVenueTraffic(residents:CityStandingResident[],options:CityVenueTrafficOptions){
  const now=options.now??Date.now,random=options.random??Math.random,center=options.center,floor=center.y-.018;
  let storage:Storage|null=options.storage??null;
  if(options.storage===undefined)try{storage=window.localStorage;}catch{/* In-memory visits still work. */}
  const eligible=residents.filter(r=>r.area==='plaza'&&!r.seat&&!r.socialGroup&&!options.excludedIds?.has(r.id)),byResident=new Map(eligible.map(r=>[r.id,r]));
  let saved:SavedVisit[]=[];
  try{
    const data=JSON.parse(storage?.getItem(options.storageKey)??'null');
    if(data?.version===1&&Array.isArray(data.visits)&&data.visits.length===20&&new Set(data.visits.map((v:SavedVisit)=>v.id)).size===20
      &&data.visits.every((v:SavedVisit)=>byResident.has(v.id)&&['plaza','arriving','inside','leaving'].includes(v.state)
        &&[v.dueAt,v.insideAt,v.leaveAt,v.dwellMs,v.cycles].every(Number.isFinite)&&v.dwellMs>=2*HOUR&&v.dwellMs<=3*HOUR
        &&v.cycles>=0&&v.dueAt>=0&&v.insideAt>=0&&(!['inside','leaving'].includes(v.state)||Math.abs(v.leaveAt-v.insideAt-v.dwellMs)<1)))saved=data.visits;
  }catch{/* Ignore an invalid or unavailable local save. */}
  const start=now(),shuffled=[...eligible];
  if(!saved.length){
    for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
    saved=shuffled.slice(0,20).map((r,i)=>({id:r.id,state:'plaza',dueAt:start+(i===0?8+random()*8:25+random()*1175)*1000,insideAt:0,leaveAt:0,dwellMs:(2+random())*HOUR,cycles:0}));
  }
  const restored=saved.some(v=>v.state==='inside'||v.state==='leaving');
  const visits:Visit[]=saved.map(v=>{
    const home=byResident.get(v.id)!;
    return{...v,state:v.state==='leaving'?'inside':v.state==='arriving'?'plaza':v.state,
      dueAt:v.state==='arriving'||(v.state==='plaza'&&v.dueAt<start)?start+(5+random()*85)*1000:v.dueAt,
      home,position:home.position.clone(),tangent:new THREE.Vector3(Math.sin(home.heading),0,Math.cos(home.heading)),
      route:[],lengths:[],distance:0,started:0,retryAt:0,speed:.92+random()*.25};
  });
  const selected=new Set(visits.map(v=>v.id)),byId=new Map(visits.map(v=>[v.id,v]));
  const atEntrance=options.entrance.contains;
  const obstacles=[...options.obstacles,...residents.filter(r=>!selected.has(r.id)).map(r=>({x:r.position.x,z:r.position.z,halfWidth:.34,halfDepth:.34}))];
  const approach=(leaving=false)=>options.entrance.approach(leaving);
  const interior=(leaving=false)=>options.entrance.interior(leaving);
  visits.filter(v=>v.state==='inside').forEach(v=>v.position.copy(interior()));
  const router=createCityPedestrianRouter(obstacles,[...residents.map(r=>r.position),approach(),approach(true)],floor);
  const events:{kind:'arriving'|'entered'|'leaving'|'returned';id:number;at:number;dwellMs?:number}[]=[];
  let disposed=false,lastNow=start,nextDispatchAt=start,motionSeconds=0;
  const record=(kind:typeof events[number]['kind'],v:Visit)=>{events.push({kind,id:v.id,at:lastNow,...(kind==='entered'?{dwellMs:v.dwellMs}:{})});if(events.length>80)events.shift();};
  function save(){try{storage?.setItem(options.storageKey,JSON.stringify({version:1,visits:visits.map(({id,state,dueAt,insideAt,leaveAt,dwellMs,cycles})=>({id,state,dueAt,insideAt,leaveAt,dwellMs,cycles}))}));}catch{/* Storage restrictions must not interrupt animation. */}}
  const extras=(v:Visit)=>visits.filter(other=>other!==v&&other.state==='plaza').map(other=>({x:other.home.position.x,z:other.home.position.z,halfWidth:.30,halfDepth:.30}));
  function setRoute(v:Visit,route:THREE.Vector3[]){
    v.route=route;v.lengths=[0];for(let i=1;i<route.length;i++)v.lengths.push(v.lengths[i-1]+Math.hypot(route[i].x-route[i-1].x,route[i].z-route[i-1].z));
    v.distance=0;v.position.copy(route[0]);v.started=motionSeconds;
  }
  function dispatch(v:Visit){
    const leaving=v.state==='inside',outside=approach(leaving);
    // Keep a waiting indoor visitor hidden until the shared lobby can accept them.
    if(leaving&&options.canAdvance&&!options.canAdvance(interior(true),interior(true))){v.retryAt=lastNow+1000;return false;}
    const route=leaving?router.route(outside,v.home.position,extras(v)):router.route(v.home.position,outside,extras(v));
    if(!route){v.retryAt=lastNow+15000;return false;}
    setRoute(v,leaving?[interior(true),...route]:[...route,interior()]);
    v.state=leaving?'leaving':'arriving';record(leaving?'leaving':'arriving',v);save();return true;
  }
  function move(v:Visit,dt:number){
    const length=v.lengths.at(-1)!;let distance=Math.min(length,v.distance+v.speed*dt);
    let segment=1;while(segment<v.lengths.length-1&&v.lengths[segment]<distance)segment++;
    const a=v.route[segment-1],b=v.route[segment],t=(distance-v.lengths[segment-1])/(v.lengths[segment]-v.lengths[segment-1]||1);
    const p=a.clone().lerp(b,t);p.y=options.supportHeight(p.x,p.z);
    if(options.canAdvance&&!options.canAdvance(v.position,p))return;
    // Wait on either side of the real moving doors until the leaves clear the lane.
    if(!options.doorReady()&&options.entrance.crossesDoor(v.position,p))return;
    if(visits.some(other=>other!==v&&other.state===v.state&&other.position.distanceToSquared(p)<.90**2
      &&other.lengths.at(-1)!-other.distance<length-v.distance&&other.position.distanceToSquared(p)<other.position.distanceToSquared(v.position)))return;
    v.distance=distance;v.position.copy(p);v.tangent.subVectors(b,a).setY(0).normalize();
    if(distance===length){
      if(v.state==='arriving'){v.state='inside';v.insideAt=lastNow;v.dwellMs=(2+random())*HOUR;v.leaveAt=lastNow+v.dwellMs;record('entered',v);}
      else{v.state='plaza';v.position.copy(v.home.position);v.dueAt=lastNow+(15+random()*60)*60000;v.cycles++;record('returned',v);}
      save();
    }
  }
  save();
  const onHide=()=>save();window.addEventListener('pagehide',onHide);
  return{
    update(delta:number,reducedMotion=false){
      if(disposed)return;lastNow=Math.max(lastNow,now());
      if(reducedMotion||document.hidden)return;
      const dt=THREE.MathUtils.clamp(delta,0,.05);motionSeconds+=dt;
      if(lastNow>=nextDispatchAt&&visits.filter(v=>v.state==='arriving'||v.state==='leaving').length<6){
        const due=visits.filter(v=>v.retryAt<=lastNow&&((v.state==='plaza'&&v.dueAt<=lastNow)||(v.state==='inside'&&v.leaveAt<=lastNow)))
          .sort((a,b)=>(a.state==='inside'?a.leaveAt:a.dueAt)-(b.state==='inside'?b.leaveAt:b.dueAt));
        if(due[0]&&dispatch(due[0]))nextDispatchAt=lastNow+(7+random()*11)*1000;
      }
      for(const v of visits)if(v.state==='arriving'||v.state==='leaving')move(v,dt);
    },
    sample(id:number):CityResidentMotion|undefined{
      const v=byId.get(id);if(!v||v.state==='plaza')return;
      return{position:v.position,heading:Math.atan2(v.tangent.x,v.tangent.z),walking:v.state!=='inside',hidden:v.state==='inside',
        foldUmbrella:atEntrance(v.position),gait:v.distance*6.1,supportHeight:options.supportHeight};
    },
    wantsDoor:()=>visits.some(v=>(v.state==='arriving'||v.state==='leaving')&&atEntrance(v.position)),
    travelers:()=>visits.filter(v=>v.state==='arriving'||v.state==='leaving').map(v=>({id:v.id,position:v.position.clone()})),
    snapshot:()=>({open24Hours:true,timeBasis:'real wall-clock hours',targetCount:visits.length,dwellHours:[2,3],restored,
      now:lastNow,motionSeconds,insideCount:visits.filter(v=>v.state==='inside').length,arrivingCount:visits.filter(v=>v.state==='arriving').length,
      leavingCount:visits.filter(v=>v.state==='leaving').length,events:events.map(e=>({...e})),
      visitors:visits.map(v=>({id:v.id,state:v.state,position:(v.state==='plaza'?v.home.position:v.position).toArray(),home:v.home.position.toArray(),
        heading:Math.atan2(v.tangent.x,v.tangent.z),dueAt:v.dueAt,insideAt:v.insideAt,leaveAt:v.leaveAt,dwellMs:v.dwellMs,
        remainingInsideMs:v.state==='inside'?Math.max(0,v.leaveAt-lastNow):null,cycles:v.cycles,distance:v.distance,route:v.route.map(p=>p.toArray())}))}),
    dispose(){if(disposed)return;save();disposed=true;window.removeEventListener('pagehide',onHide);},
  };
}
