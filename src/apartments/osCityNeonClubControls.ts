import {CITY_CLUB_TRACKS} from './osCityClubAudio';
import {type CityNeonClubControls} from './osCityNeonClub';

export function createCityNeonClubControls(club:CityNeonClubControls,onOpen:()=>void,onClose:()=>void) {
  const dialog=document.createElement('dialog');dialog.className='city-radio-dialog city-club-dialog';dialog.id='city-club-dialog';dialog.setAttribute('aria-labelledby','city-club-title');
  dialog.innerHTML=`<header><div><p>AFTER DARK / NORTH CITY</p><h2 id="city-club-title">Neon Loop Club</h2></div><button type="button" id="city-club-close" class="city-radio-close" aria-label="Close club controls">×</button></header>
    <p id="city-club-hours" class="city-radio-intro">The city has a night side.</p>
    <div id="city-club-options">
      <fieldset><legend>Choose the music</legend><div class="city-radio-programs"></div></fieldset>
      <label class="city-club-file" for="city-club-file">Or choose your own audio file<input id="city-club-file" type="file" accept="audio/*"></label>
      <p id="city-club-file-name" class="city-radio-note"></p>
      <div class="city-radio-transport"><button type="button" id="city-club-play">Play</button><p id="city-club-status" role="status" aria-live="polite"></p></div>
      <label class="city-radio-volume" for="city-club-volume">Music volume <output id="city-club-volume-value"></output></label><input id="city-club-volume" type="range" min="0" max="100" step="1">
      <fieldset class="city-club-lights"><legend>People · terraces &amp; roof</legend>
        <label class="city-club-project"><input id="city-club-dancers" type="checkbox" aria-describedby="city-club-dancers-status"> Show dancers and relaxed people</label>
        <p id="city-club-dancers-status" class="city-radio-note" role="status"></p>
      </fieldset>
      <fieldset class="city-club-lights"><legend>Disco lights · plaza &amp; sky</legend>
        <label class="city-club-project"><input id="city-club-project" type="checkbox"> Project light across the plaza and upward</label>
        <label class="city-radio-volume" for="city-club-amount">Light intensity <output id="city-club-amount-value"></output></label><input id="city-club-amount" type="range" min="0" max="100" step="1">
      </fieldset>
      <p class="city-radio-note">Music continues when you close this panel. Morning/day or switching tabs stops playback. Your own audio stays on this device.</p>
    </div>`;
  const choices=dialog.querySelector('.city-radio-programs')!,inputs:HTMLInputElement[]=[];
  for(const track of CITY_CLUB_TRACKS){const label=document.createElement('label');label.className='city-radio-program';const input=document.createElement('input');input.type='radio';input.name='city-club-track';input.value=track.id;const text=document.createElement('span'),title=document.createElement('strong'),description=document.createElement('small');title.textContent=track.name;description.textContent=track.description;text.append(title,description);label.append(input,text);choices.append(label);inputs.push(input);input.addEventListener('change',()=>club.select(track.id));}
  const play=dialog.querySelector<HTMLButtonElement>('#city-club-play')!,status=dialog.querySelector<HTMLElement>('#city-club-status')!,volume=dialog.querySelector<HTMLInputElement>('#city-club-volume')!,amount=dialog.querySelector<HTMLInputElement>('#city-club-amount')!,projection=dialog.querySelector<HTMLInputElement>('#city-club-project')!;
  const button=document.createElement('button');button.type='button';button.id='city-club-open';button.className='city-radio-open city-club-open';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);
  const refresh=()=>{
    const state=club.getSnapshot(),audio=state.audio;
    button.disabled=!state.enabled;button.textContent=state.enabled?'♫  Neon Loop Club':'Neon Loop Club · evening / night';
    dialog.querySelector<HTMLElement>('#city-club-options')!.hidden=!state.enabled;
    dialog.querySelector('#city-club-hours')!.textContent=state.enabled?(state.halloween?'HALLOWEEN / Costume night. Haunted Loop, amber and violet lights, and rooftop lanterns. Press Play for the music.':'Pick a soundtrack. Light up the square and skyline.'):'Open in evening and night. Change the time of day for music, dancers and disco lighting.';
    const dancing=dialog.querySelector<HTMLInputElement>('#city-club-dancers')!;dancing.checked=state.dancersEnabled;dancing.disabled=!state.enabled;dialog.querySelector('#city-club-dancers-status')!.textContent=state.dancers.active?`${state.dancers.terraceDancingCount} terrace dancers · ${state.dancers.relaxingCount} relaxing · ${state.dancers.roofDancingCount} rooftop dancers`:'Add a relaxed crowd to the landings and rooftop.';
    inputs.forEach(input=>{input.checked=input.value===audio.selected;input.disabled=!state.enabled;});
    for(const [input,value,id] of [[volume,audio.volume,'volume'],[amount,state.amount,'amount']] as const){input.value=String(value);input.setAttribute('aria-valuetext',value+'%');dialog.querySelector('#city-club-'+id+'-value')!.textContent=value+'%';}
    projection.checked=state.projection;projection.disabled=!state.enabled;amount.disabled=!state.enabled||!state.projection;volume.disabled=!state.enabled;play.disabled=!state.enabled;
    play.textContent=audio.playing||audio.loading?'Stop':'Play';status.textContent=audio.error??(audio.loading?'Preparing track…':audio.playing?'Playing · '+(audio.selected==='local'?audio.localName:CITY_CLUB_TRACKS.find(t=>t.id===audio.selected)?.name):'Ready when you are');
    dialog.querySelector('#city-club-file-name')!.textContent=audio.selected==='local'?'Selected: '+audio.localName:'';
  };
  play.addEventListener('click',()=>{const audio=club.getSnapshot().audio;if(audio.playing||audio.loading)club.audio.stop();else club.play();});
  volume.addEventListener('input',()=>{if(club.getSnapshot().enabled)club.audio.setVolume(Number(volume.value));});amount.addEventListener('input',()=>club.setAmount(Number(amount.value)));projection.addEventListener('change',()=>club.setProjection(projection.checked));
  dialog.querySelector<HTMLInputElement>('#city-club-dancers')!.addEventListener('change',event=>club.setDancers((event.target as HTMLInputElement).checked));
  dialog.querySelector<HTMLInputElement>('#city-club-file')!.addEventListener('change',event=>{const file=(event.target as HTMLInputElement).files?.[0];if(file)club.loadFile(file);});
  dialog.querySelector('#city-club-close')!.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',onClose);
  const unsubscribe=club.subscribe(refresh);document.body.append(dialog);refresh();
  const open=()=>{if(dialog.open)return;onOpen();refresh();dialog.showModal();(club.getSnapshot().enabled?inputs.find(i=>i.checked):dialog.querySelector<HTMLButtonElement>('#city-club-close'))?.focus();};
  button.addEventListener('click',open);
  return {button,open,isOpen:()=>dialog.open,dispose:()=>{unsubscribe();dialog.removeEventListener('close',onClose);dialog.remove();button.remove();}};
}
