import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CityRoundedBoxGeometry} from './osCityGeometry';
import {addCityChairComfortPillow,addCityChairSeam,applyCityChairTextileUV,chairRoundedFace,chairSeamContour,createCityChairTextiles} from './osCityChairTextiles';
import {createCityChairConsoles} from './osCityChairConsoles';

export const CITY_GAMING_CHAIR_RANGES={
  height:{min:.43,max:.58,step:.005,label:'Seat height',unit:'cm',scale:100},
  recline:{min:95,max:145,step:1,label:'Back recline',unit:'°',scale:1},
  swivel:{min:0,max:360,step:1,label:'Swivel',unit:'°',scale:1},
  tilt:{min:-5,max:10,step:1,label:'Seat tilt',unit:'°',scale:1},
  tension:{min:0,max:1,step:.05,label:'Tilt tension',unit:'%',scale:100},
  footrest:{min:0,max:1,step:.05,label:'Footrest extension',unit:'%',scale:100},
  roll:{min:0,max:.60,step:.01,label:'Pull back from desk',unit:'cm',scale:100},
  seatDepth:{min:-.04,max:.04,step:.005,label:'Seat depth',unit:'cm',scale:100},
  headrest:{min:0,max:.08,step:.005,label:'Headrest lift',unit:'cm',scale:100},
  lumbar:{min:0,max:1,step:.05,label:'Lumbar support',unit:'%',scale:100},
  armHeight:{min:.18,max:.32,step:.005,label:'Armrest height',unit:'cm',scale:100},
  armWidth:{min:.33,max:.43,step:.005,label:'Armrest spacing',unit:'cm',scale:200},
  armDepth:{min:-.08,max:.08,step:.005,label:'Armrest slide',unit:'cm',scale:100},
  armAngle:{min:-20,max:20,step:1,label:'Armrest angle',unit:'°',scale:1},
  leftPanel:{min:0,max:1,step:.05,label:'Left console deployment',unit:'%',scale:100},
  rightPanel:{min:0,max:1,step:.05,label:'Right console deployment',unit:'%',scale:100},
  brightness:{min:0,max:1,step:.05,label:'Light brightness',unit:'%',scale:100},
  speed:{min:.2,max:2,step:.1,label:'Rainbow speed',unit:'×',scale:1},
} as const;
export type ChairRange=keyof typeof CITY_GAMING_CHAIR_RANGES;
export type ChairSettings=Record<ChairRange,number>&{lighting:'rainbow'|'fixed'|'off';color:string;tiltLocked:boolean;castersLocked:boolean;ventilation:number;heat:number;massage:boolean};
const defaults:ChairSettings={height:.50,recline:105,swivel:0,tilt:0,tension:.6,footrest:0,roll:.15,seatDepth:0,headrest:.025,lumbar:.45,armHeight:.23,armWidth:.36,armDepth:0,armAngle:0,leftPanel:0,rightPanel:0,brightness:.75,speed:.8,lighting:'rainbow',color:'#8d72ff',tiltLocked:true,castersLocked:true,ventilation:0,heat:0,massage:false};
const storageKey='north-city-felis-chair-v1';
const poseKeys:ChairRange[]=['height','recline','swivel','tilt','footrest','roll','seatDepth','headrest','lumbar','armHeight','armWidth','armDepth','armAngle','leftPanel','rightPanel'];

