import { Color } from 'three';
import { MASTERPLAN_RESCALE } from '../config/island';
import { SEASONS as ISLAND_SEASONS, SEASON_PROFILES as ISLAND_SEASON_PROFILES } from '../config/seasons';
export { ISLAND_SEASONS, ISLAND_SEASON_PROFILES };

export const ISLAND_TIMES = ['sunrise', 'noon', 'sunset', 'night'] as const;
export type IslandSeason = typeof ISLAND_SEASONS[number];
export type IslandTimeOfDay = typeof ISLAND_TIMES[number];
export type WeatherMode = 'clear' | 'cloudy' | 'rain' | 'fog' | 'storm' | 'snow'
  | 'academic-autumn' | 'academic-overcast' | 'academic-rainy-dusk' | 'academic-foggy-night';
export const ISLAND_WEATHER_OPTIONS: ReadonlyArray<{ id: WeatherMode; label: string; academic?: boolean }> = [
  { id: 'clear', label: 'Clear' }, { id: 'cloudy', label: 'Overcast' },
  { id: 'rain', label: 'Rain' }, { id: 'fog', label: 'Fog' },
  { id: 'storm', label: 'Storm' }, { id: 'snow', label: 'Snow' },
  { id: 'academic-autumn', label: 'After rain', academic: true },
  { id: 'academic-overcast', label: 'Soft overcast', academic: true },
  { id: 'academic-rainy-dusk', label: 'Drizzle', academic: true },
  { id: 'academic-foggy-night', label: 'Dense fog', academic: true },
];
export interface IslandEnvironmentState {
  season: IslandSeason;
  timeOfDay: IslandTimeOfDay;
  weather: WeatherMode;
}

const TIMES = {
  sunrise: { sky: ['#1a2639', '#ffa67e', '#ffe6a3'], sun: 3.8, sunColor: '#ffc8a0', ambient: 2.4, hemi: '#ffd8c0', ground: '#1b2025', fog: '#fcd2b8', density: .0018, exposure: 1.15, dayMix: .4, cloudLight: .55, azimuth: -65 },
  noon: { sky: ['#162a45', '#64a3be', '#a8cbdc'], sun: 5.2, sunColor: '#ffffff', ambient: 2.55, hemi: '#bee4eb', ground: '#2f3e3a', fog: '#99b9bf', density: .0006, exposure: 1.22, dayMix: 1, cloudLight: 1, azimuth: -45 },
  sunset: { sky: ['#0b0e24', '#ff5e62', '#ff9966'], sun: 3.2, sunColor: '#ff5c20', ambient: 2.2, hemi: '#ff9670', ground: '#181822', fog: '#e2725b', density: .0011, exposure: 1.1, dayMix: .25, cloudLight: .42, azimuth: 115 },
  night: { sky: ['#02040a', '#061021', '#03070f'], sun: .85, sunColor: '#8ab0ff', ambient: .9, hemi: '#0c1630', ground: '#04070a', fog: '#050912', density: .0008, exposure: 1.05, dayMix: 0, cloudLight: .025, azimuth: -45 },
} as const;

