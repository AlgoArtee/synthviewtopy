import {createCityBedDesk} from './osCityBedDesk';
import {createCityGamingChair} from './osCityGamingChair';
import { CITY_WEATHER_OPTIONS, CITY_TIME_OPTIONS, CITY_SEASON_OPTIONS, getCityWeatherPreset, getCityWeatherLightning, isCityWeather, isCityTimeOfDay, isCitySeason, type OsCityWeather, type CityTimeOfDay, type CitySeason } from './osCityWeather';
import { readLocalStorage, writeLocalStorage } from '../persistence/browserStorage';
import { createOsCityBath } from './osCityBath';
import { createOsCityToilet } from './osCityToilet';
import { createOsCityBathroomDoor } from './osCityBathroomDoor';
import { createOsCityTowel } from './osCityTowel';
import { createOsCityBathShelves } from './osCityBathShelves';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CityRoundedBoxGeometry as RoundedBoxGeometry } from './osCityGeometry';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { enableWorldSpaceUV } from './roomMaterials';
import { createOsCityExterior } from './osCityExterior';
import { createOsCityTV } from './osCityTV';
import { createCityTVRemote } from './osCityTVRemote';
import { createCityWallTable, CITY_WALL_TABLE_LAYOUT } from './osCityWallTable';
import { createOsCityWindow } from './osCityWindow';
import { createCityNavigation, cityFloorHeight } from './osCityNavigation';
import { CITY_BED, CITY_WINDOW, CITY_EXTERIOR_OFFSET, CITY_RESIDENCE_ELEVATION, CITY_BALCONY, CITY_BALCONY_DOOR, CITY_KITCHEN_OFFSET_Z, insideCityFootprint, insideCityBalcony } from './osCityLayout';
import { createOsCityBalcony } from './osCityBalcony';
import { createOsCityBalconyDistrict } from './osCityBalconyDistrict';
import { CITY_WINDOW_DEFAULTS, normalizeCityWindowSettings, type CityWindowSettings } from './osCityWindowTv';
import type { LiminetteRoom } from './liminetteRoom';
import { buildOsCityFurnishings } from './osCityFurnishings';
import { createOsCityFridge } from './osCityFridge';
import { createOsCityKettle } from './osCityKettle';
import { createOsCityHolidays } from './osCityHolidays';
import { CITY_RADIO_LAYOUT, createOsCityRadio } from './osCityRadio';
import { createCityLoungeChair } from './osCityLoungeChair';
import { createOsCityBookshelf } from './osCityBookshelf';
import { collectNonLightRoots, yieldCityLoading } from './osCityPerformance';

export const OS_CITY_APARTMENT_ID = 'os-city-apartment';

/** Reference-authored North City residence. Dimensions in metres; north is negative Z. */
export function createOsCityApartment(): LiminetteRoom {
  const builder = buildOsCityApartment();
  let step = builder.next();
  while (!step.done) step = builder.next();
  return step.value;
}

export async function loadOsCityApartment(onStage: (label: string) => void): Promise<LiminetteRoom> {
  const builder = buildOsCityApartment();
  let step = builder.next();
  while (!step.done) {
    onStage(step.value);
    await yieldCityLoading();
    step = builder.next();
  }
  return step.value;
}

