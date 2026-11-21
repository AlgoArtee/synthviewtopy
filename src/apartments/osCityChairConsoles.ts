import * as THREE from 'three';
import {CityRoundedBoxGeometry} from './osCityGeometry';
import type {ChairSettings} from './osCityGamingChair';

export const CITY_CHAIR_CONSOLE_ACTIONS={
  left:[['focus','Focus posture'],['relax','Relax posture'],['massage','Massage'],['ventilation','Seat cooling'],['heat','Seat heating'],['footrest','Footrest'],['tilt','Rocking'],['controls','Full controls']],
  right:[['rgb','RGB mode'],['color','Glow color'],['timer','Focus timer'],['timerReset','Reset timer'],['screens','Desk screens'],['audio','Radio'],['weather','Weather'],['controls','Full controls']],
} as const;
export type ChairConsoleSide='left'|'right';
export type ChairConsoleAction=typeof CITY_CHAIR_CONSOLE_ACTIONS[ChairConsoleSide][number][0]|'deploy';
export type ChairConsoleWorkspace={screens?:()=>void;audio?:()=>void;weather?:()=>void;controls?:()=>void;getStatus?:()=>{screens?:string;radio?:string;weather?:string}};
type ConsolePose={leftPanel:number;rightPanel:number;armHeight:number};
type Materials={glass:THREE.Material;chrome:THREE.Material;graphite:THREE.Material;rubber:THREE.Material;led:THREE.Material;halo:THREE.Material};
const formatTime=(seconds:number)=>{const whole=Math.ceil(seconds);return`${Math.floor(whole/60).toString().padStart(2,'0')}:${(whole%60).toString().padStart(2,'0')}`;};

