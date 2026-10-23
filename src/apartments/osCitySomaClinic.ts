import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {createCityNeonAtmosphere} from './osCityNeonAtmosphere';

export const CITY_SOMA_SIZE={width:24,depth:13,height:23.5};
export const CITY_SOMA_FOOTPRINT={minX:-12.25,maxX:12.25,minZ:-6.75,maxZ:9.65};

/** SOMA:WERK: a dimensional vinyl-record clinic with a building-mounted precision tool. */
export function createOsCitySomaClinic(neon:ReturnType<typeof createCityNeonAtmosphere>){
  const group=new THREE.Group();group.name='SOMA:WERK · record-shell ripperdoc clinic';
  const arm=new THREE.Group();arm.name='SOMA:WERK · building-mounted robotic precision arm';group.add(arm);
  const buckets=new Map<THREE.Material,THREE.BufferGeometry[]>(),armBuckets=new Map<THREE.Material,THREE.BufferGeometry[]>();let current=buckets;
  const materials:THREE.Material[]=[],textures:THREE.Texture[]=[];
  const material=(name:string,color:string,roughness=.6,metalness=.3,emission=0,kind:'surface'|'neon'|'fixture'|'window'='surface')=>{const m=new THREE.MeshStandardMaterial({color,roughness,metalness,emissive:color,emissiveIntensity:emission});m.name='SOMA:WERK · '+name;materials.push(m);neon.register(m,kind,m.name);return m;};
  const vinyl=material('brushed black record shell','#111b24',.38,.78,.09),groove=material('cut vinyl grooves','#28333c',.33,.68,.12),label=material('graphite centre label','#27333a',.57,.45,.14);
  const black=material('deep reveals and rubber','#08131b',.78,.15,.05),steel=material('blue-black machinery','#263947',.36,.8,.12),chrome=material('polished chrome','#a4b2bc',.22,.94,.12),gold=material('aged champagne alloy','#a99368',.34,.85,.13);
  const cyan=material('cyan glass tubes','#75f2ff',.24,.2,2.5,'neon'),pink=material('pink glass tubes','#ff64c9',.25,.2,2.6,'neon'),warm=material('warm jukebox opal','#ffe0a1',.35,.16,1.7,'fixture');
  const room=material('warm treatment surfaces','#b3aaa0',.68,.2,.22),floor=material('threshold and treatment floor','#65727a',.64,.35,.10),red=material('oxblood joints','#712c39',.39,.7,.12);
  const texture=(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void)=>{const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;draw(canvas.getContext('2d')!);const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;textures.push(t);return t;};
  let seed=44017;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const brushing=texture(512,512,c=>{c.fillStyle='#7b858b';c.fillRect(0,0,512,512);for(let n=0;n<18000;n++){const shade=70+random()*145;c.fillStyle=`rgba(${shade},${shade},${shade},.15)`;c.fillRect(random()*512,random()*512,2+random()*23,.4+random()*.6);}for(let n=0;n<75;n++){c.fillStyle='#09121e12';c.fillRect(random()*512,0,.4+random(),512);}});brushing.wrapS=brushing.wrapT=THREE.RepeatWrapping;brushing.repeat.set(.22,.22);vinyl.bumpMap=brushing;vinyl.bumpScale=.024;vinyl.roughnessMap=brushing;
  const glass=new THREE.MeshPhysicalMaterial({color:'#9ac0ca',roughness:.14,metalness:.16,transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide,clearcoat:1,envMapIntensity:.6});glass.name='SOMA:WERK · clear recessed clinic glazing';materials.push(glass);
  const add=(geometry:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0)=>{if(geometry.index){const indexed=geometry;geometry=geometry.toNonIndexed();indexed.dispose();}geometry.translate(x,y,z);const list=current.get(m)??[];list.push(geometry);current.set(m,list);};
  const box=(m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z);
  const v=(p:number[])=>new THREE.Vector3(...p);
  const axial=(m:THREE.Material,a:number[],b:number[],r0:number,r1=r0,segments=16)=>{const av=v(a),bv=v(b),direction=bv.clone().sub(av),g=new THREE.CylinderGeometry(r1,r0,direction.length(),segments);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize()));const center=av.add(bv).multiplyScalar(.5);add(g,m,center.x,center.y,center.z);};
  const rod=(m:THREE.Material,a:number[],b:number[],r=.035)=>axial(m,a,b,r,r,8);
  const ring=(m:THREE.Material,x:number,y:number,z:number,radius:number,tube=.04,start=0,arc=Math.PI*2)=>{const g=new THREE.TorusGeometry(radius,tube,6,128,arc);g.rotateZ(start);add(g,m,x,y,z);};
  const pill=(m:THREE.Material,x:number,y:number,z:number,r:number,length:number)=>add(new THREE.CapsuleGeometry(r,length,4,12),m,x,y,z);
  const text=(name:string,value:string,x:number,y:number,z:number,w:number,h:number,color:string,outline=false)=>{
    const image=texture(2048,256,c=>{c.clearRect(0,0,2048,256);c.textAlign='center';c.textBaseline='middle';c.font=(outline?'500 ':'700 ')+'190px Arial';c.lineJoin='round';c.translate(1024,137);c.scale(1940/c.measureText(value).width,1);if(outline){c.strokeStyle='#ffffff';c.lineWidth=11;c.strokeText(value,0,0);c.strokeStyle='#ffd7f0';c.lineWidth=3;c.strokeText(value,0,0);}else{c.fillStyle='#ffffff';c.fillText(value,0,0);}});
    const m=new THREE.MeshStandardMaterial({map:image,emissiveMap:image,color,emissive:color,emissiveIntensity:outline?2.15:1.75,transparent:true,alphaTest:.12,roughness:.4,metalness:.1});m.name='SOMA:WERK · '+name;materials.push(m);neon.register(m,'neon',m.name);add(new THREE.PlaneGeometry(w,h),m,x,y,z);
  };
  const cy=11,radius=11.4,front=6.3,threshold=.24,doorHalf=2.6,archCenter=3.3;
  // One continuous extruded outline includes a real arched notch through the shell.
  const bottomAngle=Math.asin((.12-cy)/radius),bottomX=Math.cos(bottomAngle)*radius,shell=new THREE.Shape();
  shell.moveTo(bottomX,.12);shell.absarc(0,cy,radius,bottomAngle,Math.PI-bottomAngle,false);shell.lineTo(-doorHalf,.12);shell.lineTo(-doorHalf,archCenter);shell.absarc(0,archCenter,doorHalf,Math.PI,0,true);shell.lineTo(doorHalf,.12);shell.closePath();
  const shellGeometry=new THREE.ExtrudeGeometry(shell,{depth:12.6,bevelEnabled:true,bevelSize:.045,bevelThickness:.04,bevelSegments:2,curveSegments:128,steps:1});add(shellGeometry,vinyl,0,0,-6.3);
  const outerAngle=Math.asin((.18-cy)/11.35);ring(chrome,0,cy,front+.07,11.35,.08,outerAngle,Math.PI-2*outerAngle);
  for(let n=0;n<49;n++){const r=5.15+n*.125,gap=Math.asin(3.16/r);ring(n%5===0?chrome:groove,0,cy,front+.075+(n%3)*.007,r,n%5===0?.020:.017,-Math.PI/2+gap,Math.PI*2-2*gap);}
  const disc=new THREE.CylinderGeometry(4.88,4.88,.12,96);disc.rotateX(Math.PI/2);add(disc,label,0,cy,front+.10);
  for(const r of [3.38,4.28,4.77])ring(black,0,cy,front+.18,r,.018);
  add(new THREE.CylinderGeometry(.11,.11,.15,20).rotateX(Math.PI/2),black,0,cy+.7,front+.22);
  box(steel,0,.02,1.4,23.7,.04,16.0);box(chrome,0,.045,8.85,23.5,.035,.12);
  // Circular body remains dimensional from the balcony: rear seams and steel ribs.
  for(const z of [-6.28,-3,0,3]){const a=Math.asin((.24-cy)/11.42);ring(steel,0,cy,z,11.42,.09,a,Math.PI-2*a);}
  for(const x of [-8.4,8.4])for(const y of [7,10.5,14.0]){box(steel,x,y,front+.10,.4,.18,.5);rod(chrome,[x,y,front+.35],[x,y+.6,front+.35],.045);}
  // Deep clinic bay, backed walls and a supported floor are visible through the glass.
  box(floor,0,.12,3.2,5.15,.24,7.6);box(room,0,2.8,.55,5.15,5.2,.20);
  for(const x of [-2.48,2.48])box(room,x,2.2,3.2,.18,4.0,5.2);
  box(steel,0,4.7,3.1,4.8,.18,5.1);box(warm,0,4.55,3.1,3.8,.045,2.8);
  for(let i=0;i<3;i++){const z=8.2-i*.43,top=.08*(i+1);box(steel,0,top/2,z,5.7,top,1.2-i*.18);box(chrome,0,top+.012,z+.52-i*.09,5.65,.024,.09);}
  for(const x of [-2.94,2.94]){
    axial(gold,[x,.24,front+.43],[x,archCenter,front+.43],.235);axial(warm,[x,.45,front+.68],[x,archCenter,front+.68],.105);rod(cyan,[x-.10,.48,front+.79],[x-.10,archCenter,front+.79],.026);
    for(const y of [.42,.67,3.12,3.32])axial(chrome,[x,y-.07,front+.43],[x,y+.07,front+.43],.29);
  }
  for(const [m,r,t] of [[chrome,3.15,.10],[gold,2.98,.17],[warm,2.94,.09],[cyan,2.82,.037]] as const)ring(m,0,archCenter,front+.47,r,t,0,Math.PI);
  // Closed double glass doors, with a clear upper transom and generous interior depth.
  for(const side of [-1,1]){
    const x=side*1.12;box(glass,x,1.94,5.95,2.18,3.4,.025);
    for(const edge of [-1.1,1.1])box(chrome,x+edge,1.95,6.0,.055,3.42,.09);
    for(const y of [.25,3.65])box(steel,x,y,6.0,2.25,.07,.10);
    rod(chrome,[side*.17,1.38,6.13],[side*.17,2.23,6.13],.045);
  }
  box(black,0,4.2,5.99,2.9,.57,.12);text('24-hour entrance','OPEN · 24HR',0,4.2,6.08,2.65,.34,'#ffe0c8');
  // Furniture, monitors and illuminated component shelves are physical geometry.
  axial(chrome,[0,.24,2.9],[0,.87,2.9],.29);box(steel,0,.30,2.9,1.3,.12,1.45);box(room,0,1.02,2.9,1.15,.32,1.5);
  const chairBack=new THREE.BoxGeometry(1.15,1.20,.30);chairBack.rotateX(-.32);add(chairBack,room,0,1.63,2.28);pill(room,0,2.20,2.08,.22,.25);
  for(const x of [-.78,.78]){rod(chrome,[x,.73,2.9],[x,1.25,2.9],.055);box(steel,x,1.28,2.9,.23,.13,1.10);}
  for(const x of [-1.98,1.98]){
    box(steel,x,1.38,1.96,.66,2.28,.08);
    for(const side of [-1,1])box(steel,x+side*.30,1.38,2.8,.06,2.28,1.75);
    box(steel,x,.28,2.8,.66,.08,1.75);box(steel,x,2.50,2.8,.66,.08,1.75);
    for(let level=0;level<4;level++){const y=.61+level*.49;box(chrome,x,y,2.8,.68,.055,1.7);rod(cyan,[x-.3,y+.05,3.66],[x+.3,y+.05,3.66],.018);for(let item=0;item<3;item++){box(item%2?gold:room,x+(item-1)*.18,y+.18,3.35,.12,.27,.30);}}
  }
  box(steel,-1.28,.82,4.1,.73,1.15,.67);box(chrome,-1.28,1.43,4.1,.95,.055,.8);
  axial(chrome,[1.36,.24,3.9],[1.36,2.15,3.9],.045);box(black,1.36,2.15,3.9,.82,.64,.10);
  const monitorMap=texture(512,320,c=>{c.fillStyle='#10262b';c.fillRect(0,0,512,320);c.strokeStyle='#36646b';c.lineWidth=1;for(let x=0;x<512;x+=32){c.beginPath();c.moveTo(x,0);c.lineTo(x,320);c.stroke();}for(let y=0;y<320;y+=32){c.beginPath();c.moveTo(0,y);c.lineTo(512,y);c.stroke();}c.strokeStyle='#9bf5d5';c.lineWidth=5;c.beginPath();[[15,160],[105,160],[136,145],[165,180],[188,62],[210,230],[235,160],[290,160],[323,136],[355,160],[495,160]].forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.fillStyle='#b8edf2';c.font='23px monospace';c.fillText('SOMA / NEURAL LINK',20,38);c.font='25px monospace';c.fillText('SYNC 98%   72 BPM',20,293);});
  const monitorMat=material('neural-link monitor','#b8f9ed',.45,.05,1.2,'window');monitorMat.map=monitorMap;monitorMat.emissiveMap=monitorMap;add(new THREE.PlaneGeometry(.69,.49),monitorMat,1.36,2.15,3.97);
  const anatomy=texture(512,512,c=>{c.fillStyle='#10242d';c.fillRect(0,0,512,512);c.strokeStyle='#69eaf5';c.lineWidth=6;c.beginPath();c.arc(256,98,33,0,Math.PI*2);c.moveTo(256,135);c.lineTo(256,310);c.moveTo(173,168);c.lineTo(339,168);c.moveTo(173,168);c.lineTo(141,310);c.moveTo(339,168);c.lineTo(370,310);c.moveTo(256,310);c.lineTo(196,446);c.moveTo(256,310);c.lineTo(316,446);c.stroke();for(let y=194;y<290;y+=23){c.beginPath();c.ellipse(256,y,54,12,0,0,Math.PI*2);c.stroke();}c.fillStyle='#d5ecda';c.font='20px monospace';c.fillText('SOMA / DIAGNOSTICS',111,491);});
  const anatomyMat=material('clinical diagnostic display','#7ad8e4',.45,.1,1.1,'window');anatomyMat.map=anatomy;anatomyMat.emissiveMap=anatomy;box(black,0,2.64,.72,1.86,2.23,.10);add(new THREE.PlaneGeometry(1.75,2.12),anatomyMat,0,2.64,.79);
  // Upper jukebox crown: separate glass, radio controls, buttons and segmented opal arch.
  const crownY=17.35,crownR=3.58,crownZ=front+.39;
  for(const x of [-crownR,crownR]){axial(gold,[x,14.7,crownZ],[x,crownY,crownZ],.36);axial(warm,[x,14.75,crownZ+.22],[x,crownY,crownZ+.22],.22);rod(pink,[x+.02,14.9,crownZ+.47],[x+.02,crownY,crownZ+.47],.045);for(const y of [15.45,15.75,16.05,17.25])axial(chrome,[x,y-.07,crownZ],[x,y+.07,crownZ],.44);}
  ring(chrome,0,crownY,crownZ,crownR+.32,.11,0,Math.PI);ring(gold,0,crownY,crownZ,crownR,.34,0,Math.PI);
  for(let segment=0;segment<8;segment++){const start=segment*Math.PI/8+.018;ring([cyan,warm,pink,cyan][segment%4],0,crownY,crownZ+.26,crownR,.20,start,Math.PI/8-.036);}
  for(let n=0;n<5;n++){const a=.12+n*(Math.PI-.24)/4,x=Math.cos(a)*crownR,y=crownY+Math.sin(a)*crownR;add(new THREE.SphereGeometry(.19,12,8),chrome,x,y,crownZ+.46);}
  const half=new THREE.Shape();half.moveTo(-2.99,crownY);half.absarc(0,crownY,2.99,Math.PI,0,true);half.closePath();add(new THREE.ShapeGeometry(half,64),black,0,0,crownZ+.03);add(new THREE.ShapeGeometry(half,64),glass,0,0,crownZ+.56);
  ring(chrome,0,crownY,crownZ+.59,3.05,.065,0,Math.PI);ring(warm,0,crownY,crownZ+.50,2.86,.055,0,Math.PI);
  for(let shelf=0;shelf<2;shelf++){const y=crownY+.35+shelf*.65;box(gold,0,y,crownZ+.21,4.4,.06,.38);for(let item=0;item<8;item++)box(item%3?steel:red,(item-3.5)*.44,y+.21,crownZ+.24,.3,.36,.20);}
  box(steel,0,16.55,crownZ+.35,7.45,1.37,.75);
  for(const x of [-3.54,-1.14,1.14,3.54]){box(chrome,x,16.55,crownZ+.76,.13,1.43,.14);for(const u of [-.045,.045])rod(black,[x+u,15.90,crownZ+.85],[x+u,17.21,crownZ+.85],.015);}
  for(let slat=0;slat<9;slat++)box(chrome,-2.32,16.07+slat*.11,crownZ+.77,1.84,.036,.09);
  for(let rowIndex=0;rowIndex<3;rowIndex++)for(let col=0;col<4;col++)box([warm,pink,cyan][(rowIndex+col)%3],(col-1.5)*.44,16.15+rowIndex*.38,crownZ+.77,.32,.25,.10);
  box(chrome,2.30,16.55,crownZ+.77,1.77,1.13,.08);box(black,2.30,16.75,crownZ+.83,1.23,.12,.055);box(black,2.30,16.30,crownZ+.83,.48,.07,.055);
  // Main sign is luminous outlined lettering on the record, not a flat storefront billboard.
  text('SOMA:WERK neon identity','SOMA:WERK',0,11.65,front+.48,12.7,2.65,'#ff80cb',true);
  box(black,0,9.80,front+.29,9.25,.95,.19);box(chrome,0,9.80,front+.36,9.48,1.03,.11);box(black,0,9.80,front+.45,9.12,.82,.11);
  text('ripperdoc clinic subtitle','RIPPERDOC CLINIC',0,9.80,front+.53,8.8,.95,'#72efff');
  text('clinical services','CYBERNETIC IMPLANTS · NEUROWARE · SOMA THERAPY',0,8.89,front+.48,10.5,.42,'#9bf5ff');
  for(const side of [-1,1]){rod(chrome,[side*4.75,9.8,front+.40],[side*6.3,9.8,front+.40],.08);rod(cyan,[side*4.8,9.8,front+.49],[side*6.16,9.8,front+.49],.028);}
  const poster=(x:number,y:number,title:string,subtitle:string,color:string)=>{const map=texture(256,384,c=>{c.fillStyle=color;c.fillRect(0,0,256,384);c.strokeStyle='#202630';c.lineWidth=9;c.strokeRect(7,7,242,370);c.fillStyle='#14232a';c.textAlign='center';c.font='900 39px Arial';title.split('/').forEach((s,i)=>c.fillText(s,128,70+i*47,225));c.font='700 23px Arial';c.fillText(subtitle,128,288,226);c.font='18px monospace';c.fillText('SOMA:WERK / 24H',128,350,226);for(let n=0;n<110;n++){c.fillStyle='#15243225';c.fillRect(random()*256,random()*384,1+random()*15,1+random()*4);}});const m=material('weathered clinic poster',color,.94,.0,.05);m.map=map;box(black,x,y,front+.24,1.73,2.53,.08);add(new THREE.PlaneGeometry(1.62,2.42),m,x,y,front+.29);};
  poster(-6.05,3.30,'MEMORY/SWAP','WALK-INS','#a3a797');poster(6.08,3.35,'LIMB/REPLACEMENT','PRECISION CARE','#b5a15d');
  // Freestanding recovery vending unit, tied to the slab with a solid base.
  box(steel,-8.75,1.67,7.30,1.45,3.26,1.1);box(chrome,-8.75,3.34,7.30,1.52,.10,1.16);box(black,-8.75,2.20,7.88,1.22,1.76,.05);
  for(let rowIndex=0;rowIndex<3;rowIndex++)for(let col=0;col<3;col++){box(warm,-9.15+col*.40,1.60+rowIndex*.49,7.93,.31,.33,.04);box(col%2?cyan:room,-9.15+col*.40,1.60+rowIndex*.49,7.98,.16,.22,.06);}
  box(black,-8.75,.58,7.9,.9,.35,.06);text('recovery kiosk','RECOVERY',-8.75,1.1,7.99,1.12,.20,'#ffd893');
  for(const x of [8.8,10.0]){box(steel,x,.73,7.2,.91,1.38,.85);box(red,x,1.45,7.2,.98,.08,.93);rod(pink,[x-.4,1.31,7.65],[x+.4,1.31,7.65],.025);box(cyan,x,.80,7.65,.10,.48,.03);box(cyan,x,.80,7.65,.42,.10,.03);}
  // Visible load-bearing base and a jointed gantry mount the precision tool to the shell.
  current=armBuckets;
  const base=[8.0,19.05,1.7],shoulder=[8.0,20.1,1.7],elbow=[9.65,22.1,5.55],barrel=[8.65,20.6,7.75],tip=[2.65,13.10,8.15];
  box(steel,base[0],base[1],base[2],2.15,.45,2.5);box(chrome,base[0],19.33,base[2],2.26,.12,2.6);
  axial(steel,[8,19.35,1.7],shoulder,.48);axial(chrome,[8,19.45,1.7],[8,19.75,1.7],.51);
  for(const x of [7.2,8.8])for(const z of [.75,2.65])add(new THREE.CylinderGeometry(.105,.105,.15,6),chrome,x,19.46,z);
  const joint=(p:number[],radius:number)=>{add(new THREE.SphereGeometry(radius,20,12),steel,p[0],p[1],p[2]);axial(red,[p[0],p[1],p[2]-.62],[p[0],p[1],p[2]+.62],radius*.83);for(const z of [-.66,.66]){axial(chrome,[p[0],p[1],p[2]+z-.04],[p[0],p[1],p[2]+z+.04],radius*.63);}};
  joint(shoulder,.72);joint(elbow,.72);joint(barrel,.69);
  for(const dx of [-.40,.40]){rod(chrome,[shoulder[0]+dx,shoulder[1],shoulder[2]],[elbow[0]+dx,elbow[1],elbow[2]],.13);rod(steel,[elbow[0]+dx,elbow[1],elbow[2]],[barrel[0]+dx,barrel[1],barrel[2]],.16);}
  axial(steel,shoulder,elbow,.34);axial(chrome,elbow,barrel,.38);
  const direction=v(tip).sub(v(barrel)).normalize(),length=v(tip).distanceTo(v(barrel)),axis=new THREE.Vector3(0,0,1).cross(direction).normalize(),other=direction.clone().cross(axis).normalize(),at=(distance:number)=>v(barrel).addScaledVector(direction,distance);
  const segment=(m:THREE.Material,a:number,b:number,r0:number,r1=r0)=>axial(m,at(a).toArray(),at(b).toArray(),r0,r1,32);
  segment(steel,0,length-1.35,.63,.30);segment(chrome,.25,2.45,.73,.62);segment(steel,2.55,5.38,.44,.38);segment(chrome,4.50,5.48,.64,.52);segment(gold,2.42,2.65,.81);segment(gold,5.24,5.47,.66);
  for(const distance of [.22,.46,1.65,2.36,2.78,4.40,4.65,5.22,5.52,6.35,7.2])segment(chrome,distance,distance+.10,distance<2.6?.77:distance<5.6?.58:.36);
  for(let side=0;side<4;side++){const a=side*Math.PI/2,offset=axis.clone().multiplyScalar(Math.cos(a)*.62).addScaledVector(other,Math.sin(a)*.62);rod(pink,at(.15).add(offset).toArray(),at(5.45).add(offset).toArray(),.055);rod(chrome,at(.1).addScaledVector(offset,1.15).toArray(),at(5.5).addScaledVector(offset,1.15).toArray(),.035);}
  segment(steel,length-1.35,length,.30,.012);
  for(let n=0;n<3;n++){const angle=n*Math.PI*2/3,offset=axis.clone().multiplyScalar(Math.cos(angle)*.43).addScaledVector(other,Math.sin(angle)*.43);rod(pink,at(length-1.65).add(offset).toArray(),tip,.035);}
  const cable=new THREE.CatmullRomCurve3([v(base).add(new THREE.Vector3(-.5,.2,-.7)),new THREE.Vector3(6.9,20.4,.6),new THREE.Vector3(8.0,22.7,3.7),v(elbow).add(new THREE.Vector3(-.4,.4,0)),v(barrel).add(new THREE.Vector3(-.5,.2,0))]);add(new THREE.TubeGeometry(cable,72,.12,8,false),black);
  const armLayout={base,shoulder,elbow,barrel,tip,baseAttached:true,barrelLength:length,structuralLinks:[[base,shoulder],[shoulder,elbow],[elbow,barrel],[barrel,tip]],clearOfEntrance:true};arm.userData.layout=armLayout;
  for(const [batch,parent] of [[buckets,group],[armBuckets,arm]] as const)for(const [m,parts] of batch){const merged=mergeGeometries(parts,false)!;parts.forEach(p=>p.dispose());const mesh=new THREE.Mesh(merged,m);mesh.name=m.name+(parent===arm?' · precision-arm geometry':' · clinic geometry');parent.add(mesh);}
  const warmLight=new THREE.PointLight('#ffd3a0',65,10,1.6);warmLight.name='SOMA:WERK · treatment bay light';warmLight.position.set(0,3.4,4.6);group.add(warmLight);neon.registerLight(warmLight);
  const armLight=new THREE.PointLight('#ff6bcf',46,12,1.6);armLight.name='SOMA:WERK · precision-arm light';armLight.position.set(5.8,16.5,8.4);group.add(armLight);neon.registerLight(armLight);
  const layout={name:'SOMA:WERK',type:'Ripperdoc clinic',...CITY_SOMA_SIZE,footprint:CITY_SOMA_FOOTPRINT,record:{center:[0,cy,front],radius,grooves:49,depth:12.6,flatBase:.12},entrance:{halfWidth:doorHalf,archCenter,archTop:archCenter+doorHalf,threshold,front:5.95,back:.65,clearWidth:4.4,glazed:true},roboticArm:armLayout,display:{centerY:crownY,radius:crownR},signs:['SOMA:WERK','RIPPERDOC CLINIC','CYBERNETIC IMPLANTS · NEUROWARE · SOMA THERAPY']};
  group.userData.layout=layout;let disposed=false;
  return {group,snapshot:()=>({...layout,center:group.position.toArray(),disposed,drawCalls:group.children.filter(c=>c instanceof THREE.Mesh).length+arm.children.length,lightIntensities:[warmLight.intensity,armLight.intensity]}),dispose(){if(disposed)return;disposed=true;group.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();});materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
}
