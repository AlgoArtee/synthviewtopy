import * as THREE from 'three';
import { CityRoundedBoxGeometry } from './osCityGeometry';
import { CITY_RADIO_PROGRAMS, createCityRadioAudio } from './osCityRadioAudio';

export const CITY_RADIO_LAYOUT = { x: -3.4, z: 2.98, rotationY: Math.PI / 2, width: 1.06, depth: .84, top: 1.29 };

export function createOsCityRadio() {
  const group=new THREE.Group();group.name='Lounge radio · Nocturne 01';group.position.set(CITY_RADIO_LAYOUT.x,0,CITY_RADIO_LAYOUT.z);group.rotation.y=CITY_RADIO_LAYOUT.rotationY;
  const audio=createCityRadioAudio();
  const pearl=new THREE.MeshStandardMaterial({color:'#dde8ed',metalness:.3,roughness:.28});
  const graphite=new THREE.MeshStandardMaterial({color:'#172634',metalness:.55,roughness:.32});
  const rubber=new THREE.MeshStandardMaterial({color:'#060e17',roughness:.8});
  const metal=new THREE.MeshStandardMaterial({color:'#859fae',metalness:.9,roughness:.23});
  const glow=new THREE.MeshBasicMaterial({color:'#63eaff',toneMapped:false});
  const amber=new THREE.MeshBasicMaterial({color:'#ff9955',toneMapped:false});
  const part=(name:string,geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number)=>{
    const mesh=new THREE.Mesh(geometry,material);mesh.name='Radio · '+name;mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);return mesh;
  };
  const box=(name:string,w:number,h:number,d:number,material:THREE.Material,x:number,y:number,z:number,r=.015)=>part(name,new CityRoundedBoxGeometry(w,h,d,2,r),material,x,y,z);
  // A suspended oval tray repeats the chair's clear bowl, polished lip and white insert.
  const acrylic=new THREE.MeshPhysicalMaterial({color:'#e2eaf1',roughness:.14,metalness:0,transmission:.88,thickness:.028,ior:1.49,transparent:true,opacity:.44,clearcoat:1,clearcoatRoughness:.07,side:THREE.DoubleSide,depthWrite:false});
  const clearRim=new THREE.MeshPhysicalMaterial({color:'#c2cedc',roughness:.12,metalness:.15,transmission:.65,thickness:.015,transparent:true,opacity:.78});
  const shellProfile=[[0,.56],[.27,.56],[.40,.59],[.49,.66],[.52,.72],[.52,.742],[.50,.748],[.485,.724],[.465,.678],[.39,.622],[.26,.592],[0,.592]];
  const shell=part('floating table · moulded acrylic bowl',new THREE.LatheGeometry(shellProfile.map(([r,y])=>new THREE.Vector2(r,y)),72),acrylic,0,0,0);shell.scale.z=.79;shell.castShadow=false;
  const top=part('floating table · clear oval top',new THREE.CylinderGeometry(.505,.505,.022,72),acrylic,0,.747,0);top.scale.z=.79;top.castShadow=false;
  const rim=part('floating table · polished oval lip',new THREE.TorusGeometry(.513,.011,8,96),clearRim,0,.741,0);rim.rotation.x=Math.PI/2;rim.scale.y=.79;rim.castShadow=false;
  const inset=part('floating table · pearl equipment inset',new THREE.CylinderGeometry(.435,.435,.018,64),pearl,0,.753,0);inset.scale.z=.57;
  const underside=part('floating table · recessed suspension disc',new THREE.CylinderGeometry(.25,.22,.025,48),pearl,0,.57,0);underside.scale.z=.79;
  const levitation=part('floating table · cyan suspension seam',new THREE.TorusGeometry(.228,.003,6,64),glow,0,.555,0);levitation.rotation.x=Math.PI/2;levitation.scale.y=.79;
  for(const x of [-.22,.27])box('rubber contact foot',.09,.062,.16,rubber,x,.793,0,.008);

  // One large circular driver balances a tapered, offset control wing. +Z is the front.
  const wedge=(name:string,points:number[][],depth:number,material:THREE.Material,z:number,bevel=.012)=>{
    const shape=new THREE.Shape();shape.moveTo(points[0][0],points[0][1]);points.slice(1).forEach(([x,y])=>shape.lineTo(x,y));shape.closePath();
    return part(name,new THREE.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:true,bevelSegments:3,bevelSize:bevel,bevelThickness:bevel,curveSegments:12}),material,0,0,z);
  };
  const body=wedge('asymmetric pearl control wing',[[-.13,.81],[.35,.824],[.416,.988],[.16,1.147],[-.11,1.115]],.225,pearl,-.115);
  wedge('recessed graphite wing fascia',[[-.08,.841],[.326,.85],[.382,.981],[.15,1.116],[-.08,1.09]],.014,graphite,.116,.007);
  const driver=part('offset cylindrical speaker housing',new THREE.CylinderGeometry(.171,.164,.263,64),pearl,-.22,.988,0);driver.rotation.x=Math.PI/2;
  part('speaker surround',new THREE.TorusGeometry(.141,.012,12,64),rubber,-.22,.988,.144);
  part('speaker cone',new THREE.CircleGeometry(.133,64),rubber,-.22,.988,.145);
  part('speaker diaphragm',new THREE.SphereGeometry(.079,32,16),graphite,-.22,.988,.142).scale.z=.18;
  for(const [angle,length] of [[.12,Math.PI*1.38],[Math.PI*1.57,.72]]){
    const halo=part('broken cyan speaker halo',new THREE.TorusGeometry(.156,.003,8,72,length),glow,-.22,.988,.153);halo.rotation.z=angle;
  }
  part('offset titanium dust cap',new THREE.SphereGeometry(.031,24,12),metal,-.22,.988,.163).scale.z=.24;
  // Instanced grille mesh: tangible speaker texture without hundreds of draw calls.
  const points:THREE.Vector3[]=[];
  for(let row=-11;row<=11;row++)for(let col=-11;col<=11;col++){
    const x=col*.011,y=row*.011;if(Math.hypot(x,y)<.128&&Math.hypot(x,y)>.037)points.push(new THREE.Vector3(-.22+x,.988+y,.159));
  }
  const grille=new THREE.InstancedMesh(new THREE.SphereGeometry(.0019,4,3),metal,points.length),matrix=new THREE.Matrix4();
  points.forEach((point,i)=>{matrix.makeTranslation(point);grille.setMatrixAt(i,matrix);});grille.name='Radio · perforated speaker grilles';group.add(grille);
  box('offset display bezel',.248,.128,.012,rubber,.12,1.008,.141,.012);
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=300;const c=canvas.getContext('2d')!;
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  const screen=part('live program display',new THREE.PlaneGeometry(.232,.109),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}),.12,1.008,.15);
  screen.castShadow=screen.receiveShadow=false;
  for(const x of [.07,.112,.154])box('transport key',.025,.012,.009,metal,x,.905,.145,.003);
  part('secondary micro driver',new THREE.CircleGeometry(.028,32),rubber,.005,.901,.146);
  part('secondary driver rim',new THREE.TorusGeometry(.030,.002,6,32),metal,.005,.901,.148);
  const dial=part('offset volume encoder',new THREE.CylinderGeometry(.032,.032,.025,40),metal,.268,.903,.151);dial.rotation.x=Math.PI/2;
  box('dial index',.003,.013,.002,glow,.268,.922,.165,.001);
  wedge('swept antenna fin',[[-.30,1.122],[-.27,1.27],[-.215,1.282],[-.23,1.12]],.018,metal,-.069,.004);
  const finLight=box('antenna signal inlay',.004,.107,.003,glow,-.265,1.209,-.046,.001);finLight.rotation.z=-.21;
  const status=box('amber status slash',.055,.004,.003,amber,.303,1.056,.13,.001);status.rotation.z=-.56;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');let lastDraw=-1,signature='';
  const update=(time:number)=>{
    // Keep the radio, its feet and the clear table moving as a single assembly.
    group.position.y=reduced.matches?0:Math.sin(time*Math.PI*2/7.6+.65)*.016;
    const state=audio.getSnapshot(),key=state.program+state.playing+state.loading+state.volume;
    if(key===signature&&(!state.playing||reduced.matches||time-lastDraw<.12))return;
    signature=key;lastDraw=time;
    c.fillStyle='#061923';c.fillRect(0,0,640,300);c.fillStyle='#87e9f5';c.font='24px monospace';c.fillText('NOCTURNE / 01',28,40);
    c.fillStyle='#e5faff';c.font='bold 34px sans-serif';c.fillText(CITY_RADIO_PROGRAMS.find(p=>p.id===state.program)!.name,28,95,585);
    c.fillStyle='#ffb070';c.font='22px monospace';c.fillText(state.loading?'TUNING…':state.playing?'HALLOWEEN • ON AIR':'HALLOWEEN • STANDBY',28,135);
    for(let i=0;i<28;i++){const height=state.playing?8+Math.min(1,state.level*9)*(22+55*(.5+.5*Math.sin(time*5+i*.8))):3;c.fillStyle=i>22?'#ff9c60':'#5ce6f3';c.fillRect(29+i*21,242-height,12,height);}
    c.fillStyle='#80b6c5';c.font='20px monospace';c.fillText('SELECT TO TUNE',28,279);c.textAlign='right';c.fillText(state.volume+'%',610,279);c.textAlign='left';texture.needsUpdate=true;
  };
  update(0);
  group.userData.appliance={type:'Asymmetric Halloween stereo radio',size:[.83,.50,.28],position:group.position.toArray(),programs:CITY_RADIO_PROGRAMS.map(p=>p.name)};
  group.userData.table={style:'Floating oval acrylic bowl with pearl insert',size:[CITY_RADIO_LAYOUT.width,.21,CITY_RADIO_LAYOUT.depth],surfaceHeight:.762};
  return {group,audio,update,dispose:audio.dispose,pickRoot:group,pickTarget:body};
}
export type CityRadio=ReturnType<typeof createOsCityRadio>;
