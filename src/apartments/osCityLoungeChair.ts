import * as THREE from 'three';

const STORAGE_KEY = 'north-city-lounge-chair-location-v1';
const HEADINGS_KEY = 'north-city-lounge-chair-headings-v1';
export const CITY_LOUNGE_LOCATIONS = [
  {id:'rug', label:'By the round rug', description:'The original lounge spot beside the radio.', x:-3.4, z:1.69, facing:Math.atan2(7.7,1.06)},
  {id:'reading', label:'Reading corner', description:'A quiet spot along the living-room wall.', x:-3.4, z:4.55, facing:Math.PI/2},
  {id:'kitchen', label:'Kitchen view', description:'An open spot across from the kitchen.', x:2.55, z:3.05, facing:Math.PI/2},
  {id:'bedside', label:'Beside the sleeping alcove', description:'At the edge of the bedroom.', x:-2.9, z:.15, facing:.28},
] as const;

/** Relocation is immediate: the chair never travels through intervening furniture. */
export function createCityLoungeChair(group:THREE.Group, colliders:THREE.Box3[]) {
  const collider = new THREE.Box3();
  colliders.push(collider);
  let location = CITY_LOUNGE_LOCATIONS[0] as typeof CITY_LOUNGE_LOCATIONS[number];
  type LocationId=typeof location.id;
  // A compass heading follows the apartment plan: north is -Z, east is +X.
  const defaults=Object.fromEntries(CITY_LOUNGE_LOCATIONS.map(option=>[option.id,THREE.MathUtils.euclideanModulo(180-THREE.MathUtils.radToDeg(option.facing),360)])) as Record<LocationId,number>;
  const headings={...defaults};
  let saved = false, blocked = false, reduced = false, time = 0, shadowDirty = false;
  const listeners = new Set<()=>void>();
  const candidate = new THREE.Box3(), person = new THREE.Vector3();
  const bounds = (option:typeof location, target:THREE.Box3) => target.set(
    new THREE.Vector3(option.x-.69,.43,option.z-.69),
    new THREE.Vector3(option.x+.69,1.59,option.z+.69),
  );
  const refresh = () => {bounds(location,collider); group.position.set(location.x,.08+(reduced?0:Math.sin(time*Math.PI*2/6.8)*.022),location.z);group.rotation.y=THREE.MathUtils.degToRad(180-headings[location.id]);group.updateMatrixWorld(true);};
  const available = (option:typeof location, listener?:{x:number;y:number;z:number}) => {
    bounds(option,candidate);
    if(colliders.some(other=>other!==collider&&candidate.intersectsBox(other)))return false;
    if(listener){person.set(listener.x,Math.max(candidate.min.y,Math.min(candidate.max.y,listener.y-.65)),listener.z);if(candidate.distanceToPoint(person)<.28)return false;}
    return true;
  };
  const notify = () => listeners.forEach(listener=>listener());
  const save = () => {try{localStorage.setItem(STORAGE_KEY,location.id);localStorage.setItem(HEADINGS_KEY,JSON.stringify(headings));saved=true;}catch{/* Adjustments also work without browser storage. */}};
  const setHeading = (degrees:number) => {
    if(!Number.isFinite(degrees))return false;
    headings[location.id]=THREE.MathUtils.euclideanModulo(degrees,360);
    shadowDirty=true;refresh();save();notify();return true;
  };
  const setLocation = (id:string, listener?:{x:number;y:number;z:number}) => {
    const option=CITY_LOUNGE_LOCATIONS.find(option=>option.id===id);
    if(!option)return false;
    if(option.id===location.id){blocked=false;notify();return true;}
    if(!available(option,listener)){blocked=true;notify();return false;}
    location=option;blocked=false;shadowDirty=true;refresh();
    save();
    notify();return true;
  };
  // Construction happens after all of the apartment's solid obstacles are registered.
  try{const id=localStorage.getItem(STORAGE_KEY),option=CITY_LOUNGE_LOCATIONS.find(option=>option.id===id);if(option&&available(option)){location=option;saved=true;}}catch{/* Use the original lounge location. */}
  try{const stored=JSON.parse(localStorage.getItem(HEADINGS_KEY)??'null');if(stored&&typeof stored==='object'&&!Array.isArray(stored))for(const {id} of CITY_LOUNGE_LOCATIONS){const value=stored[id];if(typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=360)headings[id]=THREE.MathUtils.euclideanModulo(value,360);}}catch{/* Older or invalid preferences retain each location's original direction. */}
  refresh();
  return {
    group,pickRoot:group,options:CITY_LOUNGE_LOCATIONS,setLocation,setHeading,resetHeading:()=>setHeading(defaults[location.id]),
    update:(elapsed:number,reducedMotion:boolean)=>{
      time=elapsed;reduced=reducedMotion;
      const nextY=.08+(reduced?0:Math.sin(time*Math.PI*2/6.8)*.022);
      if(Math.abs(group.position.y-nextY)>1e-6){group.position.y=nextY;group.updateMatrixWorld(true);}
      const dirty=shadowDirty;shadowDirty=false;return dirty;
    },
    getSnapshot:()=>({location:location.id,locationLabel:location.label,position:group.position.toArray(),heading:headings[location.id],headings:{...headings},saved,blocked,float:{amplitude:.022,period:6.8,reducedMotion:reduced},comfort:['Full cotton seat','Down-filled back cushion','Lumbar pillow','Draped woven throw'],glassShellPreserved:true}),
    subscribe:(listener:()=>void)=>{listeners.add(listener);return()=>listeners.delete(listener);},
    dispose:()=>{listeners.clear();const index=colliders.indexOf(collider);if(index>=0)colliders.splice(index,1);},
  };
}
export type CityLoungeChair=ReturnType<typeof createCityLoungeChair>;
