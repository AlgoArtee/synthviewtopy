import * as THREE from 'three';
import { CityRoundedBoxGeometry } from './osCityGeometry';

/** A wall-hung smart WC: actual bowl cavity, open seat, hinged lid and concealed carrier. */
export function createOsCityToilet() {
  const group=new THREE.Group();group.name='Bathroom · wall-hung smart toilet';
  group.position.set(1.325,0,-1.16);group.rotation.y=-Math.PI/2;
  const ceramic=new THREE.MeshPhysicalMaterial({color:'#f1f2f1',roughness:.19,clearcoat:.55,clearcoatRoughness:.17});
  const seatMaterial=new THREE.MeshPhysicalMaterial({color:'#f4f4f0',roughness:.25,clearcoat:.25});
  const metal=new THREE.MeshStandardMaterial({color:'#a2b1b9',metalness:.87,roughness:.24});
  const graphite=new THREE.MeshStandardMaterial({color:'#23323c',roughness:.36,metalness:.25});
  const cyan=new THREE.MeshStandardMaterial({color:'#8dd9e0',emissive:'#73c9d7',emissiveIntensity:.6,roughness:.35});
  const add=(name:string,geometry:THREE.BufferGeometry,material:THREE.Material,position:number[],parent:THREE.Object3D=group)=>{
    const mesh=new THREE.Mesh(geometry,material);mesh.name='WC · '+name;mesh.position.set(position[0],position[1],position[2]);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
  };
  const box=(name:string,size:number[],position:number[],material:THREE.Material,radius=.012,parent:THREE.Object3D=group)=>add(name,new CityRoundedBoxGeometry(size[0],size[1],size[2],4,radius),material,position,parent);
  const lathe=(points:number[][],width:number,depth:number)=>{
    const curve=new THREE.SplineCurve(points.map(([r,y])=>new THREE.Vector2(r,y)));
    const geometry=new THREE.LatheGeometry(curve.getPoints(points.length*5),96);geometry.scale(width,1,depth);return geometry;
  };
  box('concealed wall carrier',[.35,.245,.135],[0,.295,.067],ceramic,.045);
  box('wall isolation gasket',[.32,.22,.008],[0,.295,.004],graphite,.025);
  const bowl=lathe([[0,.17],[.45,.17],[.68,.192],[.85,.25],[.97,.34],[1,.412],[.985,.43],[.94,.437],[.87,.432],[.81,.402],[.70,.33],[.54,.26],[.30,.225],[0,.222]],.205,.275);
  add('continuous glazed bowl and deep washdown cavity',bowl,ceramic,[0,0,.295]);
  const seat=lathe([[.99,.447],[1.03,.451],[1.045,.462],[1.025,.476],[.99,.48],[.85,.478],[.81,.468],[.82,.455],[.87,.447],[.99,.447]],.202,.27);
  add('separate open soft-close seat',seat,seatMaterial,[0,0,.295]);
  box('integrated wash unit',[.398,.064,.145],[0,.453,.077],seatMaterial,.026);
  // The lid rises from its rear hinge, instead of covering the bowl with a solid oval.
  const hinge=new THREE.Group();hinge.name='WC · raised soft-close lid';hinge.position.set(0,.483,.135);hinge.rotation.x=-Math.PI*.47;group.add(hinge);
  const lidProfile=[[0,-.011],[.70,-.011],[.96,-.006],[1,.004],[.98,.018],[.90,.025],[.55,.027],[0,.027]];
  add('slim sculpted lid',lathe(lidProfile,.198,.218),seatMaterial,[0,0,.18],hinge);
  const liner=new THREE.MeshStandardMaterial({color:'#dfe5e5',roughness:.48});
  const inset=add('lid underside inset',new THREE.CircleGeometry(1,80),liner,[0,-.012,.18],hinge);inset.rotation.x=Math.PI/2;inset.scale.set(.167,.186,1);
  for(const x of [-.122,.122]){
    const pin=add('satin hinge pivot',new THREE.CylinderGeometry(.014,.014,.065,28),metal,[x,.487,.133]);pin.rotation.z=Math.PI/2;
    box('seat contact bumper',[.026,.009,.032],[Math.sign(x)*.105,.442,.50],liner,.004);
  }
  box('retracted wash nozzle recess',[.074,.035,.013],[0,.386,.115],graphite,.012);
  box('stainless nozzle tip',[.030,.013,.014],[0,.378,.124],metal,.005);
  const pool=add('water seal',new THREE.CircleGeometry(1,64),new THREE.MeshPhysicalMaterial({color:'#a3c4cb',roughness:.12,metalness:.06,transparent:true,opacity:.65,depthWrite:false}),[0,.238,.302]);pool.rotation.x=-Math.PI/2;pool.scale.set(.081,.105,1);pool.castShadow=false;
  // Small practical indicators, no additional realtime lights or neon outline around the seat.
  box('status light',[.054,.004,.006],[0,.484,.045],cyan,.002);
  box('side control inset',[.008,.033,.105],[.201,.442,.08],graphite,.008);
  for(let i=0;i<3;i++){
    const button=add('side touch control',new THREE.CircleGeometry(.006,20),i===0?cyan:metal,[.206,.444,.049+i*.03]);button.rotation.y=Math.PI/2;
  }
  box('flush plate',[.22,.14,.016],[0,1.015,.011],metal,.014);
  box('large flush key',[.107,.088,.006],[-.04,1.015,.023],ceramic,.009);
  box('small flush key',[.067,.088,.006],[.058,1.015,.023],ceramic,.009);
  box('flush plate indicator',[.028,.003,.004],[.058,.971,.028],cyan,.001);
  group.userData.toilet={style:'Wall-hung smart washdown WC',width:.422,projection:.577,seatHeight:.48,floorClearance:.17,hollowBowl:true,openSeat:true,raisedLid:true,concealedConnections:true};
  return group;
}
