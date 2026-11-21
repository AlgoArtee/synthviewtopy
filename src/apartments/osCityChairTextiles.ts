import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/** Shared 1.5 mm upholstery weave; colour, relief and roughness stay registered. */
export function createCityChairTextiles(){
  const canvases=Array.from({length:3},()=>{const c=document.createElement('canvas');c.width=c.height=512;return c;});
  const pixels=canvases.map(c=>c.getContext('2d')!.createImageData(512,512));
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const i=(y*512+x)*4,warp=.5+.5*Math.cos(x*Math.PI/2),weft=.5+.5*Math.cos(y*Math.PI/2);
    const over=((x>>2)+(y>>2))%2,relief=(over?warp:weft)*.72+(over?weft:warp)*.18;
    const grain=((Math.imul(x+17,73856093)^Math.imul(y+31,19349663))>>>0)/4294967295-.5;
    for(let channel=0;channel<3;channel++){
      pixels[0].data[i+channel]=190+relief*34+grain*9;
      pixels[1].data[i+channel]=88+relief*100+grain*12;
      pixels[2].data[i+channel]=215+relief*18+grain*7;
    }
    for(const p of pixels)p.data[i+3]=255;
  }
  const textures=canvases.map((c,i)=>{c.getContext('2d')!.putImageData(pixels[i],0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.setScalar(1/.192);t.anisotropy=8;return t;});
  textures[0].colorSpace=THREE.SRGBColorSpace;textures[0].name='Chair · melange woven albedo';textures[1].name='Chair · interlaced thread relief';textures[2].name='Chair · woven roughness';
  const fabric=new THREE.MeshPhysicalMaterial({color:'#59616d',map:textures[0],roughness:.94,roughnessMap:textures[2],sheen:.34,sheenColor:new THREE.Color('#c4cad1'),sheenRoughness:.78,bumpMap:textures[1],bumpScale:.00048});
  fabric.name='Chair · subtly woven charcoal upholstery';
  const headFabric=fabric.clone();headFabric.name='Chair · oatmeal comfort pillow cotton';headFabric.color.set('#f1ded2');headFabric.sheen=.45;headFabric.bumpScale=.00040;
  const lumbarFabric=fabric.clone();lumbarFabric.name='Chair · lavender comfort pillow cotton';lumbarFabric.color.set('#cdbedc');lumbarFabric.sheen=.45;lumbarFabric.bumpScale=.00040;
  const seamCord=new THREE.MeshStandardMaterial({name:'Chair · recessed charcoal seam cord',color:'#31343e',roughness:.96});
  const thread=new THREE.MeshStandardMaterial({name:'Chair · muted upholstery stitching',color:'#aaa0ad',roughness:.92});
  const pillowThread=new THREE.MeshStandardMaterial({name:'Chair · soft ivory cotton stitching',color:'#eee3df',roughness:1});
  return{fabric,headFabric,lumbarFabric,seamCord,thread,pillowThread};
}

export function applyCityChairTextileUV(geometry:THREE.BufferGeometry){
  const uv=geometry.attributes.uv,p=geometry.attributes.position,n=geometry.attributes.normal;
  for(let i=0;i<uv.count;i++){
    const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
    uv.setXY(i,nz>=nx&&nz>=ny?p.getX(i):nx>=ny?p.getZ(i):p.getX(i),ny>nx&&ny>nz?p.getZ(i):p.getY(i));
  }
  geometry.userData.chairMetricUV=true;
}

export function chairSeamContour(width:number,height:number,radius:number,cx=0,cy=0){
  const x=width/2,y=height/2,r=radius;
  return[[-x+r,-y],[x-r,-y],[x,-y+r],[x,y-r],[x-r,y],[-x+r,y],[-x,y-r],[-x,-y+r]].map(([u,v])=>[u+cx,v+cy]);
}

/** Samples the actual rounded face, so the seam never floats above a fillet. */
export function chairRoundedFace(width:number,height:number,depth:number,radius:number,u:number,v:number){
  const dx=Math.max(0,Math.abs(u)-(width/2-radius)),dy=Math.max(0,Math.abs(v)-(height/2-radius));
  return -(depth/2-radius)-Math.sqrt(Math.max(0,radius*radius-dx*dx-dy*dy));
}

