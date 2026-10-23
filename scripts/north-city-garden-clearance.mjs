// Browser-side clearance against the actual low landscape geometry.
export function gardenClearance(THREE,garden){
 const cells=new Map(),transform=new THREE.Matrix4();garden.group.updateMatrixWorld(true);
 const inverse=garden.group.matrixWorld.clone().invert(),p=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];let triangleCount=0;
 garden.group.traverse(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh)return;
  transform.multiplyMatrices(inverse,mesh.matrixWorld);const pos=mesh.geometry.attributes.position,idx=mesh.geometry.index,n=idx?.count??pos.count;
  for(let i=0;i<n;i+=3){
   for(let j=0;j<3;j++)p[j].fromBufferAttribute(pos,idx?idx.getX(i+j):i+j).applyMatrix4(transform);
   if(Math.max(...p.map(v=>v.y))<.20||Math.min(...p.map(v=>v.y))>2.0)continue;
   const t=p.map(v=>[v.x,v.z]);triangleCount++;
   for(let x=Math.floor(Math.min(...p.map(v=>v.x))-1);x<=Math.floor(Math.max(...p.map(v=>v.x))+1);x++)
    for(let z=Math.floor(Math.min(...p.map(v=>v.z))-1);z<=Math.floor(Math.max(...p.map(v=>v.z))+1);z++){
     const key=x+','+z,list=cells.get(key)??[];list.push(t);cells.set(key,list);
    }
  }
 });
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const seg=(p,a,b)=>{const x=b[0]-a[0],z=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z||1)));return Math.hypot(p[0]-a[0]-x*t,p[1]-a[1]-z*t);};
 const triangleDistance=(q,t)=>{const signs=t.map((v,i)=>cross(v,t[(i+1)%3],q));if(Math.abs(cross(...t))>1e-8&&(signs.every(n=>n>=0)||signs.every(n=>n<=0)))return 0;return Math.min(...t.map((v,i)=>seg(q,v,t[(i+1)%3])));};
 const outline=[[-42,-28],[22,-28],[46,-16],[46,27],[14,30],[-42,30]];
 const routeSamples=garden.visitorRoutes.flatMap(route=>route.getSpacedPoints(600).map(p=>[p.x-58,p.z-88]));
 return {triangleCount,measure(q){
  const landscape=Math.min(10,...(cells.get(Math.floor(q[0])+','+Math.floor(q[1]))??[]).map(t=>triangleDistance(q,t)));
  const boundary=Math.min(...outline.map((v,i)=>seg(q,v,outline[(i+1)%outline.length])));
  const inside=outline.every((v,i)=>cross(v,outline[(i+1)%outline.length],q)>=0);
  const dry=[{x:-14,z:-7,rx:12,rz:8.8},{x:15,z:10,rx:13,rz:9.2}].every(p=>((q[0]-p.x)/(p.rx+1))**2+((q[1]-p.z)/(p.rz+1))**2>=1)&&seg(q,[-5,-13/3],[5,22/3])>2.4;
  const walker=Math.min(...routeSamples.map(p=>Math.hypot(q[0]-p[0],q[1]-p[1])));
  return {landscape,boundary,inside,dry,walker};
 }};
}
