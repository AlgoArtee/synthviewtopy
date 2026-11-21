import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CityRoundedBoxGeometry} from './osCityGeometry';
import {CITY_BED} from './osCityLayout';
import {createCityChamomileTea,createCityReadingPillow,createCityHexPillow} from './osCityReadingNook';

export const CITY_WALL_TABLE_MODES=[
  {id:'folded',label:'Fully folded',description:'Both leaves rest flat against the wall.'},
  {id:'half',label:'Half extended',description:'A small tabletop with the second leaf upright at the wall.'},
  {id:'full',label:'Fully extended',description:'Both leaves form one horizontal tabletop.'},
] as const;
export type CityWallTableMode=typeof CITY_WALL_TABLE_MODES[number]['id'];
const storageKey='north-city-wall-table-v1';
// Centre the full library/table/pillow arrangement within the solid south return.
const centerX=(CITY_BED.minX-4.8)/2-.80;
export const CITY_WALL_TABLE_LAYOUT={centerX,wallZ:CITY_BED.maxZ,recessDepth:.30,opening:{minX:centerX-1.04,maxX:centerX+1.04,minY:2.10,maxY:3.30}};

/** Recessed library and morphing table on the south wall, opposite the north window. */
export function createCityWallTable(colliders:THREE.Box3[],duvetHeightAt:(x:number,z:number)=>number=()=>.78){
  const group=new THREE.Group();group.name='Bed alcove · shelves and folding wall table';
  group.position.set(centerX,0,CITY_BED.maxZ-.005);group.rotation.y=Math.PI;
  const readingPillow=createCityReadingPillow((x,z)=>duvetHeightAt(centerX-x,CITY_BED.maxZ-.005-z));group.add(readingPillow);
  const hexPillow=createCityHexPillow((x,z)=>duvetHeightAt(centerX-x,CITY_BED.maxZ-.005-z));group.add(hexPillow);
  const shelves=new THREE.Group();shelves.name='Bed library · three open shelf rows';shelves.position.z=-CITY_WALL_TABLE_LAYOUT.recessDepth;group.add(shelves);
  const table=new THREE.Group();table.name='Wall table · clickable folding assembly';table.position.y=.32;group.add(table);
  const pearl=new THREE.MeshPhysicalMaterial({color:'#e2e8e7',roughness:.46,clearcoat:.15,clearcoatRoughness:.4});
  const shelfSurface=new THREE.MeshStandardMaterial({color:'#c6d3d7',roughness:.43,metalness:.22});
  const shell=new THREE.MeshPhysicalMaterial({color:'#dae7eb',roughness:.29,metalness:.35,clearcoat:.4});
  const smoked=new THREE.MeshPhysicalMaterial({color:'#294958',roughness:.22,metalness:.4,clearcoat:.8,clearcoatRoughness:.18});
  const steel=new THREE.MeshStandardMaterial({color:'#9eafb8',metalness:.85,roughness:.29});
  const dark=new THREE.MeshStandardMaterial({color:'#374b57',roughness:.6,metalness:.3});
  const paper=new THREE.MeshStandardMaterial({color:'#e6dfcc',roughness:.95});
  const green=new THREE.MeshStandardMaterial({color:'#668b7d',roughness:.85,side:THREE.DoubleSide});
  const led=new THREE.MeshStandardMaterial({color:'#a1d3dc',emissive:'#8cc9d5',emissiveIntensity:.75,roughness:.3});
  const magenta=new THREE.MeshStandardMaterial({color:'#d898c8',emissive:'#e466bc',emissiveIntensity:1.6,roughness:.3,metalness:.25});
  const amber=new THREE.MeshStandardMaterial({color:'#dec99d',emissive:'#ffbc65',emissiveIntensity:1.3,roughness:.36,metalness:.35});
  const box=(parent:THREE.Object3D,name:string,size:number[],p:number[],mat:THREE.Material,r=.004)=>{
    const mesh=new THREE.Mesh(new CityRoundedBoxGeometry(size[0],size[1],size[2],2,r),mat);mesh.name=name;mesh.position.set(p[0],p[1],p[2]);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
  };
  const cylinder=(parent:THREE.Object3D,name:string,r0:number,r1:number,height:number,p:number[],mat:THREE.Material)=>{
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r0,height,20),mat);mesh.name=name;mesh.position.set(p[0],p[1],p[2]);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
  };
  const width=2.02,leafDepth=.53,hingeY=1.12,hingeZ=.105,thickness=.034;
  // Closed-backed compartments, with slim shelves and the asymmetrical right-hand bay in the reference.
  box(shelves,'Library · pearl back panel',[width,1.14,.018],[0,2.70,.002],pearl);
  for(const y of [2.14,2.52,2.90,3.26])box(shelves,'Library · inset composite shelf',[width,.032,.30],[0,y,.145],shelfSurface,.007);
  for(const x of [-width/2+.016,.53,width/2-.016])box(shelves,'Library · pearl upright',[.032,1.14,.30],[x,2.70,.145],pearl,.005);
  for(const y of [2.125,2.505,2.885])box(shelves,'Library · recessed reading strip',[1.92,.003,.008],[0,y,.245],led,.001);
  for(const x of [-.80,.78])box(shelves,'Library · concealed wall fixing',[.10,1.03,.03],[x,2.69,-.020],steel);
  const covers=['#253d4c','#53657e','#5f496d','#8b806c','#3f7373'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.49,metalness:.42}));
  const titles=['NEURAL ATLAS','GHOST PROTOCOL','NIGHT CITY','SYNTH BOTANY','CYBERNETICS','MEMORY BANK'];
  const spineCanvas=document.createElement('canvas');spineCanvas.width=1024;spineCanvas.height=512;
  const ink=spineCanvas.getContext('2d')!;
  for(let i=0;i<6;i++){
    ink.save();ink.translate(i*1024/6,0);ink.fillStyle='#ffffff';ink.textAlign='center';ink.font='700 31px monospace';ink.fillText('NC / '+String(i+1).padStart(2,'0'),85,49);
    ink.fillRect(30,71,110,3);ink.save();ink.translate(85,272);ink.rotate(-Math.PI/2);ink.font='600 29px monospace';ink.fillText(titles[i],0,0,320);ink.restore();
    for(let pin=0;pin<8;pin++)ink.fillRect(35+pin*13,458,pin%3===0?6:3,20+(pin%2)*12);ink.restore();
  }
  const spineMap=new THREE.CanvasTexture(spineCanvas);spineMap.colorSpace=THREE.SRGBColorSpace;spineMap.anisotropy=4;
  const spineInk=new THREE.MeshStandardMaterial({map:spineMap,emissiveMap:spineMap,color:'#b4e3e9',emissive:'#7fcddc',emissiveIntensity:.55,transparent:true,alphaTest:.2,roughness:.55});
  const bookTitles:string[]=[];
  function book(x:number,y:number,w:number,h:number,index:number,stacked=false){
    const volume=new THREE.Group();volume.name='Library book · '+titles[index%titles.length];bookTitles.push(titles[index%titles.length]);shelves.add(volume);
    box(volume,'Book · page block',[w-.010,h-.012,.195],[0,h/2,.151],paper,.001);
    for(const side of [-1,1])box(volume,'Book · composite cover',[.005,h,.21],[side*(w/2-.0025),h/2,.15],covers[index%covers.length],.001);
    box(volume,'Book · data spine',[w,h,.010],[0,h/2,.254],covers[index%covers.length],.002);
    const face=new THREE.PlaneGeometry(w-.010,h-.010),uv=face.getAttribute('uv');for(let n=0;n<uv.count;n++)uv.setX(n,(uv.getX(n)+index%6)/6);
    const label=new THREE.Mesh(face,spineInk);label.name='Book · luminous e-ink title';label.position.set(0,h/2,.260);volume.add(label);
    box(volume,'Book · illuminated spine bus',[.002,h*.58,.002],[-w*.39,h*.52,.261],index%3===0?magenta:led,.0003);
    for(let pin=0;pin<3;pin++)box(volume,'Book · exposed data contact',[.003,.012,.002],[(pin-1)*w*.19,.018,.261],amber,.0003);
    volume.position.set(x,y,0);
    if(stacked){volume.rotation.z=-Math.PI/2;volume.position.y+=w/2;}
  }
  let bookX=-.88;
  for(let i=0;i<7;i++){const w=.065+(i%3)*.012;book(bookX+w/2,2.156,w,.23+(i%3)*.025,i);bookX+=w+.009;}
  for(let i=0;i<3;i++)book(-.29,2.156+i*.045,.042,.30-i*.012,i+2,true);
  for(let i=0;i<4;i++)book(-.85+i*.105,2.536,.078,.25-(i%2)*.025,i+3);
  box(shelves,'Library · armored tech case',[.37,.18,.225],[.76,2.246,.15],dark,.017);
  for(const x of [.602,.918])box(shelves,'Tech case · reinforced edge',[.021,.16,.237],[x,2.246,.15],steel,.004);
  box(shelves,'Tech case · luminous access stripe',[.24,.009,.004],[.76,2.268,.266],led,.001);
  for(const x of [.67,.85])box(shelves,'Tech case · locking clasp',[.033,.04,.013],[x,2.215,.269],steel,.004);
  const ring=(name:string,x:number,y:number,z:number,r:number,mat:THREE.Material,rx=0)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(r,.004,6,28),mat);m.name=name;m.position.set(x,y,z);m.rotation.x=rx;m.castShadow=true;shelves.add(m);return m;};
  cylinder(shelves,'Neural core · charging pedestal',.083,.083,.025,[.16,2.5485,.15],dark);
  ring('Neural core · induction halo',.16,2.567,.15,.064,led,Math.PI/2);
  for(const x of [.085,.235])box(shelves,'Neural core · display fork',[.013,.19,.024],[x,2.655,.15],steel,.003);
  const core=new THREE.Mesh(new THREE.OctahedronGeometry(.049),amber);core.name='Neural core · crystalline memory';core.position.set(.16,2.684,.15);core.rotation.set(.25,.35,.15);shelves.add(core);
  ring('Neural core · containment coil',.16,2.684,.15,.062,magenta,.35);
  cylinder(shelves,'Micro drone · charging pad',.10,.10,.021,[.76,2.5465,.15],dark);
  ring('Micro drone · charging rim',.76,2.559,.15,.084,magenta,Math.PI/2);
  box(shelves,'Micro drone · compact shell',[.13,.065,.105],[.76,2.616,.15],covers[0],.024);
  box(shelves,'Micro drone · cyan optical visor',[.081,.014,.007],[.76,2.621,.205],led,.004);
  for(const side of [-1,1])for(const z of [.117,.183])box(shelves,'Micro drone · folded landing foot',[.017,.044,.026],[.76+side*.063,2.579,z],steel,.004);
  for(let i=0;i<2;i++){
    box(shelves,'Library · stacked data folio',[.34,.035,.22],[-.72+i*.012,2.933+i*.037,.15],covers[i+1]);
    box(shelves,'Data folio · status edge',[.25,.005,.002],[-.72+i*.012,2.934+i*.037,.261],i?magenta:led,.0005);
  }
  box(shelves,'Library · memory cartridge rack',[.32,.19,.23],[.13,3.011,.145],dark,.012);
  for(let i=0;i<4;i++){
    const x=.027+i*.067;box(shelves,'Memory rack · removable cartridge',[.050,.141,.014],[x,3.015,.267],covers[i%covers.length],.004);
    box(shelves,'Memory rack · slot activity light',[.024,.005,.003],[x,3.059,.276],i%2?magenta:led,.0007);
    box(shelves,'Memory rack · cartridge grip',[.027,.009,.006],[x,2.968,.277],steel,.001);
  }
  box(shelves,'Cyberplant · hydroponic module',[.145,.085,.13],[.76,2.9585,.15],dark,.013);
  box(shelves,'Cyberplant · nutrient monitor',[.072,.020,.003],[.76,2.963,.217],led,.002);
  cylinder(shelves,'Cyberplant · planting bed',.059,.059,.006,[.76,3.003,.15],dark);
  ring('Cyberplant · growth collar',.76,3.009,.15,.062,magenta,Math.PI/2);
  for(let i=0;i<7;i++){
    const sprig=new THREE.Mesh(new THREE.SphereGeometry(1,8,6),green);sprig.name='Library · succulent leaf';const a=i*Math.PI*2/7;
    sprig.position.set(.76+Math.cos(a)*.033,3.047+(i%2)*.018,.15+Math.sin(a)*.033);sprig.scale.set(.017,.063,.008);sprig.rotation.set(Math.sin(a)*.6,0,-Math.cos(a)*.6);sprig.castShadow=true;shelves.add(sprig);
  }
  // Static books and shelf fittings share material batches, rather than a draw for every page/cover.
  shelves.updateMatrixWorld(true);
  const batches=new Map<THREE.Material,THREE.BufferGeometry[]>(),originals=new Set<THREE.BufferGeometry>();
  const inverse=shelves.matrixWorld.clone().invert(),transform=new THREE.Matrix4();
  shelves.traverse(o=>{if(o instanceof THREE.Mesh){const geometry=o.geometry.index?o.geometry.toNonIndexed():new THREE.BufferGeometry().copy(o.geometry);transform.multiplyMatrices(inverse,o.matrixWorld);geometry.applyMatrix4(transform);const material=o.material as THREE.Material,list=batches.get(material)??[];list.push(geometry);batches.set(material,list);originals.add(o.geometry);}});
  shelves.clear();originals.forEach(g=>g.dispose());
  for(const [material,parts] of batches){const merged=mergeGeometries(parts,false)!;parts.forEach(g=>g.dispose());const mesh=new THREE.Mesh(merged,material);mesh.name='Library · contents and cabinetry batch';mesh.castShadow=mesh.receiveShadow=true;shelves.add(mesh);}
  // A fine flush reveal surrounds the actual plaster opening; every shelf stays behind it.
  for(const x of [-1.055,1.055])box(group,'Library · flush niche reveal',[.018,1.23,.012],[x,2.70,.001],steel,.002);
  for(const y of [2.091,3.309])box(group,'Library · flush niche reveal',[2.128,.018,.012],[0,y,.001],steel,.002);
  // The moving extension parks upright behind the first leaf, then slides out before lowering.
  box(table,'Table · sculpted motor dock',[width+.06,.16,.058],[0,1.075,.027],shell,.022);
  box(table,'Table · dock cyan status line',[width-.10,.004,.004],[0,1.05,.059],led,.001);
  for(const x of [-.72,.72]){
    box(table,'Table · concealed actuator housing',[.09,.49,.072],[x,.89,.033],shell,.014);
    box(table,'Table · actuator graphite channel',[.027,.37,.009],[x,.91,.074],dark,.004);
  }
  const first=new THREE.Group();first.name='Wall table · inner leaf hinge';first.position.set(0,hingeY,hingeZ);table.add(first);
  const extension=new THREE.Group();extension.name='Wall table · sliding outer leaf hinge';table.add(extension);
  const clippedShape=(w:number,d:number,r:number)=>{const s=new THREE.Shape();s.moveTo(-w/2+r,0);s.lineTo(w/2-r,0);s.lineTo(w/2,r);s.lineTo(w/2,d-r);s.lineTo(w/2-r,d);s.lineTo(-w/2+r,d);s.lineTo(-w/2,d-r);s.lineTo(-w/2,r);s.closePath();return s;};
  for(const [leaf,name] of [[first,'inner'],[extension,'outer']] as const){
    const geometry=new THREE.ExtrudeGeometry(clippedShape(width,leafDepth,.055),{depth:thickness,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.003,bevelThickness:.002});geometry.translate(0,0,-thickness/2);
    const surface=new THREE.Mesh(geometry,shell);surface.name='Table · '+name+' composite leaf';surface.castShadow=surface.receiveShadow=true;leaf.add(surface);
    for(const side of [-1,1]){
      const inset=new THREE.Mesh(new THREE.ShapeGeometry(clippedShape(width-.14,leafDepth-.13,.035)),smoked);inset.name='Table · '+name+' smoked inset';inset.position.set(0,.065,side*(thickness/2+.0025));if(side<0){inset.rotation.y=Math.PI;}leaf.add(inset);
      for(const x of [-width/2+.044,width/2-.044])box(leaf,'Table · cyan perimeter circuit',[.003,leafDepth-.15,.002],[x,leafDepth/2,side*(thickness/2+.003)],led,.0005);
      for(const x of [-.70,.70])box(leaf,'Table · light blade corner',[.34,.003,.002],[x,leafDepth-.038,side*(thickness/2+.003)],led,.0005);
    }
    for(const x of [-.73,.73]){const pin=cylinder(leaf,'Table · '+name+' hinge barrel',.019,.019,.15,[x,0,0],steel);pin.rotation.z=Math.PI/2;}
  }
  const braces=[-.72,.72].map(x=>{
    const rod=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,1,10),steel);rod.name='Table · folding cantilever stay';table.add(rod);
    const slider=box(table,'Table · telescopic extension rail',[.038,.035,1],[x,hingeY-.064,hingeZ],steel);
    const carriage=box(table,'Table · lifting hinge carriage',[.046,1,.064],[x,hingeY-.03,hingeZ],steel);
    return{x,rod,slider,carriage};
  });
  box(first,'Table · capacitive control inset',[.27,.065,.004],[.70,.425,thickness/2+.006],dark,.009);
  for(let i=0;i<3;i++)box(first,'Table · luminous touch key',[.036,.005,.002],[.635+i*.065,.425,thickness/2+.009],led,.001);
  box(table,'Table · touch control',[.11,.055,.015],[.88,1.02,.050],dark,.009);
  box(table,'Table · control light',[.05,.004,.002],[.88,1.024,.059],led,.001);
  // Keep the complete rounded mug north of the room's vertical bounce emitter
  // at world z=-1.8; crossing that plane creates a false faceted lighting band.
  const tea=createCityChamomileTea();tea.group.position.set(-.73,hingeY+thickness/2-.0023,1.00);tea.group.visible=false;table.add(tea.group);
  const ownedColliders=[new THREE.Box3(),new THREE.Box3(),new THREE.Box3()];colliders.push(...ownedColliders);
  let mode:CityWallTableMode='folded',deployment=0,obstructed=false,disposed=false,saved=false;
  try{const item=JSON.parse(localStorage.getItem(storageKey)??'null');if(CITY_WALL_TABLE_MODES.some(o=>o.id===item?.mode)){mode=item.mode;saved=true;deployment=mode==='full'?2:mode==='half'?1:0;}}catch{/* Optional storage. */}
  const listeners=new Set<()=>void>(),notify=()=>listeners.forEach(fn=>fn()),target=()=>mode==='full'?2:mode==='half'?1:0;
  const base=new THREE.Vector3(),end=new THREE.Vector3(),direction=new THREE.Vector3(),up=new THREE.Vector3(0,1,0),temporary=new THREE.Box3();
  function pose(){
    const open=THREE.MathUtils.smoothstep(deployment,0,1),slide=THREE.MathUtils.smoothstep(deployment,1.15,1.55),lower=THREE.MathUtils.smoothstep(deployment,1.55,1.95);
    const lift=.045*THREE.MathUtils.smoothstep(deployment,1,1.15)*(1-THREE.MathUtils.smoothstep(deployment,1.95,2));
    first.rotation.x=open*Math.PI/2;
    extension.position.set(0,hingeY+lift,hingeZ-thickness-.008+(leafDepth+thickness+.014)*slide);extension.rotation.x=lower*Math.PI/2;
    tea.group.visible=mode==='full'&&deployment===2;
    for(const {x,rod,slider,carriage} of braces){
      base.set(x,.80,.065);end.set(x,hingeY-.035,.065+.435*open);direction.subVectors(end,base);rod.position.copy(base).add(end).multiplyScalar(.5);rod.quaternion.setFromUnitVectors(up,direction.clone().normalize());rod.scale.y=direction.length();
      const length=.445*open+.54*slide+.025;slider.position.z=hingeZ+length/2-.02;slider.scale.z=length;
      carriage.scale.y=extension.position.y-(hingeY-.064);carriage.position.set(x,(extension.position.y+hingeY-.064)/2,extension.position.z);
    }
    group.updateWorldMatrix(true,true);
    ownedColliders[0].setFromObject(first);ownedColliders[1].setFromObject(extension);ownedColliders[2].setFromObject(shelves);
  }
  function snapshot(){return{mode,modeLabel:CITY_WALL_TABLE_MODES.find(o=>o.id===mode)!.label,deployment:+deployment.toFixed(4),transitioning:Math.abs(deployment-target())>.0001,obstructed,saved,width,halfDepth:leafDepth,fullDepth:leafDepth*2,tableHeight:table.position.y+hingeY+thickness/2,leafAngles:[first.rotation.x,extension.rotation.x],extensionTravel:extension.position.z-(hingeZ-thickness-.008),position:group.position.toArray(),wall:'south · opposite the north window',design:'Chamfered composite shells, smoked insets, cyan edge circuits and concealed actuators',tea:tea.snapshot(),readingPillow:readingPillow.userData.readingPillow,hexPillow:hexPillow.userData.readingPillow,shelves:{width,depth:.30,bottom:2.124,top:3.276,rows:3,books:bookTitles.length,inWall:true,recessDepth:CITY_WALL_TABLE_LAYOUT.recessDepth,opening:CITY_WALL_TABLE_LAYOUT.opening,style:'Cyberpunk personal archive with cyan, magenta and amber electronics',contents:['Illuminated books and data folios','Armored tech case','Neural-core display','Charging maintenance micro drone','Memory cartridge rack','Hydroponic cyberplant']}};}
  function setMode(value:string){if(disposed||!CITY_WALL_TABLE_MODES.some(o=>o.id===value))return;mode=value as CityWallTableMode;obstructed=false;tea.group.visible=mode==='full'&&deployment===2;try{localStorage.setItem(storageKey,JSON.stringify({mode}));saved=true;}catch{/* Optional storage. */}notify();}
  function update(dt:number,listener?:{x:number;y:number;z:number},reducedMotion=false){
    if(disposed)return false;
    tea.update(dt,reducedMotion);
    const before=deployment,wasObstructed=obstructed,wasMoving=Math.abs(before-target())>.0001;
    if(!wasMoving)return false;
    const step=THREE.MathUtils.clamp(dt,0,.05)*1.1;
    let next=reducedMotion?target():before+Math.sign(target()-before)*Math.min(Math.abs(target()-before),step);if(Math.abs(next-target())<.0001)next=target();
    deployment=next;pose();obstructed=false;
    if(listener&&next!==before)for(const bounds of ownedColliders.slice(0,2)){
      temporary.copy(bounds).expandByVector(new THREE.Vector3(.24,0,.24));
      if(listener.x>temporary.min.x&&listener.x<temporary.max.x&&listener.z>temporary.min.z&&listener.z<temporary.max.z&&listener.y-.15>bounds.min.y&&listener.y-1.65+.18<bounds.max.y){obstructed=true;break;}
    }
    if(obstructed){deployment=before;pose();}
    if(wasObstructed!==obstructed||wasMoving!==(Math.abs(deployment-target())>.0001))notify();
    return before!==deployment;
  }
  pose();
  return{group,pickRoot:table,options:CITY_WALL_TABLE_MODES,setMode,getSnapshot:snapshot,subscribe:(fn:()=>void)=>{listeners.add(fn);return()=>listeners.delete(fn);},update,
    dispose:()=>{if(disposed)return;disposed=true;listeners.clear();const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();group.traverse(o=>{if(o instanceof THREE.Mesh){if(o instanceof THREE.InstancedMesh)o.dispose();geometries.add(o.geometry);(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));}});geometries.forEach(g=>g.dispose());materials.forEach(m=>{Object.values(m).forEach(value=>{if(value instanceof THREE.Texture)textures.add(value);});m.dispose();});textures.forEach(t=>t.dispose());group.removeFromParent();}
  };
}
export type CityWallTable=ReturnType<typeof createCityWallTable>;
