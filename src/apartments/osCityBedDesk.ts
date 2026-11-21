import * as THREE from 'three';
import {CityRoundedBoxGeometry} from './osCityGeometry';
import {createCityBalconyCafe,CITY_BALCONY_CAFE} from './osCityBalconyCafe';
import {createCityLaptopMaterials,createCityLaptopKeyboard,createCityLaptopAuxiliary,cityLaptopMetricUV} from './osCityLaptopHardware';

export const CITY_BED_DESK_LAYOUT={x:-4.85,z:-8.00,yaw:-.14,width:1.16,depth:.66};
export const CITY_BED_DESK_MODES=[
  {id:'tray',label:'Bed tray',description:'A level surface for reading, a snack or a relaxed laptop session.'},
  {id:'work',label:'Laptop desk',description:'Raise the magnetic laptop deck to a comfortable ten-degree angle.'},
] as const;
export const CITY_LAPTOP_LOCATIONS=[
  {id:'bed-window',label:'Bed · by the window',description:'The original view, with the bed table.',x:-4.85,z:-8,yaw:-.14,withTable:true,surface:0},
  {id:'bed-center',label:'Bed · centre',description:'A roomy workspace in the middle of the bed.',x:-5.55,z:-5.25,yaw:0,withTable:true,surface:0},
  {id:'bed-left',label:'Bed · left side',description:'A quiet corner on the western side.',x:-7.35,z:-5.5,yaw:.12,withTable:true,surface:0},
  {id:'bed-right',label:'Bed · right side',description:'Toward the apartment, with the bed table.',x:-3.45,z:-5.25,yaw:-.12,withTable:true,surface:0},
  {id:'bed-foot',label:'Bed · foot of the bed',description:'Near the living room, with the bed table.',x:-5.55,z:-2.7,yaw:0,withTable:true,surface:0},
  {id:'desk-left',label:'Apartment desk · left',description:'Laptop only, on the porcelain desk.',x:-.97,z:5.7,yaw:Math.PI,withTable:false,surface:.8035},
  {id:'desk-right',label:'Apartment desk · right',description:'Laptop only, at the other end of the desk.',x:.85,z:5.7,yaw:Math.PI,withTable:false,surface:.8035},
  {id:'balcony',label:'Balcony corner deck',description:'Laptop only, at the cyberpunk table in the outer corner.',x:CITY_BALCONY_CAFE.x,z:CITY_BALCONY_CAFE.z,yaw:CITY_BALCONY_CAFE.laptopYaw,withTable:false,surface:CITY_BALCONY_CAFE.surface},
] as const;
type Mode=typeof CITY_BED_DESK_MODES[number]['id'];
type LaptopLocation=typeof CITY_LAPTOP_LOCATIONS[number];

