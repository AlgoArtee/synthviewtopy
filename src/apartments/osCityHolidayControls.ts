import { CITY_HOLIDAYS, type CityHolidayControls } from './osCityHolidays';

export function createCityHolidayControls(holidays:CityHolidayControls,onFocus:()=>void,embedded=false) {
  const section=document.createElement('section');section.id='city-holiday-panel';section.className=embedded?'city-weather-fields city-holiday-fields':'city-window-panel city-holiday-panel';section.setAttribute('aria-label','Holiday decorations');
  const label=document.createElement('label');label.htmlFor='city-holiday-select';label.textContent='Holidays';
  const select=document.createElement('select');select.id='city-holiday-select';select.setAttribute('aria-describedby','city-holiday-note');
  for(const item of CITY_HOLIDAYS){const option=document.createElement('option');option.value=item.id;option.textContent=item.label;select.append(option);}
  const note=document.createElement('p');note.id='city-holiday-note';note.setAttribute('role','status');
  const sounds=document.createElement('div');sounds.className='city-holiday-sounds';
  const play=document.createElement('button');play.type='button';play.id='city-holiday-sounds';
  const volumeLabel=document.createElement('label');volumeLabel.htmlFor='city-holiday-volume';volumeLabel.textContent='Creepy sound volume';
  const volume=document.createElement('input');volume.type='range';volume.id='city-holiday-volume';volume.min='0';volume.max='100';volume.step='1';
  const status=document.createElement('p');status.className='city-radio-note';status.setAttribute('role','status');
  play.addEventListener('click',()=>{const audio=holidays.getSnapshot().audio;if(audio.playing||audio.loading)holidays.stopSounds();else holidays.playSounds();});
  volume.addEventListener('input',()=>holidays.setSoundVolume(Number(volume.value)));
  sounds.append(play,volumeLabel,volume,status);
  const refresh=()=>{const state=holidays.getSnapshot();select.value=state.holiday;note.textContent=state.active?'Pumpkin plaza, costumed residents, balcony lanterns and a haunted Neon Loop Club. None restores everyday decorations.'+(state.reducedMotion?' Animation paused for reduced motion.':''):'Choose a holiday to decorate your apartment and plaza.';note.textContent+=state.saved?' Selection saved.':'';sounds.hidden=!state.active;play.textContent=state.audio.playing||state.audio.loading?'Stop sounds':'Play creepy sounds';play.setAttribute('aria-pressed',String(state.audio.playing||state.audio.loading));volume.value=String(state.audio.volume);volume.setAttribute('aria-valuetext',state.audio.volume+'%');status.textContent=state.audio.error??(state.audio.loading?'Preparing sounds…':state.audio.playing?'Spectral wind, ghostly tones and distant bells.':'Play the soundscape here; choose Haunted Loop in the club for Halloween music. Sounds stop when you switch tabs.');};
  select.addEventListener('change',()=>holidays.setHoliday(select.value));section.addEventListener('focusin',onFocus);section.addEventListener('pointerdown',onFocus);
  refresh();const unsubscribe=holidays.subscribe(refresh);section.append(label,select,note,sounds);return {element:section,dispose:unsubscribe};
}