interface WeatherProfile {
  sky: readonly [string, string, string]; fog: string; mix: number;
  sun: number; ambient: number; density: number; walkDensity: number;
  precipitation: 'none' | 'rain' | 'snow'; amount: number; rainAudio: number;
}
export const ISLAND_WEATHER_PROFILES: Readonly<Record<WeatherMode, WeatherProfile>> = {
  clear: { sky: ['#162a45', '#64a3be', '#a8cbdc'], fog: '#99b9bf', mix: 0, sun: 1, ambient: 1, density: 0, walkDensity: 0, precipitation: 'none', amount: 0, rainAudio: 0 },
  cloudy: { sky: ['#526574', '#8d9eaa', '#b5c2c9'], fog: '#9aaeb9', mix: .85, sun: .3, ambient: 1, density: .0015, walkDensity: .004, precipitation: 'none', amount: 0, rainAudio: 0 },
  rain: { sky: ['#273c50', '#536d7c', '#788d98'], fog: '#718692', mix: .82, sun: .35, ambient: .85, density: .0022, walkDensity: .006, precipitation: 'rain', amount: 1, rainAudio: .34 },
  fog: { sky: ['#7d909d', '#a7b6bf', '#c0cbd1'], fog: '#b7c7ce', mix: .8, sun: .15, ambient: 1.05, density: .008, walkDensity: .024, precipitation: 'none', amount: 0, rainAudio: 0 },
  storm: { sky: ['#172633', '#344652', '#4e616c'], fog: '#41535f', mix: .9, sun: .18, ambient: .6, density: .003, walkDensity: .009, precipitation: 'rain', amount: 1, rainAudio: .42 },
  snow: { sky: ['#697e93', '#a1b7c8', '#cfdee6'], fog: '#c5d5e1', mix: .78, sun: .4, ambient: 1.08, density: .0035, walkDensity: .01, precipitation: 'snow', amount: 1, rainAudio: 0 },
  'academic-autumn': { sky: ['#384a53', '#708187', '#9ca6a7'], fog: '#809295', mix: .72, sun: .45, ambient: .95, density: .0024, walkDensity: .0075, precipitation: 'none', amount: 0, rainAudio: 0 },
  'academic-overcast': { sky: ['#45565e', '#87989b', '#b2bcbc'], fog: '#95a7a8', mix: .75, sun: .45, ambient: 1.08, density: .00155, walkDensity: .0045, precipitation: 'none', amount: 0, rainAudio: 0 },
  'academic-rainy-dusk': { sky: ['#334653', '#657b86', '#8e9ca3'], fog: '#718692', mix: .8, sun: .32, ambient: .86, density: .0027, walkDensity: .008, precipitation: 'rain', amount: .35, rainAudio: .14 },
  'academic-foggy-night': { sky: ['#526775', '#859ba8', '#a9bdc6'], fog: '#9aaeb9', mix: .92, sun: .1, ambient: .8, density: .0095, walkDensity: .028, precipitation: 'none', amount: 0, rainAudio: 0 },
};

export interface ResolvedIslandEnvironment {
  dayMix: number; sky: readonly Color[]; sunIntensity: number; sunColor: Color;
  sunPosition: readonly [number, number, number]; hemisphereIntensity: number;
  hemisphereSky: Color; hemisphereGround: Color; fogColor: Color; fogDensity: number;
  exposure: number; precipitation: 'none' | 'rain' | 'snow'; precipitationAmount: number;
  rainAudio: number; lightning: boolean; noonElevation: number;
}
const cache = new Map<string, ResolvedIslandEnvironment>();

/** Pure, cached target calculation. Consumers copy colors; never mutate cached profiles. */
export function resolveIslandEnvironment(state: IslandEnvironmentState, walking = false): ResolvedIslandEnvironment {
  const key = `${state.season}:${state.timeOfDay}:${state.weather}:${walking}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const season = ISLAND_SEASON_PROFILES[state.season], time = TIMES[state.timeOfDay], weather = ISLAND_WEATHER_PROFILES[state.weather];
  const night = state.timeOfDay === 'night';
  const daylight = night ? 1 : season.daylight;
  const seasonalColor = (color: string) => new Color(color).lerp(new Color(season.tint).multiplyScalar(time.cloudLight), night ? 0 : season.tintMix);
  const cloudColor = (color: string) => new Color(color).multiplyScalar(time.cloudLight * (night ? 1 : season.ambient));
  const elevation = (state.timeOfDay === 'noon' ? season.noonElevation : night ? 48 : 5) * Math.PI / 180;
  const azimuth = time.azimuth * Math.PI / 180, distance = 350 * MASTERPLAN_RESCALE;
  const result: ResolvedIslandEnvironment = {
    dayMix: time.dayMix,
    sky: time.sky.map((color, i) => seasonalColor(color).lerp(cloudColor(weather.sky[i]), weather.mix)),
    sunIntensity: time.sun * daylight * weather.sun,
    sunColor: new Color(time.sunColor).lerp(new Color(night ? '#8ab0ff' : '#d5e0e5'), weather.mix * .4),
    sunPosition: [Math.sin(azimuth) * Math.cos(elevation) * distance, Math.sin(elevation) * distance, Math.cos(azimuth) * Math.cos(elevation) * distance],
    hemisphereIntensity: time.ambient * (night ? 1 : season.ambient) * weather.ambient,
    hemisphereSky: seasonalColor(time.hemi).lerp(cloudColor(weather.sky[2]), weather.mix * .35),
    hemisphereGround: new Color(time.ground),
    fogColor: seasonalColor(time.fog).lerp(cloudColor(weather.fog), weather.mix),
    fogDensity: weather.density ? (walking ? weather.walkDensity : weather.density) : time.density / MASTERPLAN_RESCALE,
    exposure: time.exposure,
    precipitation: weather.precipitation, precipitationAmount: weather.amount, rainAudio: weather.rainAudio,
    lightning: state.weather === 'storm', noonElevation: season.noonElevation,
  };
  cache.set(key, result);
  return result;
}
