import type { LiminetteRoom } from './liminetteRoom';
import type { CityAmbience } from './osCityAmbience';
import { createCitySoundControls } from './osCitySoundControls';

type WindowFixtures = Pick<LiminetteRoom, 'windowFixture' | 'doorFixture' | 'windowAppearance'>;

export function createCityWindowControls(room: WindowFixtures, sound: CityAmbience | undefined, onOpen: () => void, onClose: () => void, announce: (message:string) => void) {
  const dialog=document.createElement('dialog');dialog.id='city-window-dialog';dialog.className='city-radio-dialog city-windows-dialog';dialog.setAttribute('aria-labelledby','city-window-title');
  dialog.innerHTML=`<header><div><p>OPEN TO THE CITY / NORTH CITY</p><h2 id="city-window-title">Windows &amp; balcony</h2></div><button type="button" class="city-radio-close" aria-label="Close windows controls">×</button></header><p class="city-radio-intro">Open the window or step out onto the balcony.</p>`;
  const panel=document.createElement('section');panel.id='city-window-panel';panel.className='city-weather-fields';panel.setAttribute('aria-label','Window and balcony door controls');dialog.append(panel);
  const selectors:{select:HTMLSelectElement;control:NonNullable<LiminetteRoom['windowFixture']>}[]=[];
  let refreshDoor=()=>{};
  for(const [control,id,title] of [[room.windowFixture,'city-window-select','Left city window'],[room.doorFixture,'city-balcony-door-select','Balcony sliding door']] as const){
    if(!control)continue;
    const label=document.createElement('label');label.htmlFor=id;label.textContent=title;
    const select=document.createElement('select');select.id=id;
    for(const option of control.options){const item=document.createElement('option');item.value=option.id;item.textContent=option.label;select.append(item);}
    selectors.push({select,control});select.value=String(control.getSnapshot().mode);
    const note=document.createElement('p');note.className='city-radio-note';
    if(id==='city-window-select')note.textContent='Open against the left wall or tilt the top inward.';
    else{
      note.id='city-balcony-door-status';note.setAttribute('role','status');select.setAttribute('aria-describedby',note.id);
      let lastMessage='';
      refreshDoor=()=>{const state=control.getSnapshot();const message=state.obstructed?'Doorway occupied — sliding paused.':state.transitioning?'Sliding…':state.mode==='closed'?'Closed. Open the door to walk through.':state.mode==='half'?'Half open. Walk through the gap on the left.':'Open. The balcony is accessible.';if(message!==lastMessage){lastMessage=message;note.textContent=message;}if(select.value!==state.mode)select.value=String(state.mode);};
      refreshDoor();
    }
    select.addEventListener('change',()=>{control.setMode(select.value);if(id==='city-balcony-door-select'||select.value!=='closed')sound?.prime();refreshDoor();announce(title+': '+select.selectedOptions[0].textContent);});
    panel.append(label,select,note);
  }
  const sliders:{slider:HTMLInputElement;output:HTMLOutputElement;key:'shadowsPercent'|'illuminatedPercent'|'tvPercent'}[]=[];
  if(room.windowAppearance){
    const details=document.createElement('details');details.id='city-window-appearance-details';details.className='city-window-details';
    const summary=document.createElement('summary');summary.textContent='City window appearance';details.append(summary);
    const fields=document.createElement('section');fields.id='city-window-appearance-panel';fields.className='city-window-fields';fields.setAttribute('aria-label','City window appearance');details.append(fields);
    for(const [key,id,title] of [['shadowsPercent','city-window-shadows','Windows with occasional silhouettes'],['illuminatedPercent','city-window-illuminated','Illuminated windows'],['tvPercent','city-window-tv','Windows with TV lights']] as const){
      const label=document.createElement('label');label.htmlFor=id;label.textContent=title;
      const row=document.createElement('div');row.className='city-window-slider-row';
      const slider=document.createElement('input');slider.id=id;slider.type='range';slider.min='0';slider.max='100';slider.step='1';slider.setAttribute('aria-describedby','city-window-appearance-note');
      const output=document.createElement('output');output.setAttribute('for',id);
      const update=()=>{output.textContent=slider.value+'%';slider.setAttribute('aria-valuetext',output.textContent);};
      slider.addEventListener('input',()=>{room.windowAppearance!.setSettings({[key]:Number(slider.value)});update();});
      sliders.push({slider,output,key});row.append(slider,output);fields.append(label,row);
    }
    const note=document.createElement('p');note.id='city-window-appearance-note';note.className='city-radio-note';note.textContent='Shadow and TV percentages apply to illuminated rooms. People appear briefly every 5–10 minutes, independently in each selected window.';fields.append(note);dialog.append(details);
  }
  const soundControls=sound?createCitySoundControls(sound,()=>{}):undefined;
  if(soundControls){
    const details=document.createElement('details');details.id='city-window-sound-details';details.className='city-window-details';
    const summary=document.createElement('summary');summary.textContent='City ambience';details.append(summary,soundControls.element);dialog.append(details);
  }
  const refresh=()=>{
    for(const {select,control} of selectors)select.value=String(control.getSnapshot().mode);
    if(room.windowAppearance)for(const {slider,output,key} of sliders){slider.value=String(room.windowAppearance.getSettings()[key]);output.textContent=slider.value+'%';slider.setAttribute('aria-valuetext',output.textContent);}
    refreshDoor();soundControls?.refresh();
  };
  dialog.querySelector('.city-radio-close')!.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',onClose);document.body.append(dialog);refresh();
  const open=()=>{if(dialog.open)return;onOpen();refresh();dialog.showModal();selectors[0]?.select.focus();};
  const button=document.createElement('button');button.type='button';button.id='city-window-open';button.className='city-radio-open city-window-open';button.textContent='▥  Windows & balcony';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);button.addEventListener('click',open);
  return {button,open,isOpen:()=>dialog.open,refreshDoor,refreshSound:()=>soundControls?.refresh(),dispose:()=>{dialog.removeEventListener('close',onClose);dialog.remove();button.remove();}};
}
