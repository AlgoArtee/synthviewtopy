import {chromium} from 'playwright';
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-gpu','--ignore-gpu-blocklist']});
const page=await browser.newPage();page.on('pageerror',e=>console.log('BROWSER ERROR '+e.stack));
try{
 await page.route('**/laptop-hardware-preflight.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><title>Hardware geometry preflight</title>'}));
 await page.goto('http://127.0.0.1:5178/laptop-hardware-preflight.html');
 const result=await page.evaluate(async()=>{const T=await import('/node_modules/three/build/three.module.js'),m=await import('/src/apartments/osCityLaptopHardware.ts'),group=new T.Group(),materials=m.createCityLaptopMaterials(),keyboard=m.createCityLaptopKeyboard(group,materials.grain),aux=m.createCityLaptopAuxiliary(group,materials.metal,materials.dark);aux.setPose(-.08,true);const parts=[];group.traverse(o=>{if(o.geometry)parts.push({name:o.name,finite:Array.from(o.geometry.attributes.position.array).every(Number.isFinite),vertices:o.geometry.attributes.position.count});});return{keyCount:keyboard.keyCount,metadata:keyboard.metadata,parts};});console.log(JSON.stringify(result));
}finally{await browser.close();}
