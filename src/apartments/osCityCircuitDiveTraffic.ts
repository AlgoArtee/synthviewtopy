import * as THREE from 'three';
import type {CityStandingResident} from './osCityStandingResidents';
import {createCityVenueTraffic,type CityVenueTrafficOptions} from './osCityVenueTraffic';

export const CITY_DIVE_VISITS_KEY='north-city-circuit-dive-visits-v1';
type Options=Omit<CityVenueTrafficOptions,'storageKey'|'entrance'|'excludedIds'>;

/** Preserve Circuit Dive's saved identities and its inward-facing entrance lanes. */
export function createCityCircuitDiveTraffic(residents:CityStandingResident[],options:Options){
  const c=options.center,floor=c.y-.018;
  return createCityVenueTraffic(residents,{...options,storageKey:CITY_DIVE_VISITS_KEY,entrance:{
    approach:leaving=>new THREE.Vector3(c.x+(leaving?.56:-.56),floor,c.z-9.65),
    interior:leaving=>new THREE.Vector3(c.x+(leaving?.56:-.56),c.y+.22,c.z-4.4),
    contains:p=>Math.abs(p.x-c.x)<3&&p.z>c.z-11&&p.z<c.z-3.8,
    crossesDoor:(a,b)=>Math.abs(b.x-c.x)<1.25&&(a.z-(c.z-6.24))*(b.z-(c.z-6.24))<=0,
  }});
}
