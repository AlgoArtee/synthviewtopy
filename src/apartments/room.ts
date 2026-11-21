import {createCityBedDeskControls} from './osCityBedDeskControls';
import {createCityGamingChairControls} from './osCityGamingChairControls';
import {createCityKeyboardHints} from './osCityKeyboardHints';
import * as THREE from 'three';
import { applyPerspectiveLens, perspectiveLensSnapshot, NATURAL_VERTICAL_FOV, MIN_ZOOM_FOV, MAX_ZOOM_FOV } from '../config/camera';
import { applyCityCameraProjection } from './osCityCamera';
import { createOsCityAmbience } from './osCityAmbience';
import { createCityWindowControls } from './osCityWindowControls';
import { createCityPlazaControls } from './osCityPlazaControls';
import { createCityTVControls } from './osCityTVControls';
import { createCityWallTableControls } from './osCityWallTableControls';
import { createCityLoungeChairControls } from './osCityLoungeChairControls';
import { createCityHolidayControls } from './osCityHolidayControls';
import { createCityRadioControls } from './osCityRadioControls';
import { createCityNeonClubControls } from './osCityNeonClubControls';
import { createCityBathControls } from './osCityBathControls';
import { createCityWeatherControls } from './osCityWeatherControls';
import { getRoomDefinition, getRoomDisplay, ROOM_CATALOG, roomHref } from './roomCatalog';
import { createApartmentSky } from './apartmentSky';
import { createRoomRendering } from './roomRendering';
import './apartments.css';
import './northCity.css';

const viewport = document.querySelector<HTMLElement>('#apartment-viewport')!;
const menu = document.querySelector<HTMLElement>('#room-menu')!;
const menuToggle = document.querySelector<HTMLButtonElement>('#room-menu-toggle')!;
const status = document.querySelector<HTMLElement>('#room-status')!;
const loading = document.querySelector<HTMLElement>('#room-loading')!;
const hint = document.querySelector<HTMLElement>('#room-hint')!;

