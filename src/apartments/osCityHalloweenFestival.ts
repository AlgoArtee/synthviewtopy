import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {plazaX,plazaZ} from './osCityPlazaLayout';

/** Static seasonal scenery is merged by material; it adds no city-wide light sources. */
export function createCityHalloweenFestival(club=false) {
  const group=new THREE.Group();group.name=club?'Halloween · Loop Club installation':'Halloween · plaza festival';group.visible=false;
  const orange=new THREE.MeshStandardMaterial({color:'#b64c16',emissive:'#d96b1f',emissiveIntensity:.32,roughness:.66,metalness:.22});
  const dark=new THREE.MeshStandardMaterial({color:'#171424',roughness:.75,metalness:.3});
  const amber=new THREE.MeshBasicMaterial({color:'#ff9d38',toneMapped:false,side:THREE.DoubleSide});
  const violet=new THREE.MeshBasicMaterial({color:'#bb76ff',toneMapped:false,side:THREE.DoubleSide});
  const ghostMaterial=new THREE.MeshBasicMaterial({color:'#adc5f4',transparent:true,opacity:.36,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
  const materials=[orange,dark,amber,violet,ghostMaterial],buckets=materials.map(()=>[] as THREE.BufferGeometry[]),matrix=new THREE.Matrix4();
  const add=(g:THREE.BufferGeometry,mat:number,p:number[],scale:number[]=[1,1,1],turn=0)=>{
    if(g.index){const indexed=g;g=g.toNonIndexed();indexed.dispose();}
    matrix.compose(new THREE.Vector3(...p as [number,number,number]),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),turn),new THREE.Vector3(...scale as [number,number,number]));g.applyMatrix4(matrix);buckets[mat].push(g);
  };
  const shape=(pts:number[][])=>new THREE.ShapeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1]))));
  const tube=(pts:number[][],mat:number,r=.025)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p as [number,number,number]))),Math.max(8,pts.length*3),r,5,false),mat,[0,0,0]);
  let pumpkins=0,ghosts=0,bats=0,garlandLights=0;
  function pumpkin(x:number,y:number,z:number,r:number,turn=-Math.PI/2){
    pumpkins++;const origin=new THREE.Vector3(x,y,z),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),turn);
    const part=(g:THREE.BufferGeometry,mat:number,p:number[],s:number[]=[1,1,1])=>{const v=new THREE.Vector3(...p as [number,number,number]).multiplyScalar(r).applyQuaternion(q).add(origin);add(g,mat,v.toArray(),s.map(n=>n*r),turn);};
    const body=new THREE.SphereGeometry(1,24,14),a=body.attributes.position;
    for(let i=0;i<a.count;i++){const angle=Math.atan2(a.getZ(i),a.getX(i)),rib=.94+.06*Math.cos(angle*10);a.setXYZ(i,a.getX(i)*rib,a.getY(i)*.79+.80,a.getZ(i)*rib);}body.computeVertexNormals();part(body,0,[0,0,0]);
    part(new THREE.CylinderGeometry(.07,.10,.22,7),1,[.025,1.65,0]);
    part(new THREE.CylinderGeometry(.68,.72,.06,20),1,[0,.03,0]);
    for(const s of [-1,1])part(shape([[s*.18,.99],[s*.58,.99],[s*.38,1.25]]),2,[0,0,.88]);
    part(shape([[-.53,.65],[-.22,.54],[-.18,.61],[0,.47],[.18,.61],[.22,.54],[.53,.65],[.30,.33],[-.30,.33]]),2,[0,0,.90]);
    const halo=new THREE.TorusGeometry(.72,.022,5,32);halo.rotateX(Math.PI/2);part(halo,3,[0,.07,0]);
  }
  function garland(a:number[],b:number[],n:number){
    const points=[];for(let i=0;i<=24;i++){const t=i/24;points.push([THREE.MathUtils.lerp(a[0],b[0],t),THREE.MathUtils.lerp(a[1],b[1],t)-Math.sin(t*Math.PI)*.45,THREE.MathUtils.lerp(a[2],b[2],t)]);}tube(points,1,.018);
    for(let i=0;i<n;i++){const t=(i+.5)/n,p=[THREE.MathUtils.lerp(a[0],b[0],t),THREE.MathUtils.lerp(a[1],b[1],t)-Math.sin(t*Math.PI)*.45-.09,THREE.MathUtils.lerp(a[2],b[2],t)];add(new THREE.IcosahedronGeometry(.105,0),i%2?2:3,p);garlandLights++;}
  }
  function bat(x:number,y:number,z:number,size:number,turn:number){
    const pts=[[-.65,.3],[-.35,.16],[-.08,.03],[0,.14],[.08,.03],[.35,.16],[.65,.3],[.47,-.10],[.30,-.02],[.19,-.21],[0,-.12],[-.19,-.21],[-.30,-.02],[-.47,-.10]];
    add(shape(pts),3,[x,y,z],[size,size,size],turn);bats++;
  }
  function ghost(x:number,y:number,z:number,size:number){
    const pts=[[-.37,-.65],[-.24,-.55],[-.1,-.68],[.02,-.55],[.17,-.68],[.31,-.56],[.37,-.65],[.29,.10],[.19,.28],[0,.35],[-.19,.28],[-.29,.10]];
    add(shape(pts),4,[x,y,z],[size,size,size],-Math.PI/2);
    for(const s of [-1,1])add(new THREE.SphereGeometry(.045,7,5),3,[x-.012,y+.03*size,z+s*.10*size],[.3,size,size]);ghosts++;
    const ring=new THREE.TorusGeometry(size*.45,.022,5,32);ring.rotateX(Math.PI/2);add(ring,3,[x,y-size*.85,z]);
  }
  if(club){
    // Door passage and the connected stairs stay clear; props sit on the roof perimeter.
    for(const x of [-8,8])for(const z of [-5.6,5.8])pumpkin(x,15.64,z,.48,0);
    for(const x of [-5.1,2.2])pumpkin(x,0,8.1,.6,0);
    garland([-8.8,6.2,8.1],[2.8,6.2,8.1],20);garland([-8.8,14.9,7.45],[8.8,14.9,7.45],24);
    for(let i=0;i<7;i++)bat(-8+i*2.6,13.7+(i%2)*.6,7.6,.75,0);
  }else{
    const floor=-14.018;
    // Rest on processor casing corners, clear of the shared pavement routes and seated guests.
    for(const [x,z,size] of [[18,-19,4.2],[49,12,4.9],[50,-22,3.6],[18,12,3.8]])for(const side of [-1,1]){
      pumpkin(plazaX(x)+size*.4,floor+.628,plazaZ(z)+side*size*.38,.50);
    }
    for(const x of [-1,1])for(const z of [-1,1])pumpkin(plazaX(34)+x*3.6,floor+.628,plazaZ(-5)+z*3.6,.85);
    // High festoons follow the plaza's own lamp rows; walking and shop entrances remain open.
    for(const z of [-20,12]){
      const left=[plazaX(18),floor+5.2,plazaZ(z)],right=[plazaX(49),floor+5.2,plazaZ(z)];
      for(const p of [left,right]){add(new THREE.CylinderGeometry(.055,.08,5.2,6),1,[p[0],floor+2.6,p[2]]);add(new THREE.CylinderGeometry(.32,.40,.10,12),1,[p[0],floor+.05,p[2]]);}
      garland(left,right,42);
      for(let i=0;i<9;i++)bat(THREE.MathUtils.lerp(left[0],right[0],(i+.5)/9),floor+4.2-(i%2)*.4,left[2],1.1,-Math.PI/2);
    }
    for(const [x,z] of [[18,-19],[49,12],[50,-22],[18,12]])ghost(plazaX(x),floor+3.3,plazaZ(z),1.5);
  }
  for(let i=0;i<buckets.length;i++)if(buckets[i].length){const g=mergeGeometries(buckets[i],false)!;buckets[i].forEach(g=>g.dispose());const m=new THREE.Mesh(g,materials[i]);m.name='Halloween · merged festival '+i;group.add(m);}
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=384;const c=canvas.getContext('2d')!;
  c.fillStyle='#120e22';c.fillRect(0,0,1536,384);c.strokeStyle='#e6933d';c.lineWidth=8;c.strokeRect(8,8,1520,368);c.textAlign='center';c.fillStyle='#ffb459';c.font='bold 116px monospace';c.fillText(club?'HAUNTED LOOP':'NORTH CITY / HALLOWEEN',768,166,1440);c.fillStyle='#c699ff';c.font='42px monospace';c.fillText(club?'COSTUME NIGHT  /  31.10  /  AFTER DARK':'GHOST SIGNALS  /  LANTERNS  /  COSTUME NIGHT',768,282,1440);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
  const signMat=new THREE.MeshBasicMaterial({map:texture,toneMapped:false,side:THREE.DoubleSide}),sign=new THREE.Mesh(new THREE.PlaneGeometry(club?4.2:12,club?1.05:3),signMat);sign.name='Halloween · festival sign';
  if(club)sign.position.set(-1.45,6.45,8.69);else{sign.position.set(plazaX(49),-7.8,plazaZ(12));sign.rotation.y=-Math.PI/2;}group.add(sign);
  let disposed=false;
  return {group,setActive:(value:boolean)=>{group.visible=value;},snapshot:()=>({active:group.visible,pumpkins,ghosts,bats,garlandLights,drawCalls:group.children.length}),
    dispose:()=>{if(disposed)return;disposed=true;group.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();});materials.forEach(m=>m.dispose());signMat.dispose();texture.dispose();},
  };
}
