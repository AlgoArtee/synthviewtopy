export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = typeof SEASONS[number];
export const SEASON_OPTIONS: { id: Season; label: string }[] = [
  { id: 'spring', label: 'Spring' }, { id: 'summer', label: 'Summer' },
  { id: 'autumn', label: 'Autumn' }, { id: 'winter', label: 'Winter' },
];
export const isSeason = (value: string): value is Season => SEASONS.some(season => season === value);

/** Shared art direction for a speculative temperate coast at ~55 N, not a forecast. */
export const SEASON_PROFILES = {
  spring: { noonElevation: 35, daylight: .95, ambient: .95, tint: '#b8e0e2', tintMix: .06 },
  summer: { noonElevation: 58, daylight: 1.15, ambient: 1.1, tint: '#7fb9da', tintMix: .08 },
  autumn: { noonElevation: 35, daylight: .8, ambient: .85, tint: '#9b9790', tintMix: .12 },
  winter: { noonElevation: 12, daylight: .55, ambient: .7, tint: '#8ba8c1', tintMix: .15 },
} as const;
