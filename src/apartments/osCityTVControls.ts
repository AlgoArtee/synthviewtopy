import { CITY_TV_CHANNELS, type CityTVChannel } from './osCityTVProgramming';
import type { CityTVControls } from './osCityTV';

export function createCityTVControls(tv:CityTVControls,onOpen:()=>void,onClose:()=>void) {
  const dialog=document.createElement('dialog');dialog.id='city-tv-dialog';dialog.className='city-radio-dialog city-tv-dialog';dialog.setAttribute('aria-labelledby','city-tv-title');
  dialog.innerHTML=`<header><div><p>PRIVATE CINEMA / NORTH CITY</p><h2 id="city-tv-title">Bed TV</h2></div><button type="button" class="city-radio-close" aria-label="Close Bed TV">×</button></header><p class="city-radio-intro">Choose a channel for the holographic screen.</p>`;
  const panel=document.createElement('section');panel.id='city-tv-panel';panel.className='city-weather-fields';panel.setAttribute('aria-label','Bed TV controls');dialog.append(panel);
  const label=document.createElement('label');label.htmlFor='city-tv-channel';label.textContent='Channel';
  const select=document.createElement('select');select.id='city-tv-channel';
  for(const item of CITY_TV_CHANNELS){const option=document.createElement('option');option.value=item.id;option.textContent=item.label;select.append(option);}
  const actions=document.createElement('div');actions.className='city-tv-actions';
  const pause=document.createElement('button');pause.id='city-tv-pause';pause.type='button';
  const next=document.createElement('button');next.id='city-tv-next-story';next.type='button';next.textContent='Next story';actions.append(pause,next);
  const autoLabel=document.createElement('label');autoLabel.className='city-tv-auto';
  const auto=document.createElement('input');auto.type='checkbox';auto.id='city-tv-auto';autoLabel.append(auto,document.createTextNode(' Change channel every minute'));
  const note=document.createElement('p');note.textContent='Original animations and fictional North City news. Your channel settings are saved in this browser.';
  const status=document.createElement('p');status.id='city-tv-status';status.className='city-weather-summary';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  note.className='city-radio-note';panel.append(label,select,actions,autoLabel,status,note);
  const refresh=()=>{const state=tv.getSnapshot();select.value=state.channel;pause.textContent=state.paused?'Play':'Pause';pause.setAttribute('aria-pressed',String(state.paused));pause.disabled=state.reducedMotion;next.hidden=state.channel!=='news';auto.checked=state.autoCycle;auto.disabled=state.reducedMotion;
    status.textContent=(state.reducedMotion?'Motion paused by your reduced-motion preference.':state.paused?'Paused.':'Playing.')+(state.headline?' '+state.headline:'');
    note.textContent='Original animations and fictional North City news. '+(state.saved?'Settings saved in this browser.':'Settings apply for this visit and save when changed.');
  };
  select.addEventListener('change',()=>tv.setSettings({channel:select.value as CityTVChannel}));
  pause.addEventListener('click',()=>tv.setSettings({paused:!tv.getSnapshot().paused}));
  next.addEventListener('click',()=>tv.nextStory());auto.addEventListener('change',()=>tv.setSettings({autoCycle:auto.checked}));
  dialog.querySelector('.city-radio-close')!.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',onClose);
  const unsubscribe=tv.subscribe(refresh);refresh();document.body.append(dialog);
  const open=()=>{if(dialog.open)return;onOpen();refresh();dialog.showModal();select.focus();};
  const button=document.createElement('button');button.type='button';button.id='city-tv-open';button.className='city-radio-open city-tv-open';button.textContent='▣  Bed TV';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);button.addEventListener('click',open);
  return {button,open,isOpen:()=>dialog.open,dispose:()=>{unsubscribe();dialog.removeEventListener('close',onClose);dialog.remove();button.remove();}};
}
