import * as THREE from 'three';
import type {CityTimeOfDay} from './osCityWeather';

export interface ClubTrafficObstacle {x:number;z:number;halfWidth:number;halfDepth:number}
export interface ClubTrafficWalker {
  id:number;speed:number;position:THREE.Vector3;
  routePoint:(t:number)=>THREE.Vector3;
  rejoin:(t:number)=>void;
}
export interface ClubTrafficOptions {
  center:THREE.Vector3;plazaIdleCount:number;obstacles:ClubTrafficObstacle[];
}

/** Route existing residents to a real entrance; indoors is an occupancy state, not a new crowd. */
export function createCityClubTraffic(walkers:ClubTrafficWalker[],options:ClubTrafficOptions){
  const {center}=options,floor=center.y-.018,doorX=center.x-1.45;
  const targetCount=Math.min(walkers.length,Math.round((walkers.length+options.plazaIdleCount)*.25));
  const selected=Array.from({length:targetCount},(_,i)=>walkers[Math.floor((i+.5)*walkers.length/targetCount)]);
  type Visit={walker:ClubTrafficWalker;state:'plaza'|'arriving'|'inside'|'leaving';due:number;insideAt:number;position:THREE.Vector3;tangent:THREE.Vector3;route:THREE.Vector3[];lengths:number[];distance:number;returnT:number;started:number};
  const visits:Visit[]=selected.map((walker,i)=>({walker,state:'plaza',due:3+i*3.7+(i*7%9)*.31,insideAt:0,position:walker.position.clone(),tangent:new THREE.Vector3(0,0,-1),route:[],lengths:[],distance:0,returnT:0,started:0}));
  const byId=new Map(visits.map(v=>[v.walker.id,v]));
  let active=false,elapsed=0,departureIndex=0,nextDeparture=180,doorRequested=false,disposed=false;
  const hidden=(v:Visit)=>v.state==='inside'||(v.state==='leaving'&&(elapsed-v.started<1.25||v.distance===0));
  const events:{at:number;kind:'entered'|'departure'|'returned';ids:number[]}[]=[];
  const record=(kind:typeof events[number]['kind'],ids:number[])=>{events.push({at:+elapsed.toFixed(3),kind,ids});if(events.length>80)events.shift();};
  // A conservative pedestrian envelope keeps the path out of buildings, stalls and chip contacts.
  const clearance=.45,cell=.65,points=walkers.flatMap(w=>Array.from({length:32},(_,i)=>w.routePoint(i/32)));
  const minX=Math.min(center.x-12,...points.map(p=>p.x))-4,minZ=Math.min(center.z-10,...points.map(p=>p.z))-4;
  const maxX=Math.max(center.x+12,...points.map(p=>p.x))+4,maxZ=Math.max(center.z+18,...points.map(p=>p.z))+4;
  const cols=Math.ceil((maxX-minX)/cell)+1,rows=Math.ceil((maxZ-minZ)/cell)+1;
  const blocked=(x:number,z:number)=>options.obstacles.some(o=>Math.abs(x-o.x)<o.halfWidth+clearance&&Math.abs(z-o.z)<o.halfDepth+clearance);
  const clearLine=(a:THREE.Vector3,b:THREE.Vector3)=>{
    // Exact segment/expanded-rectangle clipping, including very short obstacle crossings.
    for(const o of options.obstacles){let lo=0,hi=1;for(const [p,d,min,max] of [[a.x,b.x-a.x,o.x-o.halfWidth-clearance,o.x+o.halfWidth+clearance],[a.z,b.z-a.z,o.z-o.halfDepth-clearance,o.z+o.halfDepth+clearance]]){if(Math.abs(d)<1e-9){if(p<min||p>max){lo=2;break;}}else{const t1=(min-p)/d,t2=(max-p)/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));}}if(lo<=hi&&lo<=1&&hi>=0)return false;}return true;
  };
  const cells=new Uint8Array(cols*rows);for(let z=0;z<rows;z++)for(let x=0;x<cols;x++)cells[z*cols+x]=blocked(minX+x*cell,minZ+z*cell)?1:0;
  const nodePoint=(id:number)=>new THREE.Vector3(minX+(id%cols)*cell,floor,minZ+Math.floor(id/cols)*cell);
  const nearestNode=(p:THREE.Vector3)=>{const x=Math.round((p.x-minX)/cell),z=Math.round((p.z-minZ)/cell);let best=-1,distance=Infinity;for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){const nx=x+dx,nz=z+dz,id=nz*cols+nx;if(nx<0||nx>=cols||nz<0||nz>=rows||cells[id])continue;const q=nodePoint(id),d=q.distanceToSquared(p);if(d<distance&&clearLine(p,q)){best=id;distance=d;}}return best;};
  function routeBetween(start:THREE.Vector3,end:THREE.Vector3):THREE.Vector3[]|null {
    if(blocked(start.x,start.z)||blocked(end.x,end.z))return null;
    if(clearLine(start,end))return [start.clone(),end.clone()];
    const a=nearestNode(start),b=nearestNode(end);if(a<0||b<0)return null;
    const costs=new Float64Array(cells.length);costs.fill(Infinity);costs[a]=0;
    const previous=new Int32Array(cells.length);previous.fill(-1);const closed=new Uint8Array(cells.length),heap:{id:number;score:number}[]=[];
    const push=(id:number,score:number)=>{let i=heap.length;heap.push({id,score});while(i){const parent=(i-1)>>1;if(heap[parent].score<=score)break;heap[i]=heap[parent];i=parent;}heap[i]={id,score};};
    const pop=()=>{const first=heap[0],last=heap.pop()!;if(heap.length){let i=0;while(i*2+1<heap.length){let child=i*2+1;if(child+1<heap.length&&heap[child+1].score<heap[child].score)child++;if(heap[child].score>=last.score)break;heap[i]=heap[child];i=child;}heap[i]=last;}return first.id;};
    push(a,0);
    while(heap.length){const current=pop();if(closed[current])continue;if(current===b)break;closed[current]=1;const x=current%cols,z=Math.floor(current/cols);
      for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz)continue;const nx=x+dx,nz=z+dz,n=nz*cols+nx;if(nx<0||nx>=cols||nz<0||nz>=rows||cells[n]||closed[n])continue;if(dx&&dz&&(cells[z*cols+nx]||cells[nz*cols+x]))continue;const cost=costs[current]+Math.hypot(dx,dz);if(cost>=costs[n])continue;costs[n]=cost;previous[n]=current;push(n,cost+Math.hypot(nx-b%cols,nz-Math.floor(b/cols)));}
    }
    if(!Number.isFinite(costs[b]))return null;
    const raw=[end.clone()];for(let id=b;id!==a;id=previous[id])raw.push(nodePoint(id));raw.push(nodePoint(a),start.clone());raw.reverse();
    const result=[raw[0]];let index=0;while(index<raw.length-1){let next=raw.length-1;while(next>index+1&&!clearLine(raw[index],raw[next]))next--;result.push(raw[next]);index=next;}return result;
  }
  const approach=(leaving=false)=>new THREE.Vector3(doorX+(leaving?.55:-.55),floor,center.z+10.6);
  const interior=(leaving=false)=>new THREE.Vector3(doorX+(leaving?.55:-.55),center.y+.40,center.z+4.4);
  const atEntrance=(p:THREE.Vector3)=>Math.abs(p.x-doorX)<3&&p.z>center.z+3.8&&p.z<center.z+12;
  const entranceHeight=(x:number,z:number,includeTrim=true)=>{
    if(Math.abs(x-doorX)>2.5||z>center.z+9.25||z<center.z+3.9)return floor;
    let height=center.y+(z>center.z+8.81?.18:z>center.z+8.37?.29:.40);
    if(includeTrim)for(let step=0;step<3;step++)if(Math.abs(z-(center.z+9.05-step*.44))<=.06)height=Math.max(height,center.y+.1975+step*.11);
    return height;
  };
  const setRoute=(v:Visit,points:THREE.Vector3[])=>{v.route=points;v.lengths=[0];for(let i=1;i<points.length;i++)v.lengths.push(v.lengths[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z));v.distance=0;v.position.copy(points[0]);v.started=elapsed;};
  function beginArrival(v:Visit){const path=routeBetween(v.walker.position,approach());if(!path)return false;path.push(interior());setRoute(v,path);v.state='arriving';return true;}
  function beginDeparture(v:Visit){
    const outside=approach(true),choices=Array.from({length:96},(_,i)=>({t:i/96,p:v.walker.routePoint(i/96)})).filter(c=>!blocked(c.p.x,c.p.z)).sort((a,b)=>a.p.distanceToSquared(outside)-b.p.distanceToSquared(outside));
    for(const c of choices){const route=routeBetween(outside,c.p);if(!route)continue;v.returnT=c.t;setRoute(v,[interior(true),...route]);v.state='leaving';return true;}return false;
  }
  function advance(v:Visit,delta:number){
    if(v.state==='leaving'&&elapsed-v.started<1.25)return;
    const end=v.lengths[v.lengths.length-1],next=Math.min(end,v.distance+v.walker.speed*delta);
    let segment=1;while(segment<v.lengths.length-1&&v.lengths[segment]<next)segment++;
    const a=v.route[segment-1],b=v.route[segment],t=(next-v.lengths[segment-1])/(v.lengths[segment]-v.lengths[segment-1]||1),p=a.clone().lerp(b,t);p.y=entranceHeight(p.x,p.z,false);
    // Residents sharing the arrival lane keep space; the exit has a separate door lane.
    if(visits.some(other=>{
      if(other===v||other.state!==v.state)return false;
      const otherRemaining=other.lengths[other.lengths.length-1]-other.distance,remaining=end-v.distance;
      const ahead=v.state==='arriving'?(otherRemaining<remaining||(otherRemaining===remaining&&other.walker.id<v.walker.id)):other.distance>v.distance;
      return ahead&&other.position.distanceToSquared(p)<1.05*1.05&&other.position.distanceToSquared(p)<other.position.distanceToSquared(v.position);
    }))return;
    v.distance=next;v.tangent.subVectors(b,a).setY(0).normalize();v.position.copy(p);
    if(next>=end){if(v.state==='arriving'){v.state='inside';v.insideAt=elapsed;record('entered',[v.walker.id]);}else{v.state='plaza';v.walker.rejoin(v.returnT);v.due=elapsed+150+(v.walker.id*17%120);record('returned',[v.walker.id]);}}
  }
  return {
    setTimeOfDay(time:CityTimeOfDay){const next=time==='evening'||time==='night';if(next===active||disposed)return;active=next;elapsed=0;departureIndex=0;nextDeparture=180;doorRequested=false;events.length=0;visits.forEach((v,i)=>{v.state='plaza';v.due=3+i*3.7+(i*7%9)*.31;v.route=[];});},
    update(delta:number,reducedMotion=false){if(!active||disposed||reducedMotion||document.hidden)return;const dt=THREE.MathUtils.clamp(delta,0,.1);elapsed+=dt;
      for(const v of visits){if(v.state==='plaza'&&elapsed>=v.due){if(!beginArrival(v))v.due=elapsed+2;}if(v.state==='arriving'||v.state==='leaving')advance(v,dt);}
      if(elapsed>=nextDeparture){const partySize=departureIndex%2+1,eligible=visits.filter(v=>v.state==='inside'&&elapsed-v.insideAt>=75).sort((a,b)=>a.insideAt-b.insideAt),ids:number[]=[];for(const v of eligible.slice(0,partySize))if(beginDeparture(v))ids.push(v.walker.id);if(ids.length){record('departure',ids);departureIndex++;nextDeparture=elapsed+95+(departureIndex*47%91);}else nextDeparture=elapsed+10;}
      doorRequested=visits.some(v=>(v.state==='arriving'||v.state==='leaving')&&atEntrance(v.position));
    },
    sample(id:number){const v=byId.get(id);return active&&v&&v.state!=='plaza'?{position:v.position,tangent:v.tangent,hidden:hidden(v),foldUmbrella:atEntrance(v.position)}:undefined;},
    entranceHeight,
    wantsDoor:()=>active&&doorRequested,
    snapshot:()=>({active,elapsedSeconds:elapsed,plazaPopulation:walkers.length+options.plazaIdleCount,targetFraction:.25,targetCount,insideCount:active?visits.filter(v=>v.state==='inside').length:0,hiddenCount:active?visits.filter(hidden).length:0,arrivingCount:active?visits.filter(v=>v.state==='arriving').length:0,leavingCount:active?visits.filter(v=>v.state==='leaving').length:0,nextDepartureIn:active?Math.max(0,nextDeparture-elapsed):null,departureIntervalRange:[95,185],doorRequested,events:events.map(e=>({...e,ids:[...e.ids]})),visitors:visits.map(v=>({id:v.walker.id,state:v.state,position:(v.state==='plaza'?v.walker.position:v.position).toArray(),dueAt:v.due,route:v.route.map(p=>p.toArray())}))}),
    dispose(){disposed=true;active=false;doorRequested=false;},
  };
}
