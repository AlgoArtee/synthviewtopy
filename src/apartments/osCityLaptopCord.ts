import * as THREE from 'three';
import {CityRoundedBoxGeometry} from './osCityGeometry';

/** A flexible, reinforced lead with fixed fittings and a reusable, deforming sheath. */
export function createCityLaptopCord(base:THREE.Object3D,panel:THREE.Object3D,metal:THREE.Material,dark:THREE.Material){
  const group=new THREE.Group();group.name='Laptop · flexible auxiliary cord assembly';base.add(group);
  const part=(parent:THREE.Object3D,name:string,geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number)=>{const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;};
  const start=new THREE.Vector3(.239,.0105,-.077),localEnd=new THREE.Vector3(0,-.112,0),end=new THREE.Vector3(),endDirection=new THREE.Vector3(),inverse=new THREE.Matrix4();
  part(base,'Laptop · auxiliary cable socket plate',new CityRoundedBoxGeometry(.002,.011,.024,2,.0007),dark,.228,.0105,-.077);
  const socket=part(base,'Laptop · crimped base cord ferrule',new THREE.CylinderGeometry(.005,.0055,.016,24),metal,.231,.0105,-.077);socket.rotation.z=-Math.PI/2;
  part(panel,'Laptop · auxiliary cord mounting block',new CityRoundedBoxGeometry(.016,.008,.010,2,.002),metal,0,-.099,0);
  part(panel,'Laptop · crimped panel cord ferrule',new THREE.CylinderGeometry(.0048,.0041,.012,24),metal,0,-.106,0);
  const sheathMaterial=new THREE.MeshStandardMaterial({color:'#46525d',roughness:.64,metalness:.10});
  const windingMaterial=new THREE.MeshStandardMaterial({color:'#74818b',roughness:.56,metalness:.42});
  const dummyCurve=new THREE.CubicBezierCurve3(start,start.clone().add(new THREE.Vector3(.03,0,0)),new THREE.Vector3(.32,.05,-.12),new THREE.Vector3(.335,.09,-.13));
  const segments=96,sides=10,radius=.0032,restLength=.280;
  const geometry=new THREE.TubeGeometry(dummyCurve,segments,radius,sides,false),sheath=new THREE.Mesh(geometry,sheathMaterial);sheath.name='Laptop · malleable ribbed cord sheath';sheath.castShadow=sheath.receiveShadow=true;group.add(sheath);
  const winding=new THREE.InstancedMesh(new THREE.TorusGeometry(.00338,.00030,4,12),windingMaterial,48);winding.name='Laptop · flexible cord reinforcing ribs';winding.castShadow=winding.receiveShadow=true;group.add(winding);
  const boots=new THREE.InstancedMesh(new THREE.TorusGeometry(.0035,.00045,4,14),dark,12);boots.name='Laptop · molded cord strain relief';boots.castShadow=boots.receiveShadow=true;group.add(boots);
  const fixedTangent=new THREE.Vector3(1,0,0),dummy=new THREE.Object3D(),point=new THREE.Vector3(),normal=new THREE.Vector3(),axis=new THREE.Vector3(0,0,1);
  let currentCurve:THREE.CurvePath<THREE.Vector3>|undefined,length=0;
  const makeCurve=(bow:number,stowed:number)=>{
    const bend=new THREE.Vector3(Math.max(start.x,end.x)+bow,Math.max(.035,(start.y+end.y)/2),(start.z+end.z)/2);
    const bendTangent=new THREE.Vector3(0,end.y-start.y,end.z-start.z).normalize();
    const h1=start.distanceTo(bend)*.52,h2=bend.distanceTo(end)*.52;
    const curve=new THREE.CurvePath<THREE.Vector3>();
    curve.add(new THREE.CubicBezierCurve3(start.clone(),start.clone().addScaledVector(fixedTangent,h1),bend.clone().addScaledVector(bendTangent,-h1),bend));
    curve.add(new THREE.CubicBezierCurve3(bend.clone(),bend.clone().addScaledVector(bendTangent,h2),end.clone().addScaledVector(endDirection,-h2),end.clone()));
    for(const segment of curve.curves)segment.arcLengthDivisions=48;
    return curve;
  };
  const update=(stowed:number)=>{
    base.updateWorldMatrix(true,true);inverse.copy(base.matrixWorld).invert();end.copy(localEnd);panel.localToWorld(end);end.applyMatrix4(inverse);
    endDirection.set(0,1,0).transformDirection(panel.matrixWorld).transformDirection(inverse);
    let low=0,high=.20;
    for(let i=0;i<11;i++){const middle=(low+high)/2;if(makeCurve(middle,stowed).getLength()<restLength)low=middle;else high=middle;}
    currentCurve=makeCurve((low+high)/2,stowed);length=currentCurve.getLength();
    const frames=currentCurve.computeFrenetFrames(segments,false),positions=geometry.getAttribute('position'),normals=geometry.getAttribute('normal');
    for(let i=0;i<=segments;i++){
      currentCurve.getPointAt(i/segments,point);
      for(let j=0;j<=sides;j++){const angle=j/sides*Math.PI*2;normal.copy(frames.normals[i]).multiplyScalar(-Math.cos(angle)).addScaledVector(frames.binormals[i],Math.sin(angle)).normalize();const k=i*(sides+1)+j;positions.setXYZ(k,point.x+radius*normal.x,point.y+radius*normal.y,point.z+radius*normal.z);normals.setXYZ(k,normal.x,normal.y,normal.z);}
    }
    positions.needsUpdate=normals.needsUpdate=true;geometry.computeBoundingBox();geometry.computeBoundingSphere();
    for(let i=0;i<winding.count;i++){const u=(i+.5)/winding.count;currentCurve.getPointAt(u,dummy.position);dummy.quaternion.setFromUnitVectors(axis,currentCurve.getTangentAt(u).normalize());dummy.scale.setScalar(1);dummy.updateMatrix();winding.setMatrixAt(i,dummy.matrix);}
    for(let i=0;i<12;i++){const n=i%6,u=(n+.6)*.0028/restLength;currentCurve.getPointAt(i<6?u:1-u,dummy.position);dummy.quaternion.setFromUnitVectors(axis,currentCurve.getTangentAt(i<6?u:1-u).normalize());dummy.scale.setScalar(1.35-n*.055);dummy.updateMatrix();boots.setMatrixAt(i,dummy.matrix);}
    for(const mesh of [winding,boots]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();}
  };
  group.userData.getCurve=()=>currentCurve;
  return{group,update,getSnapshot:()=>({style:'Malleable reinforced gooseneck cord with ribbed sheath, molded strain relief and crimped ferrules',radius,restLength,length:+length.toFixed(6),base:start.toArray(),panel:end.toArray()})};
}