async function startApartment() {
let dispose = () => {};
let cancelled = false;
window.addEventListener('pagehide', event => {
  if (event.persisted || cancelled) return;
  cancelled = true;
  dispose();
}, { once: false });
try {
  const requestedId = location.pathname.endsWith('/room.html') ? new URLSearchParams(location.search).get('id') : 'liminette-student-room';
  const definition = getRoomDefinition(requestedId);
  if (!definition) {
    loading.replaceChildren();
    const message = document.createElement('p'); message.textContent = 'This room is not in the collection.';
    const back = document.createElement('a'); back.href = '/apartments.html'; back.textContent = 'Browse Lux Umbrarum Student Spaces';
    loading.append(message, back);
    window.render_game_to_text = () => JSON.stringify({page: 'Room not found', ready: false, error: 'unknown-room', roomId: requestedId});
    return;
  }
  const isCity = definition.kind === 'city';
  let controlsCollapsed = false;
  let controlsToggle: HTMLButtonElement | undefined;
  const categoryName = isCity ? 'North City' : 'Lux Umbrarum Student Spaces';
  const display = getRoomDisplay(definition);
  if (isCity) {
    document.body.classList.add('north-city-room');
    const back = document.querySelector<HTMLAnchorElement>('.room-back')!;
    back.href = '/north-city.html'; back.setAttribute('aria-label', 'Back to North City');
    back.querySelector('span')!.textContent = 'North City';
    const backControls = document.createElement('div'); backControls.className = 'city-back-controls';
    back.before(backControls); backControls.append(back);
    controlsToggle = document.createElement('button'); controlsToggle.type = 'button'; controlsToggle.id = 'city-controls-toggle';
    controlsToggle.textContent = '⌃'; controlsToggle.title = 'Hide apartment controls (H)';
    controlsToggle.setAttribute('aria-label', 'Hide apartment controls'); controlsToggle.setAttribute('aria-expanded', 'true');
    controlsToggle.setAttribute('aria-controls', 'city-apartment-tag city-weather-open city-window-open city-table-open city-bed-desk-open city-lounge-chair-open city-plaza-open room-menu-toggle room-menu');
    controlsToggle.setAttribute('aria-keyshortcuts', 'H');
    controlsToggle.addEventListener('click', () => setCityControlsCollapsed(!controlsCollapsed));
    backControls.append(controlsToggle);
    document.querySelector('.room-title')!.id = 'city-apartment-tag';
    menu.querySelector('.residence-eyebrow')!.textContent = 'NORTH CITY · PRIVATE RESIDENCE';
    loading.querySelector('.residence-seal')!.textContent = 'N';
    document.querySelector('meta[name="description"]')?.setAttribute('content', display.description);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#e0e5eb');
  }
  document.title = `${display.name} · ${categoryName}`;
  document.querySelector('.room-title h1')!.textContent = display.name;
  document.querySelector('.room-title > span')!.textContent = isCity ? 'NORTH CITY / PRIVATE RESIDENCE' : `LUX UMBRARUM / ${definition.kind === 'community' ? 'SHARED SPACES' : definition.number ? `Nº ${String(definition.number).padStart(3, '0')}` : 'THE ORIGINAL'}`;
  document.querySelector('#room-guide-title')!.textContent = display.name;
  const guideDescription = menu.querySelector('h2 + p');
  if (guideDescription) guideDescription.textContent = display.description;
  const pairing = document.createElement('p'); pairing.className = 'room-style-pairing'; pairing.textContent = isCity ? `North City · ${definition.style}` : definition.kind === 'community' ? `Lux Umbrarum · ${definition.style}` : `${definition.style} × Dark Academia`;
  document.querySelector('#room-guide-title')!.after(pairing);
  const collectionRooms = ROOM_CATALOG.filter(room => isCity ? room.kind === 'city' : room.kind !== 'city');
  const neighboringRooms = document.createElement('nav'); neighboringRooms.className = 'room-neighbors'; neighboringRooms.setAttribute('aria-label', isCity ? 'Other North City locations' : 'Other student spaces');
  const index = collectionRooms.findIndex(room => room.id === definition.id);
  for (const [offset, label] of [[-1, '← Previous room'], [1, 'Next room →']] as const) {
    const neighbor = collectionRooms[(index + offset + collectionRooms.length) % collectionRooms.length];
    const link = document.createElement('a'); link.href = roomHref(neighbor); link.textContent = label; link.title = getRoomDisplay(neighbor).name; neighboringRooms.append(link);
  }
  if (collectionRooms.length > 1) menu.append(neighboringRooms);
  loading.querySelector('p')!.textContent = `Opening ${display.name}…`;
  const loadingStages: { label: string; atMs: number }[] = [];
  const reportLoadingStage = (label: string) => {
    if (loadingStages.at(-1)?.label === label) return;
    loading.querySelector('p')!.textContent = label;
    loadingStages.push({ label, atMs: performance.now() });
  };
  if (isCity) {
    const back = document.createElement('a'); back.href = '/north-city.html'; back.textContent = 'Back to North City'; loading.append(back);
    window.render_game_to_text = () => JSON.stringify({ ready: false, roomId: definition.id, loading: loadingStages.at(-1) });
  }
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  dispose = () => renderer.dispose();
  // Keep the interface at native resolution; bound only the expensive 3D buffer.
  const roomPixelRatio = () => Math.min(window.devicePixelRatio, 1.5,
    isCity ? Math.sqrt(1920 * 1080 / (innerWidth * innerHeight)) : Infinity);
  renderer.setPixelRatio(roomPixelRatio());
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = isCity ? .92 : definition.kind === 'community' ? .95 : 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = isCity ? THREE.VSMShadowMap : THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', `${display.name}. Drag to look around; use W A S D or arrow keys to walk.`);
  viewport.append(canvas);

  // Load only the requested scene's construction code. The city, authored GLB
  // rooms and procedural catalog no longer share one eager room bundle.
  const createRoom = definition.id === 'os-city-apartment'
    ? async () => (await import('./osCityApartment')).loadOsCityApartment(reportLoadingStage)
    : definition.id === 'liminette-student-room'
      ? (await import('./liminetteRoom')).createLiminetteRoom
      : definition.id === 'lux-umbrarum-community-room'
        ? (await import('./communityRoom')).createCommunityRoom
        : definition.id === 'lux-umbrarum-pool-commons'
          ? (await import('./poolCommons')).createPoolCommons
          : (await import('./styledRoom')).createStyledRoom;
  if (cancelled) return;
  const room = await createRoom(definition);
  if (cancelled) { room.dispose(); return; }
  const sky = isCity ? null : createApartmentSky(); if (sky) room.scene.add(sky.group);
  dispose = () => { sky?.dispose(); room.dispose(); renderer.dispose(); };
  if (isCity) reportLoadingStage('Loading the room materials…');
  await room.ready;
  if (cancelled) return;
  const camera = new THREE.PerspectiveCamera(NATURAL_VERTICAL_FOV, innerWidth / innerHeight, .08, isCity?700:450);
  camera.rotation.order = 'YXZ';
  room.scene.userData.activeCamera = camera;
  const rendering = createRoomRendering(renderer, room.scene, camera);
  dispose = () => { rendering.dispose(); sky?.dispose(); room.dispose(); renderer.dispose(); };
  if (isCity) reportLoadingStage('Preparing the room reflections…');
  await rendering.ready;
  if (cancelled) return;
  if (isCity) reportLoadingStage('Finishing the room…');
  let refreshCitySound=()=>{};
  let refreshBalconyDoor=()=>{};
  const citySound=isCity&&room.windowFixture?createOsCityAmbience(()=>refreshCitySound(),String(room.environment?.getSnapshot().mode??'rain')):undefined;
  dispose = () => { renderer.setAnimationLoop(null); document.removeEventListener('visibilitychange', resetFrameClock); citySound?.dispose(); rendering.dispose(); sky?.dispose(); room.dispose(); renderer.dispose(); };
  let yaw = 0;
  let pitch = 0;
  let elapsed = 0;
  let lastFrameSeconds = 0, lastNavigationStepSeconds = 0;
  let activeView = 'entrance';
  let requestedFov = Math.min(room.fieldOfView ?? NATURAL_VERTICAL_FOV, NATURAL_VERTICAL_FOV);
  const keys = new Set<string>();
  const touches = new Map<number, {x: number; y: number}>();
  let lastPinchDistance = 0;
  let drag: {id: number; x: number; y: number} | null = null;
  let sceneClick: {id:number;x:number;y:number} | null = null;
  let radioPanel:ReturnType<typeof createCityRadioControls>|undefined;
  let clubPanel:ReturnType<typeof createCityNeonClubControls>|undefined;
  let bathPanel:ReturnType<typeof createCityBathControls>|undefined;
  let weatherPanel:ReturnType<typeof createCityWeatherControls>|undefined;
  let tvPanel:ReturnType<typeof createCityTVControls>|undefined;
  let bedDeskPanel:ReturnType<typeof createCityBedDeskControls>|undefined;
  let chairPanel:ReturnType<typeof createCityGamingChairControls>|undefined;
  let loungeChairPanel:ReturnType<typeof createCityLoungeChairControls>|undefined;
  let keyboardHints:ReturnType<typeof createCityKeyboardHints>|undefined;
  let chairSeated=false,chairLookYaw=0,chairLookPitch=0,chairDock:HTMLDivElement|undefined;
  let chairStandingHint='',chairStandingCanvasLabel='';
  const chairEntryPosition=new THREE.Vector3();
  let tablePanel:ReturnType<typeof createCityWallTableControls>|undefined;
  let windowPanel:ReturnType<typeof createCityWindowControls>|undefined;
  let plazaPanel:ReturnType<typeof createCityPlazaControls>|undefined;
  const radius = .24;
  const direction = new THREE.Vector3();
  const candidate = new THREE.Vector3();
  const viewpointButtons: HTMLButtonElement[] = [];
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

  function updateCameraProjection() {
    applyPerspectiveLens(camera, requestedFov);
    if(isCity)applyCityCameraProjection(camera,yaw,pitch);

  }

  function setMenu(open: boolean, restoreFocus = false) {
    menu.hidden = !open;
    menuToggle.setAttribute('aria-expanded', String(open));
    keys.clear();
    drag = null;
    if (open) viewpointButtons[0]?.focus();
    else if (restoreFocus) menuToggle.focus();
  }

  function setCityControlsCollapsed(collapsed: boolean) {
    if (!isCity || !controlsToggle) return;
    controlsCollapsed = collapsed;
    setMenu(false);
    document.body.classList.toggle('city-controls-collapsed', collapsed);
    controlsToggle.textContent = collapsed ? '⌄' : '⌃';
    const label = collapsed ? 'Show apartment controls' : 'Hide apartment controls';
    controlsToggle.setAttribute('aria-expanded', String(!collapsed));
    controlsToggle.setAttribute('aria-label', label); controlsToggle.title = label + ' (H)';
    status.textContent = collapsed ? 'Apartment controls hidden. Press H or use the North City chevron to show them.' : 'Apartment controls shown.';
    canvas.focus({preventScroll: true});
  }

  function refreshChairSeatingUI(){
    document.body.classList.toggle('city-chair-seated',chairSeated);if(chairDock)chairDock.hidden=!chairSeated;chairPanel?.refresh();
  }
  function releaseChair(){
    if(!chairSeated)return;chairSeated=false;keys.clear();touches.clear();drag=null;sceneClick=null;
    hint.textContent=chairStandingHint;canvas.setAttribute('aria-label',chairStandingCanvasLabel);refreshChairSeatingUI();
  }
  function syncSeatedCamera(){
    if(!chairSeated||!room.gamingChair)return;const view=room.gamingChair.getSeatView();camera.position.copy(view.position);
    yaw=Math.atan2(-view.forward.x,-view.forward.z)+chairLookYaw;pitch=THREE.MathUtils.clamp(Math.atan2(view.forward.y,Math.hypot(view.forward.x,view.forward.z))+chairLookPitch,-1.25,1.25);
    updateCameraProjection();
  }
  function toggleChairSeat(){
    if(!room.gamingChair)return;
    if(chairSeated){
      const center=room.gamingChair.group.getWorldPosition(new THREE.Vector3()),exits:THREE.Vector3[]=[];
      for(const distance of [.95,1.2,1.5])for(const [x,z] of [[1,0],[-1,0],[0,-1],[0,1],[.707,-.707],[-.707,-.707],[.707,.707],[-.707,.707]]){
        const p=new THREE.Vector3(center.x+x*distance,0,center.z+z*distance);p.y=(room.floorHeight?.(p.x,p.z)??0)+1.65;exits.push(p);
      }
      exits.push(chairEntryPosition.clone());const exit=exits.find(p=>canStand(p));
      if(!exit){status.textContent='Move the chair clear before standing up.';return;}
      goTo(exit,new THREE.Vector3(center.x,1.05,center.z),'walking','Standing beside the gaming chair.');canvas.focus({preventScroll:true});return;
    }
    chairEntryPosition.copy(camera.position);chairStandingHint=hint.textContent??'';chairStandingCanvasLabel=canvas.getAttribute('aria-label')??'';
    chairSeated=true;chairLookYaw=chairLookPitch=0;keys.clear();touches.clear();drag=null;sceneClick=null;setMenu(false);
    requestedFov=Math.min(room.fieldOfView??NATURAL_VERTICAL_FOV,NATURAL_VERTICAL_FOV);activeView='gaming-chair-seated';viewpointButtons.forEach(b=>b.setAttribute('aria-current','false'));
    syncSeatedCamera();refreshChairSeatingUI();hint.textContent='Drag to look · Adjust chair to change position · E to stand up';hint.classList.remove('quiet');canvas.setAttribute('aria-label','Seated in the Felis gaming chair. Drag to look around. Use Adjust chair to change position, or press E to stand up.');status.textContent='Seated at the workstation.';canvas.focus({preventScroll:true});
  }
  function goTo(position: THREE.Vector3, target: THREE.Vector3, id: string, label: string) {
    releaseChair();
    camera.position.copy(position);
    camera.lookAt(target);
    yaw = camera.rotation.y;
    pitch = camera.rotation.x;
    activeView = id;
    room.navigation?.reset(camera.position);
    keys.clear();
    requestedFov = Math.min(room.fieldOfView ?? NATURAL_VERTICAL_FOV, NATURAL_VERTICAL_FOV);
    updateCameraProjection();
    viewpointButtons.forEach(button => button.setAttribute('aria-current', String(button.dataset.viewpoint === id)));
    status.textContent = label;
  }

  function reset() {
    goTo(room.spawn, room.lookAt, 'entrance', 'Entrance view');
    setMenu(false);
    canvas.focus({preventScroll: true});
  }
  reset();

  for (const view of room.viewpoints) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.viewpoint = view.id;
    button.append(document.createTextNode(view.label));
    const arrow = document.createElement('span');
    arrow.textContent = '↗';
    arrow.setAttribute('aria-hidden', 'true');
    button.append(arrow);
    button.setAttribute('aria-current', 'false');
    button.addEventListener('click', () => {
      goTo(view.position, view.target, view.id, view.label);
      if(citySound&&room.windowFixture){citySound.update(room.windowFixture.getSnapshot(),camera.position,yaw,room.doorFixture?.getSnapshot());citySound.prime();}
      setMenu(false);
      canvas.focus({preventScroll: true});
    });
    viewpointButtons.push(button);
    document.querySelector('#room-viewpoints')!.append(button);
  }

  const cityControlStack=document.createElement('div');cityControlStack.className='city-control-stack';
  if(isCity){keyboardHints=createCityKeyboardHints(room.scene,camera,canvas,()=>!!drag);const disposeRoom=dispose;dispose=()=>{keyboardHints?.dispose();disposeRoom();};}
  if(room.environment||room.windowFixture)document.body.append(cityControlStack);
  if (room.environment) {
    const refreshReflections=()=>void rendering.refreshEnvironment().catch(()=>{status.textContent='The lighting could not finish updating. Reopen the room to retry.';});
    weatherPanel=createCityWeatherControls(room.environment,()=>{
      citySound?.setWeather(String(room.environment!.getSnapshot().mode));refreshReflections();
      status.textContent=document.querySelector('#city-weather-summary')!.textContent;
    },()=>{setMenu(false);keys.clear();touches.clear();drag=null;sceneClick=null;},()=>canvas.focus({preventScroll:true}),room.holidays);
    cityControlStack.append(weatherPanel.button);
    const disposeRoom=dispose;dispose=()=>{weatherPanel?.dispose();disposeRoom();};
    const row=document.createElement('div'),term=document.createElement('dt'),detail=document.createElement('dd');term.textContent='Weather station';detail.textContent='Click or tap the balcony info station to set season, time of day, weather and holidays. The current Berlin time and selected conditions also appear above the workstation screens.';row.append(term,detail);menu.querySelector('.room-instructions')!.append(row);
  }
  if(room.holidays&&!room.environment){const control=createCityHolidayControls(room.holidays,()=>keys.clear());cityControlStack.append(control.element);const disposeRoom=dispose;dispose=()=>{control.dispose();disposeRoom();};}
  if(room.television){
    tvPanel=createCityTVControls(room.television,()=>{setMenu(false);keys.clear();touches.clear();drag=null;sceneClick=null;},()=>canvas.focus({preventScroll:true}));
    cityControlStack.append(tvPanel.button);
    const disposeRoom=dispose;dispose=()=>{tvPanel?.dispose();disposeRoom();};
    const row=document.createElement('div'),term=document.createElement('dt'),detail=document.createElement('dd');term.textContent='Bed TV';detail.textContent='Click or tap the holographic TV or the remote resting on the duvet to choose a channel.';row.append(term,detail);menu.querySelector('.room-instructions')!.append(row);
  }
  if(room.bedDesk){
    bedDeskPanel=createCityBedDeskControls(room.bedDesk,()=>{setMenu(false);keys.clear();touches.clear();drag=null;sceneClick=null;},()=>canvas.focus({preventScroll:true}),{listener:()=>camera.position,onMove:()=>{renderer.shadowMap.needsUpdate=true;},view:()=>{const view=room.bedDesk!.getView();goTo(view.position,view.target,'bed-desk','Aster laptop workspace');}});
    cityControlStack.append(bedDeskPanel.button);
    const disposeRoom=dispose;dispose=()=>{bedDeskPanel?.dispose();disposeRoom();};
    const row=document.createElement('div'),term=document.createElement('dt'),detail=document.createElement('dd');term.textContent='Laptop & table';detail.textContent='Click the laptop, bed table or balcony café table to open or close the laptop and choose a location. Bed spots include the portable table; desk and balcony spots use their own surface.';row.append(term,detail);menu.querySelector('.room-instructions')!.append(row);
  }
  if(room.gamingChair){
    chairPanel=createCityGamingChairControls(room.gamingChair,()=>{setMenu(false);keys.clear();touches.clear();drag=null;sceneClick=null;},()=>canvas.focus({preventScroll:true}),{isSeated:()=>chairSeated,toggle:toggleChairSeat});
    const workstation=room.scene.getObjectByName('Southern living-room workstation'),screenBase=new Map<THREE.MeshBasicMaterial,{color:THREE.Color;opacity:number}>();
    workstation?.traverse(object=>{if(object instanceof THREE.Mesh)for(const material of Array.isArray(object.material)?object.material:[object.material])if(material instanceof THREE.MeshBasicMaterial&&!screenBase.has(material))screenBase.set(material,{color:material.color.clone(),opacity:material.opacity});});
    let screenBrightness=1;try{const saved=Number(localStorage.getItem('north-city-chair-screen-brightness')??1);if([0,.45,1].includes(saved))screenBrightness=saved;}catch{/* Room shortcuts work without storage. */}
    const applyScreens=()=>{for(const [material,base] of screenBase){material.color.copy(base.color).multiplyScalar(screenBrightness);material.opacity=screenBrightness===0?0:base.opacity;}if(workstation?.userData.projections)workstation.userData.projections.brightness=screenBrightness;};applyScreens();
    room.gamingChair.connectConsoleWorkspace({
      screens:screenBase.size?()=>{screenBrightness=screenBrightness===1?.45:screenBrightness===.45?0:1;applyScreens();try{localStorage.setItem('north-city-chair-screen-brightness',String(screenBrightness));}catch{/* Optional persistence. */}}:undefined,
      audio:room.radio?()=>radioPanel?.open():undefined,
      weather:room.environment?()=>weatherPanel?.open():undefined,
      controls:()=>chairPanel?.open('consoles'),
      getStatus:()=>({screens:screenBrightness===1?'Bright':screenBrightness===0?'Off':'Dim',radio:room.radio?.audio.getSnapshot().playing?'On air':'Open radio',weather:String(room.environment?.getSnapshot().mode??'Room conditions')}),
    });
    cityControlStack.append(chairPanel.button);
    chairDock=document.createElement('div');chairDock.id='city-chair-seated-controls';chairDock.className='city-chair-dock';chairDock.hidden=true;chairDock.setAttribute('role','group');chairDock.setAttribute('aria-label','Seated chair controls');
    const seatedLabel=document.createElement('span');seatedLabel.textContent='Seated · Felis R9';const adjust=document.createElement('button');adjust.type='button';adjust.id='city-chair-adjust-seated';adjust.textContent='Adjust chair';adjust.addEventListener('click',()=>chairPanel?.open());const consoles=document.createElement('button');consoles.type='button';consoles.id='city-chair-consoles-seated';consoles.textContent='Consoles';consoles.addEventListener('click',()=>chairPanel?.open('consoles'));const stand=document.createElement('button');stand.type='button';stand.id='city-chair-stand';stand.textContent='Stand up';stand.title='Stand up (E)';stand.addEventListener('click',toggleChairSeat);chairDock.append(seatedLabel,adjust,consoles,stand);document.body.append(chairDock);
    const disposeRoom=dispose;dispose=()=>{screenBase.clear();document.body.classList.remove('city-chair-seated');chairDock?.remove();chairPanel?.dispose();disposeRoom();};
    const row=document.createElement('div'),term=document.createElement('dt'),detail=document.createElement('dd');term.textContent='Gaming chair';detail.textContent='Click or tap the crystal cat-ear chair for posture, support, comfort and RGB controls. Choose Sit in chair for a seated view, then use Adjust chair to change position. Stand up with the on-screen button or E.';row.append(term,detail);menu.querySelector('.room-instructions')!.append(row);
  }
  if(room.wallTable){
    tablePanel=createCityWallTableControls(room.wallTable,()=>{setMenu(false);keys.clear();touches.clear();drag=null;sceneClick=null;},()=>canvas.focus({preventScroll:true}));
    cityControlStack.append(tablePanel.button);
    const disposeRoom=dispose;dispose=()=>{tablePanel?.dispose();disposeRoom();};
    const row=document.createElement('div'),term=document.createElement('dt'),detail=document.createElement('dd');term.textContent='Wall table';detail.textContent='Click or tap the table below the bedside shelves to fold it flat, extend one leaf, or open the full tabletop. The Wall table button opens the same controls.';row.append(term,detail);menu.querySelector('.room-instructions')!.append(row);
  }
  if(room.loungeChair){
    loungeChairPanel=createCityLoungeChairControls(room.loungeChair,()=>{setMenu(false);keys.clear();touches.clear();drag=null;sceneClick=null;},()=>canvas.focus({preventScroll:true}),()=>camera.position,()=>{renderer.shadowMap.needsUpdate=true;});
    cityControlStack.append(loungeChairPanel.button);
    const disposeRoom=dispose;dispose=()=>{loungeChairPanel?.dispose();disposeRoom();};
    const row=document.createElement('div'),term=document.createElement('dt'),detail=document.createElement('dd');term.textContent='Glass lounge chair';detail.textContent='Click or tap the glass shell or cushions to move the chair to another corner. The Lounge chair button opens the same menu.';row.append(term,detail);menu.querySelector('.room-instructions')!.append(row);
  }
  if(room.radio){
    radioPanel=createCityRadioControls(room.radio.audio,()=>{setMenu(false);keys.clear();touches.clear();drag=null;sceneClick=null;},()=>canvas.focus({preventScroll:true}));
    cityControlStack.append(radioPanel.button);
    const disposeRoom=dispose;dispose=()=>{radioPanel?.dispose();disposeRoom();};
    const row=document.createElement('div'),term=document.createElement('dt'),detail=document.createElement('dd');term.textContent='Lounge radio';detail.textContent='Click or tap the radio on the floating table beside the clear chair to choose Halloween music and sounds.';row.append(term,detail);menu.querySelector('.room-instructions')!.append(row);
  }
  if(room.neonClub){
    clubPanel=createCityNeonClubControls(room.neonClub,()=>{setMenu(false);keys.clear();touches.clear();drag=null;sceneClick=null;},()=>canvas.focus({preventScroll:true}));
    cityControlStack.append(clubPanel.button);
    const disposeRoom=dispose;dispose=()=>{clubPanel?.dispose();disposeRoom();};
    const row=document.createElement('div'),term=document.createElement('dt'),detail=document.createElement('dd');term.textContent='Neon Loop Club';detail.textContent='Click or tap the club from the balcony for music and plaza disco lights, available in evening and night.';row.append(term,detail);menu.querySelector('.room-instructions')!.append(row);
  }
  if(room.bath){
    bathPanel=createCityBathControls(room.bath,()=>{setMenu(false);keys.clear();touches.clear();drag=null;sceneClick=null;},()=>canvas.focus({preventScroll:true}));
    cityControlStack.append(bathPanel.button);
    const disposeRoom=dispose;dispose=()=>{bathPanel?.dispose();disposeRoom();};
    const row=document.createElement('div'),term=document.createElement('dt'),detail=document.createElement('dd');term.textContent='Soaking tub';detail.textContent='Click or tap the tub or its water to fill, stop, drain, or choose a water color. The Soaking tub button opens the same controls.';row.append(term,detail);menu.querySelector('.room-instructions')!.append(row);
  }
  if(room.plazaHolograms||room.plazaStreams||room.parkStreams||room.mallSigns){
    plazaPanel=createCityPlazaControls(room,()=>{setMenu(false);keys.clear();touches.clear();drag=null;sceneClick=null;},()=>canvas.focus({preventScroll:true}));
    cityControlStack.append(plazaPanel.button);
    const disposeRoom=dispose;dispose=()=>{plazaPanel?.dispose();disposeRoom();};
    const row=document.createElement('div'),term=document.createElement('dt'),detail=document.createElement('dd');term.textContent='Plaza';detail.textContent='Click or tap a central-chip hologram from the balcony to mix projections, adjust data streams or edit Data Mall signs. The Plaza button opens the same controls.';row.append(term,detail);menu.querySelector('.room-instructions')!.append(row);
  }
  if(room.windowFixture||room.doorFixture||room.windowAppearance){
    windowPanel=createCityWindowControls(room,citySound,()=>{setMenu(false);keys.clear();touches.clear();drag=null;sceneClick=null;},()=>canvas.focus({preventScroll:true}),message=>{status.textContent=message;});
    cityControlStack.insertBefore(windowPanel.button,tvPanel?.button??radioPanel?.button??null);
    refreshCitySound=windowPanel.refreshSound;refreshBalconyDoor=windowPanel.refreshDoor;
    const disposeRoom=dispose;dispose=()=>{windowPanel?.dispose();disposeRoom();};
    const row=document.createElement('div'),term=document.createElement('dt'),detail=document.createElement('dd');term.textContent='Windows & balcony';detail.textContent='Click or tap the apartment window or balcony door to open their controls, city-window appearance and ambience settings.';row.append(term,detail);menu.querySelector('.room-instructions')!.append(row);
  }
  if(room.bathroomDoor){const row=document.createElement('div'),term=document.createElement('dt'),detail=document.createElement('dd');term.textContent='Toilet privacy door';detail.textContent='Click or tap the door, its recessed pull, frame or small touch plate to open and close it from either side. It pauses if the doorway is occupied.';row.append(term,detail);menu.querySelector('.room-instructions')!.append(row);}
  menuToggle.addEventListener('click', () => setMenu(menu.hidden));
  document.querySelector('#room-reset')!.addEventListener('click', reset);
  document.addEventListener('pointerdown', event => {
    if (!menu.hidden && event.target instanceof Node && !menu.contains(event.target) && !menuToggle.contains(event.target)) setMenu(false);
  });

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      status.textContent = 'Fullscreen is unavailable in this browser.';
    }
  }
  document.querySelector('#room-fullscreen')!.addEventListener('click', () => void toggleFullscreen());

  const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']);
  if (room.navigation && !isCity) {
    canvas.setAttribute('aria-label', `${display.name}. Drag to look; WASD to move or swim; Space to jump or climb out at the ladder; hold C to dive.`);
    movementKeys.add('Space'); movementKeys.add('KeyC');
    hint.textContent = 'WASD move / swim · Space jump · C dive · Climb the brass steps to the board';
    const instructions = menu.querySelector('.room-instructions')!;
    for (const [label, description] of [['Jump / climb out', 'Space — use the pool ladder to leave the water'], ['Dive', 'Hold C'], ['Diving board', 'Walk up the brass steps']]) {
      const row = document.createElement('div'), term = document.createElement('dt'), detail = document.createElement('dd');
      term.textContent = label; detail.textContent = description; row.append(term, detail); instructions.append(row);
    }
    for (const [action, label] of [['jump', 'Jump'], ['dive', 'Dive']]) {
      const button = document.createElement('button'); button.type = 'button'; button.dataset.walk = action;
      button.textContent = label; button.setAttribute('aria-label', label); document.querySelector('.touch-walk')!.append(button);
    }
  }
  if (isCity && room.navigation) {
    movementKeys.add('Space');
    hint.textContent='WASD to walk | Space at the bed to climb | H to hide or show controls';
    canvas.setAttribute('aria-label', `${display.name}. Drag to look; WASD to walk; Space at the mattress edge to climb onto the bed.`);
    const row=document.createElement('div');const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent='Climb bed';dd.textContent='Space at the foot of the mattress. Walk off to step down.';row.append(dt,dd);menu.querySelector('.room-instructions')!.append(row);
    const button=document.createElement('button');button.type='button';button.dataset.walk='jump';button.textContent='Climb bed';button.setAttribute('aria-label','Climb onto the bed');document.querySelector('.touch-walk')!.append(button);
  }
  window.addEventListener('keydown', event => {
    if(radioPanel?.isOpen()||bathPanel?.isOpen()||clubPanel?.isOpen()||weatherPanel?.isOpen()||tvPanel?.isOpen()||tablePanel?.isOpen()||bedDeskPanel?.isOpen()||chairPanel?.isOpen()||loungeChairPanel?.isOpen()||windowPanel?.isOpen()||plazaPanel?.isOpen()){keys.clear();return;}
    if (event.key === 'Escape') { setMenu(false, !menu.hidden); keys.clear(); return; }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target instanceof HTMLElement && event.target.closest('button, a, input, select, textarea')) return;
    if (isCity && event.code === 'KeyH' && !event.repeat) { event.preventDefault(); setCityControlsCollapsed(!controlsCollapsed); return; }
    if (event.code === 'KeyF' && !event.repeat) { event.preventDefault(); void toggleFullscreen(); return; }
    if(chairSeated&&event.code==='KeyE'&&!event.repeat){event.preventDefault();toggleChairSeat();return;}
    if(chairSeated&&movementKeys.has(event.code)){event.preventDefault();keys.clear();return;}
    if (!menu.hidden) return;
    if (movementKeys.has(event.code)) { event.preventDefault(); keys.add(event.code); if(!event.repeat)citySound?.prime(); hint.classList.add('quiet'); }
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => { keys.clear(); touches.clear(); drag = null; sceneClick=null; });
  document.addEventListener('visibilitychange', () => keys.clear());

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    citySound?.prime();
    canvas.focus({preventScroll: true});
    canvas.setPointerCapture(event.pointerId);
    touches.set(event.pointerId, {x: event.clientX, y: event.clientY});
    sceneClick=touches.size===1?{id:event.pointerId,x:event.clientX,y:event.clientY}:null;
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
    lastPinchDistance = 0;
    hint.classList.add('quiet');
  });
  canvas.addEventListener('pointermove', event => {
    if (!touches.has(event.pointerId)) return;
    if(sceneClick&&Math.hypot(event.clientX-sceneClick.x,event.clientY-sceneClick.y)>5)sceneClick=null;
    touches.set(event.pointerId, {x: event.clientX, y: event.clientY});
    if (touches.size === 2) {
      const [a, b] = [...touches.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (lastPinchDistance) { requestedFov = THREE.MathUtils.clamp(requestedFov - (distance - lastPinchDistance) * .12, MIN_ZOOM_FOV, MAX_ZOOM_FOV); updateCameraProjection(); }
      lastPinchDistance = distance;
      drag = null;
      return;
    }
    if (!drag || drag.id !== event.pointerId) return;
    if(chairSeated){chairLookYaw=THREE.MathUtils.clamp(chairLookYaw-(event.clientX-drag.x)*.003,-Math.PI*.65,Math.PI*.65);chairLookPitch=THREE.MathUtils.clamp(chairLookPitch-(event.clientY-drag.y)*.003,-1.05,1.05);syncSeatedCamera();}
    else{yaw -= (event.clientX - drag.x) * .003;pitch = THREE.MathUtils.clamp(pitch - (event.clientY - drag.y) * .003, -1.25, 1.25);if(isCity)updateCameraProjection();else camera.rotation.set(pitch, yaw, 0, 'YXZ');}
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  const stopDrag = (event: PointerEvent) => {
    if(event.type==='pointerup'&&sceneClick?.id===event.pointerId&&(room.radio||room.bath||room.neonClub||room.weatherStation||room.televisionFixture||room.wallTable||room.bedDesk||room.gamingChair||room.loungeChair||room.windowFixture?.pickRoot||room.doorFixture?.pickRoot||room.plazaHolograms||room.bathroomDoor)){
      const rect=canvas.getBoundingClientRect(),pointer=new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,-(event.clientY-rect.top)/rect.height*2+1);
      const ray=new THREE.Raycaster();ray.far=room.neonClub||room.plazaHolograms?180:room.windowFixture?.pickRoot||room.doorFixture?.pickRoot?25:room.televisionFixture?14:8;camera.updateMatrixWorld();ray.setFromCamera(pointer,camera);
      // Transparent holograms render on layer 1 to exclude them from AO.
      // Picking must see the same layers as the main camera, including the TV.
      ray.layers.mask=camera.layers.mask;
      room.scene.updateMatrixWorld(true);
      const inRoot=(object:THREE.Object3D|null,root:THREE.Object3D|undefined)=>{if(!root)return false;for(;object;object=object.parent)if(object===root)return true;return false;};
      const isWindowPart=(object:THREE.Object3D)=>inRoot(object,room.windowFixture?.pickRoot)||inRoot(object,room.doorFixture?.pickRoot);
      const isChairPart=(object:THREE.Object3D)=>inRoot(object,room.gamingChair?.pickRoot)||inRoot(object,room.loungeChair?.pickRoot);
      const isPlazaHologram=(object:THREE.Object3D)=>inRoot(object,room.plazaHolograms?.pickRoot);
      // Respect opaque scenery, including walls between the camera and the club,
      // while avoiding raycasting non-interactive city exterior/plaza geometry.
      const pickTargets = isCity
        ? [
            ...room.scene.children.filter(
              child => child.name !== 'North City · behind the island'
                && child.name !== 'Balcony · rain-soaked Circuit Market and layered east skyline',
            ),
            ...(room.neonClub?.group ? [room.neonClub.group] : []),
            ...(room.plazaHolograms?.pickRoot ? [room.plazaHolograms.pickRoot] : []),
          ]
        : [room.scene];
      const hit=ray.intersectObjects(pickTargets,true).find(hit=>{
        let object:THREE.Object3D|null=hit.object;while(object){if(!object.visible)return false;object=object.parent;}
        if(isPlazaHologram(hit.object))return room.plazaHolograms!.isPickable(hit);
        const material=(hit.object as THREE.Mesh).material;
        // Window/door glass is intentionally almost clear, but still clickable.
        return !material|| (Array.isArray(material)?material:[material]).some(m=>m.visible&&(isWindowPart(hit.object)||isChairPart(hit.object)||!m.transparent||m.opacity>.5));
      });
      const belongsTo=(root:THREE.Object3D|undefined)=>{
        if(!root)return false;
        for(let object:THREE.Object3D|null=hit?.object??null;object;object=object.parent)if(object===root)return true;
        return false;
      };
      if(belongsTo(room.neonClub?.group))clubPanel?.open();
      else if(hit&&hit.distance<=8&&belongsTo(room.bathroomDoor?.pickRoot)){room.bathroomDoor!.toggle();status.textContent=room.bathroomDoor!.getSnapshot().mode==='open'?'Toilet door opening.':'Toilet door closing.';}
      else if(hit&&isPlazaHologram(hit.object))plazaPanel?.open();
      else if(hit&&isWindowPart(hit.object))windowPanel?.open();
      else if(hit&&hit.distance<=8&&belongsTo(room.weatherStation?.pickRoot))weatherPanel?.open();
      else if(hit&&keyboardHints?.showHit(hit,event.clientX,event.clientY)){/* Symbolic key legend shown on tap. */}
      else if(hit&&hit.distance<=14&&room.televisionFixture?.pickRoots.some(belongsTo))tvPanel?.open();
      else if(hit&&hit.distance<=14&&room.bedDesk?.pickRoots.some(belongsTo))bedDeskPanel?.open(event);
      else if(hit&&hit.distance<=14&&belongsTo(room.loungeChair?.pickRoot))loungeChairPanel?.open();
      else if(hit&&hit.distance<=14&&belongsTo(room.gamingChair?.pickRoot)){const control=room.gamingChair!.getConsoleHit(hit);if(control)room.gamingChair!.activateConsoleAction(control.action,control.side);else chairPanel?.open();}
      else if(hit&&hit.distance<=14&&belongsTo(room.wallTable?.pickRoot))tablePanel?.open();
      else if(hit&&hit.distance<=8&&belongsTo(room.bath?.group))bathPanel?.open();
      else if(hit&&hit.distance<=8&&belongsTo(room.radio?.pickRoot))radioPanel?.open();
    }
    sceneClick=null;
    touches.delete(event.pointerId);
    if (drag?.id === event.pointerId) drag = null;
    lastPinchDistance = 0;
    if (touches.size === 1) {
      const [id, point] = [...touches.entries()][0];
      drag = {id, ...point};
    }
  };
  canvas.addEventListener('pointerup', stopDrag);
  canvas.addEventListener('pointercancel', stopDrag);
  canvas.addEventListener('lostpointercapture', stopDrag);
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    requestedFov = THREE.MathUtils.clamp(requestedFov + event.deltaY * .035, MIN_ZOOM_FOV, MAX_ZOOM_FOV);
    updateCameraProjection();
  }, {passive: false});

  const touchKeys: Record<string, string> = {forward: 'KeyW', left: 'KeyA', back: 'KeyS', right: 'KeyD', jump: 'Space', dive: 'KeyC'};
  document.querySelectorAll<HTMLButtonElement>('[data-walk]').forEach(button => {
    const key = touchKeys[button.dataset.walk!];
    button.addEventListener('pointerdown', event => {
      event.preventDefault();
      citySound?.prime();
      button.setPointerCapture(event.pointerId);
      keys.add(key);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, () => keys.delete(key));
  });

  function canStand(position: THREE.Vector3) {
    const {minX, maxX, minZ, maxZ} = room.bounds;
    if (position.x < minX + radius || position.x > maxX - radius || position.z < minZ + radius || position.z > maxZ - radius) return false;
    if (room.canWalk && !room.canWalk(position.x, position.z, radius)) return false;
    const floor = room.floorHeight?.(position.x, position.z) ?? 0;
    // Cross pit edges only via the 18 cm stair treads.
    if (room.floorHeight && Math.abs(floor - room.floorHeight(camera.position.x, camera.position.z)) > .2) return false;
    for (const box of room.colliders) {
      if (box.max.y < floor + .18 || box.min.y > floor + 1.8) continue;
      const nearestX = THREE.MathUtils.clamp(position.x, box.min.x, box.max.x);
      const nearestZ = THREE.MathUtils.clamp(position.z, box.min.z, box.max.z);
      if ((nearestX - position.x) ** 2 + (nearestZ - position.z) ** 2 < radius ** 2) return false;
    }
    return true;
  }

  function update(dt: number, ambientDt = dt) {
    // Movement keeps its short collision step. City lights use visible wall
    // time, so a slow frame does not stretch a TV scene or flicker interval.
    elapsed += isCity ? ambientDt : dt;
    lastFrameSeconds = ambientDt; lastNavigationStepSeconds = dt;
    direction.set(0, 0, 0);
    if (keys.size && menu.hidden && !chairSeated) {
      const forward = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'));
      const right = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
      direction.set(right * Math.cos(yaw) - forward * Math.sin(yaw), 0, -right * Math.sin(yaw) - forward * Math.cos(yaw));
      if (direction.lengthSq() && !room.navigation) {
        direction.normalize().multiplyScalar(2.6 * dt);
        candidate.copy(camera.position); candidate.x += direction.x;
        if (canStand(candidate)) camera.position.x = candidate.x;
        candidate.copy(camera.position); candidate.z += direction.z;
        if (canStand(candidate)) camera.position.z = candidate.z;
        activeView = 'walking';
        viewpointButtons.forEach(button => button.setAttribute('aria-current', 'false'));
      }
    }
    if (!chairSeated && room.navigation) {
      direction.normalize();
      room.navigation.step(camera.position, direction, dt, menu.hidden && keys.has('Space'), menu.hidden && keys.has('KeyC'));
      if (keys.size && menu.hidden) {
        activeView = 'walking';
        viewpointButtons.forEach(button => button.setAttribute('aria-current', 'false'));
      }
    } else if (!chairSeated && room.floorHeight) camera.position.y = THREE.MathUtils.damp(camera.position.y, room.floorHeight(camera.position.x, camera.position.z) + 1.65, 18, dt);
    if(isCity)updateCameraProjection();
    // City systems observe the live preference themselves. Do not pin their
    // common clock to zero when reduced motion was enabled at page load.
    room.update(isCity || !motionPreference.matches ? elapsed : 0);
    // Refresh the soft furniture shadows at a low rate while the tiny hover runs.
    if(room.loungeChair?.update(elapsed,motionPreference.matches))renderer.shadowMap.needsUpdate=true;
    room.doorFixture?.update(dt,camera.position);refreshBalconyDoor();
    if(room.bathroomDoor?.update(dt,camera.position,motionPreference.matches))renderer.shadowMap.needsUpdate=true;
    if(room.wallTable?.update(dt,camera.position,motionPreference.matches))renderer.shadowMap.needsUpdate=true;
    if(room.bedDesk?.update(dt,camera.position,motionPreference.matches))renderer.shadowMap.needsUpdate=true;
    if(room.gamingChair?.update(dt,chairSeated?undefined:camera.position,motionPreference.matches))renderer.shadowMap.needsUpdate=true;
    syncSeatedCamera();
    if(citySound&&room.windowFixture)citySound.update(room.windowFixture.getSnapshot(),camera.position,yaw,room.doorFixture?.getSnapshot());
    sky?.update(camera, motionPreference.matches ? 0 : elapsed);
  }

  function resize() {
    camera.aspect = innerWidth / innerHeight;
    updateCameraProjection();
    renderer.setPixelRatio(roomPixelRatio());
    renderer.setSize(innerWidth, innerHeight);
    rendering.resize(innerWidth, innerHeight);
  }
  window.addEventListener('resize', resize);
  window.visualViewport?.addEventListener('resize', resize);

  window.render_game_to_text = () => {
    room.scene.userData.flushPendingUpdates?.();
    return JSON.stringify({
    page: display.name, scene: isCity ? 'north-city-apartment' : definition.id === 'liminette-student-room' ? 'liminette-apartment' : definition.kind === 'community' ? 'community-room' : 'styled-apartment', ready: loading.hidden,
    roomId: definition.id, category: categoryName, style: isCity ? definition.style : definition.kind === 'community' ? definition.style : `${definition.style} × Dark Academia`, layout: definition.layout,
    roomSignature: room.scene.userData.apartment?.audit?.interior.geometry,
    exteriorSignature: room.scene.userData.apartment?.audit?.exterior.geometry,
    geometryAudit: room.scene.userData.apartment?.audit,
    design: room.scene.userData.apartment?.design,
    workstation: room.scene.userData.apartment?.workstation,
    keyboardLegend:keyboardHints?.getSnapshot(),
    floorArea: room.scene.userData.apartment?.floorArea,
    referenceDesk: room.scene.userData.apartment?.referenceDesk,
    referenceLibrary: room.scene.userData.apartment?.referenceLibrary,
    communityRoom: room.scene.userData.apartment?.communityRoom, northCity: room.scene.userData.apartment?.northCity,
    navigation: chairSeated?{...room.navigation?.snapshot(),mode:'seated',supportHeight:room.gamingChair?.getSnapshot().actual.height,canClimbBed:false}:room.navigation?.snapshot(), splashes: room.scene.userData.apartment?.splashes,
    floorHeight: room.floorHeight?.(camera.position.x, camera.position.z) ?? 0,
    celestial: sky?.getSnapshot(camera) ?? null,
    weather: room.environment?.getSnapshot(),
    weatherStation: room.weatherStation?{...room.weatherStation.getSnapshot(),panelOpen:weatherPanel?.isOpen()}:undefined,
    windowFixture: room.windowFixture?.getSnapshot(),
    windowControls:windowPanel?{panelOpen:windowPanel.isOpen()}:undefined,
    balconyDoor:room.doorFixture?.getSnapshot(),
    windowAppearance:room.windowAppearance?.getSettings(),
    plazaStreams:room.plazaStreams?{speed:room.plazaStreams.getSpeed()}:undefined,
    parkStreams:room.parkStreams?{speed:room.parkStreams.getSpeed()}:undefined,
    mallSigns:room.mallSigns?.getLabels(),
    plazaHolograms:room.plazaHolograms?.getSnapshot(),
    plazaControls:plazaPanel?{panelOpen:plazaPanel.isOpen()}:undefined,
    neonClub:room.neonClub?{...room.neonClub.getSnapshot(),panelOpen:clubPanel?.isOpen()}:undefined,
    television:room.television?{...room.television.getSnapshot(),panelOpen:tvPanel?.isOpen(),remote:room.televisionFixture?.remote.userData.remote}:undefined,
    bedDesk:room.bedDesk?{...room.bedDesk.getSnapshot(),panelOpen:bedDeskPanel?.isOpen()}:undefined,
    gamingChair:room.gamingChair?{...room.gamingChair.getSnapshot(),consoles:room.gamingChair.getConsoleState(),panelOpen:chairPanel?.isOpen(),seated:chairSeated,seatView:chairSeated?{position:room.gamingChair.getSeatView().position.toArray(),lookOffset:[chairLookYaw,chairLookPitch]}:undefined}:undefined,
    wallTable:room.wallTable?{...room.wallTable.getSnapshot(),panelOpen:tablePanel?.isOpen()}:undefined,
    loungeChair:room.loungeChair?{...room.loungeChair.getSnapshot(),panelOpen:loungeChairPanel?.isOpen()}:undefined,
    holidays:room.holidays?.getSnapshot(),
    radio:room.radio?{...room.radio.audio.getSnapshot(),panelOpen:radioPanel?.isOpen(),position:room.radio.group.position.toArray()}:undefined,
    bath:room.bath?{...room.bath.getSnapshot(),panelOpen:bathPanel?.isOpen()}:undefined,
    toilet:isCity?room.scene.getObjectByName('Bathroom · wall-hung smart toilet')?.userData.toilet:undefined,
    toiletDoor:room.bathroomDoor?.getSnapshot(),
    cityAudio:citySound?.getSnapshot(),
    cityExterior: isCity ? room.scene.getObjectByName('North City · behind the island')?.userData.exterior : undefined,
    cityLife: isCity ? room.scene.getObjectByName('North City · behind the island')?.userData.life : undefined,
    northWeather: isCity ? room.scene.getObjectByName('North City · behind the island')?.userData.getWeatherSnapshot?.() : undefined,
    balconyExterior: isCity ? room.scene.getObjectByName('Balcony · rain-soaked Circuit Market and layered east skyline')?.userData.getSnapshot?.() : undefined,
    coordinateSystem: 'metres; Y up; north is negative Z; eye height 1.65 m',
    view: activeView, position: camera.position.toArray().map(value => +value.toFixed(3)),
    look: {...perspectiveLensSnapshot(camera), yaw: +yaw.toFixed(3), pitch: +pitch.toFixed(3), fov: camera.fov,
      ...(isCity?{roll:camera.rotation.z,renderedPitch:camera.rotation.x,verticalCorrection:camera.userData.cityProjection?.correction,verticalShift:camera.userData.cityProjection?.verticalShift}:{})},
    menuOpen: !menu.hidden,
    animation: {clock: isCity ? 'visible-wall-time' : 'capped-frame-time', elapsedSeconds: elapsed,
      reducedMotion: motionPreference.matches, documentHidden: document.hidden,
      roomTimeSeconds: isCity || !motionPreference.matches ? elapsed : 0,
      lastFrameSeconds, lastNavigationStepSeconds},
    controlsCollapsed: isCity ? controlsCollapsed : undefined, bounds: room.bounds, collisionCount: room.colliders.length,
    location: room.scene.userData.apartment?.location,
    outlook: room.scene.userData.apartment?.outlook,
    materials: room.scene.userData.apartment?.design?.materials ?? (definition.kind === 'community' ? 'Embedded Blender-baked oak, boucle, wool and plaster; brass and opal glass' : 'Locally stored scanned PBR wood, leather, velvet, linen and plaster'),
    viewpoints: room.viewpoints.map(view => ({id: view.id, label: view.label})),
    controls: chairSeated?'Drag to look; Adjust chair changes seated position; E or Stand up to leave':room.navigation?.controls ?? 'Drag to look; WASD/arrows to walk; scroll/pinch to zoom; F fullscreen; Room guide for viewpoints',
    render: {calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures,
      pixelRatio: renderer.getPixelRatio(), drawingBuffer: [canvas.width, canvas.height]},
    ...(isCity ? { performance: { ...room.scene.userData.performance, ...rendering.getSnapshot(), loadingStages } } : {}),
  });
  };
  window.advanceTime = milliseconds => {
    const total = THREE.MathUtils.clamp(milliseconds / 1000, 0, 30);
    const steps = Math.max(1, Math.ceil(total * 60));
    room.scene.userData.forceFullUpdate = true;
    try {
      for (let i = 0; i < steps; i++) update(total / steps);
      room.scene.userData.flushPendingUpdates?.();
    } finally {
      room.scene.userData.forceFullUpdate = false;
    }
    rendering.render();
  };

  let previous: number | null = null;
  function resetFrameClock() { previous = null; }
  document.addEventListener('visibilitychange', resetFrameClock);
  renderer.setAnimationLoop(now => {
    if (document.hidden) { resetFrameClock(); return; }
    const frameSeconds = previous === null ? 0 : Math.max(0, (now - previous) / 1000);
    const dt = Math.min(frameSeconds, .05);
    previous = now;
    update(dt, frameSeconds);
    rendering.render();
  });
  rendering.render();
  loading.hidden = true;

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer.setAnimationLoop(null);
    loading.replaceChildren();
    const message = document.createElement('p'); message.textContent = 'The room’s graphics were interrupted.';
    const reload = document.createElement('a'); reload.href = roomHref(definition); reload.textContent = `Reopen ${display.name}`;
    loading.append(message, reload); loading.hidden = false;
  });
  window.addEventListener('pagehide', event => {
    keys.clear();
  });
} catch (error) {
  dispose();
  viewport.replaceChildren();
  if (cancelled) return;
  console.error('Unable to open room:', error);
  loading.replaceChildren();
  const message = document.createElement('p'); message.textContent = 'The room could not finish loading. Check that WebGL is enabled, then reopen this space.';
  const back = document.createElement('a'); const city = document.body.classList.contains('north-city-room'); back.href = city ? '/north-city.html' : '/apartments.html'; back.textContent = city ? 'Back to North City' : 'Back to Lux Umbrarum Student Spaces';
  loading.append(message, back);
}
}
void startApartment();
