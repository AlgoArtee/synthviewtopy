import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { getCityWeatherPreset, type CitySeason, type CityTimeOfDay, type OsCityWeather } from './osCityWeather';
import type { createCityNeonAtmosphere } from './osCityNeonAtmosphere';
import { createOsCityDataTrees } from './osCityDataTrees';
import { CITY_CIRCUIT_COLORS } from './osCityPlazaLayout';

export const CITY_GARDEN_BOUNDS={minX:16,maxX:104,minZ:60,maxZ:118};

/** A dimensional garden in the south-side vacancy, seen to the balcony's right. */
export function createOsCityCircuitGarden(neon:ReturnType<typeof createCityNeonAtmosphere>) {
  const group=new THREE.Group();group.name='Circuit Garden · southern balcony park';group.position.set(58,-14,88);
  let seed=291607;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
  const batches=new Map<THREE.Material,THREE.BufferGeometry[]>();
  const surface=(name:string,color:string,roughness=.8,metalness=.05)=>{
    const mat=new THREE.MeshStandardMaterial({color,roughness,metalness,emissive:color,emissiveIntensity:.14});mat.name='Circuit Garden · '+name;neon.register(mat,'surface',mat.name);return mat;
  };
  const paving=new THREE.MeshPhysicalMaterial({color:'#4f626d',roughness:.6,metalness:.13,clearcoat:.65,clearcoatRoughness:.19,emissive:'#283e49',emissiveIntensity:.18});paving.name='Circuit Garden · wet basalt paving';neon.register(paving,'surface',paving.name);
  const stone=surface('cut stone and pond coping','#70838b',.64,.10),metal=surface('bridge rails and benches','#21353d',.38,.70);
  const rock=surface('weathered boulders','#647678',.94),moss=surface('moss and planting islands','#526d49',1);
  const sand=surface('raked stone gardens','#85918c',.94);
  const cyan=neon.register(new THREE.MeshStandardMaterial({color:'#3bd8ff',emissive:'#04a8ed',emissiveIntensity:3.2,roughness:.3}),'neon','Circuit Garden · cyan tree and path filaments');
  const blue=neon.register(new THREE.MeshStandardMaterial({color:'#68bad6',emissive:'#209dc9',emissiveIntensity:1.3,roughness:.36}),'neon','Circuit Garden · quieter secondary circuit traces');
  const waterCircuit=neon.register(new THREE.MeshStandardMaterial({color:'#4d9dbb',emissive:'#329abf',emissiveIntensity:.75,roughness:.3}),'neon','Circuit Garden · submerged circuit motifs');
  const circuitMaterials=CITY_CIRCUIT_COLORS.map((color,i)=>{
    const mat=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:2.6,roughness:.32,metalness:.14});mat.name=`Data Park · plaza circuit color ${i}`;return neon.register(mat,'neon',mat.name);
  });
  function texture(size:number,draw:(ctx:CanvasRenderingContext2D)=>void,color=true){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=size;draw(canvas.getContext('2d')!);
    const map=new THREE.CanvasTexture(canvas);map.wrapS=map.wrapT=THREE.RepeatWrapping;map.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;map.anisotropy=8;return map;
  }
  paving.map=texture(512,c=>{
    c.fillStyle='#b6c1c5';c.fillRect(0,0,512,512);
    for(let i=0;i<16000;i++){const shade=90+Math.floor(random()*110);c.fillStyle=`rgba(${shade},${shade},${shade},.17)`;c.fillRect(random()*512,random()*512,1.5,1.5);}
    c.strokeStyle='#647981';c.lineWidth=1.7;
    for(let y=0;y<512;y+=128)for(let x=-128;x<512;x+=256)c.strokeRect(x+(y%256?128:0),y,256,128);
  });paving.map.repeat.set(.20,.20);paving.bumpMap=paving.map;paving.bumpScale=.018;
  sand.map=texture(512,c=>{
    c.fillStyle='#b4b5a8';c.fillRect(0,0,512,512);
    c.lineWidth=2.5;for(let r=12;r<770;r+=11){c.strokeStyle=r%3?'#7a8780':'#d3d4c5';c.beginPath();c.arc(200,245,r,0,Math.PI*2);c.stroke();}
  });sand.bumpMap=sand.map;sand.bumpScale=.04;
  const waterNormal=texture(256,c=>{
    const pixels=c.createImageData(256,256);
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      const i=(y*256+x)*4,a=x/256*Math.PI*8,b=y/256*Math.PI*6;
      pixels.data[i]=128+Math.sin(a+b)*28+Math.cos(a*2-b)*12;pixels.data[i+1]=128+Math.cos(a-b)*25;pixels.data[i+2]=249;pixels.data[i+3]=255;
    }c.putImageData(pixels,0,0);
  },false);waterNormal.repeat.set(.40,.40);
  const water=new THREE.MeshPhysicalMaterial({color:'#254e5b',metalness:.42,roughness:.19,clearcoat:1,clearcoatRoughness:.12,normalMap:waterNormal,normalScale:new THREE.Vector2(.35,.35),emissive:'#134a60',emissiveIntensity:.24});
  water.name='Circuit Garden · rippling reflecting pools';neon.register(water,'surface',water.name);
  function push(g:THREE.BufferGeometry,mat:THREE.Material,x=0,y=0,z=0,rotation=0){
    if(g.index){const indexed=g;g=g.toNonIndexed();indexed.dispose();}
    if(rotation)g.rotateY(rotation);g.translate(x,y,z);
    if(mat===paving||mat===water){const p=g.getAttribute('position'),uv=g.getAttribute('uv');for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i),p.getZ(i));}
    const list=batches.get(mat)??[];list.push(g);batches.set(mat,list);
  }
  const box=(mat:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,rotation=0)=>push(new THREE.BoxGeometry(w,h,d),mat,x,y,z,rotation);
  const segment=(mat:THREE.Material,a:THREE.Vector3,b:THREE.Vector3,r:number,endRadius=r)=>{
    const g=new THREE.CylinderGeometry(endRadius,r,a.distanceTo(b),7);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0,1,0),b.clone().sub(a).normalize()));const mid=a.clone().add(b).multiplyScalar(.5);push(g,mat,mid.x,mid.y,mid.z);
  };
  const trace=(points:number[][],mat=cyan,width=.08,y=.10)=>{
    for(let i=1;i<points.length;i++){
      const [ax,az]=points[i-1],[bx,bz]=points[i];box(mat,(ax+bx)/2,y,(az+bz)/2,width,.024,Math.hypot(bx-ax,bz-az),Math.atan2(bx-ax,bz-az));
    }
  };
  const pathShape=(points:number[][])=>{const s=new THREE.Shape();points.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();return s;};
  const outline=[[-42,-28],[22,-28],[46,-16],[46,27],[14,30],[-42,30]];
  // Dry promenades and the open path west of the ponds, clear of planting,
  // benches and coping. Coordinates are local to the raised garden paving.
  const visitorRoutePoints=[
    [[-28,-26],[-10,-26],[-10,-24.8],[-28,-24.8]],
    [[-5,-26],[15,-26],[15,-24.7],[-5,-24.7]],
    [[42.8,-10],[44.5,-10],[44.5,17],[42.8,17]],
    [[-41,-10],[-40.2,-10],[-40.2,17],[-41,17]],
    [[-21,23.4],[-15,23.4],[-15,26.5],[-21,26.5]],
    [[-18,5.5],[-13.5,5.5],[-13.5,11.8],[-18,11.8]],
  ];
  const visitorRoutes=visitorRoutePoints.map(points=>{
    const corners=points.map(([x,z])=>v(x,.042,z).add(group.position)),path=new THREE.CurvePath<THREE.Vector3>();
    const radius=Math.min(...corners.map((p,i)=>p.distanceTo(corners[(i+1)%corners.length])))*.45;
    const entry=corners.map((p,i)=>p.clone().lerp(corners[(i+corners.length-1)%corners.length],radius/p.distanceTo(corners[(i+corners.length-1)%corners.length])));
    const exit=corners.map((p,i)=>p.clone().lerp(corners[(i+1)%corners.length],radius/p.distanceTo(corners[(i+1)%corners.length])));
    for(let i=0;i<corners.length;i++){
      path.add(new THREE.QuadraticBezierCurve3(entry[i],corners[i],exit[i]));
      path.add(new THREE.LineCurve3(exit[i],entry[(i+1)%corners.length]));
    }
    path.arcLengthDivisions=1000;return path;
  });
  // Clear pockets beside the ponds and benches, outside all six walking routes.
  const standingSpots=[[-29,-11],[-28,-9],[-25,2],[-23.5,3],[-30,15],[-28,15],[-11,-18],[-9,-18],[10,-18],[23,-16],[29,-2],[32,6],[34,16],[.5,15],[-5,15]]
    .map(([x,z])=>({position:v(x,.042,z).add(group.position),heading:Math.atan2((x<0?-14:15)-x,(x<0?-7:10)-z)}));
  const foundation=new THREE.ExtrudeGeometry(pathShape(outline),{depth:.28,bevelEnabled:false});foundation.rotateX(-Math.PI/2);push(foundation,stone,0,-.25,0);
  const floor=new THREE.ShapeGeometry(pathShape(outline));floor.rotateX(-Math.PI/2);push(floor,paving,0,.04,0);
  for(let i=0;i<outline.length;i++)trace([outline[i],outline[(i+1)%outline.length]],stone,.34,.10);
  // Connect through the clear street behind Circuit Dive to the existing plaza.
  box(paving,-14,.03,-32,6,.06,8);trace([[-16.5,-36],[-16.5,-25],[-20,-21]],cyan,.075);trace([[-11.5,-36],[-11.5,-25],[-8,-21]],cyan,.075);

  const ponds=[{x:-14,z:-7,rx:12,rz:8.8},{x:15,z:10,rx:13,rz:9.2}],reflectionParts:THREE.BufferGeometry[]=[];
  const streamStart=[-5,-13/3],streamEnd=[5,22/3];
  const inStreamOpening=([x,z]:number[])=>{
    const dx=streamEnd[0]-streamStart[0],dz=streamEnd[1]-streamStart[1];
    const t=THREE.MathUtils.clamp(((x-streamStart[0])*dx+(z-streamStart[1])*dz)/(dx*dx+dz*dz),0,1);
    return Math.hypot(x-streamStart[0]-dx*t,z-streamStart[1]-dz*t)<1.8;
  };
  function pondPoint(p:typeof ponds[number],angle:number,extra=0){const ripple=1+.025*Math.sin(angle*3)+.014*Math.cos(angle*5);return [p.x+(p.rx*ripple+extra)*Math.cos(angle),p.z+(p.rz*ripple+extra)*Math.sin(angle)];}
  for(const pond of ponds){
    const border=Array.from({length:96},(_,i)=>pondPoint(pond,i/96*Math.PI*2));
    const basin=new THREE.ShapeGeometry(pathShape(border));reflectionParts.push(basin.toNonIndexed());basin.rotateX(-Math.PI/2);push(basin,water,0,.14,0);
    for(let i=0;i<96;i++){
      const a=i/96*Math.PI*2,b=(i+1)/96*Math.PI*2;
      const p=pondPoint(pond,a,.25),q=pondPoint(pond,b,.25);
      if(inStreamOpening([(p[0]+q[0])/2,(p[1]+q[1])/2]))continue;
      box(stone,(p[0]+q[0])/2,.19,(p[1]+q[1])/2,.55,.30,Math.hypot(q[0]-p[0],q[1]-p[1])+.015,Math.atan2(q[0]-p[0],q[1]-p[1]));
      trace([pondPoint(pond,a,-.05),pondPoint(pond,b,-.05)],cyan,.10,.36);
    }
    // Fine circuit reflections remain inside each pool, readable from the balcony.
    for(let i=0;i<8;i++){
      const x=pond.x-pond.rx*.63+i*pond.rx*.17,z=pond.z+Math.sin(i*2)*pond.rz*.25;
      trace([[x,z-2.5],[x,z],[x+1.2,z+1.2],[x+1.2,z+3.1]],waterCircuit,.045,.145);
      const ring=new THREE.TorusGeometry(.16,.035,5,14);ring.rotateX(Math.PI/2);push(ring,blue,x,.15,z-2.5);
    }
  }
  // A shallow connecting stream joins the two ponds beneath a small footbridge.
  const stream=new THREE.PlaneGeometry(3.1,Math.hypot(streamEnd[0]-streamStart[0],streamEnd[1]-streamStart[1]));stream.rotateZ(Math.atan2(6,7));stream.translate(0,-1.5,0);reflectionParts.push(stream.toNonIndexed());
  stream.rotateX(-Math.PI/2);push(stream,water,0,.14,0);
  for(const sign of [-1,1]){trace([[-3+sign*1.2,-2-sign*1.05],[3+sign*1.2,5-sign*1.05]],stone,.4,.22);trace([[-3+sign*1.38,-2-sign*1.22],[3+sign*1.38,5-sign*1.22]],cyan,.08,.27);}

  // Both ponds share one clipped planar reflection pass, including real trees,
  // rails and skyline. The room's reflection scheduler skips auxiliary cameras.
  const poolGeometry=mergeGeometries(reflectionParts,false)!;reflectionParts.forEach(g=>g.dispose());
  const reflection=new Reflector(poolGeometry,{color:0x93c2ce,textureWidth:512,textureHeight:512,clipBias:.004,multisample:0});
  reflection.name='Circuit Garden · shared rippling pond reflections';reflection.rotation.x=-Math.PI/2;reflection.position.y=.164;reflection.camera.layers.enable(1);
  const reflectShader=reflection.material as THREE.ShaderMaterial,waterTime={value:0};
  reflectShader.transparent=true;reflectShader.depthWrite=false;
  reflectShader.uniforms.waterTime=waterTime;reflectShader.uniforms.gardenNormal={value:waterNormal};reflectShader.uniforms.reflectionStrength={value:.66};
  reflectShader.vertexShader=reflectShader.vertexShader.replace('varying vec4 vUv;','varying vec4 vUv; varying vec2 waterUv;').replace('vUv = textureMatrix','waterUv = position.xy * .12; vUv = textureMatrix');
  reflectShader.fragmentShader=reflectShader.fragmentShader.replace('varying vec4 vUv;','varying vec4 vUv; varying vec2 waterUv; uniform float waterTime; uniform float reflectionStrength; uniform sampler2D gardenNormal;')
    .replace('vec4 base = texture2DProj( tDiffuse, vUv );',`vec2 ripple=(texture2D(gardenNormal,waterUv+vec2(waterTime*.006,waterTime*.004)).rg-.5)*.004;
      vec2 projectedUv=vUv.xy/vUv.w;
      vec4 base=texture2D(tDiffuse,projectedUv+ripple)*.60;
      base+=texture2D(tDiffuse,projectedUv+ripple+vec2(.0015,.0008))*.20;
      base+=texture2D(tDiffuse,projectedUv+ripple-vec2(.0015,.0008))*.20;`)
    .replace('vec4( blendOverlay( base.rgb, color ), 1.0 )','vec4( blendOverlay( base.rgb, color ), reflectionStrength )');
  reflection.renderOrder=1;group.add(reflection);
  // Reuse the pond camera/texture for a faint wet paving sheen: no second pass.
  const pathReflectionMaterial=reflectShader.clone();pathReflectionMaterial.uniforms={...reflectShader.uniforms,reflectionStrength:{value:.12}};
  const pathReflection=new THREE.Mesh(new THREE.ShapeGeometry(pathShape(outline)),pathReflectionMaterial);
  pathReflection.name='Circuit Garden · shared wet paving reflections';pathReflection.rotation.x=-Math.PI/2;pathReflection.position.y=.059;pathReflection.renderOrder=2;group.add(pathReflection);

  function bridge(cx:number,cz:number,length:number,angle:number){
    const local=(x:number,y:number,z:number)=>v(cx+x*Math.cos(angle)+z*Math.sin(angle),y,cz-x*Math.sin(angle)+z*Math.cos(angle));
    const height=(t:number)=>.34+.52*Math.sin(t*Math.PI);
    for(let i=0;i<32;i++){
      const t=(i+.5)/32,p=local((t-.5)*length,height(t),0);box(metal,p.x,p.y,p.z,length/32+.025,.16,2.7,angle);
      if(i%3===0)for(const side of [-1,1])segment(metal,local((t-.5)*length,height(t),side*1.26),local((t-.5)*length,height(t)+1.1,side*1.26),.045);
      if(i>0)for(const side of [-1,1])for(const elevation of [.56,1.1])segment(metal,local((i/32-.5)*length,height(i/32)+elevation,side*1.26),local(((i+1)/32-.5)*length,height((i+1)/32)+elevation,side*1.26),.038);
      for(const side of [-1,1]){const light=local((t-.5)*length,height(t)+.10,side*1.29);box(cyan,light.x,light.y,light.z,length/32+.015,.035,.045,angle);}
    }
    for(const t of [0,1]){const p=local((t-.5)*length,.19,0);box(stone,p.x,p.y,p.z,1.6,.32,3.1,angle);}
  }
  bridge(-14,-10.8,24,0);bridge(0,1.5,8.5,Math.PI/4);bridge(22,10,19,Math.PI/2);

  const trees=[[-33,-20],[-17,-21],[1,-20],[18,-20],[35,-9],[-35,-2],[-34,13],[-27,25],[-9,25],[10,26],[29,25],[38,10],[-9,10],[5,-6],[22,-7],[38,25],[-36,26]];
  function boulder(x:number,z:number,size:number,y=0){
    const geo=new THREE.IcosahedronGeometry(1,1),p=geo.getAttribute('position');
    for(let i=0;i<p.count;i++){const variation=.86+random()*.26;p.setXYZ(i,p.getX(i)*variation,p.getY(i)*variation,p.getZ(i)*variation);}
    geo.computeVertexNormals();geo.scale(size,.5*size,size*.76);push(geo,rock,x,.32*size+y,z,random()*Math.PI);
  }
  for(const [x,z] of trees){
    if(x===5&&z===-6)continue;
    const island=new THREE.CylinderGeometry(2.7,2.85,.26,28);island.scale(1,1,.80);push(island,moss,x,.18,z);
    for(let i=0;i<9;i++){const a=i/9*Math.PI*2;boulder(x+Math.cos(a)*2.45,z+Math.sin(a)*1.85,.35+random()*.55);}
  }
  const grove=createOsCityDataTrees(neon,trees);group.add(grove.group);
  // A single broad area source represents the grove's distributed uplighting,
  // keeping foliage and stone dimensional without a light per tree or bollard.
  const gardenLight=new THREE.RectAreaLight('#99d3e0',1.25,76,46);gardenLight.name='Circuit Garden · soft canopy and path lighting';gardenLight.position.set(0,13,0);gardenLight.lookAt(0,0,0);neon.registerLight(gardenLight);group.add(gardenLight);
  // Moss islands and deliberately raked dry gardens contrast with wet paths.
  for(const [x,z,w,d] of [[-27,7,7,6],[-18,18,9,5],[7,-14,8,5],[34,0,6,7],[-1,19,8,6],[32,-19,7,5]]){
    box(stone,x,.13,z,w+.3,.19,d+.3);box(sand,x,.235,z,w,.025,d);
    for(let i=0;i<4;i++)boulder(x+(random()-.5)*w*.55,z+(random()-.5)*d*.55,.4+random()*.8,.22);
  }
  for(const [x,z] of [[-27,-6],[-20,4],[-1,-5],[12,0],[27,16],[8,19]]){
    for(let i=0;i<5;i++){
      const geo=new THREE.SphereGeometry(1,12,6);geo.scale(.72-i*.11,.20,.54-i*.075);push(geo,rock,x+i*.02,.27+i*.30,z-i*.025);
    }
  }
  let circuitRouteCount=0;
  const circuit=(points:number[][],index:number,width=.095)=>{
    trace(points,metal,width+.13,.078);trace(points,circuitMaterials[index%4],width,.111);circuitRouteCount++;
    const [x,z]=points[points.length-1],ring=new THREE.TorusGeometry(.14,.035,5,14);ring.rotateX(Math.PI/2);push(ring,circuitMaterials[index%4],x,.12,z);
  };
  // Dense blue and pink circuit buses use the Data Plaza's exact shared palette.
  for(const side of [-1,1])for(let lane=0;lane<10;lane++){
    const z=side<0?-25.8+lane*.30:20.7+lane*.30;
    const points=[[-36,z],[-25,z],[-21,z+side*3],[-2,z+side*3],[2,z],[32,z]];
    circuit(points,lane);
  }
  for(const x of [-39,41])for(let lane=0;lane<7;lane++)circuit([[x+lane*.27,-20],[x+lane*.27,-8],[x-2+lane*.27,-6],[x-2+lane*.27,19]],lane);
  for(let lane=0;lane<8;lane++){
    const offset=lane*.26;
    circuit([[-32-offset,-20],[-32-offset,-11],[-32-offset,10],[-23-offset,19]],lane);
    circuit([[29+offset,-15],[29+offset,-3],[30+offset,-2],[30+offset,17]],lane+2);
    circuit([[-22,18+offset],[-17,18+offset],[-12,13+offset],[-4.5,5.5+offset]],lane);
    circuit([[3.5,-2.5-offset],[10,-9-offset],[18,-9-offset],[21,-12-offset],[29,-12-offset]],lane+2);
    circuit([[-16+lane*.32,-35],[-16+lane*.32,-29],[-13+lane*.32,-26],[-13+lane*.32,-19]],lane);
    circuit([[35+lane*.26,21],[27+lane*.26,21],[25+lane*.26,23],[16+lane*.26,23]],lane);
  }
  for(const [index,[x,z]] of [[-23,-21],[-29,20],[21,23],[31,-15],[8,-23],[4,23]].entries()){
    box(metal,x,.075,z,2.5,.04,1.9);box(paving,x,.105,z,2.2,.025,1.6);
    for(let pin=0;pin<7;pin++)for(const side of [-1,1])circuit([[x-1+pin*.32,z+side*.9],[x-1+pin*.32,z+side*(1.5+pin*.08)],[x-1.6+pin*.32,z+side*(2.1+pin*.08)]],index+pin,.065);
  }
  for(const [x,z] of [[-28,-13],[-29,18],[-1,-19],[3,15],[31,-12],[35,18]]){
    box(metal,x,.50,z,3.6,.16,.72);box(metal,x,.91,z-.29,3.6,.56,.10);
    for(const dx of [-1.32,1.32])box(metal,x+dx,.27,z,.11,.48,.52);
    trace([[x-1.6,z-.36],[x-.3,z-.36],[x+.1,z-.12],[x+1.6,z-.12]],cyan,.055,.84);
    for(let slat=0;slat<5;slat++)box(stone,x,.60,z-.26+slat*.12,3.4,.05,.08);
  }
  for(const [x,z] of [[-36,-24],[-25,-21],[-5,-19],[26,-20],[38,-4],[36,20],[16,23],[-6,21],[-31,21],[-37,5]]){
    box(metal,x,.94,z,.46,1.8,.40);box(stone,x,1.87,z,.52,.12,.46);
    for(const offset of [-.1,.0,.1])box(cyan,x+offset,1.12,z-.207,.035,1.12,.02);
    const ring=new THREE.TorusGeometry(.42,.035,5,20);ring.rotateX(Math.PI/2);push(ring,blue,x,.08,z);
  }
  for(let i=0;i<60;i++){
    const side=i%2?-1:1,x=-36+(i%30)*2.4,z=side<0?-25.5:27.5;
    push(new THREE.CylinderGeometry(.08,.08,.025,10),cyan,x,.07,z);
  }
  for(const [mat,parts] of batches){
    const geometry=mergeGeometries(parts,false)!;parts.forEach(p=>p.dispose());geometry.computeBoundingSphere();
    const mesh=new THREE.Mesh(geometry,mat);mesh.name=mat.name||'Circuit Garden · batched landscape';mesh.castShadow=mat!==water&&mat.userData.cityAtmosphere?.kind!=='neon';mesh.receiveShadow=true;group.add(mesh);
  }
  let weather:OsCityWeather='rain',timeOfDay:CityTimeOfDay='day',season:CitySeason='summer',clock=0,disposed=false;
  const setWeather=(mode:OsCityWeather,time:CityTimeOfDay,selectedSeason:CitySeason)=>{
    weather=mode;timeOfDay=time;season=selectedSeason;const preset=getCityWeatherPreset(mode,time,season);
    paving.roughness=THREE.MathUtils.lerp(.84,.29,preset.wetness);paving.clearcoat=preset.wetness*.75;
    moss.color.set(mode==='snow'?'#c3d3d8':season==='autumn'?'#6a7146':'#526d49');
    water.roughness=mode==='snow'?.32:.19;
    pathReflection.visible=preset.wetness>.05;pathReflectionMaterial.uniforms.reflectionStrength.value=preset.wetness*.12;
  };
  const update=(delta:number,reducedMotion:boolean)=>{if(disposed)return;grove.update(delta,reducedMotion);if(reducedMotion)return;clock+=Math.min(delta,.05);waterTime.value=clock;waterNormal.offset.set(clock*.006,clock*.004);};
  const snapshot=()=>({name:'Circuit Garden',bounds:CITY_GARDEN_BOUNDS,groundY:-14,treeCount:trees.length,pondCount:ponds.length,bridgeCount:3,benchCount:6,stoneGardenCount:6,
    ponds:ponds.map(p=>({x:p.x+58,z:p.z+88,radiusX:p.rx,radiusZ:p.rz,waterY:-13.86})),drawCalls:group.children.filter(o=>o instanceof THREE.Mesh).length+grove.group.children.length,addedLights:1,reflectionPasses:1,weather,timeOfDay,season,wetness:getCityWeatherPreset(weather,timeOfDay,season).wetness,animationTime:clock,disposed,
    trees:grove.snapshot(),circuits:{routeCount:circuitRouteCount,palette:[...CITY_CIRCUIT_COLORS]},visitorRoutePoints,
    stream:{start:[streamStart[0]+58,streamStart[1]+88],end:[streamEnd[0]+58,streamEnd[1]+88],width:3.1,openCoping:true},
    plazaConnection:{x:44,minZ:52,maxZ:63,width:6},features:['Luminous cyan, pink and violet weeping trees','Large central pink and cyan blossom tree','Connected reflecting ponds','Three arched footbridges','Moss islands and stone cairns','Raked stone gardens','Data Plaza blue and pink circuit paths','Illuminated benches and bollards']});
  group.userData.snapshot=snapshot;
  return{group,setWeather,update,snapshot,visitorRoutes,standingSpots,getStreamSpeed:grove.getStreamSpeed,setStreamSpeed:grove.setStreamSpeed,
    dispose(){disposed=true;reflection.getRenderTarget().dispose();}};
}
