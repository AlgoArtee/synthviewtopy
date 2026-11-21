import * as THREE from 'three';
import {createCatPillowPrint} from './osCityCatPillowArt';

type Support=(x:number,z:number)=>number;
const seeded=(seed:number)=>()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};

/** Closed cotton cushions with a rounded lower roll resting on the real blanket. */
function createReadingCushion(support:Support,hex:boolean){
  const group=new THREE.Group();group.name=hex?'Reading nook · small hexadecimal pillow':'Reading nook · oversized fluffy pillow';
  const centerX=hex?-1.93:-1.99,width=hex?.98:1.54,height=hex?.78:1.28,loft=hex?.31:.51,depthOffset=hex?.781:0;
  const lean=hex?THREE.MathUtils.degToRad(-12):0;
  const random=seeded(31875),creases=Array.from({length:36},()=>({edge:Math.floor(random()*4),at:random()*1.8-.9,length:.10+random()*.20,depth:.004+random()*.008}));
  function point(u:number,v:number,front:boolean){
    const t=(v+1)/2,fill=Math.pow(Math.max(0,(1-u*u)*(1-v*v)),.43);
    const x=centerX+u*width/2*(1-.12*Math.pow(v,8))+.014*Math.sin(t*Math.PI)*Math.sin(v*4);
    let gathered=0;
    for(const c of creases){const along=c.edge<2?u:v,across=c.edge<2?v:u,into=1-(c.edge%2?1:-1)*across;gathered-=c.depth*Math.exp(-Math.pow((along-c.at-into*.22)/.025,2))*Math.exp(-Math.pow(into/c.length,2));}
    const seam=.055+.12*(1-t),bulk=loft*fill*(1+.035*Math.sin(u*5+v*3))+.025*Math.exp(-Math.pow((t-.28)/.19,2))*(1-u*u);
    const z=depthOffset+(front?seam+.012+bulk+gathered*fill:Math.max(.018,seam-.012-.13*fill));
    // The seam turns up above a full lower lobe. Sampling the blanket for every
    // vertical point used to flatten that lobe into a buried-looking cut edge.
    const y=height*t+height*(.051*Math.pow(1-t,4)+.063*Math.pow(u,6)*(1-2*t)-.1875*fill*Math.exp(-Math.pow(t/.17,2)))
      -.055*(hex?.6:1)*Math.exp(-Math.pow((u+.12)/.40,2))*THREE.MathUtils.smoothstep(t,.76,1);
    const dz=z-depthOffset-.13;
    return new THREE.Vector3(x,y*Math.cos(lean)-dz*Math.sin(lean),depthOffset+.13+y*Math.sin(lean)+dz*Math.cos(lean));
  }
  const nu=hex?64:92,nv=hex?64:80,row=nu+1,half=row*(nv+1),positions:number[]=[],uv:number[]=[],indices:number[]=[];
  for(let face=0;face<2;face++)for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    positions.push(...point(i/nu*2-1,j/nv*2-1,face===0).toArray());uv.push(i/nu*width,j/nv*height);
    if(i<nu&&j<nv){const k=face*half+j*row+i;face===0?indices.push(k,k+1,k+row,k+1,k+row+1,k+row):indices.push(k,k+row,k+1,k+1,k+row,k+row+1);}
  }
  // Settle the underside as a soft, weight-bearing roll. Only the lower cloth
  // follows the support contours; the upper cushion keeps its relaxed shape.
  const offsets=Array.from({length:row},()=>-Infinity);
  for(let face=0;face<2;face++)for(let j=0;j<=Math.ceil(nv*.35);j++)for(let i=0;i<=nu;i++){
    const k=(face*half+j*row+i)*3;
    offsets[i]=Math.max(offsets[i],support(positions[k],positions[k+2])-positions[k+1]);
  }
  const upperOffset=Math.max(...offsets);
  for(let face=0;face<2;face++)for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    const k=(face*half+j*row+i)*3;
    positions[k+1]+=.004+THREE.MathUtils.lerp(offsets[i],upperOffset,THREE.MathUtils.smoothstep(j/nv,.20,.65));
  }
  const border:number[]=[];for(let i=0;i<=nu;i++)border.push(i);for(let j=1;j<=nv;j++)border.push(j*row+nu);for(let i=nu-1;i>=0;i--)border.push(nv*row+i);for(let j=nv-1;j>0;j--)border.push(j*row);
  for(let i=0;i<border.length;i++){const a=border[i],b=border[(i+1)%border.length];indices.push(a,a+half,b,b,a+half,b+half);}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d')!;c.fillStyle='#bcbcbc';c.fillRect(0,0,256,256);
  for(let i=0;i<12000;i++){const s=165+Math.floor(random()*45);c.strokeStyle=`rgb(${s},${s},${s})`;const x=random()*256,y=random()*256;c.beginPath();c.moveTo(x,y);c.lineTo(x+1,y+1);c.stroke();}
  const nap=new THREE.CanvasTexture(canvas);nap.wrapS=nap.wrapT=THREE.RepeatWrapping;nap.repeat.set(7,7);nap.anisotropy=4;
  const print=document.createElement('canvas');print.width=1024;print.height=1024;const ink=print.getContext('2d')!;
  ink.fillStyle=hex?'#e8e4ee':'#e7eff2';ink.fillRect(0,0,1024,1024);ink.textAlign='center';ink.textBaseline='middle';ink.font=hex?'500 40px monospace':'500 37px monospace';
  const patternRandom=seeded(58120);
  const columns=hex?12:16,rows=hex?10:14;
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
    ink.fillStyle=(x+y*3)%11===0?'#aa99ad':hex?'#887d9f':'#879cab';
    const text=hex?Math.floor(patternRandom()*256).toString(16).padStart(2,'0').toUpperCase():patternRandom()>.5?'1':'0';
    ink.fillText(text,(x+.5)*1024/columns,(y+.5)*1024/rows);
  }
  const binary=new THREE.CanvasTexture(print);binary.colorSpace=THREE.SRGBColorSpace;binary.repeat.set(1/width,1/height);binary.anisotropy=8;
  binary.name=hex?'Cotton print · hexadecimal byte pairs':'Cotton print · binary digits';
  const fabric=new THREE.MeshPhysicalMaterial({color:'#f7fafb',map:binary,roughness:.96,sheen:.58,sheenColor:new THREE.Color('#f7fafc'),sheenRoughness:1,bumpMap:nap,bumpScale:.00065});
  const body=new THREE.Mesh(geometry,fabric);body.name=hex?'Hex pillow · down-filled cloth body':'Reading pillow · down-filled cloth body';body.castShadow=body.receiveShadow=true;group.add(body);
  const rim=border.map(i=>new THREE.Vector3().fromArray(positions,i*3).lerp(new THREE.Vector3().fromArray(positions,(i+half)*3),.5));rim.push(rim[0].clone());
  // Keep the complete sewn edge visible around the rounded, supported bottom.
  class SewnEdge extends THREE.Curve<THREE.Vector3>{constructor(){super();}getPoint(t:number,out=new THREE.Vector3()){const f=t*(rim.length-1),i=Math.min(Math.floor(f),rim.length-2);return out.copy(rim[i]).lerp(rim[i+1],f-i);}getPointAt(t:number,out=new THREE.Vector3()){return this.getPoint(t,out);}}
  const seamFabric=fabric.clone();seamFabric.map=null;seamFabric.color.set('#dce7ec');
  const seam=new THREE.Mesh(new THREE.TubeGeometry(new SewnEdge(),rim.length,.002,6,false),seamFabric);seam.name=hex?'Hex pillow · soft sewn edge':'Reading pillow · soft sewn edge';seam.receiveShadow=true;group.add(seam);
  group.userData.readingPillow={width,height,loft,leanBackDegrees:hex?12:0,fiberCount:0,pattern:hex?'Woven hexadecimal 0–9 and A–F byte pairs':'Woven binary 1s and 0s',patternColumns:columns,patternRows:rows,localCenterX:centerX,side:hex?'Leaning back against the binary reading pillow':'east of the wall table · opposite the west-wall TV',support:'Rounded lower roll on actual filled duvet surface',material:hex?'Smooth pale lavender cotton with a muted hexadecimal print':'Smooth pale ice-blue cotton, soft down filling and a muted binary print'};
  return group;
}

