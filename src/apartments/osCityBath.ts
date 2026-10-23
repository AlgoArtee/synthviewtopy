import * as THREE from 'three';
import { CityRoundedBoxGeometry } from './osCityGeometry';
import { readLocalStorage, writeLocalStorage } from '../persistence/browserStorage';
import { createOsCityShower, type CityShowerOutlet } from './osCityShower';

export const CITY_BATH_COLORS=[
  {id:'clear',label:'Clear blue',color:'#b2e0e8'},
  {id:'lagoon',label:'Lagoon',color:'#45bfbd'},
  {id:'rose',label:'Rose',color:'#e7a6bf'},
  {id:'lavender',label:'Lavender',color:'#b0a4dc'},
  {id:'amber',label:'Amber',color:'#e8c48b'},
] as const;
export type CityBathFlow='idle'|'filling'|'draining';
export type CityBathOutlet='tap'|CityShowerOutlet;
export type CityBath=ReturnType<typeof createOsCityBath>;
const COLOR_KEY='north-city-bath-color-v1';

export function createOsCityBath(porcelain:THREE.Material,chrome:THREE.Material){
  const group=new THREE.Group();group.name='Bathroom · interactive soaking tub';group.position.set(.07,.025,-2.36);
  const add=(name:string,geometry:THREE.BufferGeometry,material:THREE.Material,position:number[])=>{
    const mesh=new THREE.Mesh(geometry,material);mesh.name='Bath · '+name;mesh.position.set(position[0],position[1],position[2]);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh;
  };
  const profile=[[0,0],[.7,0],[.83,.035],[.95,.22],[1,.5],[.995,.58],[.97,.605],[.92,.605],[.895,.57],[.86,.26],[.73,.13],[0,.13]];
  const shell=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),128);shell.scale(1.05,1,.44);
  add('continuous hollow porcelain shell',shell,porcelain,[0,0,0]);
  const drain=add('pop-up chrome drain',new THREE.CylinderGeometry(.035,.035,.004,48),chrome,[0,.133,0]);
  const spout=new THREE.CatmullRomCurve3([new THREE.Vector3(.68,.805,-.58),new THREE.Vector3(.68,.805,-.30),new THREE.Vector3(.68,.755,-.22)]);
  add('wall mixer spout',new THREE.TubeGeometry(spout,40,.018,12,false),chrome,[0,0,0]);
  for(const x of [.52,.84])add('mixer control',new CityRoundedBoxGeometry(.065,.065,.06,3,.012),chrome,[x,.805,-.55]);
  const shower=createOsCityShower(chrome);group.add(shower.group);
  const overflow=add('overflow aperture',new THREE.SphereGeometry(1,24,12),new THREE.MeshStandardMaterial({color:'#61757d',metalness:.65,roughness:.3}),[0,.526,-.389]);overflow.scale.set(.055,.008,.005);

  // Transmission supplies transparency by itself. Alpha blending it again would
  // show both the refracted and unrefracted drain as a doubled image.
  const waterMaterial=new THREE.MeshPhysicalMaterial({color:CITY_BATH_COLORS[0].color,roughness:.1,metalness:0,transparent:true,opacity:1,transmission:.82,thickness:.30,ior:1.333,clearcoat:.3,clearcoatRoughness:.11,depthWrite:false,side:THREE.DoubleSide});
  // Radial rings give a continuous, bounded water surface at every fill height.
  const positions:number[]=[],uvs:number[]=[],indices:number[]=[],rings=14,segments=96;
  for(let r=0;r<=rings;r++)for(let i=0;i<=segments;i++){
    const a=i/segments*Math.PI*2,t=r/rings;positions.push(Math.cos(a)*t,0,Math.sin(a)*t);uvs.push(.5+Math.cos(a)*t*.5,.5+Math.sin(a)*t*.5);
    if(r<rings&&i<segments){const k=r*(segments+1)+i;indices.push(k,k+1,k+segments+1,k+1,k+segments+2,k+segments+1);}
  }
  const waterGeometry=new THREE.BufferGeometry();waterGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));waterGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));waterGeometry.setIndex(indices);waterGeometry.computeVertexNormals();
  const water=add('clickable tinted water',waterGeometry,waterMaterial,[0,.14,0]);water.castShadow=false;water.renderOrder=3;
  const streamMaterial=new THREE.MeshPhysicalMaterial({color:'#d9f1f4',roughness:.15,transparent:true,opacity:.48,transmission:.2,ior:1.333,depthWrite:false});
  const stream=add('running tap water',new THREE.CylinderGeometry(.008,.012,1,16,1,true),streamMaterial,[.68,.5,-.22]);stream.castShadow=false;stream.renderOrder=4;
  const rippleMaterial=new THREE.MeshBasicMaterial({color:'#dceff1',transparent:true,opacity:.14,depthWrite:false,side:THREE.DoubleSide});
  const ripples=Array.from({length:3},()=>{const ring=add('tap ripple',new THREE.RingGeometry(.94,1,64),rippleMaterial.clone(),[.68,.3,-.22]);ring.rotation.x=-Math.PI/2;ring.castShadow=false;ring.renderOrder=5;return ring;});
  let level=0,flow:CityBathFlow='idle',outlet:CityBathOutlet='tap',color:string=CITY_BATH_COLORS[0].color,lastTime:number|undefined,disposed=false,lastPercent=-1;
  const saved=readLocalStorage(COLOR_KEY);if(saved&&/^#[0-9a-f]{6}$/i.test(saved))color=saved.toLowerCase();waterMaterial.color.set(color);
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),listeners=new Set<()=>void>();
  const notify=()=>listeners.forEach(fn=>fn());
  const radiusAt=(height:number)=>height<.26?THREE.MathUtils.lerp(.73,.86,(height-.13)/.13):THREE.MathUtils.lerp(.86,.895,(height-.26)/.31);
  function draw(time:number){
    const height=.14+level*.375,radius=radiusAt(height)-.006;
    water.position.y=height;water.scale.set(radius*1.05,1,radius*.44);water.visible=level>.001;
    const attribute=waterGeometry.getAttribute('position');
    if(water.visible){
      for(let i=0;i<attribute.count;i++){
        const x=positions[i*3],z=positions[i*3+2],edge=Math.max(0,1-x*x-z*z);
        attribute.setY(i,motion.matches?0:(Math.sin(x*18+time*1.3)*Math.cos(z*14-time*.8))*.0012*edge);
      }
      attribute.needsUpdate=true;waterGeometry.computeVertexNormals();
    }
    // Until the water reaches the tap, its stream meets the sloping ceramic wall.
    const impactHeight=Math.max(height,.23);
    stream.visible=flow==='filling'&&outlet==='tap';stream.position.y=(.755+impactHeight)/2;stream.scale.y=.755-impactHeight;
    const impactX=.68,impactZ=-.22,maxRipple=.025;
    ripples.forEach((ring,index)=>{
      const age=motion.matches?.35:(time*.7+index/3)%1;
      ring.visible=stream.visible&&height>.30;ring.position.set(impactX,height+.0018,impactZ);ring.scale.setScalar(.006+age*maxRipple);
      (ring.material as THREE.MeshBasicMaterial).opacity=.15*(1-age);
    });
    drain.position.y=flow==='draining'?.141:.133;
    shower.update(time,height,flow==='filling'&&outlet!=='tap'?outlet:null,motion.matches);
  }
  const snapshot=()=>({level:+level.toFixed(4),percent:Math.round(level*100),flow,outlet,color,waterVisible:water.visible,waterHeight:group.position.y+water.position.y,waterRadius:[water.scale.x,water.scale.z],rimHeight:.63,streamVisible:stream.visible,shower:shower.getSnapshot(),reducedMotion:motion.matches,disposed});
  const setFlow=(value:CityBathFlow)=>{if(disposed)return;flow=value==='filling'&&level>=1||value==='draining'&&level<=0?'idle':value;draw(lastTime??0);notify();};
  draw(0);
  return {group,water,fill:()=>{outlet='tap';setFlow('filling');},shower:(value:CityShowerOutlet)=>{outlet=value;setFlow('filling');},drain:()=>setFlow('draining'),stop:()=>setFlow('idle'),
    setColor(value:string){if(disposed||!/^#[0-9a-f]{6}$/i.test(value))return;color=value.toLowerCase();waterMaterial.color.set(color);writeLocalStorage(COLOR_KEY,color);notify();},
    getSnapshot:snapshot,subscribe(fn:()=>void){listeners.add(fn);return()=>{listeners.delete(fn);};},
    update(time:number){
      if(disposed)return;const dt=lastTime===undefined?0:Math.max(0,time-lastTime);lastTime=time;
      const previousFlow=flow;
      const fillSeconds=outlet==='rain'?22:outlet==='hand'?30:12;
      level=THREE.MathUtils.clamp(level+(flow==='filling'?dt/fillSeconds:flow==='draining'?-dt/10:0),0,1);
      if(flow==='filling'&&level===1||flow==='draining'&&level===0)flow='idle';
      draw(time);const percent=Math.round(level*100);if(percent!==lastPercent||flow!==previousFlow){lastPercent=percent;notify();}
    },dispose(){disposed=true;listeners.clear();}
  };
}
