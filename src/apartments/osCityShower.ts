import * as THREE from 'three';
import { CityRoundedBoxGeometry } from './osCityGeometry';

export type CityShowerOutlet='rain'|'hand';

/** Coordinates relative to the tub; both sprays land inside its ceramic basin. */
export function createOsCityShower(chrome:THREE.Material) {
  const group=new THREE.Group();group.name='Bath · dual-outlet shower system';
  const rubber=new THREE.MeshStandardMaterial({color:'#38494f',roughness:.8});
  const face=new THREE.MeshStandardMaterial({color:'#dce5e6',roughness:.47,metalness:.32});
  const add=(name:string,geo:THREE.BufferGeometry,mat:THREE.Material,p:THREE.Vector3)=>{
    const mesh=new THREE.Mesh(geo,mat);mesh.name='Shower · '+name;mesh.position.copy(p);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh;
  };
  const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
  const tube=(name:string,points:THREE.Vector3[],radius:number)=>add(name,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),64,radius,10,false),chrome,v(0,0,0));
  for(const y of [1.05,1.96]) {
    const rosette=add('flush wall rosette',new THREE.CylinderGeometry(.033,.033,.012,32),chrome,v(.68,y,-.575));rosette.rotation.x=Math.PI/2;
    const mount=add('wall standoff',new THREE.CylinderGeometry(.012,.012,.064,16),chrome,v(.68,y,-.537));mount.rotation.x=Math.PI/2;
  }
  tube('continuous riser and rain arm',[v(.68,.805,-.515),v(.68,1.12,-.515),v(.68,2.14,-.515),v(.65,2.29,-.49),v(.50,2.30,-.12),v(.48,2.27,0)],.013);
  add('mixer diverter',new CityRoundedBoxGeometry(.115,.10,.058,3,.012),chrome,v(.68,.86,-.54));
  const dial=add('three-way selector',new THREE.CylinderGeometry(.032,.032,.028,40),face,v(.68,.86,-.494));dial.rotation.x=Math.PI/2;
  add('selector index',new CityRoundedBoxGeometry(.005,.019,.005,2,.001),rubber,v(.68,.873,-.477));
  const rainCenter=v(.48,2.245,0);
  add('rain head · chrome housing',new THREE.CylinderGeometry(.157,.157,.024,64),chrome,rainCenter);
  add('rain head · silicone spray face',new THREE.CylinderGeometry(.146,.146,.003,64),face,rainCenter.clone().add(v(0,-.0135,0)));
  const rainNozzles:THREE.Vector3[]=[rainCenter.clone().add(v(0,-.016,0))];
  for(const [radius,count] of [[.045,9],[.087,16],[.126,22]])for(let i=0;i<count;i++){
    const a=i/count*Math.PI*2;rainNozzles.push(rainCenter.clone().add(v(Math.cos(a)*radius,-.016,Math.sin(a)*radius)));
  }
  const nozzleGeometry=new THREE.SphereGeometry(.0023,8,6),dummy=new THREE.Object3D();
  const nozzles=new THREE.InstancedMesh(nozzleGeometry,rubber,rainNozzles.length);nozzles.name='Shower · rain nozzle array';group.add(nozzles);
  rainNozzles.forEach((p,i)=>{dummy.position.copy(p);dummy.scale.set(1,.5,1);dummy.updateMatrix();nozzles.setMatrixAt(i,dummy.matrix);});
  const handCenter=v(.37,1.48,-.43),handDirection=v(0,-.94,.342).normalize();
  add('hand shower wall bracket',new CityRoundedBoxGeometry(.09,.055,.10,3,.009),chrome,v(.37,1.32,-.53));
  tube('hand shower grip',[v(.37,1.23,-.47),v(.37,1.39,-.45),handCenter],.017);
  const head=add('hand shower · chrome head',new THREE.CylinderGeometry(.055,.055,.028,40),chrome,handCenter);
  head.quaternion.setFromUnitVectors(v(0,-1,0),handDirection);
  const handFace=add('hand shower · silicone face',new THREE.CylinderGeometry(.048,.048,.003,40),face,handCenter.clone().addScaledVector(handDirection,.015));handFace.quaternion.copy(head.quaternion);
  const handNozzles:THREE.Vector3[]=[];
  for(let i=0;i<19;i++) {
    const a=i*2.399963,r=i===0?0:.038*Math.sqrt(i/18);
    const point=v(Math.cos(a)*r,-.018,Math.sin(a)*r).applyQuaternion(head.quaternion).add(handCenter);handNozzles.push(point);
    add('hand shower nozzle',nozzleGeometry,rubber,point);
  }
  // The hose hangs from the diverter to the handset, clear of the bath rim.
  tube('flexible chrome hose',[v(.63,.82,-.52),v(.60,.70,-.48),v(.38,.66,-.43),v(.20,.78,-.44),v(.26,1.06,-.46),v(.37,1.23,-.47)],.010);
  for(const p of [v(.63,.82,-.52),v(.37,1.23,-.47)])add('hose coupling',new THREE.CylinderGeometry(.017,.017,.037,24),chrome,p);

  const sprayMaterial=new THREE.MeshStandardMaterial({color:'#d4eff6',roughness:.24,metalness:.12,emissive:'#b9e6f0',emissiveIntensity:.19,transparent:true,opacity:.48,depthWrite:false});
  const drops=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,.65,1,5,1,true),sprayMaterial,rainNozzles.length*6);
  drops.name='Shower · falling water droplets';drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);drops.frustumCulled=false;drops.renderOrder=4;drops.visible=false;group.add(drops);
  const rippleMaterial=new THREE.MeshBasicMaterial({color:'#e3f5f8',transparent:true,opacity:.20,depthWrite:false,side:THREE.DoubleSide});
  const ripples=Array.from({length:8},(_,i)=>{const ring=add('water impact ripple',new THREE.RingGeometry(.82,1,32),rippleMaterial.clone(),v(0,0,0));ring.rotation.x=-Math.PI/2;ring.castShadow=ring.receiveShadow=false;ring.visible=false;ring.renderOrder=5;return ring;});
  let active:CityShowerOutlet|null=null;
  const down=v(0,-1,0),dropAxis=v(0,1,0);
  function update(time:number,height:number,outlet:CityShowerOutlet|null,reducedMotion:boolean){
    active=outlet;drops.visible=!!outlet;
    if(!outlet){ripples.forEach(r=>r.visible=false);return;}
    const sources=outlet==='rain'?rainNozzles:handNozzles,dir=outlet==='rain'?down:handDirection;
    dummy.quaternion.setFromUnitVectors(dropAxis,dir);drops.count=sources.length*6;
    sources.forEach((source,index)=>{
      const distance=(source.y-height)/-dir.y;
      for(let j=0;j<6;j++) {
        const phase=reducedMotion?(j+.45)/6:((time*.65+index*.137+j/6)%1);
        // Acceleration and stretched drops suggest gravity without rendering a solid curtain.
        const travel=(.10*phase+.90*phase*phase)*distance,length=.021+phase*.042;
        dummy.position.copy(source).addScaledVector(dir,Math.min(distance-length/2,travel+length/2));
        dummy.scale.set(.0011,length,.0011);dummy.updateMatrix();drops.setMatrixAt(index*6+j,dummy.matrix);
      }
    });
    drops.instanceMatrix.needsUpdate=true;
    ripples.forEach((ring,i)=>{
      const source=sources[(i*5)%sources.length],distance=(source.y-height)/-dir.y;
      const age=reducedMotion?.4:(time*.9+i/8)%1;
      ring.visible=true;ring.position.copy(source).addScaledVector(dir,distance);ring.position.y=height+.002;
      ring.scale.setScalar(.006+age*(outlet==='rain'?.018:.010));(ring.material as THREE.MeshBasicMaterial).opacity=.23*(1-age);
    });
  }
  return {group,update,getSnapshot:()=>({outlet:active,running:!!active,dropletsVisible:drops.visible,dropletCount:drops.visible?drops.count:0,
    rainHead:rainCenter.toArray(),handHead:handCenter.toArray()})};
}