/** An adjustable tray on four independently seated feet, with an attached portable computer. */
export function createCityBedDesk(heightAt:(x:number,z:number)=>number,colliders:THREE.Box3[]){
  const group=new THREE.Group();group.name='Bed · Aster dual-purpose laptop table';
  const spec=CITY_BED_DESK_LAYOUT;group.position.set(spec.x,0,spec.z);group.rotation.y=spec.yaw;
  const table=new THREE.Group();table.name='Bed desk · portable table assembly';group.add(table);
  const cafe=createCityBalconyCafe(colliders);
  let location:LaptopLocation=CITY_LAPTOP_LOCATIONS[0],mode:Mode='work',laptopState:'open'|'closed'='open',saved=false;
  type LocationId=LaptopLocation['id'];
  // The front of the laptop is +Z: compass north is -Z and east is +X.
  const defaultHeadings=Object.fromEntries(CITY_LAPTOP_LOCATIONS.map(option=>[option.id,THREE.MathUtils.euclideanModulo(180-THREE.MathUtils.radToDeg(option.yaw),360)])) as Record<LocationId,number>;
  const headings={...defaultHeadings};
  const storageKey='north-city-bed-desk-v1';
  try{const item=JSON.parse(localStorage.getItem(storageKey)??'null');if(CITY_BED_DESK_MODES.some(m=>m.id===item?.mode))mode=item.mode;const found=CITY_LAPTOP_LOCATIONS.find(option=>option.id===item?.location);if(found)location=found;if(item?.laptopState==='closed')laptopState='closed';if(item?.headings&&typeof item.headings==='object'&&!Array.isArray(item.headings))for(const {id} of CITY_LAPTOP_LOCATIONS){const heading=item.headings[id];if(typeof heading==='number'&&Number.isFinite(heading)&&heading>=0&&heading<=360)headings[id]=THREE.MathUtils.euclideanModulo(heading,360);}saved=!!item;}catch{/* Optional storage. */}
  const pearl=new THREE.MeshPhysicalMaterial({color:'#dce8ed',metalness:.55,roughness:.26,clearcoat:.45});
  const graphite=new THREE.MeshStandardMaterial({color:'#162934',metalness:.58,roughness:.35});
  const smoked=new THREE.MeshPhysicalMaterial({color:'#29424f',metalness:.45,roughness:.30,clearcoat:.6});
  const rubber=new THREE.MeshStandardMaterial({color:'#5d707d',roughness:.97});
  const cyan=new THREE.MeshStandardMaterial({color:'#a0e1ee',emissive:'#6dd6e8',emissiveIntensity:1.3,roughness:.35});
  const pink=new THREE.MeshStandardMaterial({color:'#dab1ce',emissive:'#ec98d0',emissiveIntensity:.8,roughness:.4});
  const part=(parent:THREE.Object3D,name:string,geometry:THREE.BufferGeometry,material:THREE.Material,p:number[])=>{const m=new THREE.Mesh(geometry,material);m.name=name;m.position.fromArray(p);m.castShadow=m.receiveShadow=true;parent.add(m);return m;};
  const box=(parent:THREE.Object3D,name:string,w:number,h:number,d:number,material:THREE.Material,x:number,y:number,z:number,r=.005)=>part(parent,name,new CityRoundedBoxGeometry(w,h,d,2,r),material,[x,y,z]);
  const outline=(w:number,h:number,r:number)=>{const points=[[-w/2+r,-h/2],[w/2-r,-h/2],[w/2,-h/2+r],[w/2,h/2-r],[w/2-r,h/2],[-w/2+r,h/2],[-w/2,h/2-r],[-w/2,-h/2+r]];return new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));};
  const slab=(parent:THREE.Object3D,name:string,w:number,d:number,h:number,r:number,material:THREE.Material,x:number,y:number,z:number)=>{const geometry=new THREE.ExtrudeGeometry(outline(w,d,r),{depth:h,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.0015,bevelThickness:.0015});geometry.rotateX(-Math.PI/2);geometry.translate(0,-h/2,0);return part(parent,name,geometry,material,[x,y,z]);};
  const worldXZ=(x:number,z:number)=>({x:group.position.x+x*Math.cos(group.rotation.y)+z*Math.sin(group.rotation.y),z:group.position.z-x*Math.sin(group.rotation.y)+z*Math.cos(group.rotation.y)});
  const feet=[[-.46,-.235],[.46,-.235],[-.46,.235],[.46,.235]].map(([x,z])=>{
    const sample:number[]=[];for(let ix=-4;ix<=4;ix++)for(let iz=-4;iz<=4;iz++){const p=worldXZ(x+ix*.015,z+iz*.01625);sample.push(heightAt(p.x,p.z));}
    return{x,z,y:Math.max(...sample)+.001};
  });
  const topY=Math.max(...feet.map(f=>f.y))+.35;
  let surfaceY=topY;
  slab(table,'Bed desk · faceted titanium tray',1.16,.66,.028,.085,pearl,0,topY,0);
  slab(table,'Bed desk · floating graphite subframe',1.10,.60,.022,.07,graphite,0,topY-.026,0);
  slab(table,'Bed desk · lower pearl chassis reveal',1.045,.55,.008,.06,pearl,0,topY-.043,0);
  const fabricCanvas=document.createElement('canvas');fabricCanvas.width=fabricCanvas.height=256;const fi=fabricCanvas.getContext('2d')!;fi.fillStyle='#49606a';fi.fillRect(0,0,256,256);for(let y=0;y<256;y+=4)for(let x=0;x<256;x+=4){fi.fillStyle=(x+y)%8?'#536d74':'#344b55';fi.fillRect(x,y,3,2);}
  const fabricMap=new THREE.CanvasTexture(fabricCanvas);fabricMap.wrapS=fabricMap.wrapT=THREE.RepeatWrapping;fabricMap.repeat.set(6,9);fabricMap.anisotropy=8;
  const padMaterial=new THREE.MeshPhysicalMaterial({color:'#a8bbbe',roughness:.84,sheen:.18,bumpMap:fabricMap,bumpScale:.0005,map:fabricMap});
  box(table,'Bed desk · soft woven reading surface',.29,.004,.52,padMaterial,-.389,topY+.018,0,.012);
  for(const x of [-.564,.564])box(table,'Bed desk · cyan perimeter inlay',.003,.003,.46,cyan,x,topY+.014,0,.001);
  for(const x of [-.41,.41])box(table,'Bed desk · floating light corner',.21,.003,.003,x<0?pink:cyan,x,topY+.018,.302,.001);
  const coaster=part(table,'Bed desk · induction coaster',new THREE.TorusGeometry(.067,.0018,6,56),cyan,[-.39,topY+.023,-.12]);coaster.rotation.x=Math.PI/2;
  const controlsCanvas=document.createElement('canvas');controlsCanvas.width=768;controlsCanvas.height=128;const ci=controlsCanvas.getContext('2d')!;ci.fillStyle='#11242c';ci.fillRect(0,0,768,128);ci.fillStyle='#bce8ea';ci.font='32px monospace';ci.fillText('ASTER / MAGNETIC DOCK',24,53);ci.fillStyle='#84b3c1';ci.font='22px monospace';ci.fillText('LEVEL  ·  LIFT  ·  POWER',24,98);const controlMap=new THREE.CanvasTexture(controlsCanvas);controlMap.colorSpace=THREE.SRGBColorSpace;controlMap.anisotropy=8;
  box(table,'Bed desk · recessed control panel',.254,.004,.046,graphite,-.33,topY+.021,.245,.006);const panel=part(table,'Bed desk · dock control display',new THREE.PlaneGeometry(.24,.04),new THREE.MeshBasicMaterial({map:controlMap,toneMapped:false}),[-.33,topY+.0235,.245]);panel.rotation.x=-Math.PI/2;panel.castShadow=false;
  const legPosers:((y:number)=>void)[]=[];
  for(const f of feet){
    const foot=box(table,'Bed desk · compliant duvet foot',.12,.018,.13,rubber,f.x,f.y+.009,f.z,.008);
    const upper=new THREE.Vector3(f.x*.88,topY-.045,f.z*.67),lower=new THREE.Vector3(f.x,f.y+.021,f.z),joint=new THREE.Vector3(f.x*1.06,f.y+(topY-f.y)*.48,f.z*.82);
    const upperDirection=upper.clone().sub(joint),lowerDirection=joint.clone().sub(lower);
    const armLength=upperDirection.length(),pistonLength=lowerDirection.length();
    const arm=box(table,'Bed desk · articulated composite arm',.037,armLength,.045,pearl,...upper.clone().add(joint).multiplyScalar(.5).toArray() as [number,number,number],.009);arm.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),upperDirection.normalize());
    const piston=part(table,'Bed desk · telescopic graphite piston',new THREE.CylinderGeometry(.011,.014,pistonLength,16),graphite,joint.clone().add(lower).multiplyScalar(.5).toArray());piston.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),lowerDirection.normalize());
    const collar=part(table,'Bed desk · brushed actuator collar',new THREE.CylinderGeometry(.019,.019,.055,20),pearl,joint.clone().lerp(lower,.23).toArray());collar.quaternion.copy(piston.quaternion);
    const knuckle=part(table,'Bed desk · folding knee joint',new THREE.CylinderGeometry(.027,.027,.054,24),graphite,joint.toArray());knuckle.rotation.x=Math.PI/2;
    const jointLight=part(table,'Bed desk · actuator status ring',new THREE.TorusGeometry(.022,.0017,6,40),cyan,[joint.x,joint.y,joint.z+.028]);jointLight.castShadow=false;
    box(table,'Bed desk · folding pivot',.058,.04,.054,graphite,upper.x,upper.y,upper.z,.012);
    legPosers.push(y=>{foot.position.y=y+.009;lower.set(f.x,y+.021,f.z);joint.set(f.x*1.06,y+(topY-y)*.48,f.z*.82);const a=upper.clone().sub(joint),b=joint.clone().sub(lower);arm.position.copy(upper).add(joint).multiplyScalar(.5);arm.scale.y=a.length()/armLength;arm.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),a.normalize());piston.position.copy(joint).add(lower).multiplyScalar(.5);piston.scale.y=b.length()/pistonLength;piston.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.normalize());collar.position.copy(joint).lerp(lower,.23);collar.quaternion.copy(piston.quaternion);knuckle.position.copy(joint);jointLight.position.set(joint.x,joint.y,joint.z+.028);});
  }
  const deck=new THREE.Group();deck.name='Bed desk · motorized laptop deck';deck.position.set(.15,topY+.032,.235);table.add(deck);
  slab(deck,'Bed desk · lifting glass-composite deck',.72,.46,.018,.035,smoked,0,0,-.23);
  for(const x of [-.35,.35])box(deck,'Bed desk · deck light seam',.002,.002,.36,cyan,x,.010,-.23,.0007);
  box(deck,'Bed desk · magnetic front stop',.49,.016,.025,pearl,0,.016,-.029,.006);
  for(const x of [-.28,.28]){const hinge=part(table,'Bed desk · powered hinge',new THREE.CylinderGeometry(.026,.026,.065,24),graphite,[.15+x,topY+.020,.235]);hinge.rotation.z=Math.PI/2;}
  const laptop=new THREE.Group();laptop.name='Laptop · Aster ultralight neural computer';laptop.position.set(0,.014,-.24);deck.add(laptop);
  const hardware=createCityLaptopMaterials();
  const unibody=slab(laptop,'Laptop · faceted titanium unibody',.455,.297,.012,.026,hardware.metal,0,.007,0);cityLaptopMetricUV(unibody.geometry);
  const palmRest=slab(laptop,'Laptop · anodized keyboard deck',.439,.279,.004,.024,hardware.deck,0,.016,0);cityLaptopMetricUV(palmRest.geometry);
  for(const x of [-.172,.172])for(const z of [-.104,.104])box(laptop,'Laptop · silicone contact pad',.052,.003,.025,rubber,x,-.002,z,.001);
  for(const x of [-.228,.228]){
    box(laptop,'Laptop · recessed USB-C port',.0015,.0045,.024,hardware.dark,x,.008,.012,.0005);
    box(laptop,'Laptop · precision side ventilation',.0015,.003,.058,hardware.dark,x,.008,-.065,.0005);
  }
  for(const x of [-.167,.167]){const hinge=part(laptop,'Laptop · machined barrel hinge',new THREE.CylinderGeometry(.009,.009,.074,32),hardware.metal,[x,.025,-.137]);hinge.rotation.z=Math.PI/2;}
  for(const x of [-.224,.224])box(laptop,'Laptop · machined perimeter seam',.001,.0007,.221,hardware.dark,x,.009,0,.0003);
  const keyboard=createCityLaptopKeyboard(laptop,hardware.grain);
  box(laptop,'Laptop · recessed trackpad reveal',.146,.001,.075,hardware.dark,0,.0196,.085,.0004);
  const trackpad=box(laptop,'Laptop · matte haptic trackpad',.142,.0015,.071,hardware.trackpad,0,.0195,.085,.0006);cityLaptopMetricUV(trackpad.geometry);
  const screenRoot=new THREE.Group();screenRoot.name='Laptop · articulated display hinge';screenRoot.position.set(0,.026,-.139);screenRoot.rotation.x=-.20;laptop.add(screenRoot);
  const displayShape=outline(.449,.285,.023);
  const lidMaterial=hardware.lid;
  const lidGeometry=new THREE.ExtrudeGeometry(outline(.449,.279,.023),{depth:.007,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:3,steps:1});lidGeometry.translate(0,.1395,-.008);cityLaptopMetricUV(lidGeometry);
  part(screenRoot,'Laptop · satin titanium display housing',lidGeometry,lidMaterial,[0,0,0]);
  part(screenRoot,'Laptop · soft black display bezel',new THREE.ShapeGeometry(displayShape).translate(0,.1395,.0006),hardware.dark,[0,0,0]);
  for(const side of [-1,1]){
    const points=[new THREE.Vector3(side*.218,.019,.0015),new THREE.Vector3(side*.220,.14,.0015),new THREE.Vector3(side*.213,.267,.0015)];
    part(screenRoot,'Laptop · precision display edge',new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),36,.0008,8),hardware.metal,[0,0,0]);
  }
  part(screenRoot,'Laptop · privacy camera lens',new THREE.SphereGeometry(.0024,16,8),smoked,[0,.273,.0015]);box(screenRoot,'Laptop · camera privacy slider',.013,.003,.002,pearl,.012,.273,.0015,.0007);
  const screenCanvas=document.createElement('canvas');screenCanvas.width=1280;screenCanvas.height=800;const screenInk=screenCanvas.getContext('2d')!;
  const screenMap=new THREE.CanvasTexture(screenCanvas);screenMap.colorSpace=THREE.SRGBColorSpace;screenMap.generateMipmaps=false;screenMap.minFilter=THREE.LinearFilter;screenMap.anisotropy=4;
  const displayFace=new THREE.ShapeGeometry(outline(.431,.255,.012));const faceUv=displayFace.getAttribute('uv'),facePosition=displayFace.getAttribute('position');for(let i=0;i<faceUv.count;i++)faceUv.setXY(i,(facePosition.getX(i)+.2155)/.431,(facePosition.getY(i)+.1275)/.255);
  const screen=part(screenRoot,'Laptop · live neural workspace',displayFace,new THREE.MeshBasicMaterial({map:screenMap,toneMapped:false}),[0,.1395,.0019]);screen.castShadow=screen.receiveShadow=false;
  const auxiliary=createCityLaptopAuxiliary(screenRoot,hardware.metal,hardware.dark,laptop);
  const spine=part(screenRoot,'Laptop · etched rear insignia',new THREE.TorusGeometry(.018,.0007,6,48,Math.PI*1.65),hardware.indicator,[0,.14,-.0105]);spine.rotation.y=Math.PI;
  let angle=location.withTable&&mode==='work'?Math.PI/18:0,lidAngle=laptopState==='open'?-.20:Math.PI/2,auxiliaryAngle=laptopState==='open'?-.08:Math.PI,clock=0,lastPaint=-1,screenRevision=0,paintedRevision=0,disposed=false,obstructed=false,placementBlocked=false,rotationBlocked=false;
  const listeners=new Set<()=>void>(),collider=new THREE.Box3();colliders.push(collider);
  function paint(){
    const c=screenInk,w=1280,h=800;c.fillStyle='#071724';c.fillRect(0,0,w,h);const gradient=c.createLinearGradient(0,0,w,h);gradient.addColorStop(0,'#122f42');gradient.addColorStop(1,'#07111c');c.fillStyle=gradient;c.fillRect(12,12,w-24,h-24);
    c.strokeStyle='#315b70';c.lineWidth=2;for(let x=32;x<w;x+=40){c.beginPath();c.moveTo(x,96);c.lineTo(x,h-52);c.stroke();}c.fillStyle='#102538';c.fillRect(20,20,w-40,75);c.fillStyle='#b7edf4';c.font='600 29px monospace';c.fillText('ASTER / NEURAL WORKSPACE',43,66);c.fillStyle='#dcafd1';c.font='22px monospace';c.fillText('LOCAL  //  01',1030,65);
    c.fillStyle='#0b1b2a';c.fillRect(42,122,722,550);c.strokeStyle='#397a91';c.strokeRect(42,122,722,550);c.fillStyle='#83c7dc';c.font='21px monospace';c.fillText('SYNAPTIC MODEL / LIVE',63,158);
    const center=[400,403],nodes:number[][]=[];
    for(let i=0;i<62;i++){const phi=i*2.399963+clock*.09,z=1-2*(i+.5)/62,r=Math.sqrt(1-z*z),x=Math.cos(phi)*r,y=Math.sin(phi)*r;nodes.push([center[0]+x*212,center[1]+z*181+y*35,y]);}
    c.lineWidth=1.4;nodes.forEach((a,i)=>{for(let j=i+1;j<nodes.length;j++){const b=nodes[j],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d<75){c.strokeStyle=`rgba(114,220,239,${.10+(a[2]+1)*.16})`;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();}}c.fillStyle=i%7===0?'#f3b6df':'#9ae8f4';c.beginPath();c.arc(a[0],a[1],2.4+(a[2]+1),0,Math.PI*2);c.fill();});
    c.strokeStyle='#cfa6d1';c.lineWidth=2;c.beginPath();for(let x=0;x<650;x++){const y=624+Math.sin(x*.033-clock*.7)*11+Math.sin(x*.079+clock*.4)*5;x===0?c.moveTo(70+x,y):c.lineTo(70+x,y);}c.stroke();
    c.fillStyle='#0b2130';c.fillRect(790,122,444,550);c.strokeStyle='#397a91';c.strokeRect(790,122,444,550);c.fillStyle='#c1edf4';c.font='23px monospace';c.fillText('MEMORY / STUDY',816,164);c.font='20px monospace';
    const code=['connect: north_city.local','workspace: nocturne','sync_notes()','restore: last_dream','compose: quiet_hours','render: tomorrow'];code.forEach((line,i)=>{c.fillStyle=i===Math.floor(clock*.33)%6?'#edb7dd':'#87b4c9';c.fillText(line,814,222+i*48);});
    for(let i=0;i<16;i++){const v=25+Math.sin(i*.7+clock*.4)*18+i%4*8;c.fillStyle=i%5===0?'#c795c5':'#559cb5';c.fillRect(815+i*24,620-v,13,v);}c.fillStyle='#70bacb';c.font='21px monospace';c.fillText('FOCUS  /  BREATHE  /  CREATE',44,744);c.fillText('ENCRYPTED · ONLINE',969,744);screenMap.needsUpdate=true;paintedRevision=screenRevision;
  }
  const target=()=>location.withTable&&mode==='work'?Math.PI/18:0;
  const lidTarget=()=>laptopState==='open'?-.20:Math.PI/2;
  const auxiliaryTarget=()=>laptopState==='open'?-.08:Math.PI;
  const moving=()=>Math.abs(angle-target())>.0001||Math.abs(lidAngle-lidTarget())>.0001||Math.abs(auxiliaryAngle-auxiliaryTarget())>.0001;
  function pose(){deck.rotation.x=angle;screenRoot.rotation.x=lidAngle;screen.visible=laptopState==='open';auxiliary.setPose(auxiliaryAngle,laptopState==='open'&&lidAngle<.1&&auxiliaryAngle<.15);keyboard.setBacklight(laptopState==='open');group.updateWorldMatrix(true,true);collider.setFromObject(location.withTable?table:laptop);}
  function place(){
    group.position.set(location.x,0,location.z);group.rotation.y=THREE.MathUtils.degToRad(180-headings[location.id]);table.visible=location.withTable;
    if(location.withTable){for(const f of feet){let y=-Infinity;for(let ix=-4;ix<=4;ix++)for(let iz=-4;iz<=4;iz++){const p=worldXZ(f.x+ix*.015,f.z+iz*.01625);y=Math.max(y,heightAt(p.x,p.z));}f.y=y+.001;}surfaceY=Math.max(...feet.map(f=>f.y))+.35;table.position.y=surfaceY-topY;feet.forEach((f,i)=>legPosers[i](f.y-table.position.y));deck.add(laptop);laptop.position.set(0,.014,-.24);}
    else{surfaceY=location.surface;group.add(laptop);laptop.position.set(0,surfaceY+.0035,0);}
    pose();
  }
  const snapshot=()=>({mode,location:location.id,locationLabel:location.label,withTable:location.withTable,saved,placementBlocked,rotationBlocked,heading:headings[location.id],headings:{...headings},rotationIncludesTable:location.withTable,angle:+angle.toFixed(5),transitioning:moving(),obstructed,screenTime:+clock.toFixed(4),screenRevision,position:group.position.toArray(),yaw:group.rotation.y,width:spec.width,depth:spec.depth,topY:surfaceY,support:location.withTable?'Four compliant feet seated on the actual duvet':'Laptop silicone pads on a solid tabletop',feet:location.withTable?feet.map(f=>({...f,world:worldXZ(f.x,f.z)})):[],balconyCafe:cafe.layout,laptop:{name:'Aster Atelier portable workstation',state:laptopState,lidAngle:+lidAngle.toFixed(5),position:laptop.getWorldPosition(new THREE.Vector3()).toArray(),screen:'Neural workspace, study notes and cord-supported transparent side display',width:.455,keyCount:keyboard.keyCount,keyboard:keyboard.metadata,auxiliaryAngle:+auxiliaryAngle.toFixed(5),auxiliary:{...auxiliary.metadata,cord:auxiliary.getCordSnapshot()},screenResolution:[2560,1600]}});
  const notify=()=>listeners.forEach(f=>f());
  const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify({mode,location:location.id,laptopState,headings}));saved=true;}catch{/* Optional storage. */}};
  function setMode(value:string){if(disposed||!CITY_BED_DESK_MODES.some(m=>m.id===value))return;mode=value as Mode;obstructed=false;save();notify();}
  function setLaptopState(value:string){if(disposed||value!=='open'&&value!=='closed')return;laptopState=value;obstructed=false;save();notify();}
  const occupied=(bounds:THREE.Box3,listener:{x:number;y:number;z:number})=>bounds.max.y>listener.y-1.5&&bounds.min.y<listener.y+.1&&Math.hypot(listener.x-THREE.MathUtils.clamp(listener.x,bounds.min.x,bounds.max.x),listener.z-THREE.MathUtils.clamp(listener.z,bounds.min.z,bounds.max.z))<.25;
  const placementCollides=()=>colliders.some(other=>other!==collider&&!cafe.colliders.includes(other)&&!(!location.withTable&&other.max.y<=surfaceY+.12&&other.min.x<=location.x&&other.max.x>=location.x&&other.min.z<=location.z&&other.max.z>=location.z)&&collider.intersectsBox(other));
  function setHeading(degrees:number,listener?:{x:number;y:number;z:number}){
    if(disposed||!Number.isFinite(degrees))return false;
    const before=headings[location.id];headings[location.id]=THREE.MathUtils.euclideanModulo(degrees,360);place();
    if(placementCollides()||listener&&occupied(collider,listener)){headings[location.id]=before;place();rotationBlocked=true;notify();return false;}
    rotationBlocked=false;placementBlocked=false;obstructed=false;save();notify();return true;
  }
  function setLocation(id:string,listener?:{x:number;y:number;z:number}){
    const option=CITY_LAPTOP_LOCATIONS.find(option=>option.id===id);if(disposed||!option)return false;if(option===location){placementBlocked=false;rotationBlocked=false;notify();return true;}
    const before=location;location=option;place();
    const collision=placementCollides();
    if(collision||listener&&occupied(collider,listener)){location=before;place();placementBlocked=true;notify();return false;}
    placementBlocked=false;rotationBlocked=false;obstructed=false;save();notify();return true;
  }
  function update(dt:number,listener?:{x:number;y:number;z:number},reducedMotion=false){
    if(disposed)return false;
    if(!reducedMotion&&laptopState==='open')clock+=Math.max(0,Math.min(dt,.05));
    if(laptopState==='open'&&clock-lastPaint>.25){
      lastPaint=clock;screenRevision++;
      const near=!listener||Math.hypot(listener.x-group.position.x,listener.z-group.position.z)<6.5;
      if(near)paint();
    }
    const before=angle,beforeLid=lidAngle,beforeAuxiliary=auxiliaryAngle,wasObstructed=obstructed,wasMoving=moving();if(!wasMoving)return false;
    const step=Math.max(0,Math.min(dt,.05));
    // The cord-supported sidecar stows behind the display before the lid closes.
    const stagedLid=laptopState==='closed'&&auxiliaryAngle<Math.PI-.01?-.20:lidTarget();
    const stagedAuxiliary=laptopState==='open'&&lidAngle>-.12?Math.PI:auxiliaryTarget();
    angle=reducedMotion?target():THREE.MathUtils.damp(angle,target(),9,step);
    lidAngle=reducedMotion?lidTarget():THREE.MathUtils.damp(lidAngle,stagedLid,11,step);
    auxiliaryAngle=reducedMotion?auxiliaryTarget():THREE.MathUtils.damp(auxiliaryAngle,stagedAuxiliary,14,step);
    if(Math.abs(angle-target())<.0001)angle=target();if(Math.abs(lidAngle-lidTarget())<.0001)lidAngle=lidTarget();if(Math.abs(auxiliaryAngle-auxiliaryTarget())<.0001)auxiliaryAngle=auxiliaryTarget();
    pose();obstructed=!!listener&&occupied(new THREE.Box3().setFromObject(laptop),listener);
    if(obstructed){angle=before;lidAngle=beforeLid;auxiliaryAngle=beforeAuxiliary;pose();}if(wasObstructed!==obstructed||wasMoving!==moving())notify();return before!==angle||beforeLid!==lidAngle||beforeAuxiliary!==auxiliaryAngle;
  }
  function getView(){
    // Keep the viewing point inside the apartment as the workspace turns.
    const position=new THREE.Vector3(.75,surfaceY+.65,1.3).applyAxisAngle(new THREE.Vector3(0,1,0),location.yaw).add(group.position);
    return{position,target:group.localToWorld(new THREE.Vector3(.05,surfaceY+.13,-.04))};
  }
  place();screenRevision++;paint();
  return{group,balconyGroup:cafe.group,pickRoot:group,pickRoots:[group,cafe.table],options:CITY_BED_DESK_MODES,locations:CITY_LAPTOP_LOCATIONS,setMode,setLaptopState,setLocation,setHeading,resetHeading:(listener?:{x:number;y:number;z:number})=>setHeading(defaultHeadings[location.id],listener),getSnapshot:snapshot,update,flush:()=>{if(!disposed&&laptopState==='open'&&paintedRevision!==screenRevision)paint();},getView,subscribe:(f:()=>void)=>{listeners.add(f);return()=>listeners.delete(f);},dispose:()=>{if(disposed)return;disposed=true;listeners.clear();const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>(),ts=new Set<THREE.Texture>(),instances=new Set<THREE.InstancedMesh>();for(const root of [group,cafe.group])root.traverse(o=>{if(o instanceof THREE.Mesh){gs.add(o.geometry);if(o instanceof THREE.InstancedMesh)instances.add(o);for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);Object.values(m).forEach(value=>{if(value instanceof THREE.Texture)ts.add(value);});}}});instances.forEach(o=>o.dispose());gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());for(const owned of [collider,...cafe.colliders]){const index=colliders.indexOf(owned);if(index>=0)colliders.splice(index,1);}group.removeFromParent();cafe.group.removeFromParent();}};
}
export type CityBedDesk=ReturnType<typeof createCityBedDesk>;
