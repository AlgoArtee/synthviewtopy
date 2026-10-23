import * as THREE from 'three';
import { CityRoundedBoxGeometry } from './osCityGeometry';

/** Shallow, wall-supported storage above the north edge of the bathtub. */
export function createOsCityBathShelves(chrome:THREE.Material) {
  const group=new THREE.Group();group.name='Bathroom · bath and cleansing shelves';
  const pearl=new THREE.MeshPhysicalMaterial({color:'#f5f4ef',roughness:.38,clearcoat:.12});
  const cap=new THREE.MeshStandardMaterial({color:'#e7e9e6',roughness:.44,metalness:.12});
  const add=(name:string,geometry:THREE.BufferGeometry,material:THREE.Material,p:number[],parent:THREE.Object3D=group)=>{
    const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.position.set(p[0],p[1],p[2]);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh;
  };
  const box=(name:string,size:number[],p:number[],material:THREE.Material,parent:THREE.Object3D=group,radius=.006)=>
    add(name,new CityRoundedBoxGeometry(size[0],size[1],size[2],3,radius),material,p,parent);
  const levels=[1.10,1.52,1.94],center=-.34;
  for(const [i,y] of levels.entries()) {
    box(`Bath shelf ${i+1} · pearl tray`,[.77,.028,.23],[center,y,-2.817],pearl);
    box(`Bath shelf ${i+1} · wall mounting rail`,[.68,.045,.018],[center,y+.005,-2.931],chrome);
    for(const x of [center-.265,center+.265])box('Shelf · concealed support',[.024,.052,.15],[x,y-.027,-2.852],chrome);
    box('Shelf · rounded retaining lip',[.74,.014,.012],[center,y+.020,-2.704],pearl);
    for(const x of [center-.377,center+.377])box('Shelf · raised tray end',[.012,.025,.21],[x,y+.012,-2.817],pearl);
  }
  const label=(title:string,subtitle:string,color:string)=>{
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
    const c=canvas.getContext('2d')!;c.fillStyle='#f4f1e9';c.fillRect(0,0,512,512);
    c.fillStyle=color;c.fillRect(30,30,452,10);c.fillStyle='#354e56';c.textAlign='center';
    c.font='24px sans-serif';c.fillText('NORTH / BATH',256,98);
    const lines=title.toUpperCase().split('\n');c.font='600 51px sans-serif';
    lines.forEach((line,i)=>c.fillText(line,256,218+i*65,460));
    c.font='24px sans-serif';c.fillText(subtitle,256,398,460);c.font='20px monospace';c.fillText('CARE / 08',256,461);
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
    return new THREE.MeshStandardMaterial({map,roughness:.85});
  };
  const products:string[]=[];
  const bottle=(title:string,subtitle:string,color:string,x:number,shelf:number,height:number,pump=true)=>{
    products.push(title.replace('\n',' '));
    const product=new THREE.Group();product.name='Bath product · '+title.replace('\n',' ');product.position.set(x,levels[shelf]+.014,-2.785);group.add(product);
    const plastic=new THREE.MeshPhysicalMaterial({color,roughness:.43,clearcoat:.12});
    box('Bottle · rounded body',[.113,height,.081],[0,height/2,0],plastic,product,.017);
    add('Bottle · readable '+title.replace('\n',' '),new THREE.PlaneGeometry(.088,height*.66),label(title,subtitle,color),[0,height*.50,.0412],product);
    add('Bottle · neck',new THREE.CylinderGeometry(.018,.022,.022,24),cap,[0,height+.009,0],product);
    if(pump){
      add('Bottle · pump stem',new THREE.CylinderGeometry(.006,.006,.019,16),chrome,[0,height+.028,0],product);
      box('Bottle · dispenser',[.052,.014,.026],[.012,height+.043,0],cap,product,.006);
      box('Bottle · downturned nozzle',[.012,.016,.018],[.033,height+.037,0],cap,product,.003);
    } else add('Bottle · flip cap',new THREE.CylinderGeometry(.023,.023,.023,32),cap,[0,height+.026,0],product);
    return product;
  };
  bottle('Shampoo','DAILY WASH','#a8cbc8',-.59,2,.215);
  bottle('Conditioner','SOFT RINSE','#dcc8cb',-.34,2,.234);
  bottle('Body\nwash','GENTLE CLEANSE','#c0cedd',-.09,2,.195);
  const jar=(title:string,subtitle:string,color:string,x:number)=>{
    products.push(title.replace('\n',' '));
    const product=new THREE.Group();product.name='Bath product · '+title.replace('\n',' ');product.position.set(x,levels[1]+.014,-2.79);group.add(product);
    const plastic=new THREE.MeshPhysicalMaterial({color,roughness:.51,clearcoat:.1});
    const profile=[[0,0],[.051,0],[.059,.008],[.06,.064],[.055,.073],[0,.073]];
    add('Cream · rounded jar',new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),48),plastic,[0,0,0],product);
    add('Cream · screw lid',new THREE.CylinderGeometry(.061,.061,.017,48),cap,[0,.079,0],product);
    add('Cream · readable '+title.replace('\n',' '),new THREE.CylinderGeometry(.0604,.0604,.049,32,1,true,-Math.PI/3,Math.PI*2/3),label(title,subtitle,color),[0,.038,0],product);
    add('Cream · lid rim',new THREE.TorusGeometry(.0595,.001,5,48),chrome,[0,.072,0],product).rotation.x=Math.PI/2;
  };
  jar('Hair\ncream','STYLE / SOFTEN','#c4c9dd',-.59);
  jar('Peeling\ncream','BODY POLISH','#ddc1b4',-.34);
  bottle('Face\ncleanser','DAILY CARE','#d7dfd4',-.09,1,.175,false);
  const cleaner=bottle('Bath\ncleaner','RINSE CLEAN','#adc5d5',-.59,0,.215,false);
  box('Cleaner · trigger housing',[.065,.037,.03],[.012,.262,0],cap,cleaner,.007);
  box('Cleaner · spray nozzle',[.015,.026,.029],[.05,.263,0],chrome,cleaner,.004);
  const trigger=box('Cleaner · trigger',[.008,.043,.017],[.026,.233,0],cap,cleaner,.003);trigger.rotation.z=-.35;
  bottle('Hand\nsoap','GENTLE WASH','#d0d1b5',-.34,0,.165);
  const sponge=new THREE.MeshStandardMaterial({color:'#ded4bb',roughness:1});
  box('Bath · cellulose sponge',[.13,.042,.085],[-.09,levels[0]+.035,-2.785],sponge,group,.013);
  const scrub=new THREE.MeshStandardMaterial({color:'#90a9a3',roughness:1});
  box('Bath · sponge scouring pad',[.128,.008,.083],[-.09,levels[0]+.060,-2.785],scrub,group,.003);
  group.userData.storage={shelves:3,products,wall:'north bathtub wall',width:.77,depth:.23};
  return group;
}