function* buildOsCityApartment(): Generator<string, LiminetteRoom, void> {
  yield 'Building the apartment…';
  RectAreaLightUniformsLib.init();
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#b8cfda');
  scene.userData.reflectionProbe = [-2, 1.7, .9];
  scene.fog = new THREE.FogExp2('#b5ccd8', .016);
  const interior = new THREE.Group(); interior.name = 'O’s City Apartment · reference floor plan'; scene.add(interior);
  const colliders: THREE.Box3[] = [];
  let seed = 86723;
  const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  function tex(draw: (c: CanvasRenderingContext2D) => void) {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512;
    draw(canvas.getContext('2d')!); const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  const noise = tex(c => {
    c.fillStyle = '#a9a9a9'; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 33000; i++) { const g = 120 + random() * 90; c.fillStyle = 'rgba('+g+','+g+','+g+',.22)'; c.fillRect(random()*512, random()*512, 1, 1); }
  }); noise.colorSpace = THREE.NoColorSpace; noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.repeat.set(4,4);
  const materialReady: Promise<unknown>[] = [];
  const loader = new THREE.TextureLoader();
  function scan(name: string, color = false) {
    let t!: THREE.Texture;
    materialReady.push(new Promise<void>((resolve,reject)=>{t=loader.load('/apartments/materials/'+name,()=>resolve(),undefined,()=>reject(new Error('Material missing: '+name)));}));
    t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    return t;
  }
  const plasterColor = scan('white_plaster_02_basecolor.jpg', true), plasterNormal = scan('white_plaster_02_normal.jpg'), plasterRoughness = scan('white_plaster_02_roughness.jpg');
  const paint = enableWorldSpaceUV(new THREE.MeshStandardMaterial({ color: '#eaedf1', roughness: .84, map: plasterColor, normalMap: plasterNormal, normalScale: new THREE.Vector2(.16,.16), roughnessMap: plasterRoughness }));
  const compilePaint = paint.onBeforeCompile;
  paint.onBeforeCompile=(shader,renderer)=>{
    compilePaint.call(paint,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', `
      #ifdef USE_MAP
        vec3 plasterSample = texture2D(map, vMapUv).rgb;
        float plasterTone = dot(plasterSample, vec3(.2126,.7152,.0722));
        diffuseColor.rgb *= .92 + .08 * plasterTone;
      #endif
    `);
  };
  paint.customProgramCacheKey=()=> 'north-city-pearl-plaster-v2';
  const trim = new THREE.MeshPhysicalMaterial({color:'#f0f0ef',roughness:.48,clearcoat:.12});
  const porcelain = new THREE.MeshPhysicalMaterial({ color:'#eef0f2',roughness:.2,clearcoat:.42 });
  const floor = new THREE.MeshStandardMaterial({ color:'#cdd0d5',roughness:.29,metalness:.08,bumpMap:noise,bumpScale:.004 });
  const chrome = new THREE.MeshStandardMaterial({color:'#b2c1cf',metalness:.94,roughness:.17});
  const dark = new THREE.MeshStandardMaterial({color:'#354455',roughness:.5});
  const glow = (c: string, n=2.2) => new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:n,roughness:.3});
  const cyan=glow('#55d9f2',1.65), pink=glow('#ed7ac5',1.65), whiteGlow=glow('#e8f7ff',3);
  function mesh(g: THREE.BufferGeometry, m: THREE.Material, name:string, p: THREE.Vector3, parent:THREE.Object3D=interior) {
    const o = new THREE.Mesh(g,m); o.name=name; o.position.copy(p); o.castShadow=true; o.receiveShadow=true; parent.add(o); return o;
  }
  function box(name:string, m:THREE.Material, p:number[], d:number[], bevel=.015, parent:THREE.Object3D=interior) {
    return mesh(bevel ? new RoundedBoxGeometry(d[0],d[1],d[2],2,bevel) : new THREE.BoxGeometry(d[0],d[1],d[2]), m,name,v(p[0],p[1],p[2]),parent);
  }
  function tube(name:string, pts:THREE.Vector3[], radius:number, mat:THREE.Material, parent:THREE.Object3D=interior) {
    return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),Math.max(24,pts.length*3),radius,8,false),mat,name,v(0,0,0),parent);
  }
  function block(x:number,z:number,w:number,d:number,top=2.2) {const bounds=new THREE.Box3(v(x-w/2,0,z-d/2),v(x+w/2,top,z+d/2));colliders.push(bounds);return bounds;}
  function wall(name:string,p:number[],d:number[]) {box(name,paint,p,d,0);block(p[0],p[2],d[0],d[2],3.5);}
  const outline = new THREE.Shape(); outline.moveTo(CITY_BED.minX,CITY_BED.minZ); outline.lineTo(CITY_BED.maxX,CITY_BED.minZ); outline.lineTo(CITY_BED.maxX,-3); outline.lineTo(1.4,-3); outline.lineTo(1.4,-.15); outline.lineTo(4.8,-.15); outline.lineTo(4.8,6.15); outline.lineTo(-4.8,6.15); outline.lineTo(-4.8,CITY_BED.maxZ); outline.lineTo(CITY_BED.minX,CITY_BED.maxZ); outline.closePath();
  const floorGeo = new THREE.ExtrudeGeometry(outline,{depth:.18,bevelEnabled:false}); floorGeo.rotateX(Math.PI/2);
  mesh(floorGeo,floor,'Sealed L-shaped floor',v(0,0,0));
  mesh(floorGeo.clone(),paint,'Sealed L-shaped ceiling',v(0,3.68,0));
  wall('West structural wall',[-4.91,1.75,2.62],[.22,3.5,7.29]);
  wall('Bed alcove west structural wall',[CITY_BED.minX-.11,1.75,CITY_BED.centerZ],[.22,3.5,CITY_BED.depth+.22]);
  wall('Bed alcove east structural wall',[CITY_BED.maxX+.065,1.75,(CITY_BED.minZ-.15)/2],[.13,3.5,-.15-CITY_BED.minZ]);
  // Cut a genuine library opening in the wall opposite the north window.
  const libraryOpening=CITY_WALL_TABLE_LAYOUT.opening,southWall=new THREE.Shape();
  southWall.moveTo(CITY_BED.minX,0);southWall.lineTo(-4.8,0);southWall.lineTo(-4.8,3.5);southWall.lineTo(CITY_BED.minX,3.5);southWall.closePath();
  const libraryCutout=new THREE.Path();libraryCutout.moveTo(libraryOpening.minX,libraryOpening.minY);libraryCutout.lineTo(libraryOpening.minX,libraryOpening.maxY);libraryCutout.lineTo(libraryOpening.maxX,libraryOpening.maxY);libraryCutout.lineTo(libraryOpening.maxX,libraryOpening.minY);libraryCutout.closePath();southWall.holes.push(libraryCutout);
  const southReturn=mesh(new THREE.ExtrudeGeometry(southWall,{depth:.22,bevelEnabled:false}),paint,'Alcove south return · recessed library opening',v(0,0,CITY_BED.maxZ));
  southReturn.userData.niche={...CITY_WALL_TABLE_LAYOUT,operation:'wall-profile subtraction'};
  for(const [minX,maxX,minY,maxY] of [[CITY_BED.minX,libraryOpening.minX,0,3.5],[libraryOpening.maxX,-4.8,0,3.5],[libraryOpening.minX,libraryOpening.maxX,0,libraryOpening.minY],[libraryOpening.minX,libraryOpening.maxX,libraryOpening.maxY,3.5]])colliders.push(new THREE.Box3(v(minX,minY,CITY_BED.maxZ),v(maxX,maxY,CITY_BED.maxZ+.22)));
  box('Library niche · sealed structural backing',paint,[(CITY_BED.minX-4.8)/2,1.75,CITY_BED.maxZ+.385],[-4.8-CITY_BED.minX,3.5,.16],0);
  // Butt the bathroom cross-wall against the partition's outer face so its
  // end cap cannot protrude through the continuous bedroom wall.
  const partitionOuterX=CITY_BED.maxX+.13;
  wall('North bathroom wall',[(partitionOuterX+1.62)/2,1.75,-3.11],[1.62-partitionOuterX,3.5,.22]);
  wall('Bathroom east boundary',[1.51,1.75,-1.575],[.22,3.5,3.07]);
  // Subtract the full-height access cutout in the wall outline before extrusion.
  // This is a single connected wall mesh with a real opening, not a door decal.
  const doorWall=new THREE.Shape();doorWall.moveTo(1.4,0);doorWall.lineTo(CITY_BALCONY_DOOR.minX,0);doorWall.lineTo(CITY_BALCONY_DOOR.minX,CITY_BALCONY_DOOR.height);doorWall.lineTo(CITY_BALCONY_DOOR.maxX,CITY_BALCONY_DOOR.height);doorWall.lineTo(CITY_BALCONY_DOOR.maxX,0);doorWall.lineTo(4.91,0);doorWall.lineTo(4.91,3.5);doorWall.lineTo(1.4,3.5);doorWall.closePath();
  const doorWallMesh=mesh(new THREE.ExtrudeGeometry(doorWall,{depth:.22,bevelEnabled:false}),paint,'North living wall with balcony doorway',v(0,0,-.37));
  doorWallMesh.userData.opening={id:'balcony-door',operation:'door-profile subtraction',...CITY_BALCONY_DOOR,destination:'Wraparound balcony'};
  block(1.75,-.26,.7,.22,3.5);block(4.255,-.26,1.31,.22,3.5);
  colliders.push(new THREE.Box3(v(2.1,2.62,-.37),v(3.6,3.5,-.15)));
  wall('East structural wall',[4.91,1.75,3],[.22,3.5,6.52]);
  wall('South entry left pier',[-4.6,1.75,6.26],[.4,3.5,.22]);
  wall('South desk wall',[.76,1.75,6.26],[8.08,3.5,.22]);
  box('Entry lintel',paint,[-3.83,2.93,6.26],[1.14,1.14,.22],0);
  // Full-wall curtain glazing replaces the complete north infill. Floor, side walls and
  // ceiling continue around a genuine clear aperture; slim thermally-broken frames seal it.
  const wx=CITY_WINDOW.x,wz=CITY_WINDOW.z;
  const cityWindow=createOsCityWindow();interior.add(cityWindow.group);
  block(wx,wz-.13,CITY_BED.width,.26,3.5); // Keep the elevated exterior boundary contained in every opening mode.
  const television=createOsCityTV();interior.add(television.group);
  box('Entry door shadow reveal',dark,[-3.83,1.17,6.22],[1.13,2.34,.11],.01);
  box('Apartment door leaf',trim,[-3.83,1.14,6.158],[1.04,2.28,.055],.013);
  box('Entry threshold',chrome,[-3.83,.008,6.11],[1.11,.016,.3],.004);
  box('Door handle plate',chrome,[-3.44,1.08,6.111],[.05,.2,.012],.008);
  box('Door lever',chrome,[-3.52,1.1,6.077],[.18,.022,.035],.01);block(-3.83,6.21,1.14,.15);
  box('West shadow-gap skirting',trim,[-4.765,.07,2.62],[.055,.14,7.06]);
  box('Alcove west shadow-gap skirting',trim,[CITY_BED.minX+.025,.07,CITY_BED.centerZ],[.05,.14,CITY_BED.depth]);
  box('Alcove east shadow-gap skirting',trim,[CITY_BED.maxX-.025,.07,CITY_BED.centerZ],[.05,.14,CITY_BED.depth]);
  box('South shadow-gap skirting',trim,[.77,.07,6.116],[8.05,.14,.055]);
  for(const z of [-.7,1.5,4.8]) box('West cyan recessed light',cyan,[-4.779,1.77,z],[.014,3.31,.012],.003);
  // Concentric fixture has backing collars joined flush to the ceiling underside.
  for(let i=0;i<5;i++) {
    const r=.44+i*.245; const h=.052+i*.013;
    const profile=new THREE.Shape();profile.absarc(0,0,r+.083,0,Math.PI*2,false);const hole=new THREE.Path();hole.absarc(0,0,r-.083,0,Math.PI*2,true);profile.holes.push(hole);const housing=new THREE.ExtrudeGeometry(profile,{depth:h+.05,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.006,bevelThickness:.006,curveSegments:72});housing.rotateX(Math.PI/2);mesh(housing,trim,'Concentric ceiling recessed housing',v(-2.75,3.505,.35));
    const led=mesh(new THREE.TorusGeometry(r+.003,.017,8,160,Math.PI*1.9),whiteGlow,'Broken arc opal ceiling diffuser',v(-2.75,3.441-h,.35));led.rotation.set(Math.PI/2,0,i*.6);
  }
  // Recessed three-sided cove gives the deep sleeping alcove a visible light source.
  for(const x of [CITY_BED.minX+.10,CITY_BED.maxX-.10])box('Alcove ceiling · recessed opal cove',whiteGlow,[x,3.46,CITY_BED.centerZ],[.025,.025,CITY_BED.depth-.12],.005);
  box('Alcove ceiling · north opal cove',whiteGlow,[CITY_BED.centerX,3.46,CITY_BED.minZ+.10],[CITY_BED.width-.2,.025,.025],.005);
  yield 'Furnishing the apartment…';
  const furnishings=yield* buildOsCityFurnishings(); interior.add(furnishings); materialReady.push(furnishings.userData.ready ?? Promise.resolve());
  const wallTable=createCityWallTable(colliders,furnishings.userData.duvetHeightAt);interior.add(wallTable.group);
  const bedDesk=createCityBedDesk(furnishings.userData.duvetHeightAt,colliders);interior.add(bedDesk.group,bedDesk.balconyGroup);
  furnishings.updateMatrixWorld(true);const chairObstacles:THREE.Box3[]=[];furnishings.traverse(o=>{if(o instanceof THREE.Mesh&&/^Desk · (thin porcelain|lower shadow|concealed|second concealed|wall bracket|bracket cantilever)/.test(o.name))chairObstacles.push(new THREE.Box3().setFromObject(o));});
  const gamingChair=createCityGamingChair(colliders,chairObstacles);interior.add(gamingChair.group);
  const tvRemote=createCityTVRemote(television.controls,furnishings.userData.duvetHeightAt);interior.add(tvRemote.group);
  const radio=createOsCityRadio();interior.add(radio.group);
  block(CITY_RADIO_LAYOUT.x,CITY_RADIO_LAYOUT.z,CITY_RADIO_LAYOUT.depth,CITY_RADIO_LAYOUT.width,CITY_RADIO_LAYOUT.top);
  interior.add(createOsCityBookshelf());
  const bedCollider=block(CITY_BED.centerX,CITY_BED.centerZ,CITY_BED.width,CITY_BED.depth,.66);block(-1.65,-.4,.52,.52,.7);block(-.05,5.65,2.75,.64,.85);
  yield 'Fitting the bathroom and kitchen…';
  // Bathroom: tub north, sink west, WC east; lower doorway faces the main room.
  // The continuous alcove east wall also forms the bedroom/bathroom partition.
  // Two wall skins leave a real 70 mm pocket for the 45 mm privacy leaf.
  for(const z of [-.20,-.10])box('Bathroom pocket wall skin',paint,[-.58,1.75,z],[1.47,3.5,.03],0);
  block(-.58,-.15,1.47,.13,3.5);
  wall('Bathroom door right pier',[1.29,1.75,-.15],[.23,3.5,.13]);
  box('Bathroom doorway lintel',paint,[.67,3.01,-.15],[1.06,.98,.13],0);
  const bathroomDoor=createOsCityBathroomDoor(colliders);interior.add(bathroomDoor.group);
  const bathInteriorStart=interior.children.length;
  const bathGroup = new THREE.Group();bathGroup.name='Pastel illuminated ceramic bathroom'; interior.add(bathGroup);
  const ceramicPanelMaterial=new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.37,metalness:0,bumpMap:noise,bumpScale:.002});
  const tilePanelGeos:THREE.BufferGeometry[]=[],pinkJointGeos:THREE.BufferGeometry[]=[],cyanJointGeos:THREE.BufferGeometry[]=[];
  const tileMatrix=new THREE.Matrix4(),tileRot=new THREE.Matrix4(),tileTrans=new THREE.Matrix4(),tileColor=new THREE.Color();
  function tiles(cols:number, rows:number, width:number, height:number, pos:THREE.Vector3, rotY:number) {
    const groupMatrix=new THREE.Matrix4().compose(pos,new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),rotY),new THREE.Vector3(1,1,1));
    const w=width/cols,h=height/rows;
    for(let c=0;c<cols;c++)for(let r=0;r<rows;r++) {
      tileColor.setHSL(.61+(random()-.5)*.025,.075,.75+random()*.045);
      random(); // Preserve deterministic PRNG cadence.
      const panelGeo=new RoundedBoxGeometry(w-.015,h-.017,.052,2,.005);
      const nonIdx=panelGeo.index?panelGeo.toNonIndexed():panelGeo;
      if(nonIdx!==panelGeo)panelGeo.dispose();
      tileTrans.makeTranslation(-width/2+(c+.5)*w,(r+.5)*h,0);
      tileMatrix.multiplyMatrices(groupMatrix,tileTrans);
      nonIdx.applyMatrix4(tileMatrix);
      const count=nonIdx.attributes.position.count,colors=new Float32Array(count*3);
      for(let i=0;i<count;i++){colors[i*3]=tileColor.r;colors[i*3+1]=tileColor.g;colors[i*3+2]=tileColor.b;}
      nonIdx.setAttribute('color',new THREE.BufferAttribute(colors,3));
      tilePanelGeos.push(nonIdx);
      if(c<cols-1){
        const jGeo=new RoundedBoxGeometry(.012,h-.03,.022,2,.001);
        const jNon=jGeo.index?jGeo.toNonIndexed():jGeo;if(jNon!==jGeo)jGeo.dispose();
        tileRot.makeTranslation(-width/2+(c+1)*w,(r+.5)*h,-.005);
        jNon.applyMatrix4(tileMatrix.multiplyMatrices(groupMatrix,tileRot));
        ((c+r)%2?pinkJointGeos:cyanJointGeos).push(jNon);
      }
      if(r<rows-1){
        const jGeo=new RoundedBoxGeometry(w-.01,.012,.022,2,.001);
        const jNon=jGeo.index?jGeo.toNonIndexed():jGeo;if(jNon!==jGeo)jGeo.dispose();
        tileRot.makeTranslation(-width/2+(c+.5)*w,(r+1)*h,-.005);
        jNon.applyMatrix4(tileMatrix.multiplyMatrices(groupMatrix,tileRot));
        ((c+r)%3?cyanJointGeos:pinkJointGeos).push(jNon);
      }
    }
  }
  tiles(5,5,2.48,3.46,v(.09,0,-2.967),0);
  tiles(5,5,2.76,3.46,v(-1.167,0,-1.55),Math.PI/2);
  tiles(5,5,2.76,3.46,v(1.369,0,-1.55),-Math.PI/2);
  const mergedPanels=mergeGeometries(tilePanelGeos,false)!;tilePanelGeos.forEach(g=>g.dispose());
  const panelBatch=new THREE.Mesh(mergedPanels,ceramicPanelMaterial);panelBatch.name='Pearl ceramic wall panels';panelBatch.receiveShadow=true;bathGroup.add(panelBatch);
  const mergedPinkJoints=mergeGeometries(pinkJointGeos,false)!;pinkJointGeos.forEach(g=>g.dispose());
  const pinkJointBatch=new THREE.Mesh(mergedPinkJoints,pink);pinkJointBatch.name='Illuminated pink tile joints';bathGroup.add(pinkJointBatch);
  const mergedCyanJoints=mergeGeometries(cyanJointGeos,false)!;cyanJointGeos.forEach(g=>g.dispose());
  const cyanJointBatch=new THREE.Mesh(mergedCyanJoints,cyan);cyanJointBatch.name='Illuminated cyan tile joints';bathGroup.add(cyanJointBatch);
  box('Bathroom porcelain floor',porcelain,[.11,.008,-1.57],[2.52,.016,2.8],0);
  for(let x=-1.12;x<1.35;x+=.5) box('Bathroom floor grout',floor,[x,.018,-1.57],[.005,.002,2.8],0);
  for(let z=-2.95;z<-.18;z+=.55) box('Bathroom floor grout',floor,[.11,.018,z],[2.52,.002,.005],0);
  const bath=createOsCityBath(porcelain,chrome);interior.add(bath.group);block(.07,-2.36,2.16,.93,.67);
  const basinGeo=new THREE.LatheGeometry([[0,0],[.22,0],[.32,.09],[.35,.17],[.345,.19],[.315,.19],[.29,.11],[.19,.045],[0,.045]].map(([r,y])=>new THREE.Vector2(r,y)),80);basinGeo.scale(.75,1,1.1);
  box('Floating vanity carcass',trim,[-.87,.5,-1.03],[.48,.42,.85],.025);box('Vanity underside shadow',dark,[-.94,.27,-1.03],[.34,.04,.67],.008);
  box('Vanity drawer reveal',floor,[-.618,.48,-1.03],[.007,.014,.73],.003);
  box('Vanity counter',porcelain,[-.84,.75,-1.03],[.62,.05,.95],.025);
  mesh(basinGeo,porcelain,'Open vessel washbasin',v(-.81,.777,-1.06));
  tube('Vanity gooseneck faucet',[v(-1.08,.78,-1.06),v(-1.08,1.15,-1.06),v(-.94,1.17,-1.06),v(-.9,1.1,-1.06)],.014,chrome);block(-.86,-1.03,.6,.95,1);
  const mirror=new Reflector(new THREE.CircleGeometry(.36,80),{color:0xcbd7e3,textureWidth:512,textureHeight:512,clipBias:.003});mirror.name='Round vanity planar mirror';mirror.position.set(-1.127,1.72,-1.03);mirror.rotation.y=Math.PI/2;interior.add(mirror);
  const mirrorRim=mesh(new THREE.TorusGeometry(.365,.012,8,96),whiteGlow,'Mirror edge diffuser',v(-1.12,1.72,-1.03));mirrorRim.rotation.y=Math.PI/2;
  const toilet=createOsCityToilet();interior.add(toilet);block(1.02,-1.16,.61,.75,.95);
  const towelRail = new THREE.CatmullRomCurve3([v(1.29,1.54,-1.92),v(1.19,1.54,-1.92),v(1.19,1.54,-1.5),v(1.29,1.54,-1.5)]);
  mesh(new THREE.TubeGeometry(towelRail,64,.013,12,false),chrome,'Chrome towel rail',v(0,0,0));
  interior.add(createOsCityTowel(towelRail));
  interior.add(createOsCityBathShelves(chrome));
  for(const [x,z,w,d] of [[.1,-2.91,2.55,.019],[-1.12,-1.55,.019,2.7],[1.31,-1.55,.019,2.7]])box('Pink bathroom ceiling cove',pink,[x,3.4,z],[w,.016,d],.003);
  const bathroomInteriorObjects=interior.children.slice(bathInteriorStart);
  for(const object of bathroomInteriorObjects)object.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=false;});
  // Right-hand kitchen: soft white cabinetry, quartz, sink, induction and cup.
  const kitchenStart=interior.children.length;
  const cabinet=new THREE.MeshStandardMaterial({color:'#dadcde',roughness:.38});
  box('Kitchen recessed plinth',dark,[4.43,.07,1.44],[.62,.14,2.62],.015);
  box('Kitchen base cabinetry',cabinet,[4.36,.405,1.44],[.82,.63,2.78],.025);box('Kitchen cabinet fronts',cabinet,[3.96,.47,1.44],[.035,.75,2.78],.012);
  const worktop=new THREE.Shape();worktop.moveTo(3.835,.025);worktop.lineTo(4.785,.025);worktop.lineTo(4.785,2.855);worktop.lineTo(3.835,2.855);worktop.closePath();const sinkHole=new THREE.Path();sinkHole.absellipse(4.26,.65,.225,.299,0,Math.PI*2,true,0);worktop.holes.push(sinkHole);const worktopGeo=new THREE.ExtrudeGeometry(worktop,{depth:.055,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2,curveSegments:48});worktopGeo.rotateX(Math.PI/2);mesh(worktopGeo,porcelain,'Quartz countertop with sink aperture',v(0,.904,0));
  for(let z=.14;z<2.79;z+=.54) {box('Cabinet reveal',dark,[3.941,.47,z],[.008,.64,.009],0);box('Recessed finger pull',chrome,[3.929,.775,z+.24],[.013,.012,.26],.005);}
  box('Kitchen glass backsplash',trim,[4.762,1.29,1.44],[.025,.73,2.85],.008);
  box('Upper kitchen cupboard',cabinet,[4.55,2.27,1.44],[.47,.74,2.76],.025);
  for(let z=.15;z<2.8;z+=.55)box('Upper cabinet join',floor,[4.308,2.27,z],[.008,.66,.009],0);
  box('Under-cabinet opal strip',whiteGlow,[4.41,1.883,1.44],[.023,.018,2.65],.004);
  box('Inset induction cooktop',dark,[4.21,.908,2.22],[.57,.012,.72],.022);
  for(const z of [2.03,2.41]){const ring=mesh(new THREE.TorusGeometry(.122,.003,6,64),chrome,'Induction cooking zone',v(4.21,.917,z));ring.rotation.x=Math.PI/2;}
  const sinkG=new THREE.LatheGeometry([[0,0],[.17,0],[.22,.1],[.24,.135],[.215,.14],[.2,.1],[.16,.025],[0,.025]].map(([r,y])=>new THREE.Vector2(r,y)),64);sinkG.scale(1.04,1,1.35);
  mesh(sinkG,chrome,'Inset stainless kitchen basin',v(4.26,.774,.65));
  tube('Kitchen swan neck tap',[v(4.61,.9,.65),v(4.61,1.28,.65),v(4.39,1.29,.65),v(4.36,1.21,.65)],.014,chrome);
  box('Pale wood cutting board',new THREE.MeshStandardMaterial({color:'#b6a392',roughness:.68}),[4.18,.92,1.46],[.5,.032,.36],.025);
  const mugGeo=new THREE.LatheGeometry([[0,0],[.067,0],[.073,.13],[.07,.145],[.061,.145],[.059,.02],[0,.02]].map(([r,y])=>new THREE.Vector2(r,y)),48);
  mesh(mugGeo,porcelain,'Ceramic cup on countertop',v(4.12,.939,1.48));
  const handle=mesh(new THREE.TorusGeometry(.04,.009,8,24),porcelain,'Cup handle',v(4.19,1.018,1.48));handle.rotation.y=Math.PI/2;block(4.37,1.44+CITY_KITCHEN_OFFSET_Z,.86,2.84,.95);
  const kettle=createOsCityKettle();interior.add(kettle);
  const kitchen=new THREE.Group();kitchen.name='Relocated east-wall kitchen';
  for(const child of interior.children.slice(kitchenStart))kitchen.add(child);
  kitchen.position.z=CITY_KITCHEN_OFFSET_Z;interior.add(kitchen);
  const fridge=createOsCityFridge();interior.add(fridge.group);colliders.push(fridge.collider);
  const balcony=createOsCityBalcony(colliders);interior.add(balcony);
  yield 'Building the plaza…';
  const balconyDistrict=createOsCityBalconyDistrict();balconyDistrict.position.y=-CITY_RESIDENCE_ELEVATION;scene.add(balconyDistrict);materialReady.push(balconyDistrict.userData.ready ?? Promise.resolve());
  balconyDistrict.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=false;});
  balconyDistrict.userData.placement={cityOffsetY:-CITY_RESIDENCE_ELEVATION,floorAbovePlaza:14+CITY_RESIDENCE_ELEVATION,coordinates:'District snapshots are local; world Y adds cityOffsetY'};
  yield 'Building the city view…';
  const exterior = createOsCityExterior();exterior.group.position.set(CITY_EXTERIOR_OFFSET.x,-CITY_RESIDENCE_ELEVATION,CITY_EXTERIOR_OFFSET.z);scene.add(exterior.group);materialReady.push(exterior.group.userData.ready);
  exterior.group.traverse(o=>{if(o instanceof THREE.Mesh)o.castShadow=false;});
  // Keep the enclosed bathroom vanity mirror from rendering the city through solid walls,
  // while leaving all THREE.Light nodes visible so Three.js never recompiles shaders.
  const balconyDistrictCullTargets=collectNonLightRoots(balconyDistrict);
  const exteriorCullTargets=collectNonLightRoots(exterior.group);
  const balconyTerraceCullTargets=collectNonLightRoots(balcony);
  const bathroomCullTargets=bathroomInteriorObjects.flatMap(obj=>collectNonLightRoots(obj));
  const originalMirrorRender=mirror.onBeforeRender;
  const mirrorLastPos=new THREE.Vector3(Infinity,Infinity,Infinity);
  const mirrorLastQuat=new THREE.Quaternion();
  mirror.onBeforeRender=function(renderer,renderScene,renderCamera,geometry,material,group){
    if(!(renderCamera instanceof THREE.Camera))return;
    const cx=renderCamera.position.x,cz=renderCamera.position.z;
    const inBathroom=cx>=-1.25&&cx<=1.48&&cz>=-3.05&&cz<=-.05;
    const doorOpen=bathroomDoor.getSnapshot().openFraction>.01;
    if(!inBathroom&&(!doorOpen||cx<-.6||cx>2.2||cz<-3.05||cz>3.8))return;
    const moved=renderCamera.position.distanceToSquared(mirrorLastPos)>1e-5||renderCamera.quaternion.angleTo(mirrorLastQuat)>1e-4;
    if(!moved&&!scene.userData.forceFullUpdate)return;
    mirrorLastPos.copy(renderCamera.position);mirrorLastQuat.copy(renderCamera.quaternion);
    const hidden:THREE.Object3D[]=[];
    for(const target of balconyDistrictCullTargets)if(target.visible){target.visible=false;hidden.push(target);}
    for(const target of exteriorCullTargets)if(target.visible){target.visible=false;hidden.push(target);}
    try{originalMirrorRender.call(this,renderer,renderScene,renderCamera,geometry,material,group);}
    finally{for(const target of hidden)target.visible=true;}
  };
  yield 'Preparing the room lighting…';
  const hemisphere = new THREE.HemisphereLight('#dceaff','#686b7f',.5); scene.add(hemisphere);
  const daylight=new THREE.DirectionalLight('#dcf0ff',.65);daylight.position.set(CITY_WINDOW.x-2,7,CITY_WINDOW.z-4);daylight.target.position.set(-1,0,2);daylight.castShadow=true;daylight.shadow.mapSize.set(2048,2048);Object.assign(daylight.shadow.camera,{left:-14,right:14,top:16,bottom:-16,near:.2,far:160});daylight.shadow.normalBias=.01;daylight.shadow.bias=-.00008;daylight.shadow.radius=5;daylight.shadow.blurSamples=12;scene.add(daylight,daylight.target);
  daylight.shadow.camera.updateProjectionMatrix();
  function area(name:string,color:string,intensity:number,p:number[],target:number[],w:number,h:number){const light=new THREE.RectAreaLight(color,intensity,w,h);light.name=name;light.position.set(p[0],p[1],p[2]);light.lookAt(target[0],target[1],target[2]);scene.add(light);return light;}
  const windowLight=area('Panoramic-window sky light','#cfe8ff',2,[wx,1.75,wz-.4],[wx,1.75,wz+3],CITY_WINDOW.width-.12,3.38);
  // Keep this vertical emitter north of the living-room ceiling rings so it cannot cut their reflective housings.
  const windowBounce=area('White room-side window bounce','#eef0f3',.8,[wx,2.2,-1.8],[wx,2.2,wz],5.8,1.8);
  area('Ceiling ring illumination','#eef3ff',1.1,[-2.7,3.3,.35],[-2.7,0,.35],2.5,2.5);
  area('South room reflected light','#e6e0f2',.65,[.3,3.37,4.3],[0,0,3],3.5,2);
  area('Alcove cove indirect light','#e8efff',.88,[CITY_BED.centerX,3.38,CITY_BED.centerZ],[CITY_BED.centerX,0,CITY_BED.centerZ],7.8,7.8);
  area('Bathroom pink wall wash','#ff82c6',2.1,[1.40,2.2,-1.5],[-1,2.2,-1.5],.35,2.4);
  area('Bathroom ceiling fill','#f0eaff',2.0,[.1,3.28,-1.55],[.1,0,-1.55],2.25,2.5);
  area('Bathroom cyan wall wash','#64d8ff',2.5,[-1.22,2.2,-1.6],[1,2.2,-1.6],.35,2.4);
  for(const [x,y,z,color] of [[-.99,1.75,-2.77,'#65d9ff'],[1.2,2.3,-2.65,'#f69acc'],[.48,3.13,-2.82,'#f098d1']] as const){
    const accent=new THREE.PointLight(color,.5,1.55,2);accent.position.set(x,y,z);scene.add(accent);
  }
  area('Workstation soft cyan light','#7cdeef',.9,[-.1,1.7,5.79],[-.1,.7,4.85],2.3,1.1);
  area('Workstation pink edge light','#f7a9d6',.5,[1.2,1,5.7],[-1,.7,5.15],.35,.7);
  area('Holographic TV · localized cyan wall spill','#72cbdc',.32,[CITY_BED.minX+.20,2.06,CITY_BED.centerZ],[CITY_BED.minX,2.06,CITY_BED.centerZ],3.6,1.8);
  const kitchenLight=new THREE.PointLight('#edf6ff',2,3,2);kitchenLight.position.set(4.2,1.75,1.4+CITY_KITCHEN_OFFSET_Z);scene.add(kitchenLight);
  area('Balcony doorway city bounce','#78cee7',.8,[2.85,1.6,-.6],[2.85,1.2,1.5],1.35,2.4);
  // Atmospheric haze belongs outside; indoor surfaces remain in clear room air.
  scene.traverse(object=>{let outside=false;for(let ancestor:THREE.Object3D|null=object;ancestor;ancestor=ancestor.parent)if(ancestor===exterior.group||ancestor===balconyDistrict){outside=true;break;}if(!outside&&(object instanceof THREE.Mesh||object instanceof THREE.Points||object instanceof THREE.Line))for(const material of Array.isArray(object.material)?object.material:[object.material])if('fog' in material)material.fog=false;});
  const interiorFixtures:{light:THREE.Light;intensity:number}[]=[];
  scene.traverse(object=>{
    if(!(object instanceof THREE.Light)||object===hemisphere||object===daylight||object===windowLight||object===windowBounce)return;
    for(let ancestor:THREE.Object3D|null=object;ancestor;ancestor=ancestor.parent)if(ancestor===exterior.group||ancestor===balconyDistrict)return;
    interiorFixtures.push({light:object,intensity:object.intensity});
  });
  // Seasonal colors reuse room fixtures; weather retains control of their intensity.
  const holidays=createOsCityHolidays(scene,[cyan,pink,whiteGlow],holiday=>balconyDistrict.userData.setHoliday(holiday));colliders.push(...holidays.colliders);
  const loungeChair=createCityLoungeChair(furnishings.getObjectByName('Floating round acrylic lounge chair') as THREE.Group,colliders);
  const environmentKey='north-city-environment-v1';
  let weather: OsCityWeather = 'rain', timeOfDay:CityTimeOfDay='day', season:CitySeason='summer', lastElapsed=0;
  try {
    const saved=JSON.parse(readLocalStorage(environmentKey)??'null');
    if(saved&&typeof saved==='object'){
      if(typeof saved.weather==='string'&&isCityWeather(saved.weather))weather=saved.weather;
      if(typeof saved.timeOfDay==='string'&&isCityTimeOfDay(saved.timeOfDay))timeOfDay=saved.timeOfDay;
      if(typeof saved.season==='string'&&isCitySeason(saved.season))season=saved.season;
    }
  }catch{/* Invalid or unavailable preferences retain the room defaults. */}
  const saveEnvironment=()=>writeLocalStorage(environmentKey,JSON.stringify({season,timeOfDay,weather}));
  let weatherProfile=getCityWeatherPreset(weather,timeOfDay,season);
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const syncConditions = () => {
    const conditions={season,timeOfDay,weather,holiday:holidays.controls.getSnapshot().holiday},now=Date.now();
    balcony.userData.weatherStation.setConditions(conditions,now);furnishings.userData.setConditions(conditions,now);
  };
  const unsubscribeConditions=holidays.controls.subscribe(syncConditions);
  const applyWeather = () => {
    const p=weatherProfile=getCityWeatherPreset(weather,timeOfDay,season);
    (scene.background as THREE.Color).set(p.sky); (scene.fog as THREE.FogExp2).color.set(p.sky); (scene.fog as THREE.FogExp2).density=p.fog;
    hemisphere.color.set(p.ambientColor);hemisphere.groundColor.set(p.groundColor);hemisphere.intensity=p.ambient;
    daylight.color.set(p.color);daylight.intensity=p.sun;daylight.position.fromArray(p.sunPosition);
    daylight.shadow.radius=weather==='clear'?timeOfDay==='day'?2.5:4:7;daylight.shadow.needsUpdate=true;
    windowLight.color.set(p.color);windowLight.intensity=p.window;windowBounce.color.set(p.color);windowBounce.intensity=p.window*.18;
    for(const fixture of interiorFixtures)fixture.light.intensity=fixture.intensity*p.fixtureIntensity;
    exterior.setWeather(weather,timeOfDay,season);balcony.userData.setWetness(p.wetness);balconyDistrict.userData.setWeather?.(weather,timeOfDay,season);
    syncConditions();
    scene.userData.cityRendering={environmentIntensity:p.environmentIntensity,exposure:p.exposure,bloomStrength:p.bloomStrength,bloomRadius:p.bloomRadius,bloomThreshold:p.bloomThreshold};
    scene.environmentIntensity=p.environmentIntensity;
    scene.userData.weather={mode:weather,timeOfDay,season,sky:p.sky,daylightIntensity:p.sun,windowIntensity:p.window,fogDensity:p.fog,precipitation:p.precipitation,rainIntensity:p.rainIntensity,wetness:p.wetness,autumn:p.autumn,
      lighting:{sunColor:'#'+daylight.color.getHexString(),sunPosition:daylight.position.toArray(),sunTarget:daylight.target.position.toArray(),ambientColor:'#'+hemisphere.color.getHexString(),groundColor:'#'+hemisphere.groundColor.getHexString(),ambientIntensity:hemisphere.intensity,windowColor:'#'+windowLight.color.getHexString(),shadowRadius:daylight.shadow.radius,shadowFar:daylight.shadow.camera.far,neonIntensity:p.neonIntensity,windowGlow:p.windowGlow,fixtureIntensity:p.fixtureIntensity,neonFogDensity:p.neonFogDensity,...scene.userData.cityRendering}};
  };
  const setWeather=(value:string)=>{if(isCityWeather(value)){weather=value;applyWeather();saveEnvironment();}};
  const setTimeOfDay=(value:string)=>{if(isCityTimeOfDay(value)){timeOfDay=value;applyWeather();saveEnvironment();}};
  const setSeason=(value:string)=>{if(isCitySeason(value)){season=value;applyWeather();saveEnvironment();}};
  const windowSettingsKey='north-city-window-appearance-v1';
  let windowSettings:CityWindowSettings={...CITY_WINDOW_DEFAULTS};
  try { windowSettings=normalizeCityWindowSettings(JSON.parse(localStorage.getItem(windowSettingsKey)??'{}')); } catch { /* Use defaults when storage is unavailable. */ }
  const setWindowSettings=(value:Partial<CityWindowSettings>)=>{
    windowSettings=normalizeCityWindowSettings(value,windowSettings);
    balconyDistrict.userData.setWindowSettings(windowSettings);exterior.setWindowSettings(windowSettings);
    try { localStorage.setItem(windowSettingsKey,JSON.stringify(windowSettings)); } catch { /* Controls still work without persistence. */ }
  };
  setWindowSettings(windowSettings);
  const streamSpeedKey='north-city-plaza-stream-speed-v1';
  const setStreamSpeed=(value:number)=>{
    balconyDistrict.userData.setStreamSpeed(value);
    try {localStorage.setItem(streamSpeedKey,String(balconyDistrict.userData.getStreamSpeed()));} catch { /* Live control also works without storage. */ }
  };
  try {setStreamSpeed(Number(localStorage.getItem(streamSpeedKey)??'1'));} catch { /* Keep normal speed. */ }
  const parkStreamSpeedKey='north-city-park-stream-speed-v1';
  const setParkStreamSpeed=(value:number)=>{
    balconyDistrict.userData.setParkStreamSpeed(value);
    try {localStorage.setItem(parkStreamSpeedKey,String(balconyDistrict.userData.getParkStreamSpeed()));} catch { /* Live control also works without storage. */ }
  };
  try {setParkStreamSpeed(Number(localStorage.getItem(parkStreamSpeedKey)??'.2'));} catch { /* Keep the slow default. */ }
  const getWeatherSnapshot=()=>({...scene.userData.weather,actual:{sky:'#'+(scene.background as THREE.Color).getHexString(),fogColor:'#'+(scene.fog as THREE.FogExp2).color.getHexString(),fogDensity:(scene.fog as THREE.FogExp2).density,sunPosition:daylight.position.toArray(),sunTarget:daylight.target.position.toArray(),sunIntensity:daylight.intensity,sunColor:'#'+daylight.color.getHexString(),ambientColor:'#'+hemisphere.color.getHexString(),groundColor:'#'+hemisphere.groundColor.getHexString(),ambientIntensity:hemisphere.intensity,windowIntensity:windowLight.intensity,shadowEnabled:daylight.castShadow,shadowRadius:daylight.shadow.radius,shadowFar:daylight.shadow.camera.far,...scene.userData.actualCityRendering}});
  applyWeather();
  const viewpoints=[
    {id:'sleep',label:'Square bed & city alcove',position:v(-3.1,1.9,.2),target:v(-5.4,1.1,-5.4)},
    {id:'lounge',label:'Clear chair, radio table & bookshelf',position:v(-1.2,1.58,4.05),target:v(-3.65,1.4,2.335)},
    {id:'study',label:'Holographic workstation',position:v(-1.5,1.65,2.2),target:v(-.05,1.95,6.112)},
    {id:'gaming-chair',label:'Felis RGB gaming chair',position:v(2.5,1.22,5.25),target:v(0,.76,4.28)},
    {id:'weather-station',label:'Balcony weather station',position:v(CITY_BALCONY.minX+1.5,1.55,-8.0),target:v(CITY_BALCONY.minX+.185,1.48,-8.1)},
    {id:'radio',label:'Lounge radio · Nocturne 01',position:v(-1.86,1.35,3.52),target:v(CITY_RADIO_LAYOUT.x,1.01,CITY_RADIO_LAYOUT.z)},
    {id:'bookshelf',label:'Liminality & systems bookshelf',position:v(-2.4,1.85,3.65),target:v(-4.61,2.39,2.335)},
    {id:'bathroom',label:'Pastel bathroom',position:v(.50,1.62,-.55),target:v(.05,.74,-2.18)},
    {id:'toilet-door',label:'Toilet door · click to open or close',position:v(.66,1.65,3.3),target:v(.66,1.28,-.15)},
    {id:'bath-shower',label:'Bath shelves & shower',position:v(.61,1.75,-.38),target:v(.09,1.43,-2.66)},
    {id:'bathtub',label:'Soaking tub · click to fill',position:v(.10,1.55,-1.23),target:v(.07,.32,-2.36)},
    {id:'bathroom-toilet',label:'Wall-hung smart toilet',position:v(-.25,1.12,-.55),target:v(1.03,.48,-1.16)},
    {id:'halloween-wall',label:'Halloween projection & bookshelf',position:v(-1.15,1.65,3.7),target:v(-4.78,1.9,3.6)},
    {id:'kitchen',label:'Kitchen',position:v(1.25,1.6,4.9),target:v(4.3,1.3,3.4)},
    {id:'balcony-door',label:'Door to the balcony',position:v(2.85,1.65,1),target:v(2.85,1.65,-3)},
    {id:'balcony',label:'Balcony · circuit city panorama',position:v(3.8,1.65,-5),target:v(55,-17,-5)},
    {id:'balcony-cafe',label:'Balcony · cyberpunk corner deck & chair',position:v(1.7,1.65,-6.2),target:v(3.66,.60,-8.47)},
    {id:'balcony-left',label:'Balcony · northern skyline',position:v(3.8,1.65,-5),target:v(80,2,-62)},
    {id:'balcony-right',label:'Balcony · garden & southern skyline',position:v(3.8,1.65,-5),target:v(70,-25,83)},
    {id:'balcony-garden',label:'Balcony · Data Park',position:v(4.55,1.65,-5),target:v(63,-26,84)},
    {id:'balcony-transit',label:'City maglev through line',position:v(3.9,1.7,-3),target:v(102,37.5-CITY_RESIDENCE_ELEVATION,5)},
    {id:'balcony-plaza',label:'Balcony · main chip and mall alignment',position:v(4.775,1.65,-5),target:v(44,-28,-5)},
    {id:'balcony-club',label:'Balcony · Neon Loop Club',position:v(4.775,1.65,-5),target:v(66.5,-27,-46.8)},
    {id:'balcony-soma-clinic',label:'Balcony · SOMA:WERK clinic',position:v(4.775,1.65,-5),target:v(40.5,-26,-49)},
    {id:'balcony-club-roof',label:'Balcony · Neon Loop rooftop lounge',position:v(4.775,1.65,-5),target:v(66.5,-18,-43)},
    {id:'balcony-mall',label:'Balcony · Data Mall facade',position:v(3.8,1.65,-5),target:v(88.6,-20,-5)},
    {id:'balcony-circuit-dive',label:'Balcony · Circuit Dive glass-roof bar',position:v(4.775,1.65,-5),target:v(40.5,-32.5,40.5)},
      {id:'balcony-market-north',label:'Balcony · north market stalls',position:v(4.775,1.65,-5),target:v(48,-35,-39)},
      {id:'balcony-market-south',label:'Balcony · south market stalls',position:v(4.775,1.65,-5),target:v(46,-35,31)},
    {id:'balcony-return',label:'Balcony around the bathroom',position:v(3.5,1.65,-7.9),target:v(2.6,1.2,-.2)},
    {id:'balcony-corner',label:'Balcony planted corner',position:v(3.25,1.65,-4.9),target:v(-.6,1.1,-8.1)},
    {id:'balcony-ceiling',label:'Covered balcony & upstairs floor',position:v(3.2,1.65,-2.35),target:v(.25,3.4,-7.7)},
    {id:'window-pillows',label:'Blanket beneath the window pillows',position:v(-5.35,2.45,-6.05),target:v(-5.35,.95,-8.85)},
    {id:'ceiling',label:'Concentric ceiling light',position:v(-1.72,1.58,2.35),target:v(-2.75,3.5,.34)},
    {id:'bed-edge',label:'Climb onto the bed',position:v(-3,1.65,-.35),target:v(-3,1.8,CITY_WINDOW.z)},
    {id:'on-bed',label:'Look outside from the bed',position:v(wx,2.37,wz+.9),target:v(wx,-1.5,-35+CITY_EXTERIOR_OFFSET.z)},
    {id:'outlook',label:'Panoramic city outlook',position:v(wx,2.37,wz+.7),target:v(wx,-1.5,-34+CITY_EXTERIOR_OFFSET.z)},
    {id:'city-reference',label:'Rainy neon city',position:v(wx,2.37,wz+2),target:v(wx,.2,-38+CITY_EXTERIOR_OFFSET.z)},
    {id:'city-detail',label:'Street life & holograms',position:v(wx,2.37,wz+.34),target:v(-2.7+CITY_EXTERIOR_OFFSET.x,1.6-CITY_RESIDENCE_ELEVATION,-42+CITY_EXTERIOR_OFFSET.z)},
    {id:'television',label:'Holographic TV',position:v(-5.8,2.0,-4.70),target:v(CITY_BED.minX+.16,2.12,CITY_BED.centerZ)},
    {id:'bed-desk',label:'Aster laptop & portable table',...bedDesk.getView()},
    {id:'wall-table',label:'Recessed library & folding table',position:v(CITY_WALL_TABLE_LAYOUT.centerX+1.35,2.35,-4.6),target:v(CITY_WALL_TABLE_LAYOUT.centerX+.80,1.95,CITY_BED.maxZ)},
    {id:'tv-remote',label:'Bed TV remote',position:tvRemote.group.position.clone().add(v(.30,.66,.61)),target:tvRemote.group.position.clone().add(v(0,.02,0))},
    {id:'window',label:'Opening city window',position:v(-6.50,2.40,-6.25),target:v(-8.65,2.20,wz)},
    {id:'panorama',label:'Full-wall city window',position:v(wx,2.32,wz+4.10),target:v(wx,1.85,wz-13)},
    {id:'pillows',label:'Oversized cotton pillows',position:v(-5.20,2.55,-4.85),target:v(-1.8,1.32,-5.6)},
    {id:'pillow-side',label:'Pillow side and wall contact',position:v(-1.56,1.35,.50),target:v(-1.52,1.15,-3.3)},
    {id:'pillow-low',label:'Pillow fill and mattress contact',position:v(-1.36,1.24,-.20),target:v(-1.60,1.24,-2.45)},
    {id:'pillow-row',label:'Layered cotton pillow row',position:v(-4.20,2.48,-.75),target:v(-1.60,1.20,-5.4)},
    {id:'cat-cushions',label:'Blue and magenta cat cushions',position:v(-4.60,1.60,-5.40),target:v(-2.05,1.05,-5.40)},
    {id:'cat-cushion-row',label:'Full staggered cat cushion row',position:v(-8.90,2.20,-5.25),target:v(-1.90,1.12,-5.25)},
    {id:'duvet-pillow-edge',label:'Duvet ending at the pillows',position:v(-3.03,1.58,-2.91),target:v(-1.80,.76,-4.40)},
    {id:'duvet',label:'Filled white duvet',position:v(-7.80,2.50,-1.40),target:v(-5.05,.89,-5.55)},
    {id:'duvet-drape',label:'Soft oversized duvet',position:v(-2.9,1.6,.70),target:v(-3.9,.72,-4.8)},
    {id:'bed-wide',label:'Full square sleeping alcove',position:v(-1.68,3.03,-1.3),target:v(-6.0,.7,-5.7)},
    {id:'plan',label:'Apartment layout',position:v(4.45,3.08,5.85),target:v(-.8,.9,1.6)},
  ];
  if(new URLSearchParams(location.search).has('qa')) viewpoints.push(
    {id:'celestial-koi',label:'QA celestial koi projection',position:v(-.25+CITY_EXTERIOR_OFFSET.x,3.35-CITY_RESIDENCE_ELEVATION,-26.5+CITY_EXTERIOR_OFFSET.z),target:v(-.25+CITY_EXTERIOR_OFFSET.x,3.35-CITY_RESIDENCE_ELEVATION,-35+CITY_EXTERIOR_OFFSET.z)},
    {id:'celestial-moth',label:'QA celestial moth projection',position:v(-5.35+CITY_EXTERIOR_OFFSET.x,1.35-CITY_RESIDENCE_ELEVATION,-40+CITY_EXTERIOR_OFFSET.z),target:v(-5.35+CITY_EXTERIOR_OFFSET.x,1.35-CITY_RESIDENCE_ELEVATION,-49+CITY_EXTERIOR_OFFSET.z)},
    {id:'corner-sw',label:'South-west review',position:v(-4.50,1.6,5.73),target:v(-.2,1.3,-1.2)},
    {id:'corner-se',label:'South-east review',position:v(3.66,1.6,5.73),target:v(-2,1.4,-.5)},
    {id:'corner-nw',label:'North-west review',position:v(CITY_BED.minX+.35,2.37,CITY_BED.minZ+.55),target:v(-.4,1.2,1.4)},
    {id:'corner-ne',label:'Bathroom reverse review',position:v(.75,1.65,-1.6),target:v(.6,1.5,1.4)},
    {id:'ceiling-oblique-a',label:'Ceiling attachment A',position:v(-4.3,1.5,2.5),target:v(-2.7,3.35,.25)},
    {id:'ceiling-oblique-b',label:'Ceiling attachment B',position:v(-1.6,1.5,-2.4),target:v(-2.7,3.35,.25)}
  );
  scene.userData.apartment={floorArea:143.833,location:{residence:'0.8.0',district:'North City',space:'City apartment'},design:{palette:'Pearl white, icy blue, pale pink, satin chrome',reference:'Six room references and rainy living-city reference; L-shaped floor plan',materials:'Microtextured plaster, porcelain, wrinkled cotton, acrylic, brushed chrome, shag wool'},outlook:{type:'Animated rainy North City with traffic, pedestrians, translucent celestial koi and moth projections, neon, cable bundles and steam'},northCity:{id:OS_CITY_APARTMENT_ID,level:'0.8.0',residenceElevation:CITY_RESIDENCE_ELEVATION,floorAbovePlaza:14+CITY_RESIDENCE_ELEVATION,cityOffsetY:-CITY_RESIDENCE_ELEVATION,livingArea:60.48,previousLivingArea:30.24,livingAreaRatio:2,referenceCount:10,balcony:{...CITY_BALCONY,door:CITY_BALCONY_DOOR,ceiling:balcony.userData.layout.ceiling},kitchen:{offsetZ:CITY_KITCHEN_OFFSET_Z},bed:{...CITY_BED,previousWidth:2.85,widthRatio:3,wallFittedSides:3},window:cityWindow.snapshot(),features:['Covered walkable wraparound balcony','Upper-floor slab and illuminated soffit','Weather-responsive circuit plaza','Walking plaza residents and elevated trains','Circuit plaza city panorama','Balcony sliding glass door','Relocated east-wall kitchen','Blanket beneath north-window pillows','Tilt-and-turn left window','Uninterrupted large panorama','Centred left-wall television','Varied illuminated city interiors','Expanded city-facing sleeping alcove','Full-wall modern glazing','Left-wall holographic TV','Large down-filled white duvet','Six oversized pillows, four opposite the TV','Seven puffy blue and magenta cat cushions in a staggered east-wall row','Pastel bathroom','Holographic desk','Helix night light','Concentric ceiling lights','Floating transparent chair','Circular luminous white rug','Kitchen','Walkable bed','Four independent seasons and times of day with six weather conditions and four Dark Academia presets','Moving city traffic','Occupied skybridges','Detailed cyan koi and rose-magenta moth street projections','Rising vent steam']}};
  scene.userData.apartment.workstation=furnishings.getObjectByName('Southern living-room workstation')?.userData.projections;
  scene.userData.apartment.northCity.features.push('Crystal cat-ear gaming chair with adjustable ergonomics and rainbow or selected RGB glow');
  scene.userData.apartment.northCity.kitchen.fridge=fridge.group.userData.appliance;
  scene.userData.apartment.northCity.kitchen.kettle=kettle.userData.appliance;
  return {scene,spawn:v(-2.18,1.65,3.7),lookAt:v(-3,1.47,-1.5),bounds:{minX:CITY_BED.minX+.18,maxX:CITY_BALCONY.maxX,minZ:CITY_BALCONY.minZ,maxZ:5.97},colliders,viewpoints,fieldOfView:62,ready:Promise.all(materialReady).then(()=>undefined),navigation:createCityNavigation(colliders.filter(box=>box!==bedCollider),balcony.userData.guardrailColliders),floorHeight:cityFloorHeight,environment:{weatherOptions:CITY_WEATHER_OPTIONS,timeOptions:CITY_TIME_OPTIONS,seasonOptions:CITY_SEASON_OPTIONS,setWeather,setTimeOfDay,setSeason,getSnapshot:getWeatherSnapshot},
    windowFixture:{pickRoot:cityWindow.group,options:cityWindow.options,setMode:cityWindow.setMode,getSnapshot:cityWindow.snapshot},
    television:television.controls,
    televisionFixture:{pickRoots:[television.group,tvRemote.group],remote:tvRemote.group},
    wallTable,bedDesk,gamingChair,loungeChair,
    radio,
    weatherStation:balcony.userData.weatherStation,
    neonClub:balconyDistrict.userData.clubControls,
    bath,
    holidays:holidays.controls,
    doorFixture:balcony.userData.doorFixture,
    bathroomDoor,
    windowAppearance:{getSettings:()=>({...windowSettings}),setSettings:setWindowSettings},
    plazaStreams:{getSpeed:()=>balconyDistrict.userData.getStreamSpeed(),setSpeed:setStreamSpeed},
    parkStreams:{getSpeed:()=>balconyDistrict.userData.getParkStreamSpeed(),setSpeed:setParkStreamSpeed},
    mallSigns:balconyDistrict.userData.mallSigns,
    plazaHolograms:balconyDistrict.userData.plazaHolograms,
    canWalk:(x,z,r)=>insideCityFootprint(x,z,r),
    update:(() => {
      let lastClockSecond = -1;
      let lastBalconyElapsed = 0;
      let lastExteriorElapsed = 0;
      let latestElapsed = 0;
      let frameParity = 0;
      const camForward = new THREE.Vector3();
      const frustum = new THREE.Frustum();
      const projScreenMatrix = new THREE.Matrix4();
      const northWindowPortal = new THREE.Box3(v(-9.85, -0.2, -9.65), v(-1.15, 3.65, -9.15));
      const balconyDoorPortal = new THREE.Box3(v(1.90, -0.2, -0.55), v(3.80, 2.80, 0.15));
      const bathDoorPortal = new THREE.Box3(v(0.05, -0.1, -0.35), v(1.30, 2.65, 0.10));
      const alcovePortal = new THREE.Box3(v(-4.90, -0.2, -1.10), v(-1.10, 3.65, -0.10));
      const alcoveCullTargets: THREE.Object3D[] = [
        ...((furnishings.userData.bedObjects as THREE.Object3D[] | undefined) ?? []),
        television.group,
        tvRemote.group,
        cityWindow.group,
      ].flatMap(obj => collectNonLightRoots(obj));
      let balconyPortalOpen = true;
      let exteriorPortalOpen = true;
      scene.userData.applyPortalCulling = (camera: THREE.Camera) => {
        const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
        const outsideResidence = cy < -0.5 || cy > 3.9 || cx < CITY_BED.minX - 0.15 || cx > CITY_BALCONY.maxX + 0.15 || cz < CITY_BALCONY.minZ - 0.15 || cz > 6.30;
        if (outsideResidence) {
          balconyPortalOpen = true;
          exteriorPortalOpen = true;
          return null;
        }
        camera.updateMatrixWorld();
        projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        frustum.setFromProjectionMatrix(projScreenMatrix);
        const onBalcony = insideCityBalcony(cx, cz, -0.40);
        const inBathroom = cx >= -1.25 && cx <= 1.48 && cz >= -3.05 && cz <= 0.15;
        const bathDoorFraction = bathroomDoor.getSnapshot().openFraction;
        const inEnclosedBathroom = cx >= -1.16 && cx <= 1.38 && cz >= -2.96 && cz <= -0.22 && bathDoorFraction < 0.005;
        const inAlcove = cx <= -1.15 && cz <= -0.75;
        const seeNorthWindow = frustum.intersectsBox(northWindowPortal);
        const seeBalconyDoor = frustum.intersectsBox(balconyDoorPortal);
        const seeBathDoor = frustum.intersectsBox(bathDoorPortal);
        const seeAlcove = frustum.intersectsBox(alcovePortal);

        const hidden: THREE.Object3D[] = [];
        const hideAll = (targets: THREE.Object3D[]) => {
          for (const obj of targets) {
            if (obj.visible) { obj.visible = false; hidden.push(obj); }
          }
        };
        if (!inBathroom && (bathDoorFraction < 0.002 || !seeBathDoor)) {
          hideAll(bathroomCullTargets);
        }
        const showExterior = onBalcony || (!inEnclosedBathroom && (seeNorthWindow || seeBalconyDoor));
        if (!showExterior) hideAll(exteriorCullTargets);
        exteriorPortalOpen = showExterior;
        const showBalconyDistrict = onBalcony || (!inEnclosedBathroom && (seeBalconyDoor || (cz < -2.5 && seeNorthWindow)));
        if (!showBalconyDistrict) hideAll(balconyDistrictCullTargets);
        balconyPortalOpen = showBalconyDistrict;
        const showBalconyTerrace = onBalcony || (!inEnclosedBathroom && (seeBalconyDoor || seeNorthWindow));
        if (!showBalconyTerrace) hideAll(balconyTerraceCullTargets);
        const behindAlcoveWall = cx >= -1.18 && cz <= -0.15;
        if (!inAlcove && (behindAlcoveWall || !seeAlcove)) {
          hideAll(alcoveCullTargets);
        }
        if (!hidden.length) return null;
        return () => { for (const obj of hidden) obj.visible = true; };
      };
      scene.userData.applyAoCulling = (camera: THREE.Camera) => {
        // Room contact AO (32 cm radius) only belongs on the apartment and walkable terrace.
        if (camera.position.y < -2) return null;
        const hidden: THREE.Object3D[] = [];
        for (const obj of balconyDistrictCullTargets) {
          if (obj.visible) { obj.visible = false; hidden.push(obj); }
        }
        for (const obj of exteriorCullTargets) {
          if (obj.visible) { obj.visible = false; hidden.push(obj); }
        }
        if (!hidden.length) return null;
        return () => { for (const obj of hidden) obj.visible = true; };
      };
      scene.userData.warmBalconyReflection = (renderer: THREE.WebGLRenderer, camera: THREE.Camera) => {
        balconyDistrict.userData.warmWetReflection?.(renderer, scene, camera);
      };
      scene.userData.flushPendingUpdates = () => {
        furnishings.userData.flushMonitors?.();
        television.flush();
        bedDesk.flush();
        if (latestElapsed > lastBalconyElapsed) {
          balconyDistrict.userData.update?.(Math.min(.25, Math.max(0, latestElapsed - lastBalconyElapsed)), latestElapsed);
          lastBalconyElapsed = latestElapsed;
        }
        if (latestElapsed > lastExteriorElapsed) {
          exterior.update(Math.min(.25, Math.max(0, latestElapsed - lastExteriorElapsed)), latestElapsed);
          lastExteriorElapsed = latestElapsed;
        }
      };
      return (t: number) => {
        frameParity = (frameParity + 1) & 1;
        const now = Date.now();
        const currentSecond = Math.floor(now / 1000);
        if (currentSecond !== lastClockSecond) {
          lastClockSecond = currentSecond;
          balcony.userData.weatherStation.updateClock(now);
          furnishings.userData.updateClock(now);
        }
        const cam = scene.userData.activeCamera as THREE.Camera | undefined;
        const forceFull = scene.userData.forceFullUpdate === true || !cam;
        let workstationVisible = true;
        let tvVisible = true;
        let balconyVisible = true;
        let exteriorVisible = true;
        if (!forceFull && cam) {
          cam.getWorldDirection(camForward);
          workstationVisible = camForward.z > -0.25 || cam.position.z > 2.2;
          tvVisible = cam.position.x < 0.5 && camForward.x < 0.35;
          balconyVisible = balconyPortalOpen && (camForward.x > -0.75 || camForward.z < -0.25 || cam.position.x > 0.5 || cam.position.z < 0.5);
          exteriorVisible = exteriorPortalOpen && (camForward.z < 0.75 || cam.position.z < 1.5);
        }
        furnishings.userData.update(t, workstationVisible);
        bath.update(t);
        radio.update(t);
        cityWindow.update(t);
        television.update(t, tvVisible);
        holidays.update(t);
        if (forceFull || balconyVisible || t < lastBalconyElapsed) {
          const dtBalcony = Math.min(.05, Math.max(0, t - lastBalconyElapsed));
          balconyDistrict.userData.update?.(dtBalcony, t);
          lastBalconyElapsed = t;
        } else if (frameParity === 0 && t - lastBalconyElapsed > .25) {
          lastBalconyElapsed = t;
        }
        if (forceFull || exteriorVisible || t < lastExteriorElapsed) {
          const dtExterior = Math.min(.05, Math.max(0, t - lastExteriorElapsed));
          exterior.update(dtExterior, t);
          lastExteriorElapsed = t;
        } else if (frameParity === 1 && t - lastExteriorElapsed > .25) {
          lastExteriorElapsed = t;
        }
        latestElapsed = t;
        lastElapsed = t;
        daylight.intensity = weatherProfile.sun + getCityWeatherLightning(weather, t, reducedMotion.matches) * 7;
      };
    })(),
    dispose:()=>{unsubscribeConditions();wallTable.dispose();bedDesk.dispose();gamingChair.dispose();loungeChair.dispose();tvRemote.dispose();bath.dispose();radio.dispose();holidays.dispose();television.dispose();balconyDistrict.userData.dispose?.();mirror.getRenderTarget().dispose();const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>(),ts=new Set<THREE.Texture>();scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Points||o instanceof THREE.Line){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);Object.values(m).forEach(a=>{if(a instanceof THREE.Texture)ts.add(a);});if(m instanceof THREE.ShaderMaterial)Object.values(m.uniforms).forEach(u=>{if(u.value instanceof THREE.Texture)ts.add(u.value);});}}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());scene.clear();}
  };
}





