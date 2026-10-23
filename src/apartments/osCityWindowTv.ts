import * as THREE from 'three';
import type { CityTimeOfDay } from './osCityWeather';

type Layout = 'atlas' | 'room';
export const CITY_TV_STRENGTH: Record<CityTimeOfDay, number> = { night: 1, evening: 1, morning: .82, day: .42 };
export interface CityWindowSettings { shadowsPercent: number; illuminatedPercent: number; tvPercent: number }
export const CITY_WINDOW_DEFAULTS: CityWindowSettings = { shadowsPercent: 40, illuminatedPercent: 65, tvPercent: 40 };
export function normalizeCityWindowSettings(value: Partial<CityWindowSettings>, fallback = CITY_WINDOW_DEFAULTS): CityWindowSettings {
  const percent = (key: keyof CityWindowSettings) => Number.isFinite(value[key]) ? Math.round(THREE.MathUtils.clamp(value[key]!, 0, 100)) : fallback[key];
  return { shadowsPercent: percent('shadowsPercent'), illuminatedPercent: percent('illuminatedPercent'), tvPercent: percent('tvPercent') };
}

// Three different permutations keep coverage stable as a slider moves and
// distribute each percentage evenly through every hundred residential rooms.
export function cityWindowRank(id: number, channel: number) {
  const block = Math.floor(id / 100), multiplier = channel === 0 ? 37 : channel === 1 ? 53 : 71;
  return ((id % 100) * multiplier + (block * 17 + Math.floor(block / 13) * 11 + channel * 29) % 100) % 100;
}
export function cityWindowFlags(id: number, settings = CITY_WINDOW_DEFAULTS) {
  const illuminated = cityWindowRank(id, 0) + .5 < settings.illuminatedPercent;
  return { illuminated, shadows: illuminated && cityWindowRank(id, 1) + .5 < settings.shadowsPercent,
    tv: illuminated && cityWindowRank(id, 2) + .5 < settings.tvPercent };
}

