import * as THREE from 'three';
import {CityRoundedBoxGeometry} from './osCityGeometry';

export const CITY_BALCONY_CAFE={
  x:3.99,z:-8.68,surface:.795,width:1.04,depth:.86,radius:.55,
  chairX:3.16,chairZ:-7.98,
  chairYaw:Math.atan2(3.99-3.16,-8.68+7.98),
  laptopYaw:Math.atan2(3.16-3.99,-7.98+8.68),
};

/** A compact cyberpunk workstation tucked inside the two outer corner railings. */
export function createCityBalconyCafe(colliders:THREE.Box3[]){
  const group=new THREE.Group();group.name='Balcony · Aster café table and chair';
  const table=new THREE.Group();table.name='Balcony café · laptop table';table.position.set(CITY_BALCONY_CAFE.x,0,CITY_BALCONY_CAFE.z);group.add(table);
  const armor=new THREE.MeshPhysicalMaterial({color:'#354c5d',roughness:.33,metalness:.66,clearcoat:.35,clearcoatRoughness:.3});
  const frame=new THREE.MeshStandardMaterial({color:'#16242e',roughness:.40,metalness:.62});
  const trim=new THREE.MeshStandardMaterial({color:'#839eac',roughness:.30,metalness:.86});
  const rubber=new THREE.MeshStandardMaterial({color:'#101b23',roughness:.96});
  const glass=new THREE.MeshPhysicalMaterial({color:'#294554',roughness:.23,metalness:.4,clearcoat:1,clearcoatRoughness:.20});
  const cyan=new THREE.MeshStandardMaterial({color:'#6eedff',emissive:'#38d9ff',emissiveIntensity:1.65,roughness:.3});
  const magenta=new THREE.MeshStandardMaterial({color:'#ff8cd7',emissive:'#ff36b7',emissiveIntensity:1.25,roughness:.3});
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const ink=canvas.getContext('2d')!;ink.fillStyle='#677887';ink.fillRect(0,0,256,256);
  for(let n=0;n<256;n+=2){ink.strokeStyle=n%4?'#a9b8c3':'#293c4a';ink.globalAlpha=.28;ink.beginPath();ink.moveTo(n,0);ink.lineTo(n,256);ink.moveTo(0,n);ink.lineTo(256,n);ink.stroke();}
  const weave=new THREE.CanvasTexture(canvas);weave.wrapS=weave.wrapT=THREE.RepeatWrapping;weave.repeat.set(5,5);weave.anisotropy=8;
  const fabric=new THREE.MeshPhysicalMaterial({color:'#40515f',roughness:.93,sheen:.35,sheenColor:new THREE.Color('#92b9d4'),sheenRoughness:.8,bumpMap:weave,bumpScale:.00065});
  const headFabric=fabric.clone();headFabric.color.set('#665875');
  const part=(parent:THREE.Object3D,name:string,geometry:THREE.BufferGeometry,material:THREE.Material,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geometry,material);m.name=name;m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;};
  const box=(parent:THREE.Object3D,name:string,w:number,h:number,d:number,material:THREE.Material,x:number,y:number,z:number,r=.01)=>part(parent,name,new CityRoundedBoxGeometry(w,h,d,3,r),material,x,y,z);
  const beam=(parent:THREE.Object3D,name:string,a:THREE.Vector3,b:THREE.Vector3,w:number,d:number,material:THREE.Material)=>{const m=box(parent,name,w,a.distanceTo(b),d,material,0,0,0,Math.min(w,d)*.15);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());return m;};
  const polygon=(w:number,d:number,c:number)=>[[-w/2+c,-d/2],[w/2-c,-d/2],[w/2,-d/2+c],[w/2,d/2-c],[w/2-c,d/2],[-w/2+c,d/2],[-w/2,d/2-c],[-w/2,-d/2+c]];
  const slab=(parent:THREE.Object3D,name:string,w:number,d:number,h:number,top:number,c:number,material:THREE.Material)=>{const shape=new THREE.Shape(polygon(w,d,c).map(([x,z])=>new THREE.Vector2(x,z))),geo=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:true,bevelSize:.0015,bevelThickness:.0015,bevelSegments:3,steps:1});geo.rotateX(-Math.PI/2);return part(parent,name,geo,material,0,top-h-.0015,0);};
  const line=(parent:THREE.Object3D,name:string,points:THREE.Vector3[],radius:number,material:THREE.Material,closed=false)=>{const curve=new THREE.CurvePath<THREE.Vector3>();for(let i=1;i<points.length;i++)curve.add(new THREE.LineCurve3(points[i-1],points[i]));if(closed)curve.add(new THREE.LineCurve3(points[points.length-1],points[0]));const m=part(parent,name,new THREE.TubeGeometry(curve,points.length*8,radius,6,closed),material);m.castShadow=false;return m;};
  // Three separate plates, with the laptop supported by the upper composite deck.
  slab(table,'Balcony café · graphite lower chassis',1.00,.82,.035,.737,.12,frame);
  slab(table,'Balcony café · machined armored skirt',1.04,.86,.027,.767,.13,trim);
  slab(table,'Balcony café · faceted composite tabletop',.996,.816,.028,CITY_BALCONY_CAFE.surface,.12,armor);
  line(table,'Balcony café · cyan perimeter light',polygon(1.028,.848,.13).map(([x,z])=>new THREE.Vector3(x,.769,z)),.0032,cyan,true);
  line(table,'Balcony café · magenta chassis split',[new THREE.Vector3(-.45,.728,.30),new THREE.Vector3(-.37,.728,.406),new THREE.Vector3(.28,.728,.406)],.003,magenta);
  line(table,'Balcony café · magenta corner marker',[new THREE.Vector3(-.514,.775,-.22),new THREE.Vector3(-.514,.775,-.294),new THREE.Vector3(-.384,.775,-.424),new THREE.Vector3(-.22,.775,-.424)],.0032,magenta);
  for(const x of [-.27,.27]){
    beam(table,'Balcony café · split cantilever pylon',new THREE.Vector3(x,.700,-.17),new THREE.Vector3(x*1.14,.057,.15),.075,.11,frame);
    beam(table,'Balcony café · titanium pylon face',new THREE.Vector3(x,.675,-.198),new THREE.Vector3(x*1.14,.115,.08),.043,.016,trim);
    beam(table,'Balcony café · powered pylon seam',new THREE.Vector3(x,.642,-.211),new THREE.Vector3(x*1.14,.142,.060),.004,.004,x<0?cyan:magenta);
    const foot=slab(table,'Balcony café · broad stabilizer sled',.16,.57,.032,.038,.035,frame);foot.position.x=x*1.14;foot.position.z=.035;
    for(const z of [-.17,.24])box(table,'Balcony café · table contact pad',.12,.006,.075,rubber,x*1.14,.003,z,.002);
  }
  box(table,'Balcony café · underside power cartridge',.23,.13,.16,armor,0,.665,-.12,.017);
  for(let i=0;i<5;i++)box(table,'Balcony café · cartridge heat sink',.17,.004,.012,trim,0,.62+i*.016,-.207,.001);
  beam(table,'Balcony café · structural cross brace',new THREE.Vector3(-.27,.692,-.17),new THREE.Vector3(.27,.692,-.17),.035,.045,trim);
  // A recessed touch strip and separate ports keep the usable centre clear.
  const uiCanvas=document.createElement('canvas');uiCanvas.width=1024;uiCanvas.height=192;const ui=uiCanvas.getContext('2d')!;ui.fillStyle='#081b28';ui.fillRect(0,0,1024,192);ui.strokeStyle='#54e8ff';ui.lineWidth=3;ui.strokeRect(6,6,1012,180);ui.fillStyle='#a7f3ff';ui.font='34px monospace';ui.fillText('ASTER / CORNER DECK',25,55);ui.font='22px monospace';ui.fillStyle='#f6a6df';ui.fillText('LINK 08  /  CHARGE  /  NIGHT SHIFT',25,98);for(let i=0;i<12;i++){ui.fillStyle=i>8?'#e17cce':'#60c9e5';ui.fillRect(26+i*80,133,55,14);}
  const uiMap=new THREE.CanvasTexture(uiCanvas);uiMap.colorSpace=THREE.SRGBColorSpace;uiMap.anisotropy=16;
  box(table,'Balcony café · inset touch-strip bezel',.55,.004,.067,frame,0,.795,.339,.008);
  const display=part(table,'Balcony café · illuminated touch strip',new THREE.PlaneGeometry(.525,.061),new THREE.MeshBasicMaterial({map:uiMap,toneMapped:false}),0,.7975,.339);display.rotation.x=-Math.PI/2;display.castShadow=display.receiveShadow=false;
  for(const x of [-.44,.44])for(const z of [-.28,.28]){const bolt=part(table,'Balcony café · recessed deck fastener',new THREE.CylinderGeometry(.006,.006,.0015,12),trim,x,.7955,z);bolt.castShadow=false;}
  for(const x of [-.14,-.06])box(table,'Balcony café · front USB-C port',.035,.009,.003,rubber,x,.752,.431,.002);
  for(const side of [-1,1])for(let i=0;i<4;i++)line(table,'Balcony café · etched corner circuitry',[new THREE.Vector3(side*.37,.7958,-.27+i*.035),new THREE.Vector3(side*.42,.7958,-.27+i*.035),new THREE.Vector3(side*.46,.7958,-.23+i*.035)],.0009,side<0?cyan:magenta);
  // Compact segmented cushions sit inside an angular, illuminated exoskeleton.
  const chair=new THREE.Group();chair.name='Balcony café · compact upholstered chair';chair.position.set(CITY_BALCONY_CAFE.chairX,0,CITY_BALCONY_CAFE.chairZ);chair.rotation.y=CITY_BALCONY_CAFE.chairYaw;group.add(chair);
  slab(chair,'Balcony café · armored chair seat pan',.55,.49,.035,.435,.075,armor);
  box(chair,'Balcony café · segmented woven seat',.475,.079,.424,fabric,0,.476,.008,.033);
  line(chair,'Balcony café · illuminated seat undercut',polygon(.54,.48,.075).map(([x,z])=>new THREE.Vector3(x,.420,z)),.0028,cyan,true);
  for(const x of [-.235,.235]){
    const skid=slab(chair,'Balcony café · angular chair skid',.078,.51,.023,.03,.023,frame);skid.position.x=x;skid.position.z=.015;
    for(const z of [-.19,.21])box(chair,'Balcony café · chair ground pad',.055,.006,.064,rubber,x,.003,z,.002);
    beam(chair,'Balcony café · swept seat support',new THREE.Vector3(x,.065,-.16),new THREE.Vector3(x,.414,.16),.035,.057,trim);
    beam(chair,'Balcony café · rear tension strut',new THREE.Vector3(x,.068,.20),new THREE.Vector3(x,.412,-.15),.020,.026,frame);
    line(chair,'Balcony café · illuminated swept frame',[new THREE.Vector3(x,.11,-.105),new THREE.Vector3(x,.405,.17),new THREE.Vector3(x,.48,.18)],.0028,x<0?cyan:magenta);
  }
  const back=new THREE.Group();back.name='Balcony café · angular chair back';back.position.set(0,.82,-.235);back.rotation.x=-.12;chair.add(back);
  const backOutline=new THREE.Shape([[-.22,-.30],[.22,-.30],[.285,-.17],[.285,.17],[.19,.30],[-.19,.30],[-.285,.17],[-.285,-.17]].map(([x,y])=>new THREE.Vector2(x,y)));
  const backGeometry=new THREE.ExtrudeGeometry(backOutline,{depth:.032,bevelEnabled:true,bevelSize:.005,bevelThickness:.005,bevelSegments:3,steps:1});backGeometry.translate(0,0,-.045);
  part(back,'Balcony café · faceted back armor',backGeometry,armor);
  for(const side of [-1,1])line(back,'Balcony café · rear armored light trace',[new THREE.Vector3(side*.218,-.285,-.051),new THREE.Vector3(side*.269,-.16,-.051),new THREE.Vector3(side*.269,.15,-.051),new THREE.Vector3(side*.182,.282,-.051)],.0038,side<0?cyan:magenta);
  box(back,'Balcony café · padded lumbar module',.438,.145,.078,fabric,0,-.195,.028,.029);
  box(back,'Balcony café · padded thoracic module',.436,.235,.071,fabric,0,.011,.023,.030);
  box(back,'Balcony café · violet head pad',.345,.080,.072,headFabric,0,.20,.025,.028);
  for(const side of [-1,1])line(back,'Balcony café · exoskeleton light guide',[new THREE.Vector3(side*.237,-.22,.003),new THREE.Vector3(side*.271,-.15,.003),new THREE.Vector3(side*.271,.15,.003),new THREE.Vector3(side*.185,.277,.003)],.003,side<0?cyan:magenta);
  box(back,'Balcony café · rear service spine',.085,.46,.045,frame,0,0,-.065,.012);
  for(const x of [-.052,.052])box(back,'Balcony café · rear power bus',.004,.36,.003,x<0?cyan:magenta,x,0,-.091,.001);
  const rearBadge=part(back,'Balcony café · rear status badge',new THREE.PlaneGeometry(.23,.043),new THREE.MeshBasicMaterial({map:uiMap,toneMapped:false}),0,.22,-.052);rearBadge.rotation.y=Math.PI;rearBadge.castShadow=rearBadge.receiveShadow=false;
  for(const y of [-.10,-.05,0,.05,.10])box(back,'Balcony café · rear ventilation louver',.16,.008,.015,trim,0,y,-.094,.002);
  for(const x of [-.275,.275]){
    beam(chair,'Balcony café · armrest cantilever',new THREE.Vector3(x,.443,-.14),new THREE.Vector3(x,.638,-.10),.026,.037,trim);
    box(chair,'Balcony café · compact arm cap',.061,.036,.275,glass,x,.657,.003,.012);
    box(chair,'Balcony café · arm interface light',.004,.002,.17,x<0?cyan:magenta,x,.676,.018,.0007);
  }
  for(const x of [-.205,.205])beam(chair,'Balcony café · backrest mounting strut',new THREE.Vector3(x,.408,-.165),new THREE.Vector3(x,.715,-.29),.025,.032,trim);
  const tableGlow=new THREE.PointLight('#42dfff',.30,1.1,2);tableGlow.name='Balcony café · underside cyan bounce';tableGlow.position.set(0,.34,0);table.add(tableGlow);
  const chairGlow=new THREE.PointLight('#e85aa9',.12,.65,2);chairGlow.name='Balcony café · seat magenta bounce';chairGlow.position.set(0,.30,0);chair.add(chairGlow);
  const owned=[new THREE.Box3().setFromObject(table),new THREE.Box3().setFromObject(chair)];
  colliders.push(...owned);group.userData.layout={...CITY_BALCONY_CAFE,corner:'northeast outer corner',style:'Faceted cyberpunk armor, split pylons, segmented upholstery, cyan and magenta guides',innerWalkingRouteX:2.03};
  return{group,table,chair,colliders:owned,layout:group.userData.layout};
}
