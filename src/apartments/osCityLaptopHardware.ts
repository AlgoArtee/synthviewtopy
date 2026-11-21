import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CityRoundedBoxGeometry} from './osCityGeometry';
import {createCityLaptopCord} from './osCityLaptopCord';

/** Surface UVs in metres keep the fine finish consistent on the lid, edge and palm rest. */
export function cityLaptopMetricUV(geometry:THREE.BufferGeometry){
  const p=geometry.getAttribute('position'),n=geometry.getAttribute('normal'),uv=geometry.getAttribute('uv');
  for(let i=0;i<p.count;i++){const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));if(y>=x&&y>=z)uv.setXY(i,p.getX(i),-p.getZ(i));else if(x>=z)uv.setXY(i,p.getZ(i),p.getY(i));else uv.setXY(i,p.getX(i),p.getY(i));}
  return geometry;
}

export function createCityLaptopMaterials(){
  const albedoCanvas=document.createElement('canvas'),grainCanvas=document.createElement('canvas');albedoCanvas.width=grainCanvas.width=1024;albedoCanvas.height=grainCanvas.height=256;
  const a=albedoCanvas.getContext('2d')!,g=grainCanvas.getContext('2d')!;a.fillStyle='#e1e2e3';a.fillRect(0,0,1024,256);g.fillStyle='#d7d7d7';g.fillRect(0,0,1024,256);
  let seed=92041;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<9000;i++){const x=random()*1024,y=random()*256,w=8+random()*105,v=200+Math.floor(random()*34);a.fillStyle='rgba(75,85,96,.018)';a.fillRect(x,y,w,.6);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,y,w,.6);}
  const albedo=new THREE.CanvasTexture(albedoCanvas),grain=new THREE.CanvasTexture(grainCanvas);albedo.colorSpace=THREE.SRGBColorSpace;
  for(const map of [albedo,grain]){map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(50,50);map.anisotropy=16;}
  const metal=new THREE.MeshPhysicalMaterial({color:'#b7c1c8',map:albedo,roughnessMap:grain,bumpMap:grain,bumpScale:.000025,metalness:.88,roughness:.53,anisotropy:.35,clearcoat:.08,clearcoatRoughness:.45});
  const deck=metal.clone();deck.color.set('#59656f');deck.metalness=.68;deck.roughness=.67;deck.clearcoat=0;
  const lid=metal.clone();lid.color.set('#aebbc4');lid.roughness=.56;
  const trackpad=deck.clone();trackpad.color.set('#46535e');trackpad.roughness=.77;trackpad.metalness=.25;
  const dark=new THREE.MeshStandardMaterial({color:'#182129',roughness:.83,metalness:.03});
  const indicator=new THREE.MeshStandardMaterial({color:'#b0d0d8',emissive:'#789aa6',emissiveIntensity:.12,roughness:.65});
  return{metal,deck,lid,trackpad,dark,indicator,grain};
}

