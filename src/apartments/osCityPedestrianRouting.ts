import * as THREE from 'three';

export interface CityPedestrianObstacle {x:number;z:number;halfWidth:number;halfDepth:number}

/** A small cached walking grid, with exact expanded-rectangle checks on shortcuts. */
export function createCityPedestrianRouter(obstacles:CityPedestrianObstacle[],anchors:THREE.Vector3[],floor:number,clearance=.43){
  const cell=.65,minX=Math.min(...anchors.map(p=>p.x))-5,minZ=Math.min(...anchors.map(p=>p.z))-5;
  const cols=Math.ceil((Math.max(...anchors.map(p=>p.x))+5-minX)/cell)+1;
  const rows=Math.ceil((Math.max(...anchors.map(p=>p.z))+5-minZ)/cell)+1;
  const blocked=(x:number,z:number,extra:CityPedestrianObstacle[]=[])=>[...obstacles,...extra].some(o=>Math.abs(x-o.x)<o.halfWidth+clearance&&Math.abs(z-o.z)<o.halfDepth+clearance);
  function clearLine(a:THREE.Vector3,b:THREE.Vector3,extra:CityPedestrianObstacle[]=[]){
    for(const o of [...obstacles,...extra]){
      let lo=0,hi=1;
      for(const [p,d,min,max] of [[a.x,b.x-a.x,o.x-o.halfWidth-clearance,o.x+o.halfWidth+clearance],[a.z,b.z-a.z,o.z-o.halfDepth-clearance,o.z+o.halfDepth+clearance]]){
        if(Math.abs(d)<1e-9){if(p<min||p>max){lo=2;break;}}
        else{const t1=(min-p)/d,t2=(max-p)/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));}
      }
      if(lo<=hi&&lo<=1&&hi>=0)return false;
    }
    return true;
  }
  const cells=new Uint8Array(cols*rows);
  for(let z=0;z<rows;z++)for(let x=0;x<cols;x++)cells[z*cols+x]=blocked(minX+x*cell,minZ+z*cell)?1:0;
  const point=(id:number)=>new THREE.Vector3(minX+(id%cols)*cell,floor,minZ+Math.floor(id/cols)*cell);
  function nearest(p:THREE.Vector3,extra:CityPedestrianObstacle[]){
    const x=Math.round((p.x-minX)/cell),z=Math.round((p.z-minZ)/cell);let best=-1,distance=Infinity;
    for(let dz=-3;dz<=3;dz++)for(let dx=-3;dx<=3;dx++){
      const nx=x+dx,nz=z+dz,id=nz*cols+nx;
      if(nx<0||nx>=cols||nz<0||nz>=rows||cells[id])continue;
      const q=point(id),d=q.distanceToSquared(p);
      if(d<distance&&!blocked(q.x,q.z,extra)&&clearLine(p,q,extra)){best=id;distance=d;}
    }
    return best;
  }
  function route(start:THREE.Vector3,end:THREE.Vector3,extra:CityPedestrianObstacle[]=[]):THREE.Vector3[]|null{
    if(blocked(start.x,start.z,extra)||blocked(end.x,end.z,extra))return null;
    if(clearLine(start,end,extra))return[start.clone(),end.clone()];
    const a=nearest(start,extra),b=nearest(end,extra);if(a<0||b<0)return null;
    const costs=new Float64Array(cells.length);costs.fill(Infinity);costs[a]=0;
    const previous=new Int32Array(cells.length);previous.fill(-1);
    const closed=new Uint8Array(cells.length),heap:{id:number;score:number}[]=[];
    const push=(id:number,score:number)=>{
      let i=heap.length;heap.push({id,score});
      while(i){const parent=(i-1)>>1;if(heap[parent].score<=score)break;heap[i]=heap[parent];i=parent;}
      heap[i]={id,score};
    };
    const pop=()=>{
      const first=heap[0],last=heap.pop()!;
      if(heap.length){let i=0;while(i*2+1<heap.length){let child=i*2+1;if(child+1<heap.length&&heap[child+1].score<heap[child].score)child++;if(heap[child].score>=last.score)break;heap[i]=heap[child];i=child;}heap[i]=last;}
      return first.id;
    };
    push(a,0);
    while(heap.length){
      const current=pop();if(closed[current])continue;if(current===b)break;closed[current]=1;
      const x=current%cols,z=Math.floor(current/cols);
      for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
        if(!dx&&!dz)continue;
        const nx=x+dx,nz=z+dz,n=nz*cols+nx;
        if(nx<0||nx>=cols||nz<0||nz>=rows||cells[n]||closed[n])continue;
        if(dx&&dz&&(cells[z*cols+nx]||cells[nz*cols+x]))continue;
        const q=point(n);
        if(extra.length&&(!clearLine(point(current),q,extra)||blocked(q.x,q.z,extra)))continue;
        const cost=costs[current]+Math.hypot(dx,dz);if(cost>=costs[n])continue;
        costs[n]=cost;previous[n]=current;push(n,cost+Math.hypot(nx-b%cols,nz-Math.floor(b/cols)));
      }
    }
    if(!Number.isFinite(costs[b]))return null;
    const raw=[end.clone()];for(let id=b;id!==a;id=previous[id])raw.push(point(id));raw.push(point(a),start.clone());raw.reverse();
    const result=[raw[0]];let index=0;
    while(index<raw.length-1){let next=raw.length-1;while(next>index+1&&!clearLine(raw[index],raw[next],extra))next--;result.push(raw[next]);index=next;}
    return result;
  }
  return{route,clearLine,blocked};
}
