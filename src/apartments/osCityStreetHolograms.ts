import * as THREE from 'three';
import {getCityWeatherPreset,type OsCityWeather,type CityTimeOfDay,type CitySeason} from './osCityWeather';

export const CITY_STREET_PROJECTIONS=[
  {id:'celestial-koi',name:'Celestial koi',asset:'celestial-koi-v1.png',position:[-.25,3.35,-35],width:3.5,height:5.7,yaw:.22,color:'#6cdfff'},
  {id:'celestial-moth',name:'Celestial moth',asset:'celestial-moth-v1.png',position:[-5.35,1.35,-49],width:3.8,height:5.9,yaw:-.18,color:'#f8a0db'},
] as const;

/** Detailed alpha artwork on curved, independently deforming world-space light volumes. */
export function createCityStreetHolograms(){
  const group=new THREE.Group();group.name='North City · celestial street projections';
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)'),time={value:0},fog={value:.011},power={value:.8};
  let disposed=false,lastElapsed=0,clock=0;
  const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
  const ownGeometry=<T extends THREE.BufferGeometry>(g:T)=>{geometries.add(g);return g;};
  const ownMaterial=<T extends THREE.Material>(m:T)=>{materials.add(m);m.addEventListener('dispose',()=>{disposed=true;});return m;};
  const figures=CITY_STREET_PROJECTIONS.map(p=>({id:p.id,name:p.name,status:'loading',position:[...p.position] as number[],width:p.width,height:p.height,yaw:p.yaw,asset:'/apartments/assets/north-city/street-holograms/'+p.asset}));
  const snapshot={count:2,style:'Celestial koi and moth · detailed translucent light sculptures',time:0,reducedMotion:motion.matches,brightness:power.value,fog:fog.value,yaw:[] as number[],sway:[] as number[][],deformationProbe:[] as number[][],figures};
  group.userData.holograms=snapshot;
  const roots:THREE.Group[]=[];
  const ready=CITY_STREET_PROJECTIONS.map((p,index)=>{
    const phase=index*2.17,root=new THREE.Group();root.name='Street hologram · '+p.name;root.position.fromArray(p.position);root.rotation.y=p.yaw;group.add(root);roots.push(root);
    const material=ownMaterial(new THREE.ShaderMaterial({
      uniforms:{uArtwork:{value:null},uTime:time,uFog:fog,uPower:power,uPhase:{value:phase},uVariant:{value:index}},
      vertexShader:`
        uniform float uTime,uPhase,uVariant;varying vec2 vUv;varying float vDistance;
        void main(){
          vUv=uv;vec3 p=position;float tail=pow(1.0-uv.y,1.8);
          if(uVariant<.5){
            p.x+=tail*.14*sin(uTime*.65+uv.y*8.0+uPhase);
            p.z+=.13*sin(uv.x*3.14159)+tail*.065*cos(uTime*.53+uv.y*6.0+uPhase);
          }else{
            float wing=pow(abs(uv.x-.5)*2.0,1.5);
            p.z+=.23*wing*sin(uTime*.52+uPhase)+.075*sin(uv.x*3.14159);
            p.x+=(uv.x-.5)*.035*sin(uTime*.52+uPhase)+tail*.055*sin(uTime*.45+uv.y*7.0);
          }
          vec4 view=modelViewMatrix*vec4(p,1.0);vDistance=length(view.xyz);gl_Position=projectionMatrix*view;
        }`,
      fragmentShader:`
        uniform sampler2D uArtwork;uniform float uTime,uFog,uPower,uPhase;
        varying vec2 vUv;varying float vDistance;
        void main(){
          vec4 art=texture2D(uArtwork,vUv);
          if(art.a<.003)discard;
          vec2 pixel=vec2(1.0/1024.0,1.0/1536.0)*1.6;
          vec3 dx=texture2D(uArtwork,vUv+vec2(pixel.x,0.0)).rgb-texture2D(uArtwork,vUv-vec2(pixel.x,0.0)).rgb;
          vec3 dy=texture2D(uArtwork,vUv+vec2(0.0,pixel.y)).rgb-texture2D(uArtwork,vUv-vec2(0.0,pixel.y)).rgb;
          float contour=smoothstep(.05,.30,max(length(dx),length(dy)));
          float light=max(art.r,max(art.g,art.b));
          float edge=smoothstep(0.0,.008,vUv.x)*smoothstep(0.0,.008,1.0-vUv.x)*smoothstep(0.0,.008,vUv.y)*smoothstep(0.0,.008,1.0-vUv.y);
          float scan=.965+.035*sin(vUv.y*960.0-uTime*2.1+uPhase);
          float sweep=pow(.5+.5*sin(vUv.y*9.0-uTime*.42+uPhase),14.0);
          float mist=exp(-uFog*uFog*vDistance*vDistance);
          float alpha=art.a*(.30+.20*light+.16*contour)*edge*mist*uPower;
          if(alpha<.001)discard;
          gl_FragColor=vec4(art.rgb*(1.15+contour*.12+sweep*.13)*scan,alpha);
          #include <colorspace_fragment>
        }`,
      transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,forceSinglePass:true,blending:THREE.AdditiveBlending,toneMapped:false,
    }));
    const panel=new THREE.Mesh(ownGeometry(new THREE.PlaneGeometry(p.width,p.height,24,48)),material);panel.name='Street projection · '+p.id;panel.layers.set(1);panel.geometry.computeBoundingSphere();panel.geometry.boundingSphere!.radius+=.4;root.add(panel);
    const haloMaterial=ownMaterial(new THREE.MeshBasicMaterial({color:p.color,transparent:true,opacity:.24,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
    for(let i=0;i<2;i++){const ring=new THREE.Mesh(ownGeometry(new THREE.TorusGeometry(.29+i*.12,.009,6,64)),haloMaterial);ring.name='Street hologram · optical halo';ring.rotation.x=Math.PI/2;ring.position.y=-p.height/2-.093+i*.018;ring.layers.set(1);root.add(ring);}
    const loader=new THREE.TextureLoader();
    return loader.loadAsync(figures[index].asset).then(texture=>{
      if(disposed){texture.dispose();return;}
      texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;textures.add(texture);material.uniforms.uArtwork.value=texture;figures[index].status='ready';
    }).catch(error=>{figures[index].status='failed';throw error;});
  });
  const positions:number[]=[],seeds:number[]=[],colors:number[]=[];
  CITY_STREET_PROJECTIONS.forEach((p,index)=>{for(let i=0;i<32;i++){const a=i*2.399963+index;positions.push(p.position[0]+Math.sin(a)*p.width*.29,p.position[1]-p.height/2,p.position[2]+Math.cos(a)*.24);seeds.push((i*.618034)%1,p.height,a);colors.push(...new THREE.Color(p.color).toArray());}});
  const motes=new THREE.Points(ownGeometry(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(positions,3)).setAttribute('aSeed',new THREE.Float32BufferAttribute(seeds,3)).setAttribute('color',new THREE.Float32BufferAttribute(colors,3))),ownMaterial(new THREE.ShaderMaterial({
    uniforms:{uTime:time,uFog:fog,uPower:power},
    vertexShader:`attribute vec3 aSeed,color;uniform float uTime;varying vec3 vColor;varying float vFade,vDistance;
      void main(){float life=fract(aSeed.x+uTime*.026);vec3 p=position;p.y+=life*aSeed.y;p.x+=.07*sin(uTime*.35+aSeed.z);vColor=color;vFade=sin(life*3.14159);vec4 view=modelViewMatrix*vec4(p,1.0);vDistance=length(view.xyz);gl_Position=projectionMatrix*view;gl_PointSize=clamp(75.0/max(1.0,-view.z),1.0,3.0);}`,
    fragmentShader:`uniform float uFog,uPower;varying vec3 vColor;varying float vFade,vDistance;
      void main(){float a=1.0-smoothstep(.03,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(vColor,a*vFade*exp(-uFog*uFog*vDistance*vDistance)*uPower*.30);
      #include <colorspace_fragment>
      }`,
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
  })));motes.name='Street holograms · rising optical motes';motes.layers.set(1);motes.frustumCulled=false;group.add(motes);
  function setWeather(weather:OsCityWeather,timeOfDay:CityTimeOfDay='day',season:CitySeason='summer'){
    fog.value=getCityWeatherPreset(weather,timeOfDay,season).fog;power.value=timeOfDay==='night'?.83:timeOfDay==='day'?1.02:.94;snapshot.brightness=power.value;snapshot.fog=fog.value;
  }
  function update(elapsed:number){
    if(disposed)return;
    const dt=Math.max(0,elapsed-lastElapsed);lastElapsed=elapsed;if(!motion.matches)clock+=dt;time.value=clock;
    roots.forEach((root,i)=>{const p=CITY_STREET_PROJECTIONS[i],phase=i*2.17;root.position.x=p.position[0]+.045*Math.sin(clock*.24+phase);root.position.y=p.position[1]+.045*Math.sin(clock*.31+phase);root.rotation.set(.005*Math.sin(clock*.22+phase),p.yaw+.025*Math.sin(clock*.19+phase),.012*Math.sin(clock*.27+phase));});
    snapshot.time=+clock.toFixed(4);snapshot.reducedMotion=motion.matches;snapshot.yaw=roots.map(r=>+r.rotation.y.toFixed(5));snapshot.sway=roots.map(r=>r.position.toArray().map(n=>+n.toFixed(5)));
    snapshot.deformationProbe=[[.14*Math.sin(clock*.65+.2*8),.065*Math.cos(clock*.53+.2*6)],[.23*Math.sin(clock*.52+2.17),.055*Math.sin(clock*.45+.2*7)]].map(p=>p.map(n=>+n.toFixed(5)));
  }
  update(0);setWeather('rain');
  return{group,ready:Promise.all(ready).then(()=>undefined),snapshot,setWeather,update,dispose:()=>{if(disposed)return;disposed=true;geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());group.removeFromParent();}};
}