/** Full-height telescoping side covers rotate into level, usable armrest wings. */
export function createCityChairConsoles(pads:THREE.Group[],materials:Materials,api:{settings:()=>ChairSettings;set:(value:Partial<ChairSettings>)=>void;preset:(value:'focus'|'relax')=>void;changed:()=>void}){
  let workspace:ChairConsoleWorkspace={},remaining=1500,running=false,completed=false,lastSecond=1500,lastAction='Consoles ready',disposed=false,pollTime=0,workspaceStamp='';
  const {glass,chrome,graphite,rubber,led,halo}=materials;
  // Screen glass must not refract another copy of the already visible UI.
  // Keep a faint physical surface highlight without sampling the framebuffer.
  const displayCover=new THREE.MeshPhysicalMaterial({name:'Chair · antireflective display cover',color:'#dce6ee',roughness:.16,metalness:0,transmission:0,thickness:.0015,transparent:true,opacity:.04,clearcoat:.75,clearcoatRoughness:.12,ior:1.47,envMapIntensity:.25,depthWrite:false});
  const part=(parent:THREE.Object3D,name:string,geometry:THREE.BufferGeometry,material:THREE.Material,position=[0,0,0])=>{const m=new THREE.Mesh(geometry,material);m.name=name;m.position.fromArray(position);m.castShadow=m.receiveShadow=material!==glass&&material!==led&&material!==halo;parent.add(m);return m;};
  const box=(p:THREE.Object3D,n:string,s:number[],at:number[],m:THREE.Material,r=.004)=>part(p,n,new CityRoundedBoxGeometry(s[0],s[1],s[2],3,r),m,at);
  const line=(p:THREE.Object3D,n:string,points:number[][],radius:number,m:THREE.Material,closed=false)=>part(p,n,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(v=>new THREE.Vector3(...v)),closed,'catmullrom',.08),Math.max(48,points.length*8),radius,8,closed),m);
  const tile=(index:number)=>({x:42+(index%2)*354,y:194+Math.floor(index/2)*161,w:330,h:142});
  const modules=pads.map((pad,i)=>{
    const side:ChairConsoleSide=i?'right':'left',sign=i?1:-1;
    const hinge=new THREE.Group();hinge.name=`Chair · ${side} folding console`;hinge.position.set(sign*.068,.0295,-.055);hinge.userData.chairConsoleSide=side;pad.add(hinge);
    const face=new THREE.Group();face.name=`Chair · ${side} console surface`;face.rotation.x=-Math.PI/2;hinge.add(face);
    const outline=[[.006,-.154],[.023,-.175],[.238,-.175],[.260,-.152],[.260,.151],[.239,.175],[.022,.175],[.006,.154]].map(([x,y])=>[x*sign,y]);
    const shape=new THREE.Shape(outline.map(v=>new THREE.Vector2(...v)));shape.closePath();
    part(face,'Chair · full-length console chassis',new THREE.ExtrudeGeometry(shape,{depth:.010,bevelEnabled:true,bevelSize:.0025,bevelThickness:.0015,bevelSegments:3,steps:1}),graphite);
    line(face,'Chair · console titanium perimeter',outline.map(([x,y])=>[x,y,.010]),.0018,chrome,true);
    const trim=outline.map(([x,y])=>[sign*.133+(x-sign*.133)*.965,y*.965,.012]);
    line(face,'Chair · console perimeter RGB',trim,.0013,led,true);line(face,'Chair · console soft optical edge',trim,.0027,halo,true).layers.set(1);
    const backing=box(hinge,'Chair · telescopic lower console cover',[1,.007,.296],[0,.003,0],graphite,.003);
    const endCap=box(hinge,'Chair · sliding cover titanium end cap',[.014,.010,.300],[0,.004,0],chrome,.003);
    backing.userData.chairArticulated=endCap.userData.chairArticulated=true;
    const coverRails=[-.129,.129].map(z=>{const rail=box(hinge,'Chair · telescopic cover guide rail',[1,.003,.004],[0,.008,z],chrome,.001);rail.userData.chairArticulated=true;return rail;});
    for(const z of [-.147,.147]){
      const bearing=part(pad,'Chair · console hinge bearing',new THREE.CylinderGeometry(.014,.014,.027,24),graphite,[sign*.068,.0295,-.055+z]);bearing.rotation.x=Math.PI/2;
      const cap=part(pad,'Chair · console hinge titanium cap',new THREE.TorusGeometry(.010,.002,6,24),chrome,[sign*.068,.0295,-.055+z+.014]);
      cap.rotation.y=0;
    }
    const links=[-.105,.105].map(z=>{const mesh=box(pad,'Chair · folding console support strut',[.012,.012,1],[0,0,0],chrome,.003);mesh.userData.chairArticulated=true;return{z,mesh};});
    const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=2048;
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=16;texture.name=`Chair · live ${side} console display`;
    const screenMaterial=new THREE.MeshBasicMaterial({map:texture,toneMapped:false,fog:false});screenMaterial.name=`Chair · ${side} backlit touch display`;
    const screen=part(face,'Chair · live console touch screen',new THREE.PlaneGeometry(.218,.300),screenMaterial,[sign*.133,0,.012]);screen.castShadow=screen.receiveShadow=false;
    const lens=box(face,'Chair · console glass touch lens',[.220,.302,.0015],[sign*.133,0,.0133],displayCover,.001);lens.castShadow=lens.receiveShadow=false;
    for(const [x,y] of [[sign*.018,-.157],[sign*.247,.157]]){
      const screw=part(face,'Chair · console captive fastener',new THREE.CylinderGeometry(.003,.003,.0025,16),chrome,[x,y,.011]);screw.rotation.x=Math.PI/2;
    }
    return{side,sign,hinge,face,backing,endCap,coverRails,links,canvas,texture,actual:0,extension:0};
  });
  function state(){return{focusTimer:{remaining:+remaining.toFixed(2),running,completed,label:formatTime(remaining)},workspace:workspace.getStatus?.()??{},available:{screens:!!workspace.screens,audio:!!workspace.audio,weather:!!workspace.weather},lastAction};}
  function actionValue(action:ChairConsoleAction){
    const s=api.settings(),external=state().workspace;
    switch(action){case'massage':return s.massage?'On':'Off';case'ventilation':return ['Off','Low','Medium','High'][s.ventilation];case'heat':return ['Off','Low','High'][s.heat];case'footrest':return s.footrest>.5?'Extended':'Retracted';case'tilt':return s.tiltLocked?'Locked':'Gentle rocking';case'rgb':return s.lighting;case'color':return s.color.toUpperCase();case'timer':return (running?'Pause · ':completed?'Complete · ':'Start · ')+formatTime(remaining);case'timerReset':return '25 minute session';case'screens':return external.screens??'Unavailable';case'audio':return external.radio??'Open radio';case'weather':return external.weather??'Room conditions';case'controls':return 'Open chair menu';case'focus':return 'Upright + supported';case'relax':return 'Recline + footrest';default:return '';}
  }
  function draw(){
    if(disposed)return;
    for(const m of modules){
      const c=m.canvas.getContext('2d')!,s=api.settings();c.setTransform(2,0,0,2,0,0);c.fillStyle='#0c1723';c.fillRect(0,0,768,1024);
      c.strokeStyle='#a4b6cb';c.lineWidth=2;c.strokeRect(17,17,734,990);c.fillStyle='#b4b0d0';c.font='600 25px monospace';c.fillText('FELIS // R9',42,58);
      c.fillStyle='#f0f2fa';c.font='700 40px sans-serif';c.fillText(m.side==='left'?'COMFORT':'WORKSPACE',42,111);
      c.fillStyle='#b4e4e8';c.font='26px monospace';c.fillText(m.side==='left'?`${Math.round(s.height*100)} cm  /  ${Math.round(s.recline)}°  /  ${s.tiltLocked?'TILT LOCK':'ROCKING'}`:`${formatTime(remaining)}  /  ${running?'FOCUS RUNNING':completed?'TIME TO STRETCH':'FOCUS READY'}`,42,158);
      CITY_CHAIR_CONSOLE_ACTIONS[m.side].forEach(([action,label],index)=>{
        const r=tile(index),disabled=(action==='screens'&&!workspace.screens)||(action==='audio'&&!workspace.audio)||(action==='weather'&&!workspace.weather);
        c.fillStyle=disabled?'#14212c':'#1d3042';c.fillRect(r.x,r.y,r.w,r.h);c.strokeStyle=disabled?'#35424e':'#647d99';c.strokeRect(r.x,r.y,r.w,r.h);
        c.fillStyle=disabled?'#667480':'#f0f2fa';c.font='700 31px sans-serif';c.fillText(label,r.x+17,r.y+45);
        c.fillStyle=disabled?'#667480':'#bdd4de';c.font='24px sans-serif';c.fillText(actionValue(action),r.x+17,r.y+85);
        c.fillStyle=disabled?'#394754':'#b29bd8';c.fillRect(r.x+18,r.y+r.h-20,55,3);
      });
      c.fillStyle='#4e4565';c.fillRect(42,862,684,83);c.strokeStyle='#c6b0e9';c.strokeRect(42,862,684,83);c.fillStyle='#f6f0ff';c.textAlign='center';c.font='700 30px sans-serif';c.fillText(s[m.side==='left'?'leftPanel':'rightPanel']>.5?'STOW THIS CONSOLE':'UNFOLD TO ARMREST LEVEL',384,913);c.textAlign='left';
      c.fillStyle='#a5b6c9';c.font='22px sans-serif';c.fillText('HINGE LOCK  /  TOUCH CONTROL',42,982);m.texture.needsUpdate=true;
    }
  }
  function activate(action:ChairConsoleAction,side:ChairConsoleSide='right'){
    if(disposed)return;
    const s=api.settings();lastAction=action;
    switch(action){
      case'deploy':{const key=side==='left'?'leftPanel':'rightPanel';api.set({[key]:s[key]>.5?0:1});break;}
      case'focus':api.preset('focus');break;case'relax':api.preset('relax');break;
      case'massage':api.set({massage:!s.massage});break;case'ventilation':api.set({ventilation:(s.ventilation+1)%4});break;case'heat':api.set({heat:(s.heat+1)%3});break;
      case'footrest':api.set({footrest:s.footrest>.5?0:1});break;case'tilt':api.set({tiltLocked:!s.tiltLocked});break;
      case'rgb':api.set({lighting:s.lighting==='rainbow'?'fixed':s.lighting==='fixed'?'off':'rainbow'});break;
      case'color':{const colors=['#43e6ff','#8d72ff','#ff72ce','#ffc45e','#72ffba','#e6f5ff'];api.set({lighting:'fixed',color:colors[(colors.indexOf(s.color)+1)%colors.length]});break;}
      case'timer':if(completed){remaining=1500;completed=false;}running=!running;break;
      case'timerReset':remaining=1500;running=false;completed=false;break;
      case'screens':workspace.screens?.();break;case'audio':workspace.audio?.();break;case'weather':workspace.weather?.();break;case'controls':workspace.controls?.();break;
    }
    draw();api.changed();
  }
  function pose(p:ConsolePose){
    for(const m of modules){
      const amount=p[m.side==='left'?'leftPanel':'rightPanel'];m.actual=amount;
      const retract=1-THREE.MathUtils.smoothstep(amount,0,.24),opening=THREE.MathUtils.smoothstep(amount,.24,1);
      m.hinge.rotation.z=-m.sign*(1-opening)*Math.PI/2;
      m.extension=Math.max(0,p.armHeight+.115+.0295-.040-.260)*retract;
      m.backing.visible=m.endCap.visible=m.extension>.0003;
      m.backing.scale.x=.016+m.extension;m.backing.position.x=m.sign*(.244+(.016+m.extension)/2);m.endCap.position.x=m.sign*(.260+m.extension);
      for(const rail of m.coverRails){rail.visible=m.backing.visible;rail.scale.x=m.backing.scale.x;rail.position.x=m.backing.position.x;}
      m.hinge.updateMatrix();
      for(const link of m.links){const a=new THREE.Vector3(m.sign*.025,-.13,-.055+link.z),b=new THREE.Vector3(m.sign*.185,-.008,link.z).applyMatrix4(m.hinge.matrix);link.mesh.position.copy(a).lerp(b,.5);link.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),b.clone().sub(a).normalize());link.mesh.scale.z=a.distanceTo(b);}
    }
  }
  function hitAction(hit:THREE.Intersection):{side:ChairConsoleSide;action:ChairConsoleAction}|undefined{
    const module=modules.find(m=>{for(let o:THREE.Object3D|null=hit.object;o;o=o.parent)if(o===m.hinge)return true;return false;});if(!module)return;
    const p=module.face.worldToLocal(hit.point.clone());
    if(p.z<.011||module.actual>.002&&module.actual<.998)return{side:module.side,action:'controls'};
    const x=(p.x-module.sign*.133)/.218*768+384,y=(.5-p.y/.300)*1024;
    for(let i=0;i<8;i++){const r=tile(i);if(x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)return{side:module.side,action:CITY_CHAIR_CONSOLE_ACTIONS[module.side][i][0]};}
    return{side:module.side,action:y>=862&&y<=945&&x>=42&&x<=726?'deploy':'controls'};
  }
  draw();
  return{pose,activate,hitAction,refresh:draw,getState:()=>({...state(),left:{deployment:modules[0].actual,extension:modules[0].extension,level:modules[0].actual>=.999},right:{deployment:modules[1].actual,extension:modules[1].extension,level:modules[1].actual>=.999}}),actionValue,
    connectWorkspace:(value:ChairConsoleWorkspace)=>{workspace=value;draw();api.changed();},
    update:(dt:number)=>{if(disposed||!Number.isFinite(dt))return;let changed=false;if(running){remaining=Math.max(0,remaining-Math.max(0,dt));if(remaining===0){running=false;completed=true;}const second=Math.ceil(remaining);if(second!==lastSecond){lastSecond=second;changed=true;}}pollTime+=Math.max(0,dt);if(pollTime>=.5){pollTime=0;const stamp=JSON.stringify(workspace.getStatus?.()??{});if(stamp!==workspaceStamp){workspaceStamp=stamp;changed=true;}}if(changed){draw();api.changed();}},
    dispose:()=>{disposed=true;workspace={};running=false;},
  };
}
