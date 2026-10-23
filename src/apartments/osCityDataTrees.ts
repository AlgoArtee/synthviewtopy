import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { createCityNeonAtmosphere } from './osCityNeonAtmosphere';
import { createOsCityTreeStreams } from './osCityTreeStreams';
import { createOsCityCrownSparkles } from './osCityCrownSparkles';

/** Dimensional luminous willows and a larger blossom tree; all coordinates are park-local. */
export function createOsCityDataTrees(neon:ReturnType<typeof createCityNeonAtmosphere>,positions:number[][]) {
  const group=new THREE.Group();group.name='Data Park · luminous willow grove and central blossom tree';
  const center={x:5,z:-6,height:25,radius:15.5,rootRadius:4.5};
  let seed=639127;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
  const parts=new Map<THREE.Material,THREE.BufferGeometry[]>();
  const bark=new THREE.MeshStandardMaterial({color:'#182932',roughness:.55,metalness:.30});bark.name='Data trees · twisting charcoal trunks';neon.register(bark,'surface',bark.name);
  const chrome=new THREE.MeshStandardMaterial({color:'#8394ad',roughness:.22,metalness:.88});chrome.name='Data trees · flowing polished metal ribs';neon.register(chrome,'surface',chrome.name);
  const palette=['#20c9ff','#f530bd','#9551f5'] as const;
  const streams=createOsCityTreeStreams(neon);
  const crownSparkles=createOsCityCrownSparkles(neon);
  const barkCanvas=document.createElement('canvas');barkCanvas.width=256;barkCanvas.height=512;const barkContext=barkCanvas.getContext('2d')!;
  barkContext.fillStyle='#01151e';barkContext.fillRect(0,0,256,512);
  for(let i=0;i<1900;i++){barkContext.fillStyle=i%5?'#29b9ee':'#e554bf';barkContext.fillRect(random()*256,random()*512,.65+random()*1.1,.65+random()*1.6);}
  for(let i=0;i<10;i++){barkContext.strokeStyle=i%3?'#40c7f2':'#ee64cf';barkContext.lineWidth=.7;barkContext.beginPath();for(let y=0;y<=512;y+=8){const x=i*26+Math.sin(y*.024+i)*4;y?barkContext.lineTo(x,y):barkContext.moveTo(x,y);}barkContext.stroke();}
  const barkGlow=new THREE.CanvasTexture(barkCanvas);barkGlow.colorSpace=THREE.SRGBColorSpace;barkGlow.wrapS=barkGlow.wrapT=THREE.RepeatWrapping;barkGlow.anisotropy=8;
  const heroBark=new THREE.MeshStandardMaterial({color:'#203b53',roughness:.34,metalness:.58,emissive:'#ffffff',emissiveMap:barkGlow,emissiveIntensity:1.3});heroBark.name='Data trees · central luminous data bark';neon.register(heroBark,'neon',heroBark.name);
  const fibers=palette.map((color,i)=>{
    const mat=new THREE.MeshStandardMaterial({color:new THREE.Color(color).multiplyScalar(.55),emissive:color,emissiveIntensity:.58,roughness:.38,metalness:.14});mat.name=`Data trees · ${['cyan','pink','violet'][i]} hanging fibers`;return neon.register(mat,'neon',mat.name);
  });
  const blossoms=['#ff4fcb','#51dcff'].map((color,i)=>{
    const mat=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.65,roughness:.65,metalness:.05});mat.name=`Data trees · ${i?'cyan':'pink'} luminous blossoms`;neon.register(mat,'neon',mat.name);
    const previous=mat.onBeforeCompile,cacheKey=mat.customProgramCacheKey();
    mat.onBeforeCompile=(shader,renderer)=>{previous.call(mat,shader,renderer);shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n#ifdef USE_COLOR\n totalEmissiveRadiance *= vColor;\n#endif');};
    mat.customProgramCacheKey=()=>cacheKey+'|varied-blossom-emission';return mat;
  });
  const glitter=neon.register(new THREE.MeshBasicMaterial({color:'#ffffff',vertexColors:true}),'neon','Data trees · fiber tips and scattered lights');glitter.name='Data trees · fiber tips and scattered lights';
  function add(geometry:THREE.BufferGeometry,mat:THREE.Material,color?:string){
    const g=geometry.index?geometry.toNonIndexed():geometry;if(g!==geometry)geometry.dispose();
    if(color){const tint=new THREE.Color(color).multiplyScalar(1.6),colors=new Float32Array(g.attributes.position.count*3);for(let i=0;i<colors.length;i+=3){colors[i]=tint.r;colors[i+1]=tint.g;colors[i+2]=tint.b;}g.setAttribute('color',new THREE.BufferAttribute(colors,3));}
    const bucket=parts.get(mat)??[];bucket.push(g);parts.set(mat,bucket);
  }
  function tube(points:THREE.Vector3[],mat:THREE.Material,r0:number,r1:number,steps=16,sides=6){
    const curve=new THREE.CatmullRomCurve3(points),geometry=new THREE.TubeGeometry(curve,steps,1,sides,false),p=geometry.attributes.position;
    for(let i=0;i<=steps;i++){
      const t=i/steps,c=curve.getPointAt(t),r=THREE.MathUtils.lerp(r0,r1,Math.pow(t,.84));
      for(let j=0;j<=sides;j++){const n=i*(sides+1)+j;p.setXYZ(n,c.x+(p.getX(n)-c.x)*r,c.y+(p.getY(n)-c.y)*r,c.z+(p.getZ(n)-c.z)*r);}
    }
    geometry.computeVertexNormals();add(geometry,mat);return curve;
  }
  function bead(p:THREE.Vector3,color:string,r=.065){const g=new THREE.OctahedronGeometry(r);g.translate(p.x,p.y,p.z);add(g,glitter,color);}
  function ring(x:number,y:number,z:number,radius:number,mat:THREE.Material,width=.045){const g=new THREE.TorusGeometry(radius,width,5,64);g.rotateX(Math.PI/2);g.translate(x,y,z);add(g,mat);}
  const descriptions:{x:number;z:number;height:number;type:string;color:string;crowns:number;strands:number}[]=[];
  function trunk(x:number,z:number,height:number,scale:number,metallic:boolean,index:number,central=false){
    const sign=index%2?-1:1;
    const points=[v(x,.24,z),v(x-.40*scale*sign,height*.22,z+.18*scale),v(x+.58*scale*sign,height*.43,z-.25*scale),v(x-.16*scale*sign,height*.64,z+.14*scale),v(x+.25*scale*sign,height*.83,z)];
    const curve=tube(points,central?heroBark:bark,.62*scale,.16*scale,24,9);
    for(let root=0;root<7;root++){
      const a=root/7*Math.PI*2+.25*index,r=scale*(1.8+random()*.8);
      const rootPath=[v(x,.9*scale,z),v(x+Math.cos(a)*r*.35,.52,z+Math.sin(a)*r*.35),v(x+Math.cos(a)*r,.35,z+Math.sin(a)*r)];
      tube(rootPath,central?heroBark:metallic&&root%2===0?chrome:bark,.28*scale,.025*scale,10,6);
      const rootFlow=tube(rootPath.map(p=>p.clone().add(v(0,.13*scale,0))),fibers[index%3],.028*scale,.015*scale,10,4);
      streams.add(new THREE.CatmullRomCurve3([...rootFlow.points].reverse()),palette[index%3],central?-1:index,'root',central?1.4:1);
    }
    for(let rib=0;rib<4;rib++){
      const path=Array.from({length:14},(_,j)=>{const t=j/13,p=curve.getPointAt(t),a=rib*Math.PI/2+t*2.7*sign,r=scale*(.62-.45*t);return p.add(v(Math.cos(a)*r,0,Math.sin(a)*r));});
      const ribFlow=tube(path,metallic&&rib%2===0?chrome:fibers[(index+rib)%3],metallic&&rib%2===0?.12*scale:.032*scale,.025*scale,26,5);
      streams.add(ribFlow,palette[(index+rib)%3],central?-1:index,'trunk',central?1.4:1);
    }
    return curve;
  }
  let strandCount=0;
  for(const [index,[x,z]] of positions.entries()){
    if(x===center.x&&z===center.z)continue;
    const height=8.3+random()*2.8,metallic=index%4===1,scale=.85+random()*.25,body=trunk(x,z,height,scale,metallic,index);
    if(metallic){
      const base=new THREE.CylinderGeometry(2.0,2.08,.14,40);base.translate(x,.25,z);add(base,chrome);
      ring(x,.34,z,1.88,fibers[index%3]);ring(x,.34,z,1.53,fibers[(index+1)%3],.025);
    }
    for(let crown=0;crown<5;crown++){
      const a=crown*Math.PI*.5+index*.71,r=crown===4?.25:2.1+random()*.8;
      const tip=v(x+Math.cos(a)*r,height*(crown===4?.98:.65+(crown%3)*.11),z+Math.sin(a)*r);
      const start=body.getPointAt(.32+crown*.09),branch=[start,start.clone().lerp(tip,.48).add(v(0,-.35,0)),tip.clone().add(v(-Math.cos(a)*.25,-.25,-Math.sin(a)*.25)),tip];
      tube(branch,metallic?chrome:bark,.21*scale,.055,16,7);
      const branchFlow=tube(branch.map(p=>p.clone().add(v(-.06,.10,-.06))),fibers[(index+crown)%3],.032,.022,16,4);
      streams.add(branchFlow,palette[(index+crown)%3],index,'branch');
      bead(tip,palette[index%3],.12);
      for(let strand=0;strand<42;strand++){
        const theta=strand/42*Math.PI*2+crown*.27,spread=.65+random()*1.18,drop=2.9+random()*2.2;
        const dir=v(Math.cos(theta),0,Math.sin(theta)),start=tip.clone().addScaledVector(dir,.06+random()*.18);
        const points=[start,tip.clone().addScaledVector(dir,spread*.42).add(v(0,.48+random()*.28,0)),tip.clone().addScaledVector(dir,spread*.86).add(v(0,-.35,0)),tip.clone().addScaledVector(dir,spread).add(v(0,-drop*.62,0)),tip.clone().addScaledVector(dir,spread*(.88+random()*.1)).add(v(0,-drop,0))];
        const colorIndex=metallic?(index+strand%3)%3:index%3;
        const curve=tube(points,fibers[colorIndex],.043+random()*.010,.022,16,3);strandCount++;
        if(strand%6===0)streams.add(curve,palette[colorIndex],index,'hanging strand');
        if(strand%4===0){
          crownSparkles.add(curve.getPointAt(.10+(strand%7)*.045),index);
          crownSparkles.add(curve.getPointAt(.44+(strand%5)*.07),index);
        }
        if(strand%3===0)for(const t of [.25+random()*.2,.65+random()*.3])bead(curve.getPointAt(t),palette[colorIndex],.045+random()*.035);
      }
    }
    descriptions.push({x,z,height:height+.76,type:metallic?'chrome mixed-fiber willow':'twisted luminous willow',color:metallic?'cyan / pink / violet':palette[index%3],crowns:5,strands:210});
  }

  // The focal tree occupies the existing dry island between the two pools.
  const {x,z,height}=center,hero=trunk(x,z,height,1.7,true,3,true);
  const pedestal=new THREE.CylinderGeometry(3.65,3.8,.22,64);pedestal.translate(x,.20,z);add(pedestal,bark);
  ring(x,.33,z,3.55,fibers[0],.075);ring(x,.34,z,3.18,fibers[1],.045);
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16;const points=[v(x+Math.cos(a)*3.0,.35,z+Math.sin(a)*3.0),v(x+Math.cos(a)*3.35,.35,z+Math.sin(a)*3.35)];tube(points,fibers[i%2],.025,.025,1,3);
  }
  const flowerMatrices:THREE.Matrix4[][]=[[],[]],dummy=new THREE.Object3D();
  for(let branch=0;branch<16;branch++){
    const a=branch/12*Math.PI*2+.28,radius=branch>=12?3.2+random()*2.5:branch%4===0?6.5:8.8+random()*2.6;
    const end=v(x+Math.cos(a)*radius,height*(branch>=12?.88+random()*.07:.58+random()*.30),z+Math.sin(a)*radius);
    const start=hero.getPointAt(.30+(branch%4)*.11);
    const branchPath=[start,start.clone().lerp(end,.40).add(v(0,-.6,0)),start.clone().lerp(end,.77),end];
    tube(branchPath,branch%3?heroBark:chrome,.42,.065,22,8);
    for(const side of [-1,1]){
      const branchFlow=tube(branchPath.map((p,i)=>p.clone().add(v(side*(.28-i*.06),.10,-.10))),fibers[side<0?0:1],.045,.025,22,4);
      streams.add(branchFlow,palette[side<0?0:1],-1,'branch',1.4);
    }
    for(let twig=0;twig<3;twig++){
      const cluster=end.clone().add(v((random()-.5)*3.5,(random()-.4)*2,(random()-.5)*3.5));
      const twigFlow=tube([start.clone().lerp(end,.72),end.clone().lerp(cluster,.6).add(v(0,-.25,0)),cluster],bark,.10,.02,12,5);
      streams.add(twigFlow,palette[(branch+twig)%2],-1,'canopy',1.3);
      const dominant=(branch+twig)%4===0?1:0;
      for(let flower=0;flower<600;flower++){
        const az=random()*Math.PI*2,h=random()*2-1,r=Math.cbrt(random()),horizontal=Math.sqrt(1-h*h);
        dummy.position.copy(cluster).add(v(Math.cos(az)*horizontal*r*2.7,h*r*1.65,Math.sin(az)*horizontal*r*2.5));
        dummy.rotation.set(random()*Math.PI,random()*Math.PI,random()*Math.PI);const size=.075+random()*.10;dummy.scale.set(size,size*(.38+random()*.35),size*.76);dummy.updateMatrix();
        flowerMatrices[random()<.89?dominant:1-dominant].push(dummy.matrix.clone());
        if(flower%47===0)bead(dummy.position,palette[dominant],.065);
        if(flower%37===0)crownSparkles.add(dummy.position,-1,1.25);
      }
    }
  }
  flowerMatrices.forEach((matrices,i)=>{
    const mesh=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),blossoms[i],matrices.length);mesh.name=`Data Park · central ${i?'cyan':'pink'} blossom canopy`;
    matrices.forEach((matrix,n)=>{mesh.setMatrixAt(n,matrix);mesh.setColorAt(n,new THREE.Color().setScalar(.26+random()*.74));});mesh.computeBoundingSphere();mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
  });
  const falling=blossoms.map((mat,i)=>{const mesh=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),mat,60);mesh.name=`Data Park · drifting ${i?'cyan':'pink'} petals`;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;group.add(mesh);return mesh;});
  const petalSeeds=Array.from({length:120},()=>({x:x+(random()-.5)*22,z:z+(random()-.5)*20,height:7+random()*12,phase:random()*20,speed:.36+random()*.38,size:.07+random()*.09}));
  for(const [material,geometries] of parts){const geometry=mergeGeometries(geometries,false)!;geometries.forEach(g=>g.dispose());const mesh=new THREE.Mesh(geometry,material);mesh.name=material.name;mesh.castShadow=material===bark||material===chrome||material===heroBark;mesh.receiveShadow=true;group.add(mesh);}
  group.add(streams.build());
  group.add(crownSparkles.build());
  let elapsed=0;
  function placePetals(){petalSeeds.forEach((p,i)=>{const age=(elapsed*p.speed+p.phase)%p.height;dummy.position.set(p.x+Math.sin(elapsed*.24+p.phase)*.7,.6+p.height-age,p.z+Math.cos(elapsed*.19+p.phase)*.55);dummy.rotation.set(p.phase+elapsed*.4,p.phase,elapsed*.25);dummy.scale.set(p.size,p.size*.45,p.size*.75);dummy.updateMatrix();falling[i%2].setMatrixAt(Math.floor(i/2),dummy.matrix);});falling.forEach(mesh=>mesh.instanceMatrix.needsUpdate=true);}
  placePetals();
  const snapshot=()=>({willowCount:descriptions.length,willows:descriptions,strandCount,center:{...center,type:'large pink and cyan blossom tree',blossomCount:flowerMatrices.reduce((n,a)=>n+a.length,0)},palette:[...palette],driftingPetals:petalSeeds.length,streams:streams.snapshot(),crownSparkles:crownSparkles.snapshot(),animationTime:elapsed});
  group.userData.snapshot=snapshot;
  return{group,snapshot,getStreamSpeed:streams.getSpeed,setStreamSpeed:streams.setSpeed,
    update(delta:number,reducedMotion:boolean){if(reducedMotion)return;elapsed+=Math.min(delta,.05);placePetals();streams.update(elapsed);crownSparkles.update(elapsed);}};
}