export const createCityReadingPillow=(support:Support)=>createReadingCushion(support,false);
export const createCityHexPillow=(support:Support)=>createReadingCushion(support,true);

/** Ceramic tea service; its owner reveals it only after the horizontal table settles. */
export function createCityChamomileTea(){
  const group=new THREE.Group();group.name='Wall table · chamomile tea service';
  const porcelain=new THREE.MeshPhysicalMaterial({color:'#f4eee3',roughness:.22,clearcoat:.7,clearcoatRoughness:.15});
  const teaMaterial=new THREE.MeshPhysicalMaterial({color:'#ba7827',roughness:.12,metalness:0,transmission:.20,thickness:.065,ior:1.333,attenuationColor:new THREE.Color('#a56319'),attenuationDistance:.10,clearcoat:1,clearcoatRoughness:.08});
  const trim=new THREE.MeshPhysicalMaterial({color:'#86a59c',metalness:0,roughness:.25,clearcoat:.6});
  const mesh=(name:string,g:THREE.BufferGeometry,m:THREE.Material,p:number[])=>{const o=new THREE.Mesh(g,m);o.name=name;o.position.fromArray(p);o.castShadow=o.receiveShadow=true;group.add(o);return o;};
  const smoothProfile=(profile:number[][],steps:number)=>new THREE.CatmullRomCurve3(profile.map(([r,y])=>new THREE.Vector3(r,y,0)),false,'centripetal').getPoints(steps).map(p=>new THREE.Vector2(Math.max(0,p.x),p.y));
  const saucer=mesh('Tea · pearl porcelain saucer',new THREE.LatheGeometry(smoothProfile([[0,.005],[.042,.005],[.049,.008],[.102,.009],[.133,.017],[.14,.023],[.139,.027],[.132,.029],[.102,.019],[.048,.014],[0,.014]],120),128),porcelain,[0,0,0]);
  const cup=new THREE.Group();cup.name='Tea · chamomile cup';cup.position.y=.014;group.add(cup);
  const outerProfile=smoothProfile([[0,.004],[.046,.004],[.052,.006],[.069,.018],[.086,.040],[.095,.068],[.096,.090],[.092,.112],[.090,.122]],96);
  const rim=Array.from({length:25},(_,i)=>new THREE.Vector2(.088+.002*Math.cos(i/24*Math.PI),.122+.002*Math.sin(i/24*Math.PI)));
  const innerProfile=smoothProfile([[.086,.122],[.089,.110],[.092,.090],[.091,.068],[.082,.044],[.064,.027],[.049,.018],[0,.018]],72);
  const profile=[...outerProfile,...rim.slice(1),...innerProfile.slice(1)],cupGeometry=new THREE.LatheGeometry(profile,192,-Math.PI,Math.PI*2);cupGeometry.normalizeNormals();
  const mugCanvas=document.createElement('canvas');mugCanvas.width=2048;mugCanvas.height=1024;const mugInk=mugCanvas.getContext('2d')!;
  mugInk.fillStyle='#f4eee3';mugInk.fillRect(0,0,2048,1024);
  const catArt=createCatPillowPrint(0,1,1,'#f4eee3');mugInk.drawImage(catArt.image as HTMLCanvasElement,714,130,440,760);catArt.dispose();
  const mugPrint=new THREE.CanvasTexture(mugCanvas);mugPrint.colorSpace=THREE.SRGBColorSpace;mugPrint.anisotropy=8;mugPrint.name='Ceramic print · same seated blue-magenta cat as bed cushion 1';
  const cupUv=cupGeometry.attributes.uv;
  for(let i=0;i<cupUv.count;i++){const j=i%profile.length;if(j<outerProfile.length)cupUv.setY(i,profile[j].y/.124);else cupUv.setXY(i,.02,.02);}
  const cupGlaze=porcelain.clone();cupGlaze.roughness=.20;cupGlaze.clearcoat=.88;cupGlaze.clearcoatRoughness=.24;cupGlaze.ior=1.48;
  const printedPorcelain=cupGlaze.clone();printedPorcelain.color.set('#ffffff');printedPorcelain.map=mugPrint;
  const cupBody=mesh('Tea · rounded ceramic cup',cupGeometry,printedPorcelain,[0,0,0]);cupBody.userData.artwork='Same original seated cat line art as the cushions opposite the TV';cup.add(cupBody);
  const foot=mesh('Tea · ceramic foot ring',new THREE.TorusGeometry(.047,.0015,12,128),cupGlaze,[0,.0015,0]);foot.rotation.x=Math.PI/2;cup.add(foot);
  const handlePoints=Array.from({length:33},(_,i)=>{const a=-Math.PI/2+i/32*Math.PI;return new THREE.Vector3(-.080-.046*Math.cos(a),.071+.039*Math.sin(a),0);});
  const handle=mesh('Tea · comfortable loop handle',new THREE.TubeGeometry(new THREE.CatmullRomCurve3(handlePoints),80,.008,24,false),cupGlaze,[0,0,0]);cup.add(handle);
  const teaCanvas=document.createElement('canvas');teaCanvas.width=teaCanvas.height=256;const teaInk=teaCanvas.getContext('2d')!,teaGradient=teaInk.createRadialGradient(122,126,8,128,128,128);
  teaGradient.addColorStop(0,'#995a16');teaGradient.addColorStop(.72,'#bf8028');teaGradient.addColorStop(1,'#dda54b');teaInk.fillStyle=teaGradient;teaInk.fillRect(0,0,256,256);
  const teaMap=new THREE.CanvasTexture(teaCanvas);teaMap.colorSpace=THREE.SRGBColorSpace;teaMap.name='Tea · amber depth variation';teaMaterial.color.set('#ffffff');teaMaterial.map=teaMap;
  let fillRadius=.084;
  for(let i=1;i<innerProfile.length;i++){const a=innerProfile[i-1],b=innerProfile[i];if(a.y>=.104&&b.y<=.104){fillRadius=THREE.MathUtils.lerp(a.x,b.x,(a.y-.104)/(a.y-b.y));break;}}
  const liquid=mesh('Tea · golden chamomile infusion',new THREE.CircleGeometry(fillRadius-.0015,192),teaMaterial,[0,.104,0]);liquid.rotation.x=-Math.PI/2;cup.add(liquid);
  const meniscus=mesh('Tea · curved amber meniscus',new THREE.LatheGeometry([new THREE.Vector2(fillRadius-.0004,.1055),new THREE.Vector2(fillRadius-.0015,.104),new THREE.Vector2(fillRadius-.003,.104)],192),teaMaterial,[0,0,0]);cup.add(meniscus);
  const band=mesh('Tea · sage ceramic rim accent',new THREE.TorusGeometry(.0904,.00065,8,128),trim,[0,.119,0]);band.rotation.x=Math.PI/2;cup.add(band);
  const bag=mesh('Tea · immersed muslin sachet',new THREE.SphereGeometry(1,16,12),new THREE.MeshStandardMaterial({color:'#b49b6d',roughness:1}),[.023,.077,.022]);bag.scale.set(.017,.024,.006);bag.rotation.z=.16;cup.add(bag);
  const bubbles=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),new THREE.MeshPhysicalMaterial({color:'#e5c67d',roughness:.10,transmission:.35,thickness:.001}),7),bubbleMatrix=new THREE.Matrix4();
  bubbles.name='Tea · tiny rim bubbles';for(let i=0;i<7;i++){const a=.52+i*.043,r=.0006+(i%3)*.00018;bubbleMatrix.compose(new THREE.Vector3((fillRadius-.003)*Math.sin(a),.104,(fillRadius-.003)*Math.cos(a)),new THREE.Quaternion(),new THREE.Vector3(r,r*.45,r));bubbles.setMatrixAt(i,bubbleMatrix);}cup.add(bubbles);
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=384;const c=canvas.getContext('2d')!;
  c.fillStyle='#efdfbe';c.fillRect(0,0,512,384);c.strokeStyle='#657c68';c.lineWidth=8;c.strokeRect(15,15,482,354);c.fillStyle='#516551';c.textAlign='center';c.font='600 41px sans-serif';c.fillText('CHAMOMILE',256,279);c.font='25px sans-serif';c.fillText('SLOW EVENINGS',256,324);
  c.save();c.translate(256,120);for(let i=0;i<12;i++){c.rotate(Math.PI/6);c.fillStyle='#fffef2';c.beginPath();c.ellipse(0,-43,13,32,0,0,Math.PI*2);c.fill();}c.fillStyle='#dfb748';c.beginPath();c.arc(0,0,27,0,Math.PI*2);c.fill();c.restore();
  const label=new THREE.CanvasTexture(canvas);label.colorSpace=THREE.SRGBColorSpace;label.anisotropy=4;
  // A closed paper tag bends above the real saucer. A flat coplanar decal used
  // to cross its curved lip, making the label look dissolved into the ceramic.
  saucer.updateMatrixWorld(true);const tagRay=new THREE.Raycaster(),tagPoint=(u:number,v:number)=>{
    const a=.16,dx=u*.0225,dz=v*.016,x=.090+dx*Math.cos(a)-dz*Math.sin(a),z=.071+dx*Math.sin(a)+dz*Math.cos(a);
    tagRay.set(new THREE.Vector3(x,.1,z),new THREE.Vector3(0,-1,0));
    const surface=tagRay.intersectObject(saucer,false)[0]?.point.y??.029;
    return new THREE.Vector3(x,surface+.0015+.001*Math.pow(u+1,2)+.0008*v*v,z);
  };
  const nx=12,nz=8,row=nx+1,half=row*(nz+1),tagPositions:number[]=[],tagUv:number[]=[],tagIndices:number[]=[];
  for(let face=0;face<2;face++)for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const p=tagPoint(i/nx*2-1,j/nz*2-1);p.y-=face*.0008;tagPositions.push(...p.toArray());tagUv.push(i/nx,1-j/nz);
    if(i<nx&&j<nz){const k=face*half+j*row+i;face===0?tagIndices.push(k,k+row,k+1,k+1,k+row,k+row+1):tagIndices.push(k,k+1,k+row,k+1,k+row+1,k+row);}
  }
  const edge:number[]=[];for(let i=0;i<=nx;i++)edge.push(i);for(let j=1;j<=nz;j++)edge.push(j*row+nx);for(let i=nx-1;i>=0;i--)edge.push(nz*row+i);for(let j=nz-1;j>0;j--)edge.push(j*row);
  for(let i=0;i<edge.length;i++){const a=edge[i],b=edge[(i+1)%edge.length];tagIndices.push(a,b,a+half,b,b+half,a+half);}
  const tagGeometry=new THREE.BufferGeometry();tagGeometry.setAttribute('position',new THREE.Float32BufferAttribute(tagPositions,3));tagGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(tagUv,2));tagGeometry.setIndex(tagIndices);tagGeometry.computeVertexNormals();
  tagGeometry.addGroup(0,nx*nz*6,0);tagGeometry.addGroup(nx*nz*6,tagIndices.length-nx*nz*6,1);
  const tag=new THREE.Mesh(tagGeometry,[new THREE.MeshStandardMaterial({map:label,roughness:.92}),new THREE.MeshStandardMaterial({color:'#d3bf98',roughness:1})]);tag.name='Tea · chamomile flower tag';tag.castShadow=true;group.add(tag);tag.userData.paper={thickness:.0008,minimumSaucerGap:.0007,construction:'Curled card with closed top, back and contrasting paper edges'};
  const attachment=tagPoint(-.55,-.38),end=attachment.clone();end.y-=cup.position.y;
  const string=mesh('Tea · cotton infusion string',new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(.026,.095,.026),new THREE.Vector3(.047,.112,.049),new THREE.Vector3(.060,.127,.062),new THREE.Vector3(.065,.129,.067),new THREE.Vector3(.071,.100,.073),end]),64,.00038,6),new THREE.MeshStandardMaterial({color:'#d7c9a7',roughness:1}),[0,0,0]);cup.add(string);
  const knot=mesh('Tea · tag string knot',new THREE.SphereGeometry(.0008,8,6),string.material,attachment.toArray());knot.scale.set(1,.5,1);
  // Two fine, translucent steam ribbons share one clock and remain restrained at room scale.
  const steamClock={value:0},steamGeometry=new THREE.PlaneGeometry(.045,.23,8,24),steamMaterial=new THREE.ShaderMaterial({
    uniforms:{uTime:steamClock,uPhase:{value:0}},vertexShader:`uniform float uTime,uPhase;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;p.x+=uv.y*.014*sin(uv.y*7.0-uTime*.7+uPhase);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`,
    fragmentShader:`uniform float uTime,uPhase;varying vec2 vUv;void main(){float strand=exp(-pow((vUv.x-.5)*5.0,2.0));float fade=sin(vUv.y*3.14159)*(.75+.25*sin(uTime*.45+vUv.y*8.0+uPhase));gl_FragColor=vec4(.90,.94,.96,strand*fade*.075);}`,
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
  });
  for(let i=0;i<2;i++){const material=steamMaterial.clone();material.uniforms.uTime=steamClock;material.uniforms.uPhase.value=i*2.3;const steam=mesh('Tea · warm rising steam',steamGeometry,material,[i*.025-.012,.245,0]);steam.rotation.y=i*.9+.3;steam.castShadow=steam.receiveShadow=false;steam.layers.set(1);}steamMaterial.dispose();
  let clock=0;
  return{group,update:(dt:number,reducedMotion:boolean)=>{if(group.visible&&!reducedMotion)clock+=Math.max(0,Math.min(dt,.05));steamClock.value=clock;},snapshot:()=>({visible:group.visible,kind:'Chamomile tea',vessel:'Glazed porcelain cat mug and saucer',artwork:'Blue-magenta seated cat matching the bed cushions',tag:'Thick curled paper above the saucer',liquid:'Amber infusion with a recessed surface, curved meniscus and immersed sachet',steamTime:+clock.toFixed(4)})};
}