/** Articulated crystal-frame cat-ear chair; front is local -Z, toward the desk. */
export function createCityGamingChair(colliders:THREE.Box3[],deskObstacles:THREE.Box3[]=[]){
  const group=new THREE.Group();group.name='Workstation · Felis R9 RGB gaming chair';
  let settings={...defaults},saved=false,disposed=false,clock=0,obstructed=false,reduced=false,obstruction:'none'|'desk'|'player'='none';
  function sanitize(input:unknown){
    const result={...defaults};if(!input||typeof input!=='object')return result;const v=input as Record<string,unknown>;
    for(const key of Object.keys(CITY_GAMING_CHAIR_RANGES) as ChairRange[]){const r=CITY_GAMING_CHAIR_RANGES[key];if(typeof v[key]==='number'&&Number.isFinite(v[key]))result[key]=THREE.MathUtils.clamp(v[key] as number,r.min,r.max);}
    for(const key of ['tiltLocked','castersLocked','massage'] as const)if(typeof v[key]==='boolean')result[key]=v[key];
    if(['rainbow','fixed','off'].includes(String(v.lighting)))result.lighting=v.lighting as ChairSettings['lighting'];
    if(typeof v.color==='string'&&/^#[\da-f]{6}$/i.test(v.color))result.color=v.color;
    for(const key of ['heat','ventilation'] as const)if(typeof v[key]==='number'&&Number.isFinite(v[key]))result[key]=Math.round(THREE.MathUtils.clamp(v[key] as number,0,key==='heat'?2:3));
    return result;
  }
  try{const raw=localStorage.getItem(storageKey);if(raw){settings=sanitize(JSON.parse(raw));saved=true;}}catch{/* Storage is optional. */}
  const current={...settings},listeners=new Set<()=>void>();
  const glass=new THREE.MeshPhysicalMaterial({color:'#f2f6fb',metalness:0,roughness:.06,transmission:.90,transparent:true,opacity:.40,thickness:.025,ior:1.47,clearcoat:1,clearcoatRoughness:.08,side:THREE.DoubleSide});
  const chrome=new THREE.MeshStandardMaterial({color:'#c5cdd3',metalness:.92,roughness:.17});
  const graphite=new THREE.MeshPhysicalMaterial({color:'#18222c',metalness:.48,roughness:.38,clearcoat:.24});
  const innerEar=new THREE.MeshPhysicalMaterial({color:'#dfb6cc',roughness:.19,transmission:.65,transparent:true,opacity:.28,thickness:.003,ior:1.46,clearcoat:.8,clearcoatRoughness:.12,side:THREE.DoubleSide});
  const rubber=new THREE.MeshStandardMaterial({color:'#10141c',roughness:.86});
  const {fabric,headFabric,lumbarFabric,seamCord,thread,pillowThread}=createCityChairTextiles();
  const ledUniforms={uTime:{value:0},uMode:{value:1},uColor:{value:new THREE.Color(settings.color)},uBrightness:{value:settings.brightness},uSpeed:{value:settings.speed}};
  const lightPhase=`vec3 chairLightPosition=transformed;
#ifdef USE_INSTANCING
chairLightPosition=(instanceMatrix*vec4(chairLightPosition,1.0)).xyz;
#endif
vPhase=chairLightPosition.y*.69+chairLightPosition.x*.53+chairLightPosition.z*.31;`;
  const lightColor=`uniform float uTime,uMode,uBrightness,uSpeed;uniform vec3 uColor;varying float vPhase;
vec3 chairLightColor(){vec3 c=clamp(abs(fract(vPhase-uTime*.035*uSpeed+vec3(0.,.666667,.333333))*6.-3.)-1.,0.,1.);c=c*c*(3.-2.*c);return uMode>.5?c:uColor;}`;
  const led=new THREE.MeshPhysicalMaterial({color:'#b9c8d4',roughness:.24,metalness:0,clearcoat:.8,clearcoatRoughness:.16});
  led.name='Chair · polished opal RGB diffuser';
  led.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,ledUniforms);
    shader.vertexShader='varying float vPhase;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+lightPhase);
    shader.fragmentShader=lightColor+'\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=mix(chairLightColor(),vec3(1.),.12)*2.4*uBrightness;');
  };
  led.customProgramCacheKey=()=> 'felis-opal-diffuser-v2';
  const halo=new THREE.ShaderMaterial({uniforms:ledUniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
    vertexShader:`varying float vPhase;varying vec3 vGlowNormal,vGlowView;void main(){vec3 transformed=position;${lightPhase}
vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
vec4 viewPosition=modelViewMatrix*p;vGlowNormal=normalMatrix*n;vGlowView=-viewPosition.xyz;gl_Position=projectionMatrix*viewPosition;}`,
    fragmentShader:lightColor+`\nvarying vec3 vGlowNormal,vGlowView;void main(){float softness=pow(max(0.,dot(normalize(vGlowNormal),normalize(vGlowView))),2.);gl_FragColor=vec4(chairLightColor()*.9,.07*softness*uBrightness);}`});
  const part=(parent:THREE.Object3D,name:string,g:THREE.BufferGeometry,m:THREE.Material,p=[0,0,0])=>{const o=new THREE.Mesh(g,m);o.name=name;o.position.fromArray(p);o.castShadow=o.receiveShadow=m!==glass&&m!==led&&m!==halo;parent.add(o);return o;};
  const box=(parent:THREE.Object3D,name:string,s:number[],p:number[],m:THREE.Material,r=.012)=>{
    const geometry=new CityRoundedBoxGeometry(s[0],s[1],s[2],3,r);
    if(m===fabric)applyCityChairTextileUV(geometry);
    return part(parent,name,geometry,m,p);
  };
  const cylinder=(parent:THREE.Object3D,name:string,r0:number,r1:number,h:number,p:number[],m:THREE.Material)=>part(parent,name,new THREE.CylinderGeometry(r0,r1,h,48),m,p);
  const path=(parent:THREE.Object3D,name:string,pts:number[][],radius:number,m:THREE.Material,closed=false)=>part(parent,name,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),closed,'catmullrom',.12),Math.max(48,pts.length*12),radius,12,closed),m);
  const luminous=(parent:THREE.Object3D,name:string,pts:number[][],closed=false)=>{const core=path(parent,name,pts,.0026,led,closed);const glow=path(parent,name+' · optical bloom',pts,.0055,halo,closed);glow.layers.set(1);return core;};
  const beam=(parent:THREE.Object3D,name:string,a:number[],b:number[],width:number,height:number,m:THREE.Material)=>{const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),o=box(parent,name,[width,height,start.distanceTo(end)],start.clone().lerp(end,.5).toArray(),m,Math.min(width,height)*.25);o.lookAt(end);return o;};
  const swivel=new THREE.Group();swivel.name='Chair · swivel assembly';group.add(swivel);
  const seatRig=new THREE.Group();seatRig.name='Chair · gas-lift seat carriage';swivel.add(seatRig);
  const tiltRig=new THREE.Group();tiltRig.name='Chair · synchronous tilt mechanism';seatRig.add(tiltRig);
  const seat=new THREE.Group();seat.name='Chair · sliding seat pan';tiltRig.add(seat);
  const back=new THREE.Group();back.name='Chair · reclining crystal back';back.position.set(0,.035,.22);tiltRig.add(back);
  const head=new THREE.Group();head.name='Chair · adjustable headrest';back.add(head);
  const lumbar=new THREE.Group();lumbar.name='Chair · adjustable lumbar support';back.add(lumbar);
  const arms=[-1,1].map(side=>{const g=new THREE.Group();g.name=side<0?'Chair · left 4D armrest':'Chair · right 4D armrest';tiltRig.add(g);return g;});
  const footrest=new THREE.Group();footrest.name='Chair · retractable footrest';tiltRig.add(footrest);
  // Five clear spokes, internal metal spars, twin rubber casters and rim lights.
  const wheelGeometry=new THREE.CylinderGeometry(.048,.048,.025,32);wheelGeometry.rotateZ(Math.PI/2);
  const wheelHubGeometry=new THREE.CylinderGeometry(.025,.025,.027,24);wheelHubGeometry.rotateZ(Math.PI/2);
  const wheels=new THREE.InstancedMesh(wheelGeometry,rubber,10),hubs=new THREE.InstancedMesh(wheelHubGeometry,chrome,10),wheelLeds=new THREE.InstancedMesh(new THREE.TorusGeometry(.033,.002,6,32),led,10),dummy=new THREE.Object3D();
  wheels.name='Chair · ten soft twin-caster wheels';hubs.name='Chair · caster axle hubs';wheelLeds.name='Chair · illuminated caster rings';wheels.castShadow=wheels.receiveShadow=true;group.add(wheels,hubs,wheelLeds);
  const brakes:THREE.Mesh[]=[];
  for(let i=0;i<5;i++){
    const a=i/5*Math.PI*2+.2,px=Math.sin(a)*.40,pz=Math.cos(a)*.40;
    beam(group,'Chair · crystal five-star spoke',[Math.sin(a)*.04,.19,Math.cos(a)*.04],[px,.114,pz],.080,.044,glass);
    beam(group,'Chair · titanium spoke spar',[Math.sin(a)*.045,.181,Math.cos(a)*.045],[px,.108,pz],.025,.018,chrome);
    luminous(group,'Chair · base RGB channel',[[Math.sin(a)*.07,.213,Math.cos(a)*.07],[Math.sin(a)*.24,.173,Math.cos(a)*.24],[px,.14,pz]]);
    cylinder(group,'Chair · caster swivel bearing',.019,.019,.043,[px,.103,pz],chrome);
    brakes.push(box(group,'Chair · wheel brake caliper',[.055,.014,.045],[px,.098,pz],graphite,.004));
    for(let j=0;j<2;j++){
      dummy.position.set(px+Math.cos(a)*(j?-.025:.025),.050,pz-Math.sin(a)*(j?-.025:.025));dummy.rotation.set(0,-a,0);dummy.scale.set(1,1,1);dummy.updateMatrix();wheels.setMatrixAt(i*2+j,dummy.matrix);hubs.setMatrixAt(i*2+j,dummy.matrix);
      dummy.position.add(new THREE.Vector3(Math.cos(a)*(j?-.014:.014),0,-Math.sin(a)*(j?-.014:.014)));dummy.rotation.set(0,Math.PI/2-a,0);dummy.updateMatrix();wheelLeds.setMatrixAt(i*2+j,dummy.matrix);
    }
  }
  cylinder(group,'Chair · gas cylinder housing',.047,.056,.11,[0,.215,0],graphite);
  const piston=cylinder(group,'Chair · polished gas-lift piston',.028,.028,1,[0,.4,0],chrome);
  const liftCollar=cylinder(group,'Chair · illuminated gas-lift collar',.050,.050,.014,[0,.363,0],led);
  box(tiltRig,'Chair · tilt gearbox',[.28,.085,.29],[0,-.09,.035],graphite,.02);
  const tensionDial=cylinder(tiltRig,'Chair · tilt tension dial',.040,.040,.028,[.16,-.095,-.04],rubber);tensionDial.rotation.z=Math.PI/2;
  beam(tiltRig,'Chair · gas-lift paddle',[.14,-.08,0],[.28,-.065,-.08],.024,.014,chrome);
  box(seat,'Chair · crystal seat cradle',[.65,.075,.64],[0,-.035,-.015],glass,.032);
  box(seat,'Chair · dark suspended seat pan',[.56,.033,.55],[0,-.012,-.02],graphite,.025);
  box(seat,'Chair · contoured central seat cushion',[.43,.125,.53],[0,.052,-.025],fabric,.058);
  for(const side of [-1,1]){const bolster=box(seat,'Chair · raised seat side bolster',[.12,.14,.52],[side*.247,.077,-.012],fabric,.055);bolster.rotation.z=side*.12;}
  luminous(seat,'Chair · seat perimeter RGB',[[-.303,-.015,-.29],[-.315,-.015,.25],[.315,-.015,.25],[.303,-.015,-.29],[0,-.015,-.322]],true);
  addCityChairSeam(seat,'Chair · seat upholstery',chairSeamContour(.36,.46,.025,0,-.025),(x,z)=>new THREE.Vector3(x,.052-chairRoundedFace(.43,.53,.125,.058,x,z+.025),z),new THREE.Vector3(0,1,0),seamCord,thread);
  // Bevelled hollow back and cat ears have real thickness, polished edges and
  // internal circuit paths, rather than a flat billboard or a wire silhouette.
  const outline=[[-.25,.02],[-.34,.16],[-.28,.41],[-.39,.69],[-.35,.84],[-.23,1.00],[.23,1.00],[.35,.84],[.39,.69],[.28,.41],[.34,.16],[.25,.02]];
  const framedShape=(name:string,outer:number[][],inner:number[][],depth:number)=>{
    const shape=new THREE.Shape(outer.map(p=>new THREE.Vector2(...p)));shape.closePath();const hole=new THREE.Path(inner.map(p=>new THREE.Vector2(...p)));hole.closePath();shape.holes.push(hole);
    return part(back,name,new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.005,bevelThickness:.005,curveSegments:12}),glass,[0,0,.015]);
  };
  framedShape('Chair · bevelled transparent back frame',outline,outline.map(([x,y])=>[x*.78,.05+y*.89]),.045);
  path(back,'Chair · polished back frame edge',outline.map(([x,y])=>[x,y,.014]),.005,chrome,true);
  luminous(back,'Chair · back RGB light guide',outline.map(([x,y])=>[x*.91,.023+y*.95,.003]),true);
  luminous(back,'Chair · rear RGB light guide',outline.map(([x,y])=>[x*.91,.023+y*.95,.071]),true);
  const backPad=box(back,'Chair · breathable segmented back pad',[.40,.64,.10],[0,.50,.025],fabric,.045),padPositions=backPad.geometry.attributes.position,padNormals=backPad.geometry.attributes.normal;
  for(let i=0;i<padPositions.count;i++){
    const x=padPositions.getX(i),y=padPositions.getY(i),z=padPositions.getZ(i),front=Math.max(0,-padNormals.getZ(i)),u=x/.20,v=y/.32;
    const bulge=.018*Math.max(0,1-u*u)*Math.max(0,1-v*v);padPositions.setZ(i,z-bulge*front);
    const n=new THREE.Vector3(padNormals.getX(i)+.9*x*Math.max(0,1-v*v)*front,padNormals.getY(i)+.3515625*y*Math.max(0,1-u*u)*front,padNormals.getZ(i)).normalize();padNormals.setXYZ(i,n.x,n.y,n.z);
  }
  backPad.geometry.computeBoundingBox();backPad.geometry.computeBoundingSphere();
  for(const side of [-1,1]){const sidePad=box(back,'Chair · contoured back side bolster',[.085,.52,.10],[side*.18,.49,-.012],fabric,.04);sidePad.rotation.z=side*-.045;}
  box(back,'Chair · upper shoulder pad',[.45,.17,.085],[0,.80,.019],fabric,.04);
  box(head,'Chair · memory-foam head pillow',[.33,.205,.125],[0,.932,-.025],fabric,.052);
  box(head,'Chair · integrated cat-ear mounting bridge',[.34,.024,.030],[0,1.008,.047],graphite,.008);
  box(lumbar,'Chair · memory-foam lumbar pillow',[.37,.20,.13],[0,.27,-.045],fabric,.055);
  addCityChairSeam(back,'Chair · backrest upholstery',chairSeamContour(.322,.548,.026,0,.513),(x,y)=>{
    const face=chairRoundedFace(.40,.64,.10,.045,x,y-.5),front=Math.min(1,Math.max(0,(-face-.005)/.045));
    return new THREE.Vector3(x,y,.025+face-.018*Math.max(0,1-(x/.20)**2)*Math.max(0,1-((y-.5)/.32)**2)*front);
  },new THREE.Vector3(0,0,-1),seamCord,thread);
  addCityChairSeam(head,'Chair · structural headrest',chairSeamContour(.28,.165,.028,0,.932),(x,y)=>new THREE.Vector3(x,y,-.025+chairRoundedFace(.33,.205,.125,.052,x,y-.932)),new THREE.Vector3(0,0,-1),seamCord,thread);
  box(head,'Chair · head pillow retention band',[.024,.19,.006],[0,.932,-.090],fabric,.002);
  addCityChairComfortPillow(head,'Chair · oatmeal neck comfort pillow',.245,.136,.080,[0,.932,-.127],-.045,headFabric,pillowThread);
  addCityChairComfortPillow(lumbar,'Chair · lavender waist comfort pillow',.310,.170,.108,[0,.27,-.164],.035,lumbarFabric,pillowThread);
  box(back,'Chair · rear carbon service spine',[.27,.43,.018],[0,.43,.085],graphite,.025);
  for(const side of [-1,1])path(back,'Chair · rear etched service circuit',[[side*.11,.26,.096],[side*.09,.28,.096],[side*.09,.46,.096],[side*.035,.52,.096],[side*.035,.60,.096]],.0012,chrome);
  for(const side of [-1,1]){
    // Compact feline triangles are mounted to the headrest, so their overlap
    // and spacing remain natural throughout its full height adjustment.
    const ear=new THREE.Shape();ear.moveTo(side*.054,.984);
    ear.lineTo(side*.194,1.164);ear.lineTo(side*.264,.981);
    ear.quadraticCurveTo(side*.168,.962,side*.054,.984);ear.closePath();
    const inset=new THREE.Path();inset.moveTo(side*.101,1.005);
    inset.lineTo(side*.189,1.120);inset.lineTo(side*.233,1.003);
    inset.quadraticCurveTo(side*.167,.994,side*.101,1.005);inset.closePath();
    ear.holes.push(inset);
    part(head,'Chair · integrated triangular crystal cat ear',new THREE.ExtrudeGeometry(ear,{depth:.028,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.0016,bevelThickness:.0025,curveSegments:16}),glass,[0,0,.020]);
    // Preserve the actual corners in the light/edge paths as well as the shell.
    const earEdge=(name:string,contour:THREE.Path,radius:number,material:THREE.Material,z:number)=>{
      const points=contour.getPoints(16).map(p=>new THREE.Vector3(p.x,p.y,z));
      const curve=new THREE.CurvePath<THREE.Vector3>();
      for(let i=1;i<points.length;i++)curve.add(new THREE.LineCurve3(points[i-1],points[i]));
      return part(head,name,new THREE.TubeGeometry(curve,128,radius,12,true),material);
    };
    earEdge('Chair · pointed polished cat-ear edge',ear,.0024,chrome,.017);
    earEdge('Chair · triangular cat-ear RGB',inset,.0026,led,.014);
    earEdge('Chair · triangular cat-ear RGB optical bloom',inset,.0055,halo,.014).layers.set(1);
    const innerShape=new THREE.Shape(inset.getPoints(16));
    part(head,'Chair · triangular rose inner-ear panel',new THREE.ExtrudeGeometry(innerShape,{depth:.003,bevelEnabled:true,bevelSize:.001,bevelThickness:.001,bevelSegments:2,steps:1,curveSegments:16}),innerEar,[0,0,.032]);
    path(back,'Chair · etched side circuit',[[side*.265,.10,.066],[side*.295,.17,.066],[side*.239,.39,.066],[side*.338,.68,.066],[side*.302,.80,.066]],.0012,chrome);
    const hinge=cylinder(tiltRig,'Chair · recline hinge motor',.063,.063,.038,[side*.30,.03,.22],graphite);hinge.rotation.z=Math.PI/2;
    const cap=part(tiltRig,'Chair · hinge titanium cap',new THREE.TorusGeometry(.042,.005,8,40),chrome,[side*.323,.03,.22]);cap.rotation.y=Math.PI/2;
    for(const [x,y] of [[side*.275,.145],[side*.335,.72],[side*.20,.978]]){const screw=cylinder(back,'Chair · visible crystal-frame fastener',.0075,.0075,.012,[x,y,.006],chrome);screw.rotation.x=Math.PI/2;path(back,'Chair · recessed fastener slot',[[x-.0035,y,-.0006],[x+.0035,y,-.0006]],.0007,graphite);}
  }
  const badgeCanvas=document.createElement('canvas');badgeCanvas.width=768;badgeCanvas.height=256;const badgeInk=badgeCanvas.getContext('2d')!;
  badgeInk.fillStyle='#101a24';badgeInk.fillRect(0,0,768,256);badgeInk.strokeStyle='#97d8e6';badgeInk.lineWidth=8;badgeInk.strokeRect(12,12,744,232);badgeInk.fillStyle='#adebf2';badgeInk.textAlign='center';badgeInk.font='600 65px monospace';badgeInk.fillText('FELIS // R9',384,117);badgeInk.font='31px monospace';badgeInk.fillStyle='#d3b7ee';badgeInk.fillText('CRYSTAL  /  ERGO CORE',384,184);
  const badgeTexture=new THREE.CanvasTexture(badgeCanvas);badgeTexture.colorSpace=THREE.SRGBColorSpace;badgeTexture.anisotropy=4;
  const badgeMaterial=new THREE.MeshStandardMaterial({map:badgeTexture,roughness:.35,metalness:.2,emissive:'#73aab8',emissiveIntensity:.1});
  const frontBadge=part(back,'Chair · front identity badge',new THREE.PlaneGeometry(.265,.088),badgeMaterial,[0,.722,-.029]);frontBadge.rotation.y=Math.PI;
  part(back,'Chair · rear identity badge',new THREE.PlaneGeometry(.265,.088),badgeMaterial,[0,.72,.085]);
  const armPads:THREE.Group[]=[],armPosts:THREE.Mesh[]=[];
  for(const [i,arm] of arms.entries()){
    const side=i?1:-1;
    armPosts.push(box(arm,'Chair · telescoping armrest post',[.040,1,.046],[0,0,.05],chrome,.008));
    box(arm,'Chair · crystal armrest sleeve',[.070,.12,.075],[0,.06,.05],glass,.012);
    const pad=new THREE.Group();pad.name='Chair · sliding rotating arm pad';arm.add(pad);armPads.push(pad);
    box(pad,'Chair · crystal armrest deck',[.13,.044,.37],[0,0,-.055],glass,.02);
    box(pad,'Chair · soft armrest contact pad',[.098,.025,.30],[0,.031,-.055],fabric,.012);
    addCityChairSeam(pad,'Chair · armrest upholstery',chairSeamContour(.074,.262,.014,0,-.055),(x,z)=>new THREE.Vector3(x,.031-chairRoundedFace(.098,.30,.025,.012,x,z+.055),z),new THREE.Vector3(0,1,0),seamCord,thread);
    luminous(pad,'Chair · armrest RGB',[[side*.056,.002,-.22],[side*.060,.002,.115],[-side*.056,.002,.115],[-side*.056,.002,-.22]],true);
  }
  const consoles=createCityChairConsoles(armPads,{glass,chrome,graphite,rubber,led,halo},{settings:()=>settings,set:setSettings,preset,changed:()=>notify()});
  const footRails=[-1,1].map(side=>box(tiltRig,'Chair · telescoping footrest rail',[.023,.024,1],[side*.16,-.12,-.22],chrome,.004));
  box(footrest,'Chair · crystal footrest shell',[.43,.045,.25],[0,0,0],glass,.018);
  box(footrest,'Chair · upholstered footrest pad',[.39,.06,.22],[0,.045,0],fabric,.028);
  addCityChairSeam(footrest,'Chair · footrest upholstery',chairSeamContour(.35,.18,.020),(x,z)=>new THREE.Vector3(x,.045-chairRoundedFace(.39,.22,.06,.028,x,z),z),new THREE.Vector3(0,1,0),seamCord,thread);
  luminous(footrest,'Chair · footrest RGB',[[-.20,.004,-.11],[.20,.004,-.11],[.20,.004,.11],[-.20,.004,.11]],true);
  // Ventilated seat uses an actual quiet rotating impeller under the open pan.
  const fan=new THREE.Group();fan.name='Chair · seat ventilation impeller';tiltRig.add(fan);fan.position.set(0,-.145,-.06);
  for(let i=0;i<5;i++){const blade=box(fan,'Chair · ventilation blade',[.11,.007,.027],[0,0,0],graphite,.005);blade.position.set(Math.cos(i/5*Math.PI*2)*.05,0,Math.sin(i/5*Math.PI*2)*.05);blade.rotation.y=-i/5*Math.PI*2+.4;blade.castShadow=false;}
  const comfortIndicator=new THREE.MeshStandardMaterial({color:'#90a7b6',emissive:'#73dfe4',emissiveIntensity:.15,roughness:.4});
  box(tiltRig,'Chair · comfort-system status light',[.055,.008,.004],[.21,-.058,-.28],comfortIndicator,.002);
  // Merge repeated static parts per moving parent and material. Articulated
  // groups retain their transforms; neon keeps one shared animation clock.
  function batch(parent:THREE.Object3D){
    for(const child of [...parent.children])if(child instanceof THREE.Group)batch(child);
    const batches=new Map<THREE.Material,THREE.Mesh[]>();
    for(const o of parent.children)if(o instanceof THREE.Mesh&&!(o instanceof THREE.InstancedMesh)&&!o.userData.chairArticulated&&o.material!==badgeMaterial&&!['Chair · polished gas-lift piston','Chair · illuminated gas-lift collar','Chair · tilt tension dial','Chair · wheel brake caliper','Chair · telescoping armrest post','Chair · telescoping footrest rail'].includes(o.name)){
      const m=o.material as THREE.Material,list=batches.get(m)??[];list.push(o);batches.set(m,list);
    }
    for(const [material,list] of batches){if(list.length<2)continue;const geometries=list.map(o=>{o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():new THREE.BufferGeometry().copy(o.geometry);g.applyMatrix4(o.matrix);return g;});const merged=mergeGeometries(geometries,false);geometries.forEach(g=>g.dispose());if(!merged)continue;
      const mesh=new THREE.Mesh(merged,material);mesh.name='Chair · '+parent.name+' material batch';mesh.castShadow=list.some(o=>o.castShadow);mesh.receiveShadow=list.some(o=>o.receiveShadow);if(material===halo)mesh.layers.set(1);parent.add(mesh);for(const o of list){o.geometry.dispose();o.removeFromParent();}
    }
  }
  batch(group);
  const physicalParts:THREE.Mesh[]=[],deskBounds=deskObstacles.map(b=>b.clone().expandByScalar(.003)),partBounds=new THREE.Box3(),triangle=new THREE.Triangle();
  seatRig.traverse(o=>{if(o instanceof THREE.Mesh&&o.material!==led&&o.material!==halo)physicalParts.push(o);});
  function hitsDesk(){
    for(const mesh of physicalParts){
      let visible=true;for(let p:THREE.Object3D|null=mesh;p&&p!==seatRig;p=p.parent)if(!p.visible){visible=false;break;}if(!visible)continue;
      partBounds.setFromObject(mesh);
      for(const box of deskBounds){if(!partBounds.intersectsBox(box))continue;const a=mesh.geometry.attributes.position,ix=mesh.geometry.index;
        for(let k=0;k<(ix?.count??a.count);k+=3){triangle.a.fromBufferAttribute(a,ix?ix.getX(k):k).applyMatrix4(mesh.matrixWorld);triangle.b.fromBufferAttribute(a,ix?ix.getX(k+1):k+1).applyMatrix4(mesh.matrixWorld);triangle.c.fromBufferAttribute(a,ix?ix.getX(k+2):k+2).applyMatrix4(mesh.matrixWorld);if(box.intersectsTriangle(triangle))return true;}
      }
    }
    return false;
  }
  const baseCollider=new THREE.Box3(),bodyCollider=new THREE.Box3();colliders.push(baseCollider,bodyCollider);
  function pose(){
    group.position.set(0,0,4.48-current.roll);swivel.rotation.y=Math.PI+THREE.MathUtils.degToRad(current.swivel);seatRig.position.y=current.height-.115;
    tiltRig.rotation.x=THREE.MathUtils.degToRad(current.tilt+(!settings.tiltLocked&&!reduced?Math.sin(clock*1.5)*(1-settings.tension)*3:0));
    seat.position.z=-current.seatDepth;back.rotation.x=THREE.MathUtils.degToRad(current.recline-90);
    head.position.y=current.headrest;lumbar.position.set(0,(current.lumbar-.5)*.035,-current.lumbar*.035);
    for(let i=0;i<2;i++){arms[i].position.x=(i?1:-1)*current.armWidth;const armTop=current.armHeight+.115;armPads[i].position.set(0,armTop,-current.armDepth);armPads[i].rotation.y=THREE.MathUtils.degToRad((i?1:-1)*current.armAngle);armPosts[i].position.y=armTop/2;armPosts[i].scale.y=armTop;}
    consoles.pose(current);
    footrest.position.set(0,-.105,-.25-current.footrest*.54);footrest.visible=current.footrest>.01;
    for(const rail of footRails){rail.position.z=-.18-current.footrest*.27;rail.scale.z=.12+current.footrest*.54;}
    piston.position.y=(.25+current.height-.160)/2;piston.scale.y=current.height-.160-.25;liftCollar.position.y=current.height-.190;
    tensionDial.rotation.x=settings.tension*Math.PI*2;for(const brake of brakes)brake.rotation.x=settings.castersLocked?.25:-.35;
    group.updateMatrixWorld(true);baseCollider.set(new THREE.Vector3(-.435,.002,group.position.z-.435),new THREE.Vector3(.435,.235,group.position.z+.435));bodyCollider.setFromObject(seatRig);
  }
  const notify=()=>{consoles.refresh();listeners.forEach(fn=>fn());};
  const applyLighting=()=>{ledUniforms.uTime.value=clock;ledUniforms.uMode.value=settings.lighting==='rainbow'?1:0;ledUniforms.uColor.value.set(settings.color);ledUniforms.uBrightness.value=settings.lighting==='off'?0:settings.brightness;ledUniforms.uSpeed.value=settings.speed;};
  const persist=()=>{try{localStorage.setItem(storageKey,JSON.stringify(settings));saved=true;}catch{/* Optional storage. */}};
  function setSettings(change:Partial<ChairSettings>){if(disposed)return;if(settings.castersLocked&&change.roll!==undefined&&change.castersLocked!==false)change={...change,roll:settings.roll};settings=sanitize({...settings,...change});applyLighting();persist();notify();}
  function preset(name:'focus'|'relax'|'reset'){
    if(disposed)return;
    const lighting={lighting:settings.lighting,color:settings.color,brightness:settings.brightness,speed:settings.speed};
    settings=name==='reset'?{...defaults}:name==='focus'?{...settings,height:.50,recline:100,tilt:0,tiltLocked:true,footrest:0,swivel:0,roll:.15,castersLocked:true}:{...settings,recline:135,tilt:4,tiltLocked:true,footrest:1,swivel:0,roll:.30,castersLocked:true};
    if(name!=='reset')Object.assign(settings,lighting);applyLighting();persist();notify();
  }
  function intersectsPlayer(b:THREE.Box3,p:{x:number;y:number;z:number}){const x=THREE.MathUtils.clamp(p.x,b.min.x,b.max.x),z=THREE.MathUtils.clamp(p.z,b.min.z,b.max.z);return b.max.y>p.y-1.65+.05&&b.min.y<p.y-.15&&(x-p.x)**2+(z-p.z)**2<.24**2;}
  function update(dt:number,listener?:{x:number;y:number;z:number},reducedMotion=false){
    if(disposed)return false;reduced=reducedMotion;const step=Math.max(0,Math.min(dt,.05));if(!reducedMotion)clock+=step;
    consoles.update(dt);
    const before={...current},oldBounds=bodyCollider.clone(),wasObstruction=obstruction;let moving=false;
    for(const key of poseKeys){current[key]=reducedMotion?settings[key]:THREE.MathUtils.damp(current[key],settings[key],7,step);if(Math.abs(current[key]-settings[key])<.0001)current[key]=settings[key];if(current[key]!==before[key])moving=true;}
    const rocking=!settings.tiltLocked&&!reducedMotion;
    if(moving||rocking){
      pose();obstruction='none';
      if(hitsDesk()){
        // Let an unlocked chair roll clear while its back/arms wait for room.
        const roll=current.roll;Object.assign(current,before);current.roll=roll;pose();if(hitsDesk()){current.roll=before.roll;pose();}obstruction='desk';
      }
      if(moving&&listener&&intersectsPlayer(bodyCollider,listener)&&!intersectsPlayer(oldBounds,listener)){Object.assign(current,before);pose();obstruction='player';}
      obstructed=obstruction!=='none';
    }
    applyLighting();
    if(settings.ventilation&&!reducedMotion)fan.rotation.y+=step*settings.ventilation*8;
    comfortIndicator.emissive.set(settings.heat?'#ff9168':settings.ventilation?'#72e0eb':'#8e91bd');comfortIndicator.emissiveIntensity=.12+(settings.heat+settings.ventilation)*.10+(settings.massage?(reducedMotion?.2:.2+.12*Math.sin(clock*5)):0);
    if(wasObstruction!==obstruction||moving&&!poseKeys.some(k=>current[k]!==settings[k]))notify();
    return poseKeys.some(k=>current[k]!==before[k]);
  }
  function getSnapshot(){return{model:'Felis R9 · crystal cat-ear gaming chair',settings:{...settings},actual:Object.fromEntries(poseKeys.map(k=>[k,+current[k].toFixed(5)])),position:group.position.toArray(),transitioning:poseKeys.some(k=>current[k]!==settings[k]),obstructed,obstruction,saved,reducedMotion:reduced,lightTime:+clock.toFixed(4),lighting:settings.lighting,renderedBrightness:ledUniforms.uBrightness.value,currentColor:'#'+(settings.lighting==='rainbow'?new THREE.Color().setHSL(THREE.MathUtils.euclideanModulo(-clock*.035*settings.speed,1),1,.5):new THREE.Color(settings.color)).getHexString(),collider:{min:bodyCollider.min.toArray(),max:bodyCollider.max.toArray()},features:['Gas lift','95–145° recline','360° swivel','Synchronous tilt and tension','4D armrests','Seat-depth slider','Headrest and lumbar adjustment','Retractable footrest','Twin-wheel caster brakes','Seat ventilation','Heated cushion','Lumbar massage','Rainbow or fixed RGB lighting','Woven upholstery and double stitching','Neck and waist comfort pillows','RGB suspension panels']};}
  function getSeatView(){group.updateMatrixWorld(true);return{position:back.localToWorld(new THREE.Vector3(0,.82,-.20-current.seatDepth)),forward:new THREE.Vector3(0,0,-1).transformDirection(back.matrixWorld)};}
  pose();if(hitsDesk()){for(const key of poseKeys){current[key]=defaults[key];settings[key]=defaults[key];}pose();persist();}update(0);
  return{group,pickRoot:group,setSettings,preset,getSnapshot,getSeatView,update,getConsoleState:consoles.getState,getConsoleHit:consoles.hitAction,activateConsoleAction:consoles.activate,connectConsoleWorkspace:consoles.connectWorkspace,getConsoleActionValue:consoles.actionValue,subscribe:(fn:()=>void)=>{listeners.add(fn);return()=>listeners.delete(fn);},dispose:()=>{
    if(disposed)return;disposed=true;consoles.dispose();listeners.clear();const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>(),ts=new Set<THREE.Texture>();group.traverse(o=>{if(o instanceof THREE.Mesh){if(o instanceof THREE.InstancedMesh)o.dispose();gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);Object.values(m).forEach(v=>{if(v instanceof THREE.Texture)ts.add(v);});}}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());for(const c of [baseCollider,bodyCollider]){const i=colliders.indexOf(c);if(i>=0)colliders.splice(i,1);}group.removeFromParent();
  }};
}
export type CityGamingChair=ReturnType<typeof createCityGamingChair>;