/** Default TV selection. Integer rank arithmetic is shared with the shader. */
export function isCityTvWindow(id: number) {
  return cityWindowRank(id, 2) < 40;
}
const hash = (id: number) => {
  const value = Math.sin(id * 12.9898 + 1.7) * 43758.5453;
  return value - Math.floor(value);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth=(a:number,b:number,value:number)=>{const t=THREE.MathUtils.clamp((value-a)/(b-a),0,1);return t*t*(3-2*t);};
export const CITY_WINDOW_SHADOW_SLOT_SECONDS=450;
// Small integer arithmetic stays exact in both JavaScript and GLSL float precision.
const shadowHash=(id:number,event:number,salt:number)=>{const x=((id%8191)*127+(event%1021)*73+salt*199)%2039;return ((x*x+37*x+17)%2039)/2039;};
export function sampleCityWindowShadow(id:number,elapsed:number,reducedMotion=false){
  const time=reducedMotion?0:Math.max(0,elapsed),offset=shadowHash(id,0,1)*450,shifted=time+offset,event=Math.floor(shifted/450);
  const start=75+shadowHash(id,event,2)*150,duration=4+shadowHash(id,event,3)*3,age=shifted-event*450-start;
  const progress=THREE.MathUtils.clamp(age/duration,0,1),direction=shadowHash(id,event,4)<.5?-1:1;
  const style=Math.floor(shadowHash(id,event,5)*6),height=.50+shadowHash(id,event,6)*.18,width=.075+shadowHash(id,event,7)*.035;
  const motion=Math.floor(shadowHash(id,event,8)*3),cross=mix(-.28,1.28,progress),pause=.28+shadowHash(id,event,9)*.44+.018*Math.sin(progress*Math.PI),glance=mix(-.20,.58,Math.sin(progress*Math.PI));
  let x=motion===0?cross:motion===1?pause:glance;if(direction<0)x=1-x;
  const opacity=reducedMotion?0:smooth(0,.65,age)*(1-smooth(duration-.75,duration,age));
  const eventStart=event*450+start-offset,nextStart=(event+1)*450+75+shadowHash(id,event+1,2)*150-offset;
  return {visible:opacity>0,opacity,progress,x,headY:1.04-height+.06,style,height,width,direction,motion,durationSeconds:duration,eventIndex:event,eventStartSeconds:eventStart,nextAppearanceSeconds:age<0?eventStart:nextStart};
}
export function sampleCityWindowTv(id: number, elapsed: number, reducedMotion = false) {
  const time = reducedMotion ? 0 : Math.max(0, elapsed);
  const age = time / (1.6 + hash(id + 3) * 2.2) + hash(id + 17) * 80;
  const cut = Math.floor(age), phase = age - cut;
  const transition = Math.min(1, phase / .24), blend = transition * transition * (3 - 2 * transition);
  const program = mix(hash(id + cut * 7), hash(id + (cut + 1) * 7), blend);
  const shadow=sampleCityWindowShadow(id,elapsed,reducedMotion);
  return {
    id, selected: isCityTvWindow(id), light: .06 + 2.4 * program * program,
    shadowX:shadow.x,shadowY:shadow.headY,shadow,
    color: [mix(.30, 1, program), mix(.57, .48, program), mix(1, .36, program)],
  };
}

/** GPU-only interior light/shadow animation. All window geometry and maps stay
 * static. Per-face IDs survive batching and keep repeated atlases independent. */
export function createCityWindowTv(label: string) {
  const timeUniform = { value: 0 }, strengthUniform = { value: CITY_TV_STRENGTH.day };
  const motionUniform={value:1};
  const coverageUniform = { value: new THREE.Vector3(40, 65, 40) };
  const materials = new Set<THREE.MeshStandardMaterial>();
  const faces = new Set<string>(), sampleIds: number[] = [], windowIds: number[] = [];
  let settings = { ...CITY_WINDOW_DEFAULTS };
  let windowCount = 0, animatedWindowCount = 0, illuminatedWindowCount = 0, shadowWindowCount = 0, elapsed = 0, reducedMotion = false, timeOfDay: CityTimeOfDay = 'day';
  function countWindow(id: number) {
    const flags = cityWindowFlags(id, settings);
    if (flags.illuminated) illuminatedWindowCount++;
    if (flags.shadows) shadowWindowCount++;
    if (flags.tv) animatedWindowCount++;
  }
  function setSettings(value: Partial<CityWindowSettings>) {
    settings = normalizeCityWindowSettings(value, settings);
    coverageUniform.value.set(settings.shadowsPercent, settings.illuminatedPercent, settings.tvPercent);
    illuminatedWindowCount = shadowWindowCount = animatedWindowCount = 0;
    windowIds.forEach(countWindow);
  }

  function material(source: THREE.MeshStandardMaterial, layout: Layout, inPlace = false, fullOpening = false) {
    const result = inPlace ? source : source.clone();
    if (materials.has(result)) return result;
    const columns = layout === 'atlas' ? 8 : 1, rows = layout === 'atlas' ? 24 : 1;
    const previous = result.onBeforeCompile, cacheKey = result.customProgramCacheKey();
    result.name += ' · TV-lit rooms';
    result.userData.cityWindowTv = { layout, columns, rows, targetCoverage: .4, fullOpening };
    result.onBeforeCompile = (shader, renderer) => {
      previous.call(result, shader, renderer);
      shader.uniforms.cityTvTime = timeUniform;
      shader.uniforms.cityTvStrength = strengthUniform;
      shader.uniforms.cityWindowMotion = motionUniform;
      shader.uniforms.cityWindowCoverage = coverageUniform;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
        attribute float cityTvFace;
        varying float vCityTvFace;
        varying vec2 vCityTvUv;`);
      shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        vCityTvFace = cityTvFace;
        vCityTvUv = uv;`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        uniform float cityTvTime;
        uniform float cityTvStrength;
        uniform float cityWindowMotion;
        uniform vec3 cityWindowCoverage;
        varying float vCityTvFace;
        varying vec2 vCityTvUv;
        float cityTvHash(float id) { return fract(sin(id * 12.9898 + 1.7) * 43758.5453); }
        float cityShadowHash(float id,float event,float salt) {
          float x=mod(mod(id,8191.0)*127.0+mod(event,1021.0)*73.0+salt*199.0,2039.0);
          return mod(x*x+37.0*x+17.0,2039.0)/2039.0;
        }
        float cityShadowEllipse(vec2 p,vec2 center,vec2 radii) {
          return 1.0-smoothstep(.82,1.08,length((p-center)/radii));
        }
        float cityShadowLimb(vec2 p,vec2 a,vec2 b,float radius) {
          vec2 ab=b-a;float t=clamp(dot(p-a,ab)/max(.00001,dot(ab,ab)),0.0,1.0);
          return 1.0-smoothstep(radius,radius+.014,length(p-a-t*ab));
        }
        float cityWindowRank(float id, float channel) {
          float block = floor(id / 100.0);
          float multiplier = channel < .5 ? 37.0 : channel < 1.5 ? 53.0 : 71.0;
          return mod(mod(id, 100.0) * multiplier + mod(block * 17.0 + floor(block / 13.0) * 11.0 + channel * 29.0, 100.0), 100.0);
        }`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // Canvas atlas rows run downwards. Keep light off frames and masonry.
        vec2 tvGrid = vec2(${columns.toFixed(1)}, ${rows.toFixed(1)});
        vec2 tvCellUv = clamp(vec2(vCityTvUv.x, 1.0 - vCityTvUv.y), vec2(0.0), vec2(.999999)) * tvGrid;
        vec2 tvCell = floor(tvCellUv);
        vec2 tvLocal = fract(tvCellUv);
        float tvId = floor(vCityTvFace + .5) * ${columns * rows}.0 + tvCell.y * ${columns}.0 + tvCell.x;
        vec2 tvMin = ${layout === 'atlas' ? 'vec2(.125, .1875)' : 'vec2(.035, .045)'};
        vec2 tvMax = ${layout === 'atlas' ? 'vec2(.859375, .6328125)' : 'vec2(.965, .955)'};
        vec2 tvP = (tvLocal - tvMin) / (tvMax - tvMin);
        float tvOpening = ${fullOpening ? '1.0' : 'smoothstep(0.0, .055, tvP.x) * (1.0 - smoothstep(.945, 1.0, tvP.x)) * smoothstep(0.0, .055, tvP.y) * (1.0 - smoothstep(.945, 1.0, tvP.y))'};
        float roomLit = 1.0 - step(cityWindowCoverage.y, cityWindowRank(tvId, 0.0) + .5);
        float roomShadows = roomLit * (1.0 - step(cityWindowCoverage.x, cityWindowRank(tvId, 1.0) + .5));
        float roomTv = roomLit * (1.0 - step(cityWindowCoverage.z, cityWindowRank(tvId, 2.0) + .5));
        float tvMask = tvOpening * roomTv;
        float tvAge = cityTvTime / (1.6 + cityTvHash(tvId + 3.0) * 2.2) + cityTvHash(tvId + 17.0) * 80.0;
        float tvCut = floor(tvAge);
        float tvProgram = mix(cityTvHash(tvId + tvCut * 7.0), cityTvHash(tvId + (tvCut + 1.0) * 7.0), smoothstep(0.0, .24, fract(tvAge)));
        float tvLight = .06 + 2.4 * tvProgram * tvProgram;
        // A single short appearance per independently jittered 7.5-minute slot.
        // Adjacent starts are 5–10 minutes apart; the room is clear between visits.
        float shadowOffset=cityShadowHash(tvId,0.0,1.0)*450.0;
        float shadowShifted=cityTvTime+shadowOffset,shadowEvent=floor(shadowShifted/450.0);
        float shadowStart=75.0+cityShadowHash(tvId,shadowEvent,2.0)*150.0;
        float shadowDuration=4.0+cityShadowHash(tvId,shadowEvent,3.0)*3.0;
        float shadowAge=mod(shadowShifted,450.0)-shadowStart;
        float shadowFade=smoothstep(0.0,.65,shadowAge)*(1.0-smoothstep(shadowDuration-.75,shadowDuration,shadowAge))*cityWindowMotion;
        float tvShadow=0.0;
        if(shadowFade>.001&&roomShadows>.5) {
          float progress=clamp(shadowAge/shadowDuration,0.0,1.0);
          float direction=cityShadowHash(tvId,shadowEvent,4.0)<.5?-1.0:1.0;
          float style=floor(cityShadowHash(tvId,shadowEvent,5.0)*6.0);
          float personHeight=.50+cityShadowHash(tvId,shadowEvent,6.0)*.18;
          float personWidth=.075+cityShadowHash(tvId,shadowEvent,7.0)*.035;
          float motion=floor(cityShadowHash(tvId,shadowEvent,8.0)*3.0);
          float centerX=motion<.5?mix(-.28,1.28,progress):motion<1.5?.28+cityShadowHash(tvId,shadowEvent,9.0)*.44+.018*sin(progress*3.14159265):mix(-.20,.58,sin(progress*3.14159265));
          if(direction<0.0)centerX=1.0-centerX;
          float gait=sin(progress*12.56637+cityShadowHash(tvId,shadowEvent,10.0)*6.28)*(motion>0.5&&motion<1.5?.12:1.0);
          float headY=1.04-personHeight+.06,shoulderY=headY+.115,hipY=1.04-personHeight*.34;
          float lean=.018*sin(progress*3.14159265)*direction;
          vec2 p=tvP;p.x-=lean*(1.0-tvP.y);
          float human=cityShadowEllipse(p,vec2(centerX,headY),vec2(.044+personWidth*.12,.060));
          human=max(human,cityShadowLimb(p,vec2(centerX,headY+.04),vec2(centerX,shoulderY+.025),.027));
          float shoulderWidth=personWidth*(style>1.5&&style<2.5?1.22:1.0);
          float torsoWidth=mix(shoulderWidth,personWidth*.72,clamp((p.y-shoulderY)/max(.04,hipY-shoulderY),0.0,1.0));
          float torso=(1.0-smoothstep(torsoWidth,torsoWidth+.018,abs(p.x-centerX)))*smoothstep(shoulderY-.025,shoulderY+.015,p.y)*(1.0-smoothstep(hipY-.015,hipY+.035,p.y));
          human=max(human,torso);
          // Hair, coat shape and body proportions change between rooms and visits.
          if(style>.5&&style<1.5)human=max(human,cityShadowEllipse(p,vec2(centerX-.014,headY+.025),vec2(.067,.087)));
          if(style>2.5&&style<3.5)human=max(human,cityShadowEllipse(p,vec2(centerX-.040*direction,headY-.052),vec2(.029,.031)));
          if(style>3.5&&style<4.5)human=max(human,cityShadowEllipse(p,vec2(centerX,headY+.015),vec2(.072,.089)));
          if(style>4.5)human=max(human,cityShadowEllipse(p,vec2(centerX-.025*direction,headY+.058),vec2(.059,.105)));
          if(style>.5&&style<2.5)human=max(human,(1.0-smoothstep(personWidth,personWidth+.02,abs(p.x-centerX)))*smoothstep(hipY-.04,hipY,p.y)*(1.0-smoothstep(hipY+.10,hipY+.14,p.y)));
          for(int side=0;side<2;side++) {
            float signSide=side==0?-1.0:1.0;
            vec2 shoulder=vec2(centerX+signSide*shoulderWidth*.86,shoulderY+.025),elbow=vec2(centerX+signSide*(personWidth+.025)+gait*.025*signSide,shoulderY+personHeight*.18),hand=vec2(centerX+signSide*(personWidth*.80)+gait*.055*signSide,hipY+.015);
            human=max(human,cityShadowLimb(p,shoulder,elbow,.022));human=max(human,cityShadowLimb(p,elbow,hand,.018));
            vec2 hip=vec2(centerX+signSide*.037,hipY),knee=vec2(centerX+signSide*.045+gait*.036*signSide,1.04-personHeight*.17),foot=vec2(centerX+signSide*.045-gait*.065*signSide,1.05);
            human=max(human,cityShadowLimb(p,hip,knee,.028));human=max(human,cityShadowLimb(p,knee,foot,.023));
          }
          tvShadow=human*.86*shadowFade*roomShadows;
        }
        vec3 tvColor = mix(vec3(.30, .57, 1.0), vec3(1.0, .48, .36), tvProgram);
        float tvWash = tvLight * (1.0 - tvShadow);
        // These rooms have their overhead lights off. Replace their steady
        // emission, rather than laying a small TV ripple over bright static lamps.
        // Keep TV scene-to-scene contrast independent of the rare human appearances.
        float tvDetail = clamp(dot(diffuseColor.rgb, vec3(.3, .5, .2)) * 2.0, .40, .80);
        vec3 steadyRoomLight = max(totalEmissiveRadiance, vec3(.85, .75, .60) * (.15 + cityTvStrength * .25) * tvDetail);
        steadyRoomLight *= 1.0 - tvShadow * cityTvStrength * .88;
        totalEmissiveRadiance = mix(totalEmissiveRadiance, steadyRoomLight, tvOpening * roomLit);
        vec3 tvInteriorLight = tvColor * (.018 + tvWash * tvDetail * 3.8);
        totalEmissiveRadiance = mix(totalEmissiveRadiance, tvInteriorLight, tvMask * cityTvStrength);
        diffuseColor.rgb *= 1.0 - tvMask * cityTvStrength * (.66 + tvShadow * .26);
        diffuseColor.rgb *= 1.0 - tvOpening * roomShadows * (1.0 - roomTv) * tvShadow * cityTvStrength * .55;
        totalEmissiveRadiance *= 1.0 - tvOpening * (1.0 - roomLit);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .022, .032), tvOpening * (1.0 - roomLit) * .97);
      `);
    };
    result.customProgramCacheKey = () => cacheKey + '|city-window-appearance-v5-rare-people-' + layout + (fullOpening ? '-whole-quad' : '');
    result.needsUpdate = true;
    materials.add(result);
    return result;
  }

  function tagGeometry<T extends THREE.BufferGeometry>(geometry: T, faceId: number, layout: Layout, count = true): T {
    if (!Number.isInteger(faceId) || faceId < 0 || faceId > 60000) throw new Error('Invalid TV window face ID');
    geometry.setAttribute('cityTvFace', new THREE.Float32BufferAttribute(new Float32Array(geometry.getAttribute('position').count).fill(faceId), 1));
    const key = `${layout}:${faceId}`;
    if (count && !faces.has(key)) {
      faces.add(key);
      const cells = layout === 'atlas' ? 192 : 1;
      for (let cell = 0; cell < cells; cell++) {
        const id = faceId * cells + cell;
        windowCount++; windowIds.push(id); countWindow(id);
        if (isCityTvWindow(id)) {
          if (sampleIds.length < 12) sampleIds.push(id);
        }
      }
    }
    return geometry;
  }
  function update(time: number, reduced: boolean, selectedTime: CityTimeOfDay) {
    elapsed = Math.max(0, time); reducedMotion = reduced; timeOfDay = selectedTime;
    timeUniform.value = reduced ? 0 : elapsed;
    motionUniform.value=reduced?0:1;
    strengthUniform.value = CITY_TV_STRENGTH[timeOfDay];
  }
  function snapshot() {
    return { label, settings: { ...settings }, windowCount, illuminatedWindowCount, shadowWindowCount, animatedWindowCount,
      coverage: illuminatedWindowCount ? animatedWindowCount / illuminatedWindowCount : 0, targetCoverage: settings.tvPercent / 100,
      shadowCoverage: illuminatedWindowCount ? shadowWindowCount / illuminatedWindowCount : 0,
      illuminatedCoverage: windowCount ? illuminatedWindowCount / windowCount : 0,
      faceCount: faces.size, materialCount: materials.size, elapsed, reducedMotion, timeOfDay, strength: strengthUniform.value,
      staticGeometry: true, animatedTextures: false, extraPointLights: 0,
      shadowAppearances:{intervalRangeSeconds:[300,600],durationRangeSeconds:[4,7],styles:6,motions:['crossing','pause','glance'],independentWindows:true},
      samples: sampleIds.map(id => ({ ...sampleCityWindowTv(id, elapsed, reducedMotion), ...cityWindowFlags(id, settings) })) };
  }
  return { material, tagGeometry, update, snapshot, setSettings, getSettings: () => ({ ...settings }) };
}
