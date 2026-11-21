import * as THREE from 'three';
import { CITY_SEASON_OPTIONS, CITY_TIME_OPTIONS, CITY_WEATHER_OPTIONS, type CitySeason, type CityTimeOfDay, type OsCityWeather } from './osCityWeather';
import { CITY_HOLIDAYS, type CityHoliday } from './osCityHolidays';

export interface CityConditions {
  season: CitySeason;
  timeOfDay: CityTimeOfDay;
  weather: OsCityWeather;
  holiday: CityHoliday;
}

const clockFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', timeZoneName: 'short',
});
function clockSnapshot(now: number) {
  const parts = clockFormatter.formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(p => p.type === type)!.value;
  return {actualTime: `${part('hour')}:${part('minute')}:${part('second')}`, timeZone: 'Europe/Berlin', timeZoneLabel: part('timeZoneName'), clockSecond: Math.floor(now / 1000)};
}

/** Both the outdoor terminal and indoor projection read the same city settings. */
export function createCityConditionsDisplay(format: 'station' | 'projection') {
  const wide = format === 'projection';
  const canvas = document.createElement('canvas');
  canvas.width = wide ? 1536 : 768; canvas.height = wide ? 256 : 480;
  const c = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace; texture.generateMipmaps = false; texture.minFilter = THREE.LinearFilter; texture.anisotropy = 4;
  const material = new THREE.MeshBasicMaterial({
    map: texture, transparent: wide, opacity: wide ? .97 : 1,
    color: wide ? new THREE.Color(1.1, 1.36, 1.42) : '#ffffff',
    side: THREE.DoubleSide, depthWrite: !wide, toneMapped: false,
  });
  let conditions: CityConditions = {season: 'summer', timeOfDay: 'day', weather: 'rain', holiday: 'none'};
  let clock = clockSnapshot(Date.now());
  const getSnapshot = () => ({...conditions, ...clock,
    seasonLabel: CITY_SEASON_OPTIONS.find(o => o.id === conditions.season)!.label,
    timeLabel: CITY_TIME_OPTIONS.find(o => o.id === conditions.timeOfDay)!.label,
    weatherLabel: CITY_WEATHER_OPTIONS.find(o => o.id === conditions.weather)!.label,
    holidayLabel: CITY_HOLIDAYS.find(o => o.id === conditions.holiday)!.label.split(' · ')[0],
    academic: conditions.weather.startsWith('academic-'),
  });
  const text = (value: string, x: number, y: number, size: number, muted = false) => {
    c.fillStyle = muted ? '#58a7b9' : '#9beef8'; c.font = `${size}px monospace`;
    c.fillText(value, x, y);
  };
  const drawWeatherIcon = (x: number, y: number, r: number) => {
    c.save(); c.translate(x, y); c.strokeStyle = '#9beef8'; c.lineWidth = 4; c.lineCap = 'round';
    const line = (ax: number, ay: number, bx: number, by: number) => {c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();};
    if (conditions.weather === 'clear') {
      c.beginPath(); c.arc(0, 0, r * .43, 0, Math.PI * 2); c.stroke();
      for (let i = 0; i < 8; i++) {const a = i * Math.PI / 4; line(Math.cos(a) * r * .65, Math.sin(a) * r * .65, Math.cos(a) * r, Math.sin(a) * r);}
    } else if (conditions.weather.includes('fog')) {
      for (let i = -1; i <= 1; i++) line(-r + Math.abs(i) * 10, i * 18, r - Math.abs(i) * 10, i * 18);
    } else {
      c.beginPath(); c.moveTo(-r * .7, r * .15);
      c.bezierCurveTo(-r * 1.3, r * .1, -r, -r * .7, -r * .45, -r * .45);
      c.bezierCurveTo(-r * .3, -r * 1.1, r * .6, -r, r * .65, -r * .4);
      c.bezierCurveTo(r * 1.2, -r * .5, r * 1.25, r * .15, r * .7, r * .15); c.closePath(); c.stroke();
      if (conditions.weather === 'snow') {
        for (const dx of [-24, 4, 32]) {line(dx - 5, 30, dx + 5, 40); line(dx - 5, 40, dx + 5, 30);}
      } else if (conditions.weather === 'storm') {
        line(5, 18, -9, 40); line(-9, 40, 12, 40); line(12, 40, -4, 61);
      } else if (conditions.weather === 'rain' || conditions.weather.includes('rainy')) {
        for (const dx of [-25, 2, 29]) line(dx + 4, 28, dx - 4, 46);
      }
    }
    c.restore();
  };
  const draw = () => {
    const state = getSnapshot(), w = canvas.width, h = canvas.height;
    c.clearRect(0, 0, w, h); c.fillStyle = wide ? 'rgba(13,62,80,.37)' : '#071b29'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#3dc9df'; c.lineWidth = 2; c.strokeRect(10, 10, w - 20, h - 20);
    text(wide ? 'NORTH CITY / LOCAL CONDITIONS' : 'BALCONY / 08', 36, 46, wide ? 24 : 28);
    c.fillStyle = '#9beef8'; c.beginPath(); c.arc(w - 40, 38, 5, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#28768b'; c.beginPath(); c.moveTo(30, 66); c.lineTo(w - 30, 66); c.stroke();
    if (wide) {
      text('LOCAL TIME / BERLIN', 860, 46, 18, true); text(state.actualTime, 1100, 50, 36); text(state.timeZoneLabel, 1325, 46, 18, true);
      for (const [x, label, value] of [[36, 'SEASON', state.seasonLabel], [370, 'TIME OF DAY', state.timeLabel], [704, 'WEATHER', state.weatherLabel], [1150, 'HOLIDAY', state.holidayLabel]] as const) {
        text(label, x, 114, 20, true); text(value.toUpperCase(), x, 180, 42);
        if (x !== 36) {c.strokeStyle = '#28768b'; c.beginPath(); c.moveTo(x - 25, 94); c.lineTo(x - 25, 208); c.stroke();}
      }
      if (state.academic) text('DARK ACADEMIA', 704, 222, 16, true);
    } else {
      text('LOCAL TIME / BERLIN', 36, 102, 19, true); text(state.actualTime, 36, 158, 50); text(state.timeZoneLabel, 306, 154, 22, true);
      drawWeatherIcon(642, 132, 34);
      for (const [x, y, label, value] of [[36, 205, 'SEASON', state.seasonLabel], [390, 205, 'TIME OF DAY', state.timeLabel], [36, 290, 'WEATHER', state.weatherLabel], [390, 290, 'HOLIDAY', state.holidayLabel]] as const) {
        text(label, x, y, 19, true); text(value.toUpperCase(), x, y + 40, 30);
      }
      if (state.academic) text('DARK ACADEMIA', 36, 357, 17, true);
      c.strokeStyle = '#28768b'; c.beginPath(); c.moveTo(30, 387); c.lineTo(w - 30, 387); c.stroke();
      text('TOUCH TO SET CONDITIONS', 36, 431, 23);
    }
    texture.needsUpdate = true;
  };
  const setConditions = (value: CityConditions, now = Date.now()) => {conditions = {...value}; clock = clockSnapshot(now); draw();};
  const updateClock = (now: number) => {
    // Clock ticks use wall time even when scene time is simulated or motion is reduced.
    if (Math.floor(now / 1000) === clock.clockSecond) return false;
    clock = clockSnapshot(now); draw(); return true;
  };
  draw();
  return {material, setConditions, updateClock, getSnapshot};
}