type Key={glyph:string;shift?:string;x:number;z:number;width:number;depth:number;iso?:boolean;kind?:string};
type KeyUnit={glyph:string;units?:number;shift?:string;gap?:boolean;kind?:string};
export function createCityLaptopKeyboard(parent:THREE.Object3D,grain:THREE.Texture){
  const pitch=.021,rowPitch=.0215,gap=.0025,keys:Key[]=[],left=-15*pitch/2;
  const row=(z:number,units:KeyUnit[],depth=rowPitch-gap)=>{let cursor=left;for(const key of units){const span=(key.units??1)*pitch;if(!key.gap)keys.push({glyph:key.glyph,shift:key.shift,x:cursor+span/2,z,width:span-gap,depth,kind:key.kind});cursor+=span;}if(Math.abs(cursor+left)>.00001)throw new Error('Laptop keyboard row must span 15 units');};
  const mod=(glyph:string,units=1):KeyUnit=>({glyph,units,kind:'modifier'}),spacer=(units:number):KeyUnit=>({glyph:'',units,gap:true});
  row(-.115,[mod('Esc'),...Array.from({length:12},(_,i)=>mod('F'+(i+1))),mod('Einfg'),mod('Entf')],.012);
  row(-.091,[...['^','1','2','3','4','5','6','7','8','9','0','ß','´'].map((glyph,i)=>({glyph,shift:['°','!','"','§','$','%','&','/','(',')','=','?','`'][i]})),mod('⌫',2)]);
  row(-.0695,[mod('⇥',1.5),...[...'QWERTZUIOPÜ+'].map(glyph=>({glyph})),spacer(1.5)]);
  row(-.048,[mod('⇪',1.75),...[...'ASDFGHJKLÖÄ#'].map(glyph=>({glyph})),spacer(1.25)]);
  row(-.0265,[mod('⇧',1.25),{glyph:'<',shift:'>'},...[...'YXCVBNM,.-'].map(glyph=>({glyph})),mod('⇧',2.75)]);
  row(-.005,[mod('Strg',1.25),mod('Fn'),mod('⊞'),mod('Alt',1.25),mod('',5.25),mod('Alt Gr',1.25),mod('Strg'),spacer(3)]);
  for(const [column,glyph] of [[12.5,'←'],[14.5,'→']] as const)keys.push({glyph,x:left+column*pitch,z:-.005,width:pitch-gap,depth:rowPitch-gap,kind:'modifier'});
  keys.push({glyph:'↑',x:left+13.5*pitch,z:-.0105,width:pitch-gap,depth:.008,kind:'modifier'},{glyph:'↓',x:left+13.5*pitch,z:.0005,width:pitch-gap,depth:.008,kind:'modifier'});
  keys.push({glyph:'↵',x:15*pitch/2-gap/2-(1.5*pitch-gap)/2,z:-.05875,width:1.5*pitch-gap,depth:2*rowPitch-gap,iso:true,kind:'modifier'});
  const atlas=document.createElement('canvas'),mask=document.createElement('canvas');atlas.width=mask.width=2048;atlas.height=mask.height=1024;
  const a=atlas.getContext('2d')!,m=mask.getContext('2d')!,tileW=256,tileH=96;a.fillStyle='#29333d';a.fillRect(0,0,2048,1024);m.fillStyle='#000';m.fillRect(0,0,2048,1024);
  const legends=(ctx:CanvasRenderingContext2D,key:Key,x:number,y:number,color:string)=>{ctx.save();ctx.translate(x,y);const scale=tileW/key.width/(tileH/key.depth);ctx.scale(scale,1);const w=tileW/scale;ctx.textBaseline='middle';ctx.fillStyle=color;const pixels=(key.kind==='modifier'?.0026:.0032)*tileH/key.depth;ctx.font=`500 ${pixels}px "Segoe UI", "Segoe UI Symbol", sans-serif`;ctx.textAlign=key.kind==='modifier'?'center':'left';const tx=key.kind==='modifier'?w/2:.0017*tileH/key.depth;ctx.fillText(key.glyph,tx,key.iso?tileH*.25:key.shift?tileH*.68:tileH*.48);if(key.shift){ctx.font=`500 ${.0023*tileH/key.depth}px "Segoe UI", sans-serif`;ctx.fillText(key.shift,tx,tileH*.22);}ctx.restore();};
  const geometries:THREE.BufferGeometry[]=[];const rects:Record<string,unknown>[]=[];
  keys.forEach((key,index)=>{
    const tx=index%8*tileW,ty=Math.floor(index/8)*tileH;legends(a,key,tx,ty,'#dddcd3');legends(m,key,tx,ty,'#fff');
    let geometry:THREE.BufferGeometry;
    if(key.iso){const w=key.width,h=key.depth,lower=1.25*pitch-gap;const points=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[w/2-lower,h/2],[w/2-lower,0],[-w/2,0]];const shape=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)));geometry=new THREE.ExtrudeGeometry(shape,{depth:.0024,steps:1,bevelEnabled:true,bevelSize:.00035,bevelThickness:.00035,bevelSegments:2});geometry.rotateX(-Math.PI/2);geometry.translate(0,-.0012,0);}
    else geometry=new CityRoundedBoxGeometry(key.width,.0024,key.depth,2,.0008);
    const p=geometry.getAttribute('position'),n=geometry.getAttribute('normal'),uv=geometry.getAttribute('uv');
    for(let i=0;i<p.count;i++){if(n.getY(i)>.45)uv.setXY(i,(tx+THREE.MathUtils.clamp(p.getX(i)/key.width+.5,.01,.99)*tileW)/2048,1-(ty+THREE.MathUtils.clamp(p.getZ(i)/key.depth+.5,.01,.99)*tileH)/1024);else uv.setXY(i,(tx+3)/2048,1-(ty+3)/1024);}
    geometry.translate(key.x,.0214,key.z);geometries.push(geometry);rects.push({...key});
  });
  const map=new THREE.CanvasTexture(atlas),emissiveMap=new THREE.CanvasTexture(mask);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=emissiveMap.anisotropy=16;
  const material=new THREE.MeshStandardMaterial({color:'#fff',map,emissiveMap,emissive:'#a8bac6',emissiveIntensity:.07,roughness:.82,metalness:0,bumpMap:grain,bumpScale:.000012});
  const merged=mergeGeometries(geometries)!;geometries.forEach(geometry=>geometry.dispose());const mesh=new THREE.Mesh(merged,material);mesh.name='Laptop · precision ISO-DE keycaps';mesh.castShadow=mesh.receiveShadow=true;mesh.userData.keycaps=rects;parent.add(mesh);
  const well=new THREE.Mesh(new CityRoundedBoxGeometry(.326,.0012,.133,2,.0005),new THREE.MeshStandardMaterial({color:'#0e171f',roughness:.9}));well.name='Laptop · recessed keyboard well';well.position.set(0,.0198,-.055);well.castShadow=well.receiveShadow=true;parent.add(well);
  const holes=new THREE.InstancedMesh(new THREE.BoxGeometry(.0009,.0004,.0011),new THREE.MeshStandardMaterial({color:'#0a1218',roughness:.92}),248),dummy=new THREE.Object3D();holes.name='Laptop · perforated stereo speaker grilles';holes.castShadow=false;holes.receiveShadow=true;let i=0;
  for(const side of [-1,1])for(let col=0;col<4;col++)for(let row=0;row<31;row++){dummy.position.set(side*.194+(col-1.5)*.0022,.0197,-.099+row*.0031);dummy.updateMatrix();holes.setMatrixAt(i++,dummy.matrix);}parent.add(holes);
  return{keyCount:keys.length,metadata:{layout:'Compact ISO-DE QWERTZ',rows:6,pitch,gap,legendsOnKeycaps:true,atlasResolution:[2048,1024],topY:.0226},setBacklight:(on:boolean)=>{material.emissiveIntensity=on?.07:0;}};
}

