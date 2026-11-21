import * as THREE from 'three';
import type {CityStandingResident} from './osCityStandingResidents';
import {createCityVenueTraffic,type CityVenueTrafficOptions} from './osCityVenueTraffic';
import {CITY_MALL_DOOR_Z} from './osCityMall';
import {createCityMallResidentTraffic,type CityMallResidentServices} from './osCityMallResidentTraffic';

export const CITY_MALL_VISITS_KEY='north-city-data-mall-visits-v1';
type Options=Omit<CityVenueTrafficOptions,'storageKey'|'entrance'>&{mallResidents?:CityMallResidentServices;walkingPaths?:THREE.Vector3[][]};

/** Separate shopping identities use the two portals around the central data trunk. */
export function createCityMallTraffic(residents:CityStandingResident[],options:Options){
  const c=options.center;
  // The mall faces west: its local +Z is district -X, local +X is district +Z.
  const point=(x:number,z:number)=>new THREE.Vector3(c.x-z,options.supportHeight(c.x-z,c.z+x),c.z+x);
  let visits:ReturnType<typeof createCityVenueTraffic>|undefined;
  const residentRoutine=options.mallResidents?createCityMallResidentTraffic({center:c,obstacles:options.obstacles,plazaResidents:residents,
    mall:options.mallResidents,supportHeight:options.supportHeight,doorReady:options.doorReady,peers:()=>visits?.travelers()??[],walkingPaths:options.walkingPaths,
    now:options.now,random:options.random,storage:options.storage}):undefined;
  options.mallResidents?.setMotionSampler(id=>residentRoutine?.sample(id));
  visits=createCityVenueTraffic(residents,{...options,obstacles:[...options.obstacles,...(residentRoutine?.plazaObstacles??[])],
    canAdvance:(a,b)=>(options.canAdvance?.(a,b)??true)&&(residentRoutine?.canAdvance(a,b)??true),storageKey:CITY_MALL_VISITS_KEY,entrance:{
    approach:leaving=>point(leaving?3.5:-3.5,10.8),
    interior:leaving=>point(leaving?3.5:-3.5,6.85),
    contains:p=>Math.abs(p.z-c.z)<4.5&&p.x>c.x-12&&p.x<c.x-6.5,
    crossesDoor:(a,b)=>Math.abs(Math.abs(b.z-c.z)-3.5)<.9&&(a.x-(c.x-CITY_MALL_DOOR_Z))*(b.x-(c.x-CITY_MALL_DOOR_Z))<=0,
  }});
  const plazaVisits=visits;
  return{...plazaVisits,residentRoutine,
    update(delta:number,reducedMotion=false){plazaVisits.update(delta,reducedMotion);residentRoutine?.update(delta,reducedMotion);},
    wantsDoor:()=>plazaVisits.wantsDoor()||(residentRoutine?.wantsDoor()??false),
    snapshot:()=>{const plaza=plazaVisits.snapshot(),indoor=residentRoutine?.snapshot();return{...plaza,combinedTargetCount:plaza.targetCount+(indoor?.targetCount??0),residentRoutine:indoor};},
    dispose(){plazaVisits.dispose();residentRoutine?.dispose();},
  };
}
