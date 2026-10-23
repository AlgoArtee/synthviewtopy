import * as THREE from 'three';
import { CityRoundedBoxGeometry } from './osCityGeometry';
import type { CityTVControls } from './osCityTV';
import { CITY_TV_CHANNELS } from './osCityTVProgramming';

export const CITY_TV_REMOTE_LAYOUT = {x:-3.12, z:-2.12, yaw:-.28, width:.124, length:.32};

/** A small physical controller, resting on the actual filled duvet triangles. */
export function createCityTVRemote(tv: CityTVControls, heightAt: (x:number,z:number)=>number) {
  const group = new THREE.Group(); group.name = 'Bed TV · futuristic remote';
  const pearl = new THREE.MeshStandardMaterial({color:'#d5e3eb',metalness:.64,roughness:.26});
  const graphite = new THREE.MeshStandardMaterial({color:'#102330',metalness:.48,roughness:.29});
  const rubber = new THREE.MeshStandardMaterial({color:'#0a1520',roughness:.88});
  const cyan = new THREE.MeshBasicMaterial({color:'#6befff',toneMapped:false});
  const pink = new THREE.MeshBasicMaterial({color:'#f5addc',toneMapped:false});
  const part = (name:string, geometry:THREE.BufferGeometry, material:THREE.Material, x:number,y:number,z:number) => {
    const mesh = new THREE.Mesh(geometry,material); mesh.name = 'TV remote · ' + name; mesh.position.set(x,y,z);
    mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); return mesh;
  };
  const box = (name:string,w:number,h:number,d:number,material:THREE.Material,x:number,y:number,z:number,r=.004) =>
    part(name,new CityRoundedBoxGeometry(w,h,d,2,r),material,x,y,z);
  box('brushed pearl capsule',.124,.024,.32,pearl,0,.017,0,.011);
  box('recessed graphite touch surface',.110,.006,.299,graphite,0,.030,0,.003);
  box('soft underside',.107,.007,.294,rubber,0,.006,0,.003);
  for (const x of [-.041,.041]) for (const z of [-.123,.123])
    part('silicone contact pad',new THREE.CylinderGeometry(.009,.009,.004,16),rubber,x,.002,z);
  box('cyan edge inlay',.002,.003,.189,cyan,-.061,.017,-.012,.001);
  box('pink lower edge inlay',.002,.003,.059,pink,.061,.017,.095,.001);
  box('dark transmitter window',.064,.011,.008,graphite,.014,.018,-.159,.003);
  const ring = part('luminous touch dial',new THREE.TorusGeometry(.032,.0022,8,56,Math.PI*1.82),cyan,0,.035,.020);
  ring.rotation.x = -Math.PI/2; ring.rotation.z = -.25;
  part('recessed dial centre',new THREE.CylinderGeometry(.026,.026,.003,40),graphite,0,.033,.020);
  for (const x of [-.005,.005]) box('playback glyph',.003,.001,.012,pearl,x,.035,.020,.0005);
  for (const x of [-.034,0,.034]) box('lower touch key',.022,.003,.021,x===0?pink:pearl,x,.034,.101,.004);
  box('minus glyph',.009,.001,.0015,graphite,-.034,.036,.101,.0005);
  box('plus glyph horizontal',.009,.001,.0015,graphite,.034,.036,.101,.0005);
  box('plus glyph vertical',.0015,.001,.009,graphite,.034,.036,.101,.0005);
  for (const z of [.096,.101,.106]) box('channel menu glyph',.010,.001,.0012,graphite,0,.036,z,.0005);

  const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 320;
  const c = canvas.getContext('2d')!,map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
  const screen = part('live channel display',new THREE.PlaneGeometry(.092,.0575),new THREE.MeshBasicMaterial({map,toneMapped:false}),0,.0332,-.088);
  screen.rotation.x = -Math.PI/2; screen.castShadow = screen.receiveShadow = false;

  const {x,z,yaw} = CITY_TV_REMOTE_LAYOUT;
  const slopeX = (heightAt(x+.025,z)-heightAt(x-.025,z))/.05;
  const slopeZ = (heightAt(x,z+.025)-heightAt(x,z-.025))/.05;
  group.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-slopeX,1,-slopeZ).normalize());
  group.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw));
  // Dense underside samples prevent the rigid shell cutting through cotton folds.
  const samples:THREE.Vector3[] = [];
  for (let ix=0;ix<=6;ix++) for (let iz=0;iz<=16;iz++)
    samples.push(new THREE.Vector3(-.0535+ix/6*.107,0,-.147+iz/16*.294).applyQuaternion(group.quaternion));
  const baseY = Math.max(...samples.map(p=>heightAt(x+p.x,z+p.z)-p.y))+.0006;
  group.position.set(x,baseY,z);
  const gaps = samples.map(p=>baseY+p.y-heightAt(x+p.x,z+p.z));
  group.userData.remote = {...CITY_TV_REMOTE_LAYOUT,position:group.position.toArray(),height:.037,
    support:'Actual filled duvet surface',minSupportGap:Math.min(...gaps),maxSupportGap:Math.max(...gaps),channel:'news',channelLabel:'North City News'};
  let lastDisplay = '';
  const refresh = () => {
    const state = tv.getSnapshot(),item = CITY_TV_CHANNELS.find(channel=>channel.id===state.channel)!;
    const key = [state.channel,state.paused,state.reducedMotion].join(':'); if (lastDisplay===key) return; lastDisplay=key;
    c.fillStyle='#071b28';c.fillRect(0,0,512,320);c.strokeStyle='#398b9b';c.lineWidth=3;c.strokeRect(8,8,496,304);
    c.fillStyle='#86eafa';c.font='25px monospace';c.fillText('BED / TV',27,55);
    c.fillStyle='#b7f8ff';c.font=(item.label.length>17?'28':'34')+'px monospace';c.fillText(item.label.toUpperCase(),27,134);
    c.fillStyle='#5fb6cb';c.font='22px monospace';c.fillText('CH '+String(CITY_TV_CHANNELS.indexOf(item)+1).padStart(2,'0')+' / '+(state.playing?'PLAYING':'PAUSED'),27,200);
    c.fillStyle='#e7a9d5';c.font='23px monospace';c.fillText('TOUCH / CHANNELS',27,273);map.needsUpdate=true;
    Object.assign(group.userData.remote,{channel:state.channel,channelLabel:item.label,paused:state.paused,reducedMotion:state.reducedMotion});
  };
  const unsubscribe = tv.subscribe(refresh); refresh();
  return {group,dispose:unsubscribe};
}