export function createCityLaptopAuxiliary(parent:THREE.Object3D,metal:THREE.Material,dark:THREE.Material,base:THREE.Object3D=parent){
  const pivot=new THREE.Group();pivot.name='Laptop · cable-supported auxiliary display';pivot.position.set(.2265,.173,-.0065);parent.add(pivot);
  const part=(root:THREE.Object3D,name:string,g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number)=>{const mesh=new THREE.Mesh(g,m);mesh.name=name;mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);return mesh;};
  const panel=new THREE.Group();panel.name='Laptop · framed transparent side display';panel.position.set(.065,0,.0065);pivot.add(panel);
  const glass=new THREE.MeshPhysicalMaterial({color:'#c1d7dd',roughness:.16,transmission:.72,ior:1.49,thickness:.0015,transparent:true,opacity:.35,depthWrite:false});
  const pane=part(panel,'Laptop · thin transparent OLED glass',new THREE.BoxGeometry(.120,.194,.0015),glass,0,0,0);pane.castShadow=false;pane.layers.set(1);
  for(const x of [-.061,.061])part(panel,'Laptop · auxiliary vertical frame',new CityRoundedBoxGeometry(.003,.199,.003,2,.001),metal,x,0,0);
  for(const y of [-.098,.098])part(panel,'Laptop · auxiliary horizontal frame',new CityRoundedBoxGeometry(.122,.003,.003,2,.001),metal,0,y,0);
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=1152;const c=canvas.getContext('2d')!;c.fillStyle='rgba(8,23,32,.20)';c.fillRect(0,0,768,1152);c.fillStyle='#b7e4eb';c.font='500 45px "Segoe UI",sans-serif';c.fillText('NEURAL LINK',42,86);c.fillStyle='#8eb4c3';c.font='26px monospace';c.fillText('LOCAL / ENCRYPTED',43,133);c.strokeStyle='#8eb9c680';c.lineWidth=2;c.beginPath();c.moveTo(42,164);c.lineTo(726,164);c.stroke();
  for(let i=0;i<5;i++){c.fillStyle='#a2c6d1';c.font='30px "Segoe UI",sans-serif';c.fillText(['Sync status','Memory','Study notes','Workspace','City link'][i],43,257+i*145);c.fillStyle=i===2?'#c5a8c8':'#73acba';c.fillRect(43,285+i*145,290+i*53,5);c.fillStyle='#bddce2';c.font='25px monospace';c.fillText(['Connected','64 GB / 28%','12 documents','Focus mode','Secure'][i],43,325+i*145);}c.font='25px monospace';c.fillStyle='#9fbec8';c.fillText('ASTER / AUXILIARY',43,1086);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=16;
  const hud=part(panel,'Laptop · floating side telemetry',new THREE.PlaneGeometry(.118,.192),new THREE.MeshBasicMaterial({map,transparent:true,opacity:.88,depthWrite:false,toneMapped:false,side:THREE.DoubleSide}),0,0,.0010);hud.castShadow=hud.receiveShadow=false;hud.layers.set(1);
  const cord=createCityLaptopCord(base,panel,metal,dark);
  return{pivot,hud,setPose:(angle:number,powered:boolean)=>{const stowed=THREE.MathUtils.clamp((angle+.08)/(Math.PI+.08),0,1);pivot.rotation.y=angle;panel.position.x=THREE.MathUtils.lerp(.110,.065,stowed);panel.position.z=THREE.MathUtils.lerp(.020,.0065,stowed);hud.visible=powered;cord.update(stowed);},getCordSnapshot:cord.getSnapshot,metadata:{connection:'Flexible reinforced cord with crimped base and panel fittings and molded strain relief',foldsBehindLid:true,glassThickness:.0015}};
}
