import type { LiminetteRoom } from './liminetteRoom';
import { createCityHologramControls } from './osCityHologramControls';
import { createCityMallControls } from './osCityMallControls';

type PlazaFixtures = Pick<LiminetteRoom,'plazaHolograms'|'plazaStreams'|'parkStreams'|'mallSigns'>;

export function createCityPlazaControls(room:PlazaFixtures,onOpen:()=>void,onClose:()=>void){
  const dialog=document.createElement('dialog');dialog.id='city-plaza-dialog';dialog.className='city-radio-dialog city-plaza-dialog';dialog.setAttribute('aria-labelledby','city-plaza-title');
  dialog.innerHTML=`<header><div><p>LIGHT / SIGNAL / NORTH CITY</p><h2 id="city-plaza-title">Plaza</h2></div><button type="button" class="city-radio-close" aria-label="Close Plaza controls">×</button></header><p class="city-radio-intro">Shape the light above the central chip and the signals around the square.</p>`;
  const tabs=document.createElement('div');tabs.className='city-plaza-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Plaza settings');dialog.append(tabs);
  const entries:{tab:HTMLButtonElement;panel:HTMLElement}[]=[],refreshers:(()=>void)[]=[];
  const activate=(index:number,focus=false)=>{entries.forEach(({tab,panel},i)=>{tab.setAttribute('aria-selected',String(i===index));tab.tabIndex=i===index?0:-1;panel.hidden=i!==index;});dialog.scrollTop=0;if(focus)entries[index].tab.focus();};
  function addPanel(panel:HTMLElement,title:string){
    // Reuse the existing controls and their listeners, within the shared dialog.
    const outer=panel.querySelector(':scope > details');
    if(outer){outer.querySelector(':scope > summary')?.remove();panel.replaceChildren(...outer.childNodes);}
    panel.classList.remove('city-window-panel');panel.classList.add('city-plaza-fields');panel.setAttribute('role','tabpanel');panel.tabIndex=0;
    const tab=document.createElement('button');tab.type='button';tab.id=panel.id+'-tab';tab.textContent=title;tab.setAttribute('role','tab');tab.setAttribute('aria-controls',panel.id);panel.setAttribute('aria-labelledby',tab.id);
    const index=entries.length;tab.addEventListener('click',()=>activate(index));
    tab.addEventListener('keydown',event=>{const next=event.key==='ArrowRight'?(index+1)%entries.length:event.key==='ArrowLeft'?(index+entries.length-1)%entries.length:event.key==='Home'?0:event.key==='End'?entries.length-1:-1;if(next>=0){event.preventDefault();activate(next,true);}});
    entries.push({tab,panel});tabs.append(tab);dialog.append(panel);
  }
  if(room.plazaHolograms)addPanel(createCityHologramControls(room.plazaHolograms,()=>{}),'Holograms');
  if(room.plazaStreams||room.parkStreams){
    const panel=document.createElement('section');panel.id='city-stream-panel';
    const intro=document.createElement('p');intro.textContent='Set the pace of the travelling data lights. Choose zero to pause a stream.';panel.append(intro);
    for(const [control,id,title] of [[room.plazaStreams,'city-stream-speed','Plaza & mall data stream speed'],[room.parkStreams,'city-park-stream-speed','Data Park stream speed']] as const){
      if(!control)continue;
      const label=document.createElement('label');label.htmlFor=id;label.textContent=title;
      const row=document.createElement('div');row.className='city-window-slider-row';
      const slider=document.createElement('input');slider.id=id;slider.type='range';slider.min='0';slider.max='3';slider.step='.1';
      const output=document.createElement('output');output.setAttribute('for',id);
      const refresh=()=>{slider.value=String(control.getSpeed());output.textContent=Number(slider.value).toFixed(1)+'×';slider.setAttribute('aria-valuetext',Number(slider.value)===0?'Paused':output.textContent+' normal speed');};
      slider.addEventListener('input',()=>{control.setSpeed(Number(slider.value));refresh();});refreshers.push(refresh);row.append(slider,output);panel.append(label,row);
    }
    addPanel(panel,'Data streams');
  }
  if(room.mallSigns)addPanel(createCityMallControls(room.mallSigns,()=>{}),'Mall signs');
  activate(0);refreshers.forEach(refresh=>refresh());
  dialog.querySelector('.city-radio-close')!.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',onClose);document.body.append(dialog);
  const open=()=>{if(dialog.open)return;onOpen();refreshers.forEach(refresh=>refresh());dialog.showModal();activate(0,true);};
  const button=document.createElement('button');button.type='button';button.id='city-plaza-open';button.className='city-radio-open city-plaza-open';button.textContent='◇  Plaza';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);button.addEventListener('click',open);
  return{button,open,isOpen:()=>dialog.open,dispose:()=>{dialog.removeEventListener('close',onClose);dialog.remove();button.remove();}};
}
