import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import type {createCityNeonAtmosphere} from './osCityNeonAtmosphere';
import {getCityWeatherPreset,type OsCityWeather,type CityTimeOfDay,type CitySeason} from './osCityWeather';

export const CITY_DIVE_SIZE={width:23,depth:13,height:7.60};
export const CITY_DIVE_FOOTPRINT={minX:-11.9,maxX:11.9,minZ:-6.8,maxZ:9.2};

/** Reference-authored glass circuit pavilion, with a real warm bar behind its glazing. */
export function createOsCityCircuitDive(neon:ReturnType<typeof createCityNeonAtmosphere>){
  const group=new THREE.Group();group.name='Circuit Dive · glass circuit-roof bar';
  const batches=new Map<THREE.Material,THREE.BufferGeometry[]>(),materials:THREE.Material[]=[],textures:THREE.Texture[]=[];
  let activeBatches=batches,doorMeshCount=0;
  const doorLeaves:THREE.Group[]=[];
  const material=(name:string,color:string,roughness=.5,metalness=.3,emission=0,kind:'surface'|'neon'|'fixture'='surface')=>{
    const m=new THREE.MeshStandardMaterial({color,roughness,metalness,emissive:color,emissiveIntensity:emission});m.name='Circuit Dive · '+name;materials.push(m);neon.register(m,kind,m.name);return m;
  };
  const black=material('polished charcoal frame','#101b22',.28,.72,.025),reveals=material('deep window and door reveals','#081116',.71,.15);
  const bronze=material('champagne bronze door metal','#987e53',.29,.83,.06),steel=material('fine steel mullions','#33454e',.31,.78,.04);
  const timber=material('warm interior timber','#71503b',.52,.04,.12),leather=material('tobacco lounge upholstery','#533c30',.7,.05);
  const floor=material('wet dark stone forecourt','#26343b',.20,.27),insideFloor=material('warm stone interior','#39342f',.31,.25,.05);
  const cyan=material('icy cyan circuit cores','#37cbd3',.3,.18,1.65,'neon'),gold=material('warm circuit pin lights','#ffe0a4',.32,.25,1.5,'fixture');
  const warm=material('warm lantern diffusers','#ffd492',.4,.12,1.5,'fixture'),green=material('dark entrance foliage','#22372c',.83,.02);
  const glass=new THREE.MeshPhysicalMaterial({color:'#376570',roughness:.12,metalness:.22,transparent:true,opacity:.64,depthWrite:false,side:THREE.DoubleSide,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:.9,forceSinglePass:true});glass.name='Circuit Dive · smoky circuit facade glass';materials.push(glass);
  const roofGlass=glass.clone();roofGlass.name='Circuit Dive · smoky structural roof glass';roofGlass.opacity=.73;roofGlass.color.set('#304951');roofGlass.metalness=.31;materials.push(roofGlass);
  const doorGlass=glass.clone();doorGlass.name='Circuit Dive · clear bronze entry glazing';doorGlass.opacity=.10;doorGlass.color.set('#9ba6a5');doorGlass.side=THREE.FrontSide;doorGlass.clearcoat=.6;materials.push(doorGlass);
  const texture=(width:number,height:number,draw:(ctx:CanvasRenderingContext2D)=>void)=>{const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;draw(canvas.getContext('2d')!);const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;textures.push(t);return t;};
  let seed=73119;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const grain=texture(256,256,ctx=>{ctx.fillStyle='#8c9091';ctx.fillRect(0,0,256,256);for(let n=0;n<6000;n++){const g=55+random()*150;ctx.fillStyle=`rgba(${g},${g},${g},.2)`;ctx.fillRect(random()*256,random()*256,1+random()*8,.6);}});grain.colorSpace=THREE.NoColorSpace;grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.repeat.set(3,3);black.bumpMap=grain;black.bumpScale=.008;floor.bumpMap=grain;floor.bumpScale=.018;glass.bumpMap=grain;glass.bumpScale=.008;
  roofGlass.bumpMap=grain;roofGlass.bumpScale=.018;
  const stone=(width:number,height:number)=>texture(width,height,ctx=>{
    ctx.fillStyle='#4b5154';ctx.fillRect(0,0,width,height);
    for(let row=0;row<height/46;row++)for(let column=0;column<width/47;column++){
      const value=155+Math.floor(random()*66);ctx.fillStyle=`rgb(${value},${value},${value})`;ctx.fillRect(column*47+1,row*46+1,45.5,44.5);
    }
    for(let n=0;n<9500;n++){ctx.fillStyle=n%3?'#ffffff06':'#00000009';ctx.fillRect(random()*width,random()*height,1+random()*7,.45);}
  });
  floor.map=stone(1024,128);insideFloor.map=stone(1024,576);insideFloor.bumpMap=insideFloor.map;insideFloor.bumpScale=.008;
  black.map=texture(512,256,ctx=>{ctx.fillStyle='#a8afb0';ctx.fillRect(0,0,512,256);for(let n=0;n<1400;n++){ctx.fillStyle=n%3?'#ffffff06':'#16252b09';ctx.fillRect(random()*512,random()*256,2+random()*25,.4+random());}});
  const lineGlow=texture(8,64,ctx=>{const g=ctx.createLinearGradient(0,0,0,64);g.addColorStop(0,'#ffffff00');g.addColorStop(.35,'#ffffff35');g.addColorStop(.5,'#ffffffd0');g.addColorStop(.65,'#ffffff35');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,8,64);});
  const pinGlow=texture(64,64,ctx=>{const g=ctx.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#ffffffc0');g.addColorStop(.3,'#ffffff70');g.addColorStop(1,'#ffffff00');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);});
  const aura=new THREE.MeshBasicMaterial({color:'#08d5d8',map:lineGlow,transparent:true,opacity:.37,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,side:THREE.DoubleSide,forceSinglePass:true});aura.name='Circuit Dive · soft cyan glass scattering';materials.push(aura);neon.register(aura,'neon',aura.name);
  const pinAura=new THREE.MeshBasicMaterial({color:'#ffe0a4',map:pinGlow,transparent:true,opacity:.33,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,side:THREE.DoubleSide,forceSinglePass:true});pinAura.name='Circuit Dive · warm via halos';materials.push(pinAura);neon.register(pinAura,'fixture',pinAura.name);
  const sparkleTime={value:0};let sparkleElements=0,warmForms=0,sparkleReducedMotion=false;
  const nextSparkleSeed=()=>++sparkleElements*.61803398875%1;
  const tagSparkle=(g:THREE.BufferGeometry,seed:number,progress=0,form=0,span=0)=>{
    const positions=g.getAttribute('position'),data=new Float32Array(positions.count*3);
    for(let i=0;i<positions.count;i++)data.set([seed,progress+positions.getX(i)*span,form],i*3);
    g.setAttribute('diveSparkle',new THREE.BufferAttribute(data,3));return g;
  };
  // Keep the steady circuit drawing, and animate its warm emission locally.
  // Per-element phases avoid a building-wide blink; glints move along each form.
  for(const m of [gold,pinAura]){
    const previous=m.onBeforeCompile,cacheKey=m.customProgramCacheKey(),halo=m===pinAura;
    m.onBeforeCompile=(shader,renderer)=>{
      previous.call(m,shader,renderer);shader.uniforms.diveSparkleTime=sparkleTime;
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
        attribute vec3 diveSparkle; varying vec3 vDiveSparkle; ${halo?'varying vec2 vDiveGlintUv;':''}`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          vDiveSparkle=diveSparkle; ${halo?'vDiveGlintUv=uv;':''}`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        uniform float diveSparkleTime; varying vec3 vDiveSparkle; ${halo?'varying vec2 vDiveGlintUv;':''}
        float diveTwinkle(float seed){
          float wave=.5+.5*sin(seed*6.2831853+diveSparkleTime*(.80+fract(seed*7.13)*.30));
          return pow(wave,12.0);
        }
        float diveWarmRadiance(){
          float twinkle=.90+2.15*diveTwinkle(vDiveSparkle.x);
          float wave=.5+.5*cos(vDiveSparkle.y*6.2831853-diveSparkleTime*1.05+vDiveSparkle.x*6.2831853);
          return mix(twinkle,.82+1.85*pow(wave,9.0),vDiveSparkle.z);
        }`);
      if(halo)shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec2 glint=abs(vDiveGlintUv*2.0-1.0);
        float star=exp(-glint.x*55.0)*pow(max(0.0,1.0-glint.y),1.8)
                 +exp(-glint.y*55.0)*pow(max(0.0,1.0-glint.x),1.8);
        diffuseColor.a=max(diffuseColor.a,.72*diveTwinkle(vDiveSparkle.x)*star);
        diffuseColor.rgb*=diveWarmRadiance();`);
      else shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance*=diveWarmRadiance();');
    };
    m.customProgramCacheKey=()=>cacheKey+'|circuit-dive-warm-sparkle-v1';m.needsUpdate=true;
  }
  function add(g:THREE.BufferGeometry,m:THREE.Material,x=0,y=0,z=0,rotation?:THREE.Euler){if(g.index){const indexed=g;g=g.toNonIndexed();indexed.dispose();}if(rotation)g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(rotation));g.translate(x,y,z);const list=activeBatches.get(m)??[];list.push(g);activeBatches.set(m,list);}
  const box=(m:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z);
  const cylinder=(m:THREE.Material,x:number,y:number,z:number,r:number,h:number,n=12)=>add(new THREE.CylinderGeometry(r,r,h,n),m,x,y,z);
  const rod=(m:THREE.Material,a:number[],b:number[],radius:number)=>{const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),delta=end.clone().sub(start),g=new THREE.CylinderGeometry(radius,radius,delta.length(),6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));const mid=start.add(end).multiplyScalar(.5);add(g,m,mid.x,mid.y,mid.z);};
  // Enclosed sides and rear surround an open-volume interior; the roof remains glass.
  box(insideFloor,0,.11,0,23,.22,13);box(reveals,0,3.68,-6.36,23,7.16,.28);
  for(const side of [-1,1]){box(black,side*11.36,3.72,0,.28,7.3,13);box(black,side*11.39,3.72,6.54,.42,7.3,.46);}
  box(black,0,6.22,6.48,23,2.15,.40);box(black,0,.35,6.49,23,.43,.43);
  for(const y of [5.25,5.66,6.88,7.24])box(steel,0,y,6.71,23.25,.045,.08);
  for(let x=-10.8;x<=10.8;x+=2.4)box(reveals,x,6.22,6.691,.018,2.07,.012);
  // Eight by four framed panes carry the circuits, with no opaque slab or HVAC above.
  const roofY=7.35;
  for(let column=0;column<8;column++)for(let row=0;row<4;row++)box(roofGlass,-11.14+(column+.5)*2.785,roofY,-6.12+(row+.5)*3.06,2.72,.034,3.00);
  for(let i=0;i<=8;i++)box(black,-11.14+i*2.785,roofY+.045,0,.075,.13,12.55);
  for(let i=0;i<=4;i++)box(black,0,roofY+.045,-6.12+i*3.06,22.55,.13,.075);
  for(const side of [-1,1]){box(black,side*11.52,7.38,0,.32,.36,13.60);box(steel,side*11.52,7.58,0,.35,.065,13.65);box(black,0,7.38,side*6.59,23.34,.36,.32);box(steel,0,7.58,side*6.59,23.65,.065,.35);}
  // Shared two-dimensional paths become physical roof and facade light traces.
  let circuitSegments=0,terminalCount=0;
  function sheet(width:number,height:number,center:THREE.Vector3,roof=false,mirror=false){
    const matrix=new THREE.Matrix4().compose(center,new THREE.Quaternion().setFromEuler(new THREE.Euler(roof?-Math.PI/2:0,0,0)),new THREE.Vector3(1,1,1));
    const place=(g:THREE.BufferGeometry,m:THREE.Material)=>{g.applyMatrix4(matrix);add(g,m);};
    const point=(x:number,y:number)=>new THREE.Vector2((mirror||roof ? .5-x : x-.5)*width,(y-.5)*height);
    const trace=(points:number[][],m:THREE.Material,lineWidth:number)=>{
      const vertices=points.map(([x,y])=>point(x,y)),lengths=vertices.slice(1).map((p,i)=>p.distanceTo(vertices[i])),total=lengths.reduce((a,b)=>a+b,0);
      const seed=m===gold?nextSparkleSeed():0;let traveled=0;if(m===gold)warmForms++;
      for(let i=1;i<vertices.length;i++){
        const a=vertices[i-1],b=vertices[i],d=b.clone().sub(a),length=lengths[i-1],angle=Math.atan2(d.y,d.x),mx=(a.x+b.x)/2,my=(a.y+b.y)/2,g=new THREE.PlaneGeometry(length,lineWidth);
        if(m===gold)tagSparkle(g,seed,(traveled+length/2)/total,1,1/total);
        g.rotateZ(angle);g.translate(mx,my,.006);place(g,m);
        if(m===cyan){const halo=new THREE.PlaneGeometry(length+.16,lineWidth*10);halo.rotateZ(angle);halo.translate(mx,my,.004);place(halo,aura);}
        traveled+=length;circuitSegments++;
      }
    };
    const via=(x:number,y:number)=>{const p=point(x,y),seed=nextSparkleSeed(),ring=tagSparkle(new THREE.TorusGeometry(.065,.012,4,12),seed);ring.translate(p.x,p.y,.009);place(ring,gold);const halo=tagSparkle(new THREE.PlaneGeometry(.42,.42),seed);halo.translate(p.x,p.y,.012);place(halo,pinAura);terminalCount++;};
    // Offset in metres with mitered corners, so every lane remains distinct
    // through the horizontal, vertical and diagonal bends of each routed bus.
    const bundle=(points:number[][],lanes:number,gap:number,lineWidth:number)=>{
      const metric=points.map(([x,y])=>new THREE.Vector2(x*width,y*height));
      const normals=metric.slice(1).map((p,i)=>{const d=p.clone().sub(metric[i]).normalize();return new THREE.Vector2(-d.y,d.x);});
      for(let lane=0;lane<lanes;lane++){
        const offset=(lane-(lanes-1)/2)*gap;
        const routed=metric.map((p,i)=>{const a=normals[Math.max(0,i-1)],b=normals[Math.min(normals.length-1,i)],miter=a.clone().add(b).multiplyScalar(offset/(1+a.dot(b)));return[(p.x+miter.x)/width,(p.y+miter.y)/height];});
        trace(routed,cyan,lineWidth);const end=routed.at(-1)!;via(end[0],end[1]);
      }
    };
    if(roof){
      // Independently authored routes follow the reference's irregular circuit
      // field, including edge buses, vertical risers and small interior branches.
      const routes:{lanes:number;points:number[][]}[]=[
        {lanes:4,points:[[.02,.93],[.20,.93],[.25,.985],[.40,.985]]},
        {lanes:3,points:[[.02,.76],[.23,.76],[.28,.85],[.38,.85],[.43,.93],[.43,.98]]},
        {lanes:5,points:[[.06,.025],[.08,.23],[.18,.38],[.25,.41],[.28,.62],[.39,.62],[.43,.52],[.43,.13]]},
        {lanes:3,points:[[.015,.42],[.19,.42],[.23,.49],[.25,.68],[.35,.68]]},
        {lanes:5,points:[[.49,.985],[.49,.76],[.53,.68],[.53,.49],[.58,.40],[.58,.025]]},
        {lanes:5,points:[[.66,.025],[.66,.30],[.72,.42],[.84,.42],[.89,.34],[.94,.34],[.985,.24]]},
        {lanes:4,points:[[.69,.985],[.69,.76],[.75,.65],[.86,.65],[.91,.56],[.985,.56]]},
        {lanes:3,points:[[.84,.985],[.84,.85],[.91,.72],[.96,.72],[.985,.67]]},
        {lanes:3,points:[[.93,.025],[.93,.18],[.86,.30],[.81,.30],[.77,.37]]},
        {lanes:3,points:[[.17,.025],[.17,.16],[.22,.24],[.22,.32]]},
        {lanes:2,points:[[.31,.025],[.31,.28],[.35,.35],[.39,.35]]},
        {lanes:3,points:[[.38,.985],[.38,.91],[.43,.82],[.43,.75],[.47,.68]]},
        {lanes:4,points:[[.985,.48],[.87,.48],[.82,.57],[.71,.57],[.67,.64]]},
        {lanes:3,points:[[.48,.025],[.48,.26],[.52,.33]]},
      ];
      routes.forEach(({lanes,points},i)=>bundle(points,lanes,.145+(i%3)*.018,.040));
      for(const points of [
        [[.34,.98],[.34,.84],[.36,.80],[.36,.72],[.40,.72]],
        [[.57,.94],[.57,.81],[.60,.76],[.65,.76]],
        [[.54,.62],[.63,.62],[.67,.71]],
        [[.73,.94],[.79,.94],[.81,.90],[.81,.81]],
        [[.035,.60],[.13,.60],[.18,.68],[.22,.68]],
        [[.73,.06],[.73,.23],[.78,.30]],
      ]){trace(points,gold,.021);const end=points.at(-1)!;via(end[0],end[1]);}
    }else{
      bundle([[.065,.025],[.065,.43],[.20,.59],[.20,.965]],4,.17,.037);
      bundle([[.34,.025],[.34,.29],[.45,.40],[.45,.72],[.59,.88],[.59,.965]],5,.15,.037);
      bundle([[.94,.025],[.94,.32],[.82,.46],[.82,.72],[.70,.84],[.70,.97]],3,.16,.037);
      bundle([[.025,.77],[.17,.77],[.25,.86],[.34,.86],[.40,.93]],2,.14,.035);
    }
    for(let n=0;n<(roof?68:23);n++){
      const x=.065+random()*.87,length=.07+random()*.12,sign=n%2?1:-1,y=.08+(sign<0?length:0)+random()*(.84-length);
      const points=[[x,y],[x,y+sign*length*.4],[x+.035*sign,y+sign*(length*.4+.035)],[x+.035*sign,y+sign*length]];
      trace(points,gold,roof?.025:.021);via(points.at(-1)![0],points.at(-1)![1]);
    }
  }
  sheet(22.12,12.12,new THREE.Vector3(0,roofY+.083,0),true);
  for(const side of [-1,1]){
    const x=side*7.16;box(glass,x,2.68,6.59,7.60,4.45,.032);
    for(let bay=0;bay<=3;bay++)box(black,x-3.85+bay*7.7/3,2.70,6.64,.070,4.63,.11);
    for(const y of [.43,4.99])box(black,x,y,6.64,7.8,.095,.15);
    sheet(7.48,4.33,new THREE.Vector3(x,2.68,6.62),false,side>0);
    // Side lights illuminate the glass without replacing the window with a picture.
    box(cyan,x,.48,6.57,7.45,.025,.032);
  }
  // Recessed bronze double entrance with sidelights, transom, handles and warm reveals.
  for(const x of [-3.11,3.11])box(black,x,2.63,6.43,.38,5.20,.78);
  box(bronze,0,4.67,6.40,5.95,.085,.28);
  for(const x of [-2.89,-1.28,1.28,2.89])box(bronze,x,2.48,6.24,.065,4.32,.095);
  for(const x of [-2.10,2.10]){box(doorGlass,x,2.40,6.21,1.51,4.18,.025);for(const y of [.34,3.72])box(bronze,x,y,6.26,1.51,.055,.08);}
  for(const side of [-1,1]){
    const hinge=side*1.28,leaf=new THREE.Group(),parts=new Map<THREE.Material,THREE.BufferGeometry[]>();
    leaf.name='Circuit Dive · '+(side<0?'left':'right')+' automatic bronze door';leaf.position.set(hinge,0,6.24);activeBatches=parts;
    box(doorGlass,side*.64,2.40,6.21,1.22,4.18,.025);
    for(const x of [side*.035,side*1.245])box(bronze,x,2.48,6.24,.055,4.32,.085);
    for(const y of [.34,.88,3.72,4.59])box(bronze,side*.64,y,6.26,1.22,.045,.075);
    rod(bronze,[side*.13,1.27,6.42],[side*.13,2.29,6.42],.034);
    for(const y of [1.28,2.28])rod(bronze,[side*.13,y,6.27],[side*.13,y,6.42],.024);
    for(const [m,geometries] of parts){const merged=mergeGeometries(geometries,false)!;geometries.forEach(g=>g.dispose());merged.translate(-hinge,0,-6.24);const mesh=new THREE.Mesh(merged,m);mesh.name=leaf.name+' · '+m.name;leaf.add(mesh);doorMeshCount++;}
    activeBatches=batches;group.add(leaf);doorLeaves.push(leaf);
  }
  box(warm,0,4.55,5.94,5.7,.045,.12);
  box(bronze,0,.24,6.23,5.92,.045,.23);
  for(const side of [-1,1]){box(bronze,side*2.62,2.34,4.78,.075,4.24,.085);box(bronze,side*2.62,2.34,5.49,.04,4.24,1.42);}
  box(bronze,0,4.49,4.78,5.32,.085,.11);
  // A dark recessed mat and stone joints provide visible depth through the entry.
  box(reveals,0,.226,4.98,4.5,.012,1.65);
  for(let slat=0;slat<24;slat++)box(steel,(slat-11.5)*.18,.235,4.98,.018,.006,1.52);
  function sign(value:string,y:number,width:number,height:number,cursive:boolean){
    const map=texture(2048,cursive?320:192,ctx=>{ctx.clearRect(0,0,2048,cursive?320:192);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=cursive?'italic 214px "Segoe Script", "Brush Script MT", cursive':'500 112px "Segoe UI", Arial';ctx.translate(1024,cursive?163:100);ctx.scale(1920/ctx.measureText(value).width,1);ctx.lineJoin='round';ctx.shadowColor=cursive?'#d9b468':'#67e5ee';ctx.shadowBlur=13;ctx.strokeStyle=cursive?'#e4cd8f':'#92edf0';ctx.lineWidth=cursive?4:1;ctx.strokeText(value,0,0);ctx.shadowBlur=0;ctx.fillStyle=cursive?'#fff2c1':'#b3f2f2';ctx.fillText(value,0,0);});
    const mat=new THREE.MeshStandardMaterial({map,emissiveMap:map,color:'#ffffff',emissive:'#ffffff',emissiveIntensity:cursive?1.65:1.25,transparent:true,alphaTest:.025,depthWrite:false,roughness:.4});mat.name='Circuit Dive · '+(cursive?'warm cursive title':'cyan Bar Lounge LIVE Music subtitle');materials.push(mat);neon.register(mat,'neon',mat.name);
    box(black,0,y,6.98,width+.48,height+.20,.25);for(const edge of [-1,1])box(bronze,0,y+edge*(height/2+.06),7.12,width+.40,.025,.032);add(new THREE.PlaneGeometry(width,height),mat,0,y,7.125);
  }
  sign('Circuit Dive',6.12,11.9,1.50,true);sign('Bar ∗ Lounge ∗ LIVE Music',4.94,10.45,.56,false);
  // Wet stone landing and supported entrance steps, with jointed paving.
  box(floor,0,.035,7.8,23.65,.07,2.75);
  box(floor,0,.095,6.92,6.6,.19,1.30);
  for(let step=0;step<3;step++){const top=.08+step*.055;box(floor,0,top/2,8.64-step*.43,6.6,top,.74);box(bronze,0,top+.006,8.98-step*.43,6.55,.012,.025);}
  for(let x=-11.4;x<=11.4;x+=1.10)box(reveals,x,.083,7.8,.013,.006,2.70);
  for(const z of [6.66,7.52,8.37,9.1])box(reveals,0,.083,z,23.5,.006,.013);
  for(const side of [-1,1]){
    // Warm wall lanterns and low bollard lanterns flank the doorway in the reference.
    for(const [x,y,z,h] of [[side*3.31,2.38,6.94,.70],[side*2.74,.69,8.44,1.0]]){
      box(black,x,y,z,.25,h,.24);box(warm,x,y,z+.012,.16,h-.12,.17);
      for(const dx of [-.105,.105])box(bronze,x+dx,y,z+.12,.025,h,.03);for(const dy of [-h/2,h/2])box(bronze,x,y+dy,z+.015,.31,.05,.29);
    }
    for(const x of [side*3.91,side*10.78]){
      box(black,x,.33,7.45,1.02,.66,.9);box(reveals,x,.67,7.45,.93,.035,.81);
      for(let branch=0;branch<17;branch++){const angle=branch*2.39996,r=.18+random()*.29,top=.95+random()*1.05;rod(green,[x,.67,7.45],[x+Math.cos(angle)*r,top,7.45+Math.sin(angle)*r],.012);const leaf=new THREE.SphereGeometry(1,6,4);leaf.scale(.11,.30,.055);leaf.rotateZ((random()-.5)*1.5);leaf.rotateY(angle);add(leaf,green,x+Math.cos(angle)*r,top,7.45+Math.sin(angle)*r);}
    }
  }
  // Actual lounge furniture and a back bar remain visible through the roof and facade.
  box(timber,0,.72,-3.38,14,1.44,1.12);box(bronze,0,1.48,-3.38,14.2,.10,1.28);box(warm,0,1.36,-2.79,13.7,.035,.035);
  for(const y of [1.95,2.75,3.55]){box(timber,0,y,-5.85,17.8,.08,.56);box(warm,0,y+.045,-5.54,17.6,.035,.03);for(let n=0;n<27;n++){const x=(n-13)*.59,h=.21+random()*.22;cylinder(n%3?bronze:green,x,y+h/2+.06,-5.76,.065,h,8);cylinder(n%3?bronze:green,x,y+h+.10,-5.76,.026,.11,6);}}
  for(const x of [-8.1,-4.5,4.5,8.1])for(const z of [-.9,3.4]){
    cylinder(black,x,.48,z,.10,.84);cylinder(timber,x,.94,z,.72,.09,24);
    for(const side of [-1,1]){const sx=x+side*.99;box(leather,sx,.49,z,.66,.20,.65);box(leather,sx+side*.27,.81,z,.12,.67,.65);for(const dz of [-.24,.24])for(const dx of [-.24,.24])box(steel,sx+dx,.22,z+dz,.035,.38,.035);}
  }
  for(let n=0;n<9;n++){const x=(n-4)*1.43;cylinder(steel,x,.43,-1.92,.065,.8);cylinder(leather,x,.86,-1.92,.31,.13,16);cylinder(steel,x,.09,-1.92,.24,.05);}
  for(const x of [-8,-4,0,4,8])for(const z of [-3.6,2.3]){rod(steel,[x,7.18,z],[x,5.77,z],.013);cylinder(black,x,5.75,z,.25,.17,16);cylinder(warm,x,5.65,z,.22,.04,16);}
  for(const x of [-7.4,0,7.4])box(steel,x,7.10,0,.09,.20,12.7);
  const fill=new THREE.RectAreaLight('#ffcf92',6.5,17,9);fill.name='Circuit Dive · warm roof-lit lounge';fill.position.set(0,6.72,0);fill.lookAt(0,0,0);group.add(fill);neon.registerLight(fill);
  const roofFill=new THREE.RectAreaLight('#b2e4ef',1.15,21,11);roofFill.name='Circuit Dive · cool canopy softbox';roofFill.position.set(-4,16,0);roofFill.lookAt(0,7.35,0);group.add(roofFill);neon.registerLight(roofFill);
  for(const side of [-1,1]){const light=new THREE.PointLight('#ffd092',6.5,5.5,2);light.name='Circuit Dive · entrance lantern light';light.position.set(side*3.31,2.3,7.24);group.add(light);neon.registerLight(light);}
  for(const [m,parts] of batches){const merged=mergeGeometries(parts,false)!;parts.forEach(g=>g.dispose());const mesh=new THREE.Mesh(merged,m);mesh.name=m.name+' · pavilion geometry';if(m===aura||m===pinAura)mesh.renderOrder=3;group.add(mesh);}
  // Local planar reflections belong to the wet glass/landing, instead of using
  // the bedroom's indoor environment probe. The shared room renderer prevents
  // reflection recursion and reuses these textures in auxiliary passes.
  const reflectors:Reflector[]=[];
  for(const [name,width,depth,y,z,resolution] of [
    ['wet circuit canopy',22.30,12.35,roofY+.024,0,512],
    ['polished entry stone',23.55,2.67,.079,7.8,256],
  ] as const){
    const reflector=new Reflector(new THREE.PlaneGeometry(width,depth),{color:0x89a5ad,textureWidth:resolution,textureHeight:resolution,clipBias:.003,multisample:0});
    reflector.name='Circuit Dive · '+name+' reflection';reflector.rotation.x=-Math.PI/2;reflector.position.set(0,y,z);reflector.camera.layers.enable(1);reflector.renderOrder=1;
    const m=reflector.material as THREE.ShaderMaterial;m.transparent=true;m.depthWrite=false;m.uniforms.wetAlpha={value:.3};m.uniforms.wetGrain={value:grain};
    m.vertexShader=m.vertexShader.replace('varying vec4 vUv;','varying vec4 vUv; varying vec2 stoneUv;').replace('vUv = textureMatrix','stoneUv = uv; vUv = textureMatrix');
    m.fragmentShader=m.fragmentShader.replace('varying vec4 vUv;','varying vec4 vUv; varying vec2 stoneUv; uniform float wetAlpha; uniform sampler2D wetGrain;')
      .replace('vec4 base = texture2DProj( tDiffuse, vUv );',`vec2 reflectionUv=vUv.xy/vUv.w;
        float grain=texture2D(wetGrain,stoneUv*9.0).r;
        vec2 wobble=vec2(sin(stoneUv.y*1760.0),cos(stoneUv.x*1480.0))*.00022;
        vec4 base=texture2D(tDiffuse,reflectionUv+wobble)*.6;
        base+=texture2D(tDiffuse,reflectionUv+vec2(.0012,.0003))*.2;
        base+=texture2D(tDiffuse,reflectionUv-vec2(.0012,.0003))*.2;`)
      .replace('vec4( blendOverlay( base.rgb, color ), 1.0 )','vec4( blendOverlay( base.rgb, color ), wetAlpha*(.82+.18*grain) )');
    reflectors.push(reflector);group.add(reflector);
  }
  let weather:OsCityWeather='rain',timeOfDay:CityTimeOfDay='day',disposed=false,doorRequested=false,doorFraction=0;
  const supportHeight=(x:number,z:number)=>{
    const center=group.position,localX=center.x-x,localZ=center.z-z;
    if(Math.abs(localX)>3.3||localZ>9.175||localZ<3.5)return center.y-.018;
    let height=center.y+.07;
    for(let step=0;step<3;step++){const middle=8.64-step*.43,top=.08+step*.055;if(Math.abs(localZ-middle)<=.37)height=Math.max(height,center.y+top);if(Math.abs(localZ-(8.98-step*.43))<=.0125)height=Math.max(height,center.y+top+.012);}
    if(localZ>=6.27&&localZ<=7.57)height=Math.max(height,center.y+.19);
    if(localZ<=6.5)height=Math.max(height,center.y+.22);
    if(Math.abs(localX)<=2.25&&Math.abs(localZ-4.98)<=.825)height=Math.max(height,center.y+.238);
    if(Math.abs(localZ-6.23)<=.115)height=Math.max(height,center.y+.2625);
    // The visible paving joints sit above the shallow reflection surface.
    const joint=(localX+11.4)/1.10;
    if((localZ>=6.45&&localZ<=9.15&&Math.abs(joint-Math.round(joint))*1.10<=.0066)
      ||[6.66,7.52,8.37,9.1].some(z=>Math.abs(localZ-z)<=.0066))height=Math.max(height,center.y+.086);
    return height;
  };
  return{group,
    supportHeight,
    setEntranceOpen(open:boolean){doorRequested=open;},
    doorReady:()=>doorFraction>.94,
    update(delta:number,reducedMotion=false){if(disposed)return;sparkleReducedMotion=reducedMotion;if(!reducedMotion&&!document.hidden)sparkleTime.value+=THREE.MathUtils.clamp(delta,0,.05);const target=doorRequested?1:0;doorFraction=reducedMotion?target:THREE.MathUtils.clamp(doorFraction+Math.sign(target-doorFraction)*Math.min(Math.abs(target-doorFraction),Math.max(0,delta)/1.1),0,1);doorLeaves.forEach((leaf,i)=>{leaf.rotation.y=(i===0?1:-1)*THREE.MathUtils.smoothstep(doorFraction,0,1)*Math.PI*.55;});},
    setWeather(mode:OsCityWeather,time:CityTimeOfDay,season:CitySeason){weather=mode;timeOfDay=time;const p=getCityWeatherPreset(mode,time,season);floor.roughness=THREE.MathUtils.lerp(.53,.17,p.wetness);glass.roughness=THREE.MathUtils.lerp(.23,.10,p.wetness);doorGlass.roughness=glass.roughness;roofGlass.roughness=THREE.MathUtils.lerp(.24,.13,p.wetness);reflectors.forEach((r,i)=>{r.visible=i===0||p.wetness>.05;(r.material as THREE.ShaderMaterial).uniforms.wetAlpha.value=i===0?.12+.22*p.wetness:.38*p.wetness;});},
    snapshot:()=>({name:'Circuit Dive',style:'Reference glass circuit-roof pavilion',...CITY_DIVE_SIZE,footprint:CITY_DIVE_FOOTPRINT,center:group.getWorldPosition(new THREE.Vector3()).toArray(),rotation:group.rotation.y,roof:{panes:32,transparent:true,opaqueSlab:false,glassY:roofY},circuitSegments,terminalCount,sparkle:{animated:!sparkleReducedMotion&&!document.hidden,timeSeconds:sparkleTime.value,nodes:terminalCount,warmForms,elements:sparkleElements,style:'Staggered warm-white twinkles and flowing golden glints'},title:'Circuit Dive',subtitle:'Bar ∗ Lounge ∗ LIVE Music',entrance:'recessed bronze double glass doors with warm lanterns',automaticDoors:{openFraction:doorFraction,requested:doorRequested,inward:true},weather,timeOfDay,drawCalls:batches.size+reflectors.length+doorMeshCount,localReflections:reflectors.length,disposed}),
    dispose(){if(disposed)return;disposed=true;reflectors.forEach(r=>r.dispose());group.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();});materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());},
  };
}
