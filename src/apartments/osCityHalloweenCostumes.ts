import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const HALLOWEEN_COSTUMES=['witch','pumpkin','skeleton','vampire'] as const;

/** Four recognizable silhouettes in eight instanced batches. Attachments follow the actual head/coat matrices. */
export function createCityHalloweenCostumes(count:number) {
  const group=new THREE.Group();group.name='Halloween · resident costumes';group.visible=false;
  const dark=new THREE.MeshStandardMaterial({color:'#171224',emissive:'#392249',emissiveIntensity:.18,roughness:.84});
  const amber=new THREE.MeshStandardMaterial({color:'#d76516',emissive:'#ff8d26',emissiveIntensity:.32,roughness:.65});
  const bone=new THREE.MeshStandardMaterial({color:'#e5dfc5',emissive:'#cab7df',emissiveIntensity:.24,roughness:.88});
  const crimson=new THREE.MeshStandardMaterial({color:'#8c2148',emissive:'#71174d',emissiveIntensity:.25,roughness:.9,side:THREE.DoubleSide});
  const meshes:{mesh:THREE.InstancedMesh;kind:number;anchor:'head'|'body'}[]=[],materials=[dark,amber,bone,crimson];
  const part=(g:THREE.BufferGeometry,x=0,y=0,z=0)=>g.translate(x,y,z);
  const face=(points:number[][],z:number)=>part(new THREE.ShapeGeometry(new THREE.Shape(points.map(p=>new THREE.Vector2(p[0],p[1])))),0,0,z);
  const add=(kind:number,anchor:'head'|'body',material:THREE.Material,parts:THREE.BufferGeometry[])=>{
    const g=mergeGeometries(parts,false)!;parts.forEach(p=>p.dispose());const m=new THREE.InstancedMesh(g,material,Math.ceil(count/4));m.name='Halloween costume · '+HALLOWEEN_COSTUMES[kind];m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.frustumCulled=false;m.count=0;group.add(m);meshes.push({mesh:m,kind,anchor});
  };
  add(0,'head',dark,[part(new THREE.CylinderGeometry(.245,.245,.025,14),0,.13),part(new THREE.ConeGeometry(.155,.39,12),0,.33)]);
  add(0,'head',amber,[part(new THREE.CylinderGeometry(.151,.162,.045,12),0,.17)]);
  add(1,'head',amber,[new THREE.SphereGeometry(.175,14,10).scale(1,1,1.02)]);
  add(1,'head',dark,[face([[-.12,.02],[-.04,.02],[-.08,.095]],.159),face([[.04,.02],[.12,.02],[.08,.095]],.159),face([[-.10,-.05],[.10,-.05],[.065,-.10],[-.065,-.10]],.164),part(new THREE.CylinderGeometry(.025,.035,.10,6),0,.20)]);
  add(2,'head',bone,[part(new THREE.SphereGeometry(.14,12,8).scale(1,1.05,.38),0,0,.118)]);
  add(2,'head',dark,[-1,1].map(s=>part(new THREE.SphereGeometry(.033,8,6).scale(1,1.3,.25),s*.057,.018,.169)).concat([part(new THREE.BoxGeometry(.075,.016,.009),0,-.065,.164)]));
  const cape=face([[-.23,.25],[.23,.25],[.34,-.72],[.13,-.62],[0,-.74],[-.14,-.62],[-.34,-.72]],-.20);
  add(3,'body',crimson,[cape,face([[-.23,.25],[-.24,.45],[0,.30],[.24,.45],[.23,.25]],-.08)]);
  const ribs:THREE.BufferGeometry[]=[];for(let i=0;i<4;i++)ribs.push(part(new THREE.BoxGeometry(.23-i*.02,.022,.015),0,.18-i*.08,.177));ribs.push(part(new THREE.BoxGeometry(.022,.36,.015),0,.06,.18));add(2,'body',bone,ribs);
  const sourceMatrix=new THREE.Matrix4(),matrix=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),s=new THREE.Vector3();
  let disposed=false;
  return {group,setActive:(active:boolean)=>{group.visible=active;},
    update:(heads:THREE.InstancedMesh,stride:number,torsos:THREE.InstancedMesh)=>{
      if(disposed||!group.visible)return;
      for(const entry of meshes){let n=0;for(let i=entry.kind;i<count;i+=4){
        (entry.anchor==='head'?heads:torsos).getMatrixAt(entry.anchor==='head'?i*stride:i,sourceMatrix);
        s.setFromMatrixScale(sourceMatrix);
        if(s.lengthSq()===0){entry.mesh.setMatrixAt(n++,matrix.makeScale(0,0,0));continue;}
        sourceMatrix.decompose(p,q,s);
        // All head rigs use a 123 mm head radius, but encode it either in geometry or scale.
        if(entry.anchor==='head')s.multiplyScalar((heads.geometry as THREE.SphereGeometry).parameters.radius===1?1/.123:1);else s.setScalar(Math.max(s.x,s.y,s.z));
        matrix.compose(p,q,s);entry.mesh.setMatrixAt(n++,matrix);
      }entry.mesh.count=n;entry.mesh.instanceMatrix.needsUpdate=true;}
    },
    snapshot:()=>({active:group.visible,count:group.visible?count:0,styles:[...HALLOWEEN_COSTUMES],drawCalls:meshes.length}),
    dispose:()=>{if(disposed)return;disposed=true;group.removeFromParent();meshes.forEach(({mesh})=>{mesh.dispose();mesh.geometry.dispose();});materials.forEach(m=>m.dispose());},
  };
}