/** Welt plus two rows of individually spaced stitches, batched into one mesh. */
export function addCityChairSeam(parent:THREE.Object3D,name:string,contour:number[][],surface:(u:number,v:number)=>THREE.Vector3,normal:THREE.Vector3,cord:THREE.Material,thread:THREE.Material){
  const guide=new THREE.CatmullRomCurve3(contour.map(([u,v])=>new THREE.Vector3(u,v,0)),true,'catmullrom',.08),length=guide.getLength();
  const sample=(t:number,offset=0,lift=.00045)=>{
    const phase=THREE.MathUtils.euclideanModulo(t,1),p=guide.getPointAt(phase),d=guide.getTangentAt(phase);
    return surface(p.x-d.y*offset,p.y+d.x*offset).addScaledVector(normal,lift);
  };
  const curve=new THREE.CatmullRomCurve3(Array.from({length:128},(_,i)=>sample(i/128)),true,'catmullrom',.08);
  const welt=new THREE.Mesh(new THREE.TubeGeometry(curve,128,.0008,6,true),cord);welt.name=name+' · fitted seam welt';welt.castShadow=welt.receiveShadow=true;parent.add(welt);
  const stitchCount=Math.max(8,Math.round(length/.0043)),pieces:THREE.BufferGeometry[]=[];
  for(const row of [-.0021,.0021])for(let i=0;i<stitchCount;i++){
    const t=(i+.22)/stitchCount,a=sample(t,row,.0007),b=sample(t+.52/stitchCount,row,.0007);
    pieces.push(new THREE.TubeGeometry(new THREE.LineCurve3(a,b),1,.00032,5,false));
  }
  const geometry=mergeGeometries(pieces,false);pieces.forEach(g=>g.dispose());
  if(geometry){const stitches=new THREE.Mesh(geometry,thread);stitches.name=name+' · double lockstitch';stitches.castShadow=stitches.receiveShadow=true;parent.add(stitches);}
}

/** Closed, softly filled cloth shell with pinched corners and shallow tucks. */
export function addCityChairComfortPillow(parent:THREE.Object3D,name:string,width:number,height:number,depth:number,position:number[],roll:number,fabric:THREE.Material,thread:THREE.Material){
  const group=new THREE.Group();group.name=name;group.position.fromArray(position);group.rotation.z=roll;parent.add(group);
  const point=(u:number,v:number,side:number)=>{
    const fill=Math.pow(Math.max(0,(1-u*u)*(1-v*v)),.52);
    const tucks=.0012*(Math.sin(v*31+u*3)*Math.exp(-Math.pow((Math.abs(u)-.87)/.12,2))*(1-v*v)+.65*Math.sin(u*27-v*2)*Math.exp(-Math.pow((Math.abs(v)-.88)/.13,2))*(1-u*u));
    // The back is compressed against the support, with the edge seam drawn
    // rearward. A symmetric stuffed shell only touches at its centre and floats.
    const seam=depth*.30,front=seam-.003-(seam+depth/2-.003)*fill-tucks*fill;
    const rear=seam+.003+(depth/2-seam-.003)*fill+tucks*fill*.25;
    return new THREE.Vector3(u*width/2*(1-.055*v**8),v*height/2*(1-.07*u**8),THREE.MathUtils.lerp(front,rear,(side+1)/2));
  };
  const geometry=new THREE.BoxGeometry(2,2,2,36,26,4),p=geometry.attributes.position,uv=geometry.attributes.uv;
  for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getY(i),q=point(u,v,p.getZ(i));p.setXYZ(i,q.x,q.y,q.z);uv.setXY(i,u*width/2,v*height/2);}
  geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
  const shell=new THREE.Mesh(geometry,fabric);shell.name=name+' · filled woven shell';shell.castShadow=shell.receiveShadow=true;group.add(shell);
  const surface=(x:number,y:number)=>point(x/(width/2),y/(height/2),-1);
  addCityChairSeam(group,name,chairSeamContour(width*.91,height*.87,.016),surface,new THREE.Vector3(0,0,-1),fabric,thread);
  const border=chairSeamContour(width,height,.003).map(([x,y])=>point(x/(width/2),y/(height/2),0));
  const piping=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(border,true,'catmullrom',.08),128,.0012,6,true),fabric);piping.name=name+' · cotton edge binding';piping.castShadow=piping.receiveShadow=true;group.add(piping);
  group.userData.comfortPillow={width,height,depth,closedShell:true};
  return group;
}
