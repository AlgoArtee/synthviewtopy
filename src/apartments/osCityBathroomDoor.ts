import * as THREE from 'three';
import { CityRoundedBoxGeometry } from './osCityGeometry';

/** A pearl privacy leaf that retracts into the bathroom's real wall pocket. */
export function createOsCityBathroomDoor(colliders:THREE.Box3[]){
  const group=new THREE.Group();group.name='Bathroom · clickable pocket privacy door';
  const pearl=new THREE.MeshPhysicalMaterial({color:'#e5e9e9',roughness:.34,clearcoat:.24,clearcoatRoughness:.3});
  const metal=new THREE.MeshStandardMaterial({color:'#a5b5c1',metalness:.9,roughness:.25});
  const graphite=new THREE.MeshStandardMaterial({color:'#23343e',roughness:.45,metalness:.25});
  const indicator=new THREE.MeshStandardMaterial({color:'#f0a6cb',emissive:'#ed8fc5',emissiveIntensity:.6,roughness:.35});
  const part=(parent:THREE.Object3D,name:string,size:number[],position:number[],material:THREE.Material,radius=.003)=>{
    const mesh=new THREE.Mesh(new CityRoundedBoxGeometry(size[0],size[1],size[2],2,radius),material);mesh.name='Toilet door · '+name;mesh.position.set(position[0],position[1],position[2]);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
  };
  for(const x of [.14,1.17])part(group,'satin metal jamb',[.026,2.52,.17],[x,1.26,-.15],metal);
  part(group,'concealed overhead track',[2.06,.032,.115],[.155,2.512,-.15],metal);
  part(group,'flush floor guide',[.026,.008,.068],[.14,.015,-.15],graphite);
  for(const side of [-1,1]){
    part(group,'two-sided touch plate',[.065,.24,.012],[1.25,1.14,-.15+side*.073],graphite,.009);
    part(group,'door status strip',[.026,.075,.003],[1.25,1.16,-.15+side*.0805],indicator,.001);
    part(group,'touch key',[.025,.024,.003],[1.25,1.08,-.15+side*.0805],metal,.004);
  }
  const leaf=new THREE.Group();leaf.name='Toilet door · sliding privacy leaf';leaf.position.z=-.15;group.add(leaf);
  const width=1.045,height=2.47,thickness=.045,bottom=.018,closedX=.66,openX=-.3475;
  const shape=new THREE.Shape(),r=.009,half=width/2;
  shape.moveTo(-half+r,bottom);shape.lineTo(half-r,bottom);shape.quadraticCurveTo(half,bottom,half,bottom+r);shape.lineTo(half,bottom+height-r);shape.quadraticCurveTo(half,bottom+height,half-r,bottom+height);shape.lineTo(-half+r,bottom+height);shape.quadraticCurveTo(-half,bottom+height,-half,bottom+height-r);shape.lineTo(-half,bottom+r);shape.quadraticCurveTo(-half,bottom,-half+r,bottom);
  // A genuine inset grip on each face, rather than a protruding lever in the pocket.
  const gripX=half-.12,gripY=1.14,grip=new THREE.Path();
  grip.moveTo(gripX-.036,gripY-.13);grip.lineTo(gripX-.036,gripY+.13);grip.lineTo(gripX+.036,gripY+.13);grip.lineTo(gripX+.036,gripY-.13);grip.closePath();shape.holes.push(grip);
  const panelGeometry=new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:false,curveSegments:6});panelGeometry.translate(0,0,-thickness/2);
  const panel=new THREE.Mesh(panelGeometry,pearl);panel.name='Toilet door · pearl privacy panel';panel.castShadow=panel.receiveShadow=true;leaf.add(panel);
  part(leaf,'recessed pull core',[.068,.252,.010],[gripX,gripY,0],graphite,.004);
  for(const side of [-1,1]){
    for(const x of [gripX-.0375,gripX+.0375])part(leaf,'flush pull surround',[.003,.267,.002],[x,gripY,side*.023],metal,.0005);
    for(const y of [gripY-.132,gripY+.132])part(leaf,'flush pull surround',[.078,.003,.002],[gripX,y,side*.023],metal,.0005);
    part(leaf,'recessed finger ledge',[.064,.011,.012],[gripX,gripY-.10,side*.010],metal,.002);
    part(leaf,'fine lower panel reveal',[width-.05,.003,.001],[0,.28,side*.0228],metal,.0003);
  }
  part(leaf,'leading edge finger well',[.002,.20,.026],[half+.001,gripY,0],graphite,.002);
  for(const y of [gripY-.11,gripY+.11])part(leaf,'pocket edge pull',[.018,.012,.028],[half+.007,y,0],metal,.002);
  // A small etched WC badge belongs to the door, with no additional UI panel.
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='#526a76';ctx.font='500 72px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('WC',128,65);
  const badge=new THREE.CanvasTexture(canvas);badge.colorSpace=THREE.SRGBColorSpace;
  const badgeMaterial=new THREE.MeshBasicMaterial({map:badge,transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});
  for(const side of [-1,1]){const label=new THREE.Mesh(new THREE.PlaneGeometry(.16,.08),badgeMaterial);label.name='Toilet door · etched WC badge';label.position.set(gripX,1.80,side*.023);if(side<0)label.rotation.y=Math.PI;leaf.add(label);}
  const collider=new THREE.Box3();colliders.push(collider);
  let mode:'open'|'closed'='closed',fraction=0,obstructed=false;
  const desired=()=>mode==='open'?1:0;
  const xAt=(f:number)=>THREE.MathUtils.lerp(closedX,openX,f);
  function snapshot(){return{mode,type:'pocket sliding privacy door',openFraction:+fraction.toFixed(4),clearWidth:+THREE.MathUtils.clamp(1.157-(leaf.position.x+half+.018),0,1.004).toFixed(4),transitioning:Math.abs(fraction-desired())>.0001,obstructed,leafX:+leaf.position.x.toFixed(4),openingHeight:2.49};}
  function sync(){
    leaf.position.x=xAt(fraction);collider.min.set(leaf.position.x-half,bottom,-.178);collider.max.set(leaf.position.x+half+.018,bottom+height,-.122);
    const color=mode==='closed'?'#ed8fc5':'#78d6e4';indicator.color.set(color);indicator.emissive.set(color);group.userData.door=snapshot();
  }
  function toggle(){mode=mode==='closed'?'open':'closed';obstructed=false;sync();}
  function update(dt:number,listener?:{x:number;y:number;z:number},reducedMotion=false){
    const next=reducedMotion?desired():THREE.MathUtils.damp(fraction,desired(),7,Math.max(0,Math.min(.05,dt)));
    const candidate=Math.abs(next-desired())<.0001?desired():next;
    const minX=Math.min(xAt(fraction),xAt(candidate))-half-.24,maxX=Math.max(xAt(fraction),xAt(candidate))+half+.018+.24;
    obstructed=!!listener&&candidate!==fraction&&listener.y<height+1.65&&listener.x>minX&&listener.x<maxX&&listener.z>-.178-.24&&listener.z<-.122+.24;
    const moved=!obstructed&&candidate!==fraction;if(!obstructed)fraction=candidate;sync();return moved;
  }
  sync();
  return{group,pickRoot:group,toggle,update,getSnapshot:snapshot};
}
