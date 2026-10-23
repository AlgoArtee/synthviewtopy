import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const output=process.env.CITY_OUTPUT??'output/north-city-seasons/live';
const url=process.env.CITY_URL??'http://127.0.0.1:5178/room.html?id=os-city-apartment';
await mkdir(output,{recursive:true});
const report={checks:[],errors:[],combinations:[]};
const check=(condition,message)=>{assert.ok(condition,message);report.checks.push(message);};
const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']});
const key='north-city-environment-v1';
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
let page=await context.newPage();
function watch(p){p.on('pageerror',e=>report.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});}
watch(page);
const ready=async()=>{await page.waitForFunction(()=>window.render_game_to_text&&JSON.parse(window.render_game_to_text()).ready,null,{timeout:180000});};
const state=()=>page.evaluate(()=>JSON.parse(window.render_game_to_text()));
const choose=async(id,value)=>{await page.locator(`#city-${id}-select`).selectOption(value);};
try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await ready();console.log('Apartment ready');
  check(await page.locator('#city-season-select').isVisible(),'Season selector visible above time/weather');
  assert.deepEqual(await page.locator('#city-season-select option').evaluateAll(options=>options.map(o=>o.value)),['spring','summer','autumn','winter']);
  await choose('time','day');await choose('weather','clear');await choose('season','summer');
  const summer=(await state()).weather;
  await page.screenshot({path:`${output}/summer-controls.png`});
  await choose('season','winter');
  const winter=(await state()).weather;
  check(winter.mode==='clear'&&winter.timeOfDay==='day'&&winter.season==='winter','Season preserves selected weather/time');
  check(summer.actual.sunIntensity>winter.actual.sunIntensity*2&&summer.actual.ambientIntensity>winter.actual.ambientIntensity*1.5,'Actual summer lights are brighter than winter');
  check(summer.actual.sunPosition[1]>winter.actual.sunPosition[1]*3,'Actual winter sun is lower');
  await page.screenshot({path:`${output}/winter-controls.png`});
  // Exercise real change handlers for the complete cross product; compare both
  // rendered outlooks to the real resolver, including particles and seasonal leaves.
  report.combinations=await page.evaluate(async()=>{
    const {getCityWeatherPreset,CITY_SEASON_OPTIONS,CITY_TIME_OPTIONS,CITY_WEATHER_OPTIONS}=await import('/src/apartments/osCityWeather.ts');
    const results=[];
    const select=(kind,value)=>{const el=document.querySelector(`#city-${kind}-select`);el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));};
    for(const {id:season} of CITY_SEASON_OPTIONS)for(const {id:time} of CITY_TIME_OPTIONS)for(const {id:weather} of CITY_WEATHER_OPTIONS){
      select('season',season);select('time',time);select('weather',weather);
      const s=JSON.parse(window.render_game_to_text()),p=getCityWeatherPreset(weather,time,season),bad=[];
      const expect=(ok,label)=>{if(!ok)bad.push(label);};
      expect(s.weather.season===season&&s.weather.timeOfDay===time&&s.weather.mode===weather,'selected state');
      expect(s.weather.actual.sky===p.sky&&Math.abs(s.weather.actual.ambientIntensity-p.ambient)<1e-8,'actual sky/ambient');
      expect(JSON.stringify(s.weather.actual.sunPosition)===JSON.stringify(p.sunPosition),'sun direction');
      for(const [name,outlook] of [['north',s.northWeather],['balcony',s.balconyExterior.weather]]){
        expect(outlook.season===season&&outlook.timeOfDay===time&&outlook.mode===weather,`${name} selections`);
        expect(outlook.precipitation===p.precipitation,`${name} precipitation`);
        expect(outlook.atmosphere.sky===p.sky&&outlook.atmosphere.season===season,`${name} atmosphere`);
        expect((outlook.autumnLeaves>0)===(season==='autumn'),`${name} leaves`);
      }
      for(const lighting of [s.northWeather.lighting,s.balconyExterior.lighting,s.balconyExterior.life.lighting])expect(lighting.season===season, 'emissive surfaces');
      expect(s.balconyExterior.backdrop.season===season&&s.balconyExterior.outerMarket.season===season,'distant skyline/market');
      expect(s.cityAudio.weather===weather,'weather audio retained');
      expect(document.querySelector('#city-time-select').options.length===4&&document.querySelector('#city-weather-select').options.length===10,'all choices available');
      results.push({season,time,weather,issues:bad});
      if(results.length%20===0)await new Promise(requestAnimationFrame);
    }
    return results;
  });
  assert.deepEqual(report.combinations.filter(c=>c.issues.length),[]);
  check(report.combinations.length===160,'All 160 combinations propagate to both city outlooks');
  const orders=[['season','time','weather'],['season','weather','time'],['time','season','weather'],['time','weather','season'],['weather','season','time'],['weather','time','season']];
  for(const order of orders){
    await choose('season','summer');await choose('time','day');await choose('weather','clear');
    for(const part of order)await choose(part,{season:'autumn',time:'evening',weather:'snow'}[part]);
    const s=await state();
    check(s.weather.season==='autumn'&&s.weather.timeOfDay==='evening'&&s.weather.mode==='snow',`Selection order independent: ${order.join(', ')}`);
  }
  await choose('season','winter');await choose('time','night');await choose('weather','rain');
  assert.deepEqual(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key),{season:'winter',timeOfDay:'night',weather:'rain'});
  await page.reload({waitUntil:'domcontentloaded'});await ready();
  let s=await state();
  check(s.weather.season==='winter'&&s.weather.timeOfDay==='night'&&s.weather.mode==='rain'&&s.northWeather.precipitation==='rain','Reload restores all choices, including winter rain');
  check(await page.locator('#city-season-select').inputValue()==='winter','Selector restores saved season');
  // Invalid fields fall back individually without discarding valid choices.
  await page.evaluate(k=>localStorage.setItem(k,JSON.stringify({season:'invalid',timeOfDay:'evening',weather:'snow'})),key);
  await page.reload({waitUntil:'domcontentloaded'});await ready();s=await state();
  check(s.weather.season==='summer'&&s.weather.timeOfDay==='evening'&&s.weather.mode==='snow','Invalid saved season falls back while valid time/weather survive');
  await context.close();
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  // Optional browser preferences cannot make the controls unusable.
  await mobile.addInitScript(()=>{Storage.prototype.getItem=()=>{throw new DOMException('Blocked','SecurityError');};Storage.prototype.setItem=()=>{throw new DOMException('Blocked','SecurityError');};});
  page=await mobile.newPage();watch(page);await page.goto(url,{waitUntil:'domcontentloaded'});await ready();
  await choose('season','spring');await choose('time','morning');await choose('weather','academic-autumn');s=await state();
  check(s.weather.season==='spring'&&s.weather.mode==='academic-autumn'&&s.weather.timeOfDay==='morning','Mobile controls work when storage is blocked');
  check(s.northWeather.precipitation==='none'&&s.balconyExterior.weather.precipitation==='none'&&!s.weather.autumn,'After rain preserves spring and produces no active rain or autumn leaves');
  await page.locator('#city-season-select').scrollIntoViewIfNeeded();
  const box=await page.locator('#city-season-select').boundingBox();
  check(box.x>=0&&box.x+box.width<=390&&box.y>=0&&box.y+box.height<844,'Mobile season selector fits viewport');
  await page.screenshot({path:`${output}/mobile-controls.png`});
  await page.locator('#city-controls-toggle').click();check(!(await page.locator('#city-season-select').isVisible()),'Hide controls also hides the season selector');
  await page.locator('#city-controls-toggle').click();check(await page.locator('#city-season-select').isVisible(),'Show controls restores the season selector');
  await page.screenshot({path:`${output}/mobile-restored.png`});
  check(report.errors.length===0,'No browser errors');report.pass=true;
  console.log(`PASS: ${report.checks.length} live checks and ${report.combinations.length} combinations`);
}finally{
  await writeFile(`${output}/validation.json`,JSON.stringify(report,null,2));
  await browser.close();
}
