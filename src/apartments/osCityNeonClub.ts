import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {type CityTimeOfDay} from './osCityWeather';
import {createCityNeonAtmosphere} from './osCityNeonAtmosphere';
import {createCityClubAudio} from './osCityClubAudio';
import {createCityClubDancers} from './osCityClubDancers';
import {createCityHalloweenFestival} from './osCityHalloweenFestival';

export const CITY_CLUB_SIZE={width:18.4,depth:14.4,height:15.4};
export const CITY_CLUB_STAIR_FOOTPRINT={minX:3.05,maxX:9.1,minZ:7.56,maxZ:16.12};

/** An inked, dimensional noir facade; only the neon and optional disco carry color. */
export function createOsCityNeonClub(atmosphere:ReturnType<typeof createCityNeonAtmosphere>) {
  const group=new THREE.Group();group.name='Neon Loop Club · comic noir';
  const listeners=new Set<()=>void>(),notify=()=>listeners.forEach(fn=>fn()),audio=createCityClubAudio(notify);
  let timeOfDay:CityTimeOfDay='day',enabled=false,projection=false,dancersEnabled=false,amount=45,phase=0,disposed=false;
  let halloween=false,previousParty:{projection:boolean;dancersEnabled:boolean;amount:number}|undefined;
  const festival=createCityHalloweenFestival(true);group.add(festival.group);
  try{const saved=JSON.parse(localStorage.getItem('north-city-neon-club-lights-v1')??'null');if(typeof saved?.projection==='boolean')projection=saved.projection;if(typeof saved?.dancersEnabled==='boolean')dancersEnabled=saved.dancersEnabled;if(Number.isFinite(saved?.amount))amount=THREE.MathUtils.clamp(saved.amount,0,100);}catch{/* Optional storage. */}
  const save=()=>{try{localStorage.setItem('north-city-neon-club-lights-v1',JSON.stringify(previousParty??{projection,amount,dancersEnabled}));}catch{/* Optional storage. */}};
  const buckets=new Map<THREE.Material,THREE.BufferGeometry[]>(),textures:THREE.Texture[]=[],materials:THREE.Material[]=[];
  const stairBuckets=new Map<THREE.Material,THREE.BufferGeometry[]>(),roofBuckets=new Map<THREE.Material,THREE.BufferGeometry[]>();let activeBuckets=buckets;
  const doorBuckets=[new Map<THREE.Material,THREE.BufferGeometry[]>(),new Map<THREE.Material,THREE.BufferGeometry[]>()];
  let entranceRequested=false,entranceFraction=0;
  const mat=(color:string,roughness=.85,metalness=0)=>{const m=new THREE.MeshStandardMaterial({color,roughness,metalness});materials.push(m);return m;};
  const ink=mat('#08090c'),paper=mat('#c9c9bf'),stone=mat('#bfc1b8'),metal=mat('#393b40',.45,.65);
  const stairNeon=mat('#37dfff',.3,.15),stairPink=mat('#ff58b3',.3,.15),stairFixture=mat('#fff4e9',.4,.1);
  stairNeon.emissive.set('#37dfff');stairNeon.emissiveIntensity=1.65;stairPink.emissive.set('#ff58b3');stairPink.emissiveIntensity=1.5;stairFixture.emissive.set('#ffe3db');stairFixture.emissiveIntensity=1.55;
  atmosphere.register(stairNeon,'neon','Neon Loop Club · stair handrail and step lines');atmosphere.register(stairPink,'neon','Neon Loop Club · terrace rim lines');atmosphere.register(stairFixture,'fixture','Neon Loop Club · terrace wall lamps');
  // A little graphic fill keeps the etched paper highlights legible in night scenes.
  paper.emissive.set('#d6d1c0');paper.emissiveIntensity=.65;
  let seed=901;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const texture=(w:number,h:number,draw:(ctx:CanvasRenderingContext2D)=>void)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d')!);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;textures.push(t);return t;};
  const masonry=texture(768,768,c=>{
    c.fillStyle='#8b8e8b';c.fillRect(0,0,768,768);
    for(let row=0;row<24;row++)for(let col=-1;col<9;col++){
      const x=col*96+(row%2)*48,y=row*32;c.fillStyle=['#737675','#929591','#aaaca5','#636767'][Math.floor(random()*4)];c.fillRect(x+3,y+3,90,26);
      c.strokeStyle='#17191d';c.lineWidth=2;c.strokeRect(x,y,96,32);c.strokeStyle='#d5d5c8';c.lineWidth=1;c.beginPath();c.moveTo(x+4,y+5);c.lineTo(x+86,y+5);c.stroke();
      c.strokeStyle='#26272b';for(let n=0;n<6;n++){const a=x+random()*87,b=y+5+random()*19;c.beginPath();c.moveTo(a,b);c.lineTo(a+7+random()*12,b-4);c.stroke();}
    }
  });
  masonry.wrapS=masonry.wrapT=THREE.RepeatWrapping;masonry.repeat.set(2,2);
  stone.map=masonry;stone.bumpMap=masonry;stone.bumpScale=.035;stone.emissiveMap=masonry;stone.emissive.set('#a6a69d');stone.emissiveIntensity=.55;
  const add=(geo:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0,ry=0)=>{if(geo.index){const original=geo;geo=geo.toNonIndexed();original.dispose();}if(ry)geo.rotateY(ry);geo.translate(x,y,z);const b=activeBuckets.get(m)??[];b.push(geo);activeBuckets.set(m,b);};
  const box=(m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z);
  const rod=(m:THREE.Material,a:number[],b:number[],r=.035)=>{const av=new THREE.Vector3(...a),bv=new THREE.Vector3(...b),geo=new THREE.CylinderGeometry(r,r,av.distanceTo(bv),6);geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),bv.clone().sub(av).normalize()));const p=av.add(bv).multiplyScalar(.5);add(geo,m,p.x,p.y,p.z);};
  const {width:w,depth:d,height:h}=CITY_CLUB_SIZE,f=d/2,cx=-1.45;
  const doorLeaves=[-1,1].map(side=>{const leaf=new THREE.Group();leaf.name='Neon Loop Club · entrance leaf '+side;leaf.position.set(cx+side*1.83,0,f-.59);group.add(leaf);return leaf;});
  // Open entry recess in a solid, fully enclosed building.
  box(stone,0,10.75,0,w,9.3,d);box(stone,-6.425,3.05,0,5.55,6.1,d);box(stone,4.975,3.05,0,8.45,6.1,d);box(ink,cx,3,-d/2+.16,4.4,6,.32);
  box(ink,cx,3.05,f-3.6,4.4,6.1,.22);box(paper,0,.12,0,w,.24,d);
  box(ink,-6.425,.35,f+.12,5.55,.24,.45);box(ink,4.975,.35,f+.12,8.45,.24,.45);
  box(ink,cx,.32,f-1.8,4.4,.16,4.0);
  for(const y of [6.15,14.8,15.35]){box(ink,0,y,f+.13,w+.5,.25,.66);box(paper,0,y+.08,f+.37,w+.3,.08,.28);}
  for(const x of [-w/2+.18,w/2-.18]){box(ink,x,h/2,f+.08,.32,h,.44);box(paper,x-.04,h/2,f+.32,.055,h,.05);}
  box(ink,0,h+.12,0,w+.45,.24,d+.45);box(stone,0,h+.3,-d/2,w+.4,.4,.28);
  for(const x of [-w/2,w/2])box(ink,x,h+.28,0,.25,.4,d);
  // Sparse tall windows, broad black outlines and hand-etched highlights.
  const windowMap=texture(256,512,c=>{c.fillStyle='#07090e';c.fillRect(0,0,256,512);c.fillStyle='#a7aaa5';c.fillRect(17,18,91,217);c.fillRect(132,18,106,217);c.fillStyle='#50555a';c.fillRect(17,260,221,236);c.strokeStyle='#0a0b10';c.lineWidth=4;for(let i=0;i<65;i++){const x=random()*280,y=random()*512;c.beginPath();c.moveTo(x,y);c.lineTo(x-45,y+90);c.stroke();}c.strokeStyle='#e0e0d1';c.lineWidth=2;for(let i=0;i<12;i++){const x=random()*240;c.beginPath();c.moveTo(x,280);c.lineTo(x-55,430);c.stroke();}});
  const windows=mat('#d3d5cd');windows.map=windowMap;windows.emissiveMap=windowMap;windows.emissive.set('#c3c3b9');windows.emissiveIntensity=.45;
  for(const x of [-6.6])for(const y of [8.6,12.35]){
    box(ink,x,y,f+.18,2.65,3.35,.33);add(new THREE.PlaneGeometry(2.25,2.96),windows,x,y,f+.36);box(paper,x,y-1.73,f+.48,2.95,.16,.62);box(ink,x,y,f+.4,.10,3,.1);box(ink,x,y+.05,f+.4,2.3,.12,.1);
  }
  // Windows on the apartment-facing side keep the object dimensional from the balcony.
  for(const z of [-4.4,.3,4.8])for(const y of [4,9,12.5]){box(ink,-w/2-.04,y,z,.16,2.9,1.9);add(new THREE.PlaneGeometry(1.55,2.55),windows,-w/2-.13,y,z,-Math.PI/2);}
  // Central recessed double door: glass, heavy frames, etched reflections and handles.
  for(const side of [-1,1]){
    activeBuckets=doorBuckets[side<0?0:1];
    const x=cx+side*.93;box(metal,x,3.1025,f-.59,1.8,5.365,.24);box(ink,x,3.3,f-.44,1.51,4.45,.12);add(new THREE.PlaneGeometry(1.35,4.12),windows,x,3.34,f-.37);
    box(paper,x+side*.67,3.2,f-.27,.045,4.35,.045);box(metal,x,1.03,f-.29,1.62,.17,.16);rod(paper,[cx+side*.18,2.1,f-.14],[cx+side*.18,3.03,f-.14],.045);
  }
  activeBuckets=buckets;
  box(ink,cx,6.02,f+.56,5.45,.37,1.6);box(paper,cx,6.2,f+.58,5.7,.12,1.75);
  for(let i=0;i<3;i++){box(ink,cx,.09+i*.11,f+1.15-i*.28,5.25,.18,1.8-i*.32);box(paper,cx,.18+i*.11,f+1.85-i*.44,5.15,.035,.12);}
  // Minimal secondary awning and paper gig posters.
  box(ink,-6.65,5.15,f+.48,3.1,.3,1.3);box(paper,-6.65,5.32,f+.5,3.2,.055,1.35);
  const poster=texture(256,512,c=>{c.fillStyle='#cbc9bc';c.fillRect(0,0,256,512);c.fillStyle='#111219';c.textAlign='center';c.font='900 48px Arial';c.fillText('LIVE',128,70);c.font='bold 27px Arial';c.fillText('AFTER DARK',128,113);c.beginPath();c.arc(128,254,72,0,Math.PI*2);c.fill();c.fillStyle='#cbc9bc';c.fillRect(114,180,12,145);c.fillRect(145,210,10,90);c.fillStyle='#111219';c.font='bold 24px Arial';c.fillText('SOUND / LIGHT',128,397);c.font='22px Arial';c.fillText('NO REFUNDS',128,458);});
  const posters=mat('#dad7ca');posters.map=poster;for(const x of [-4.4,2.1]){box(ink,x,2.6,f+.21,1.34,2.12,.08);add(new THREE.PlaneGeometry(1.2,2),posters,x,2.6,f+.26);}
  // A full masonry service bay continues behind every terrace and stair level.
  // Separate floor doors replace windows that previously crossed the platforms.
  box(stone,6.075,h/2,f+.18,6.25,h,.36);
  box(stone,9.08,h/2,f-.55,.24,h,1.8);
  for(const x of [3.05,9.1]){box(ink,x,h/2,f+.40,.17,h,.18);box(paper,x-.035,h/2,f+.505,.035,h,.035);}
  const floors=[0,4.2,8.4,12.6],roofFloor=h+.24,stairFloors=[...floors,roofFloor],terraceMinZ=f+.36,terraceMaxZ=f+3.86,turnMinZ=terraceMaxZ+3.36,turnMaxZ=turnMinZ+1.7;
  const roofLanding={floor:roofFloor,minX:3.05,maxX:9.1,minZ:f-.20,maxZ:terraceMaxZ,entryMinX:5.15,entryMaxX:6.55};
  for(const floor of floors){
    box(ink,6.075,floor+.04,f+.39,6.25,.19,.22);
    const doorX=7.7;
    box(ink,doorX,floor+1.2,f+.43,1.65,2.4,.18);box(metal,doorX,floor+1.17,f+.54,1.39,2.27,.08);
    add(new THREE.PlaneGeometry(.94,1.42),windows,doorX,floor+1.46,f+.59);
    for(const x of [doorX-.73,doorX+.73])box(paper,x,floor+1.2,f+.60,.035,2.32,.035);
    box(paper,doorX,floor+2.36,f+.60,1.48,.035,.035);rod(paper,[doorX+.48,floor+.91,f+.66],[doorX+.48,floor+1.31,f+.66],.027);
    box(ink,4.65,floor+1.48,f+.43,1.66,2.35,.16);add(new THREE.PlaneGeometry(1.43,2.11),windows,4.65,floor+1.48,f+.525);
    box(paper,4.65,floor+.25,f+.57,1.83,.10,.30);
  }
  activeBuckets=stairBuckets;
  const terraces:{floor:number;minX:number;maxX:number;minZ:number;maxZ:number;area:number;danceArea:{minX:number;maxX:number;minZ:number;maxZ:number}}[]=[];
  const turns:{floor:number;minX:number;maxX:number;minZ:number;maxZ:number}[]=[];
  const flights:{start:number[];end:number[];width:number;risers:number;riser:number;treadDepth:number;treads:{x:number;top:number;minZ:number;maxZ:number}[]}[]=[];
  const rails:{a:number[];b:number[];height:number}[]=[];
  const deck=(floor:number,minX:number,maxX:number,minZ:number,maxZ:number)=>{
    box(metal,(minX+maxX)/2,floor-.09,(minZ+maxZ)/2,maxX-minX,.18,maxZ-minZ);
    box(ink,(minX+maxX)/2,floor-.21,maxZ-.05,maxX-minX,.24,.16);
    rod(stairPink,[minX,floor-.15,minZ],[minX,floor-.15,maxZ],.026);rod(stairPink,[maxX,floor-.15,minZ],[maxX,floor-.15,maxZ],.026);rod(stairPink,[minX,floor-.15,maxZ+.04],[maxX,floor-.15,maxZ+.04],.026);
    for(let x=minX+.16;x<maxX-.1;x+=.28)box(paper,x,floor+.006,(minZ+maxZ)/2,.025,.012,maxZ-minZ-.12);
  };
  const guard=(a:number[],b:number[],height=1.12)=>{
    rails.push({a,b,height});rod(paper,[a[0],a[1]+height,a[2]],[b[0],b[1]+height,b[2]],.032);
    rod(stairNeon,[a[0],a[1]+height-.07,a[2]],[b[0],b[1]+height-.07,b[2]],.025);
    rod(metal,[a[0],a[1]+.57,a[2]],[b[0],b[1]+.57,b[2]],.025);
    const distance=Math.hypot(b[0]-a[0],b[2]-a[2]),count=Math.max(1,Math.ceil(distance/.19));
    for(let n=0;n<=count;n++){const t=n/count,x=THREE.MathUtils.lerp(a[0],b[0],t),y=THREE.MathUtils.lerp(a[1],b[1],t),z=THREE.MathUtils.lerp(a[2],b[2],t);box(metal,x,y+height/2,z,.035,height,.035);}
  };
  const gateEdge=(y:number,z:number,minX:number,maxX:number)=>{
    for(const [a,b] of [[minX,3.35],[4.75,5.15],[6.55,maxX]])if(b-a>.02)guard([a,y,z],[b,y,z]);
  };
  // Broad floor terraces keep a clear dancing pocket beside the two stair gates.
  deck(0,3.05,9.1,terraceMinZ,terraceMaxZ);
  for(const floor of floors.slice(1)){
    terraces.push({floor,minX:3.05,maxX:9.1,minZ:terraceMinZ,maxZ:terraceMaxZ,area:6.05*3.5,danceArea:{minX:6.8,maxX:8.85,minZ:terraceMinZ+.35,maxZ:terraceMaxZ-.25}});
    deck(floor,3.05,9.1,terraceMinZ,terraceMaxZ);
    for(const x of [3.05,9.1])guard([x,floor,terraceMinZ],[x,floor,terraceMaxZ]);
    gateEdge(floor,terraceMaxZ,3.05,9.1);
    for(const x of [3.05,9.1])rod(metal,[x,floor-1.15,terraceMinZ],[x,floor-.22,terraceMaxZ-.12],.075);
  }
  for(let level=0;level<stairFloors.length-1;level++){
    // The roof is lower than another storey: two ten-step flights meet it exactly.
    const floor=stairFloors[level],rise=(stairFloors[level+1]-floor)/2,mid=floor+rise;
    turns.push({floor:mid,minX:3.05,maxX:6.85,minZ:turnMinZ,maxZ:turnMaxZ});deck(mid,3.05,6.85,turnMinZ,turnMaxZ);
    guard([3.05,mid,turnMinZ],[3.05,mid,turnMaxZ]);guard([6.85,mid,turnMinZ],[6.85,mid,turnMaxZ]);guard([3.05,mid,turnMaxZ],[6.85,mid,turnMaxZ]);gateEdge(mid,turnMinZ,3.05,6.85);
    for(let leg=0;leg<2;leg++){
      const x=leg===0?4.05:5.85,y0=floor+leg*rise,z0=leg===0?terraceMaxZ:turnMinZ,direction=leg===0?1:-1,risers=level===3?10:12,riser=rise/risers,treadDepth=3.36/risers,width=1.35;
      const flight={start:[x,y0,z0],end:[x,y0+rise,z0+direction*3.36],width,risers,riser,treadDepth,treads:[] as {x:number;top:number;minZ:number;maxZ:number}[]};flights.push(flight);
      for(let n=0;n<risers;n++){
        const z=z0+direction*(n+.5)*treadDepth,top=y0+(n+1)*riser;
        box(metal,x,top-.045,z,width,.09,treadDepth);
        box(ink,x,top-riser/2,z-direction*treadDepth/2,width,riser,.025);
        box(paper,x,top+.006,z-direction*(treadDepth/2-.018),width-.025,.012,.035);
        box(stairNeon,x,top-.035,z-direction*(treadDepth/2+.014),width-.10,.025,.025);
        flight.treads.push({x,top,minZ:z-treadDepth/2,maxZ:z+treadDepth/2});
      }
      for(const side of [-1,1]){
        const edge=x+side*(width/2-.025);
        rod(metal,[edge,y0-.17,z0],[edge,y0+rise-.17,flight.end[2]],.075);
        guard([edge,y0,z0],[edge,y0+rise,flight.end[2]],1.12);
      }
    }
  }
  // A roof-height landing overlaps the roof slab and has only the arriving stair gate.
  // Its open rear edge leads straight into the roof; the outer edges stay guarded.
  deck(roofFloor,roofLanding.minX,roofLanding.maxX,roofLanding.minZ,roofLanding.maxZ);
  for(const x of [roofLanding.minX,roofLanding.maxX])guard([x,roofFloor,roofLanding.minZ],[x,roofFloor,roofLanding.maxZ]);
  guard([roofLanding.minX,roofFloor,roofLanding.maxZ],[roofLanding.entryMinX,roofFloor,roofLanding.maxZ]);
  guard([roofLanding.entryMaxX,roofFloor,roofLanding.maxZ],[roofLanding.maxX,roofFloor,roofLanding.maxZ]);
  guard([w/2-.20,roofFloor,roofLanding.minZ],[roofLanding.maxX,roofFloor,roofLanding.minZ]);
  for(const x of [roofLanding.minX,roofLanding.maxX])rod(metal,[x,roofFloor-1.15,terraceMinZ],[x,roofFloor-.22,terraceMaxZ-.12],.075);
  // Columns carry the terrace/turning decks to the plaza; wall braces carry their rear edges.
  for(const [x,z,top] of [[3.05,terraceMaxZ,roofFloor],[9.1,terraceMaxZ,roofFloor],[3.05,turnMaxZ,turns[3].floor],[6.85,turnMaxZ,turns[3].floor]]){
    box(metal,x,top/2-.1,z,.16,top+.2,.16);box(paper,x-.05,top/2,z+.085,.025,top,.018);box(ink,x,-.035,z,.5,.07,.5);
  }
  const stairGroup=new THREE.Group();stairGroup.name='Neon Loop Club · connected stairs and dance terraces';
  stairGroup.userData.layout={floors:stairFloors,terraces,turns,flights,rails,roofLanding,footprint:CITY_CLUB_STAIR_FOOTPRINT,facadeBacked:true,doorCenters:floors.map(floor=>[7.7,floor+1.2,f+.6]),clearFlightWidth:1.3};group.add(stairGroup);
  activeBuckets=buckets;
  const stairLights:THREE.PointLight[]=[];
  for(const terrace of terraces){
    const y=Math.min(terrace.floor+2.75,roofFloor-.50);box(metal,8.72,y,f+.65,.30,.38,.27);box(stairFixture,8.72,y-.045,f+.795,.19,.18,.035);
    const light=new THREE.PointLight('#d9e8ff',0,6,1.6);light.name='Neon Loop Club · terrace lamp '+terrace.floor;light.position.set(8.58,y-.14,f+1.35);group.add(light);stairLights.push(light);
  }
  const roofStage={floor:roofFloor+.08,minX:-7.7,maxX:4.5,minZ:.45,maxZ:5.5};
  const roofGroup=new THREE.Group();roofGroup.name='Neon Loop Club · rooftop neon lounge';group.add(roofGroup);
  activeBuckets=roofBuckets;
  const roofDeck=mat('#1b1e27',.65,.18);
  box(roofDeck,(roofStage.minX+roofStage.maxX)/2,roofFloor+.04,(roofStage.minZ+roofStage.maxZ)/2,roofStage.maxX-roofStage.minX,.08,roofStage.maxZ-roofStage.minZ);
  const roofGuards:{a:number[];b:number[]}[]=[];
  const roofGuard=(a:number[],b:number[])=>{
    roofGuards.push({a,b});rod(metal,[a[0],roofFloor+1.12,a[1]],[b[0],roofFloor+1.12,b[1]],.035);rod(stairNeon,[a[0],roofFloor+1.06,a[1]],[b[0],roofFloor+1.06,b[1]],.03);rod(stairNeon,[a[0],roofFloor+.34,a[1]],[b[0],roofFloor+.34,b[1]],.024);
    const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.20);for(let i=0;i<=n;i++){const t=i/n,x=THREE.MathUtils.lerp(a[0],b[0],t),z=THREE.MathUtils.lerp(a[1],b[1],t);box(metal,x,roofFloor+.56,z,.04,1.12,.04);}
  };
  const roofBoundary={minX:-w/2+.20,maxX:w/2-.20,minZ:-d/2+.20,maxZ:d/2-.20};
  roofGuard([roofBoundary.minX,roofBoundary.minZ],[roofBoundary.maxX,roofBoundary.minZ]);roofGuard([roofBoundary.maxX,roofBoundary.minZ],[roofBoundary.maxX,roofBoundary.maxZ]);roofGuard([roofLanding.minX,roofBoundary.maxZ],[roofBoundary.minX,roofBoundary.maxZ]);roofGuard([roofBoundary.minX,roofBoundary.maxZ],[roofBoundary.minX,roofBoundary.minZ]);
  const roofLoop=(minX:number,maxX:number,minZ:number,maxZ:number,y:number,r=.027)=>{const points=[[minX,y,minZ],[maxX,y,minZ],[maxX,y,maxZ],[minX,y,maxZ],[minX,y,minZ]];for(let i=1;i<points.length;i++)rod(stairNeon,points[i-1],points[i],r);};
  roofLoop(-8.75,8.75,-6.75,6.75,roofFloor+.035);roofLoop(-8.5,8.5,-6.5,6.5,roofFloor+.035);
  roofLoop(roofStage.minX,roofStage.maxX,roofStage.minZ,roofStage.maxZ,roofStage.floor-.018,.033);roofLoop(roofStage.minX+.18,roofStage.maxX-.18,roofStage.minZ+.18,roofStage.maxZ-.18,roofStage.floor+.012,.018);
  for(const x of [-4,0])rod(stairNeon,[x,roofStage.floor+.012,.75],[x,roofStage.floor+.012,5.2],.018);rod(stairNeon,[-7.3,roofStage.floor+.012,3.0],[4.1,roofStage.floor+.012,3.0],.018);
  // Open neon portals keep the dance floor unobstructed beneath their light bars.
  const portalTop=roofFloor+3.4;
  for(const z of [.30,3.0,5.65]){
    for(const x of [-7.95,4.75]){box(metal,x,(roofFloor+portalTop)/2,z,.11,3.4,.11);rod(stairNeon,[x-.065,roofFloor+.07,z+.065],[x-.065,portalTop,z+.065],.036);}
    box(metal,-1.6,portalTop,z,12.8,.12,.12);rod(stairNeon,[-8,portalTop-.08,z+.07],[4.8,portalTop-.08,z+.07],.042);
  }
  // Secondary interior access complements the continuous exterior stair route.
  box(stone,6.8,roofFloor+1.30,-4.6,3.3,2.6,3.4);box(ink,6.8,roofFloor+2.65,-4.6,3.6,.10,3.7);
  roofLoop(5.0,8.6,-6.45,-2.75,roofFloor+2.72,.035);
  box(ink,6.8,roofFloor+1.15,-2.87,1.65,2.30,.12);box(metal,6.8,roofFloor+1.13,-2.78,1.4,2.22,.08);
  add(new THREE.PlaneGeometry(1.1,1.6),windows,6.8,roofFloor+1.35,-2.73);
  for(const x of [5.98,7.62])rod(stairNeon,[x,roofFloor+.04,-2.69],[x,roofFloor+2.35,-2.69],.027);rod(stairNeon,[5.98,roofFloor+2.35,-2.69],[7.62,roofFloor+2.35,-2.69],.027);rod(paper,[7.27,roofFloor+.90,-2.65],[7.27,roofFloor+1.25,-2.65],.025);
  for(const x of [-4.5,2.8])for(const inset of [0,.13])roofLoop(x-1.3+inset,x+1.3-inset,-3.6+inset,-.4-inset,h+1.08+inset*.1,.021);
  const roofLights:THREE.PointLight[]=[];
  for(const x of [-6,-2,2]){
    box(metal,x,roofFloor+2.87,3,.52,.16,.44);box(stairFixture,x,roofFloor+2.77,3,.36,.035,.30);
    rod(metal,[x,roofFloor+2.95,3],[x,portalTop-.06,3],.026);
    const light=new THREE.PointLight('#f0dcf0',0,9,1.6);light.name='Neon Loop Club · rooftop dance light '+x;light.position.set(x,roofFloor+2.64,3);group.add(light);roofLights.push(light);
  }
  roofGroup.userData.layout={floor:roofFloor,stage:roofStage,boundary:roofBoundary,guards:roofGuards,guardHeight:1.12,portalTop,stairLanding:roofLanding,accessDoor:[6.8,roofFloor,-2.69],equipment:[{minX:-5.8,maxX:-3.2,minZ:-3.6,maxZ:-.4,top:h+1.08},{minX:1.5,maxX:4.1,minZ:-3.6,maxZ:-.4,top:h+1.08}],headhouse:{minX:5.15,maxX:8.45,minZ:-6.3,maxZ:-2.9}};
  activeBuckets=buckets;
  const dancers=createCityClubDancers(terraces,atmosphere,roofStage);group.add(dancers.group);
  // Large circular plaque with real raised tubing in front of the facade.
  const disc=new THREE.CylinderGeometry(3.68,3.68,.24,64);disc.rotateX(Math.PI/2);add(disc,ink,cx,10.7,f+.52);
  add(new THREE.TorusGeometry(3.59,.095,6,96),metal,cx,10.7,f+.73);
  const neon=mat('#ff7cbf',.3,.15);neon.emissive.set('#ff46ad');neon.emissiveIntensity=1.8;atmosphere.register(neon,'neon','Neon Loop Club · cycling sign and doorway tubes');
  for(const r of [3.42,3.58])add(new THREE.TorusGeometry(r,.045,6,96),neon,cx,10.7,f+.83);
  for(let i=0;i<4;i++){const a=(i+.25)*Math.PI/2,x=cx+Math.cos(a)*3.5,y=10.7+Math.sin(a)*3.5;box(ink,x,y,f+.84,.53,.3,.2);box(paper,x,y,f+.97,.55,.055,.05);}
  const lettering=texture(1024,1024,c=>{
    c.clearRect(0,0,1024,1024);c.textAlign='center';c.textBaseline='middle';c.font='italic 900 233px Arial';c.lineJoin='round';
    for(const [text,y] of [['Neon',245],['Loop',510],['Club',775]] as const){c.strokeStyle='#090910';c.lineWidth=24;c.strokeText(text,509,y,890);c.strokeStyle='#ffffff';c.lineWidth=9;c.strokeText(text,509,y,890);c.fillStyle='#ffffff';c.fillText(text,509,y,890);}
  });
  const letters=new THREE.MeshStandardMaterial({map:lettering,transparent:true,alphaTest:.2,color:'#ffb0d6',emissive:'#ff59b9',emissiveMap:lettering,emissiveIntensity:1.65,roughness:.65});materials.push(letters);atmosphere.register(letters,'neon','Neon Loop Club · stacked sign lettering');
  add(new THREE.PlaneGeometry(6.08,6.08),letters,cx,10.7,f+.99);
  for(const x of [cx-2.37,cx+2.37])rod(neon,[x,.48,f+1.47],[x,5.85,f+1.47],.045);
  rod(neon,[cx-2.37,5.85,f+1.47],[cx+2.37,5.85,f+1.47],.05);
  for(const side of [-1,1]){activeBuckets=doorBuckets[side<0?0:1];const x=cx+side*.93;for(const u of [-.73,.73])rod(neon,[x+u,1.16,f-.23],[x+u,5.37,f-.23],.025);for(const y of [1.16,5.37])rod(neon,[x-.73,y,f-.23],[x+.73,y,f-.23],.025);}activeBuckets=buckets;
  // Quiet roof services, black seams and white edge strokes.
  for(const x of [-4.5,2.8]){box(ink,x,h+.55,-2,2.5,.85,3.1);box(stone,x,h+1,-2,2.6,.12,3.2);for(let n=0;n<7;n++)box(paper,x-.9+n*.3,h+1.075,-2,.04,.025,2.75);}
  for(let i=0;i<3;i++){box(metal,cx+(i-1)*3,h+.415,f-.5,.55,.35,.65);box(ink,cx+(i-1)*3,h+.60,f-.5,.38,.035,.46);}
  for(const [batch,parent] of [[buckets,group],[stairBuckets,stairGroup],[roofBuckets,roofGroup]] as const)for(const [m,geos] of batch){const merged=mergeGeometries(geos,false)!;geos.forEach(g=>g.dispose());const mesh=new THREE.Mesh(merged,m);mesh.name='Neon Loop Club · '+(parent===roofGroup?(m===stairNeon?'rooftop neon network':'rooftop architecture'):parent===stairGroup?'supported stairs and guards':m===neon?'raised neon tubing':m===letters?'Neon Loop Club lettering':'inked architecture');parent.add(mesh);}
  doorBuckets.forEach((batch,i)=>{const parent=doorLeaves[i];for(const [m,geos] of batch){const merged=mergeGeometries(geos,false)!;geos.forEach(g=>g.dispose());merged.translate(-parent.position.x,0,-parent.position.z);const mesh=new THREE.Mesh(merged,m);mesh.name='Neon Loop Club · moving entrance door';parent.add(mesh);}});
  const projectionGroup=new THREE.Group();projectionGroup.name='Neon Loop Club · optional plaza disco';group.add(projectionGroup);
  // Keep light effects transparent to scene selection, including their descendants.
  projectionGroup.raycast=()=>false;
  const lights:THREE.SpotLight[]=[],pools:THREE.Mesh[]=[],beams:THREE.Mesh[]=[],colors=[new THREE.Color(),new THREE.Color(),new THREE.Color()];
  const skyLights:THREE.SpotLight[]=[],skyBeams:THREE.Mesh[]=[];
  const createBeam=(color:THREE.Color,radius:number,name:string)=>{
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{tint:{value:color},power:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vUv;uniform vec3 tint;uniform float power;void main(){float edge=pow(max(0.,sin(vUv.x*3.14159265)),2.);float fade=smoothstep(0.,.18,vUv.y);gl_FragColor=vec4(tint,power*edge*fade*(.28+.72*vUv.y));}'});materials.push(m);
    const g=new THREE.ConeGeometry(radius,1,40,1,true);g.translate(0,-.5,0);const beam=new THREE.Mesh(g,m);beam.name=name;projectionGroup.add(beam);return beam;
  };
  for(let i=0;i<3;i++){
    const light=new THREE.SpotLight('#ff4ca8',0,38,.36,.8,1.4);light.name='Neon Loop Club · plaza projector '+i;light.position.set(cx+(i-1)*1.7,5.5,f+.8);projectionGroup.add(light,light.target);lights.push(light);
    const beamMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{tint:{value:colors[i]},power:{value:0}},vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vUv;uniform vec3 tint;uniform float power;void main(){float edge=pow(max(0.,sin(vUv.x*3.14159265)),2.);gl_FragColor=vec4(tint,power*edge*(.3+.7*vUv.y));}'});materials.push(beamMat);
    const cone=new THREE.ConeGeometry(5.8,1,32,1,true);cone.translate(0,-.5,0);const beam=new THREE.Mesh(cone,beamMat);beam.position.copy(light.position);projectionGroup.add(beam);beams.push(beam);
    const poolMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{tint:{value:colors[i]},power:{value:0},phase:{value:0}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vUv;uniform vec3 tint;uniform float power;uniform float phase;void main(){vec2 p=vUv*2.-1.;float r=length(p);float fade=pow(max(0.,1.-r),1.5);float rings=.65+.35*sin(r*32.-phase);gl_FragColor=vec4(tint,power*fade*rings);}'});materials.push(poolMat);
    const pool=new THREE.Mesh(new THREE.PlaneGeometry(15,24),poolMat);pool.rotation.x=-Math.PI/2;projectionGroup.add(pool);pools.push(pool);
    const skyLight=new THREE.SpotLight('#ff4ca8',0,56,.16,.85,1.4);skyLight.name='Neon Loop Club · upward projector '+i;skyLight.position.set(cx+(i-1)*3,h+.65,f-.5);projectionGroup.add(skyLight,skyLight.target);skyLights.push(skyLight);
    const skyBeam=createBeam(colors[i],5.0,'Neon Loop Club · upward beam '+i);skyBeam.position.copy(skyLight.position);skyBeams.push(skyBeam);
  }
  const activeProjection=()=>enabled&&projection&&amount>0;
  function apply(){
    const hue=(phase/32+.91)%1,color=halloween?new THREE.Color('#ff962f'):new THREE.Color().setHSL(hue,1,.45);
    neon.color.copy(color);neon.emissive.copy(color);letters.color.copy(color).lerp(new THREE.Color('#ffffff'),.25);letters.emissive.copy(color);
    atmosphere.setPulse(neon,enabled?1:0);atmosphere.setPulse(letters,enabled?1:0);
    stairNeon.color.copy(color);stairNeon.emissive.copy(color);stairPink.color.copy(color);stairPink.emissive.copy(color);
    if(halloween){stairPink.color.set('#b57aff');stairPink.emissive.copy(stairPink.color);}
    for(const m of [stairNeon,stairPink,stairFixture])atmosphere.setPulse(m,enabled?1:0);
    stairLights.forEach(l=>{l.intensity=enabled?26:0;});roofLights.forEach(l=>{l.intensity=enabled?26:0;});dancers.group.visible=enabled&&dancersEnabled;
    stairLights.forEach(l=>l.color.set(halloween?'#ffad61':'#d9e8ff'));roofLights.forEach((l,i)=>l.color.set(halloween?(i%2?'#ffad61':'#bd83ff'):'#f0dcf0'));
    projectionGroup.visible=activeProjection();
    for(let i=0;i<3;i++){
      if(halloween)colors[i].set(i%2?'#b57aff':'#ff962f');else colors[i].setHSL((hue+i*.16)%1,1,.45);const x=cx+(i-1)*7+Math.sin(phase*.32+i)*3,z=f+13+i*3+Math.cos(phase*.24+i)*3;
      lights[i].target.position.set(x,.03,z);lights[i].color.copy(colors[i]);lights[i].intensity=activeProjection()?amount*5:0;
      const target=new THREE.Vector3(x,.03,z),direction=target.clone().sub(lights[i].position);beams[i].quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),direction.clone().normalize());beams[i].scale.y=direction.length();
      (beams[i].material as THREE.ShaderMaterial).uniforms.power.value=amount/100*.055;
      pools[i].position.set(x,.025+i*.003,z);const uniforms=(pools[i].material as THREE.ShaderMaterial).uniforms;uniforms.power.value=amount/100*.55;uniforms.phase.value=phase+i;
      const skyTarget=new THREE.Vector3(cx+(i-1)*9+Math.sin(phase*.23+i)*6,h+30+Math.cos(phase*.15+i)*4,f+11+Math.cos(phase*.21+i)*5),skyDirection=skyTarget.clone().sub(skyLights[i].position);
      skyLights[i].target.position.copy(skyTarget);skyLights[i].color.copy(colors[i]);skyLights[i].intensity=activeProjection()?amount*3:0;
      skyBeams[i].quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),skyDirection.clone().normalize());skyBeams[i].scale.y=skyDirection.length();(skyBeams[i].material as THREE.ShaderMaterial).uniforms.power.value=amount/100*.085;
    }
  }
  const controls={
    group,audio,
    setEntranceOpen:(value:boolean)=>{if(!disposed)entranceRequested=enabled&&value;},
    subscribe:(fn:()=>void)=>{listeners.add(fn);return()=>listeners.delete(fn);},
    getSnapshot:()=>({enabled,timeOfDay,halloween,festival:festival.snapshot(),projection,amount,projectionActive:activeProjection(),entrance:{requested:entranceRequested,openFraction:entranceFraction,leafAngles:doorLeaves.map(l=>l.rotation.y)},color:'#'+neon.color.getHexString(),phase,projectorIntensities:lights.map(l=>l.intensity),upwardProjectors:skyLights.map(l=>({position:l.position.toArray(),target:l.target.position.toArray(),intensity:l.intensity})),dancersEnabled,dancers:dancers.snapshot(),audio:audio.snapshot(),stairs:{floorHeights:stairFloors,flights:flights.length,flightDimensions:flights.map(({risers,riser,treadDepth,width})=>({risers,riser,treadDepth,width})),clearFlightWidth:1.3,terraces,turns,roofLanding,facadeBacked:true,neonColor:'#'+stairNeon.color.getHexString(),rimColor:'#'+stairPink.color.getHexString(),neonEmission:stairNeon.emissiveIntensity,rimEmission:stairPink.emissiveIntensity,lampIntensities:stairLights.map(l=>l.intensity)},roof:{...roofGroup.userData.layout,neonColor:'#'+stairNeon.color.getHexString(),neonEmission:stairNeon.emissiveIntensity,lampIntensities:roofLights.map(l=>l.intensity)}}),
    setDancers:(value:boolean)=>{if(disposed||!enabled)return;dancersEnabled=value;save();apply();notify();},
    setProjection:(value:boolean)=>{if(disposed||!enabled)return;projection=value;save();apply();notify();},
    setAmount:(value:number)=>{if(disposed||!enabled||!Number.isFinite(value))return;amount=THREE.MathUtils.clamp(value,0,100);save();apply();notify();},
    play:()=>{if(enabled&&!disposed)void audio.play();},
    select:(id:string)=>{if(enabled&&!disposed)audio.select(id);},
    loadFile:(file:File)=>{if(enabled&&!disposed)audio.loadFile(file);},
  };
  apply();
  return {group,controls,
    setHalloween:(active:boolean)=>{if(disposed||active===halloween)return;halloween=active;festival.setActive(active);dancers.setHalloween(active);audio.setHalloween(active);if(active){previousParty={projection,dancersEnabled,amount};projection=dancersEnabled=true;amount=Math.max(45,amount);}else if(previousParty){({projection,dancersEnabled,amount}=previousParty);previousParty=undefined;}apply();notify();},
    setTimeOfDay:(time:CityTimeOfDay)=>{if(disposed)return;timeOfDay=time;enabled=time==='evening'||time==='night';if(!enabled){audio.stop();entranceRequested=false;entranceFraction=0;doorLeaves.forEach(l=>l.rotation.y=0);}apply();notify();},
    update:(delta:number,reducedMotion=false)=>{if(disposed)return;if(enabled&&!reducedMotion)phase+=Math.max(0,Math.min(delta,.1));const goal=entranceRequested?1:0;entranceFraction=reducedMotion?goal:THREE.MathUtils.clamp(entranceFraction+Math.sign(goal-entranceFraction)*Math.min(Math.abs(goal-entranceFraction),Math.max(0,Math.min(delta,.1))*1.5),0,1);doorLeaves.forEach((leaf,i)=>leaf.rotation.y=(i===0?1:-1)*entranceFraction*Math.PI*.44);apply();const track=audio.snapshot().selected;dancers.update(delta,reducedMotion,track==='haunted'?104:track==='pulse'?120:track==='afterhours'?80:96);},
    dispose:()=>{if(disposed)return;disposed=true;audio.dispose();dancers.dispose();festival.group.removeFromParent();festival.dispose();listeners.clear();group.traverse(o=>{if(o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh))o.geometry.dispose();});materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());},
  };
}
export type CityNeonClubControls=ReturnType<typeof createOsCityNeonClub>['controls'];
