import type {CityLoungeChair} from './osCityLoungeChair';

export function createCityLoungeChairControls(chair:CityLoungeChair,onOpen:()=>void,onClose:()=>void,listener:()=>{x:number;y:number;z:number},onMove:()=>void){
  const dialog=document.createElement('dialog');dialog.id='city-lounge-chair-dialog';dialog.className='city-radio-dialog';dialog.setAttribute('aria-labelledby','city-lounge-chair-title');
  dialog.innerHTML='<header><div><p>FLOATING LOUNGE / NORTH CITY</p><h2 id="city-lounge-chair-title">Glass lounge chair</h2></div><button type="button" class="city-radio-close" aria-label="Close lounge chair menu">×</button></header><p class="city-radio-intro">Find your favourite corner. Choose a spot and turn your chair to face the way you like.</p>';
  const fieldset=document.createElement('fieldset'),legend=document.createElement('legend'),list=document.createElement('div');legend.textContent='Chair location';list.className='city-radio-programs';fieldset.append(legend,list);
  const inputs:HTMLInputElement[]=[];
  for(const option of chair.options){
    const label=document.createElement('label'),input=document.createElement('input'),copy=document.createElement('span'),title=document.createElement('strong'),description=document.createElement('small');
    label.className='city-radio-program';input.type='radio';input.name='city-lounge-chair-location';input.value=option.id;input.id='city-lounge-chair-'+option.id;title.textContent=option.label;description.textContent=option.description;copy.append(title,description);label.append(input,copy);list.append(label);inputs.push(input);
    input.addEventListener('change',()=>{if(input.checked&&chair.setLocation(input.value,listener()))onMove();refresh();});
  }
  const rotationLabel=document.createElement('label'),rotation=document.createElement('input'),rotationOutput=document.createElement('output');
  rotation.id='city-lounge-chair-rotation';rotation.type='range';rotation.min='0';rotation.max='359';rotation.step='1';rotation.setAttribute('aria-describedby','city-lounge-chair-compass');rotationLabel.className='city-radio-volume';rotationLabel.htmlFor=rotation.id;rotationLabel.append('Facing direction',rotationOutput);rotationOutput.id='city-lounge-chair-heading';rotationOutput.setAttribute('for',rotation.id);
  const compass=document.createElement('p');compass.id='city-lounge-chair-compass';compass.className='city-radio-note';compass.textContent='0° north · 90° east · 180° south · 270° west';
  const reset=document.createElement('button');reset.type='button';reset.id='city-lounge-chair-reset-direction';reset.className='city-lounge-chair-reset';reset.textContent='Reset direction';reset.addEventListener('click',()=>{chair.resetHeading();onMove();});
  rotation.addEventListener('input',()=>{if(chair.setHeading(Number(rotation.value)))onMove();});
  const status=document.createElement('p');status.className='city-weather-summary';status.id='city-lounge-chair-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const note=document.createElement('p');note.className='city-radio-note';note.textContent='Your location and a separate direction for each spot are saved in this browser.';dialog.append(fieldset,rotationLabel,rotation,compass,reset,status,note);
  const refresh=()=>{const state=chair.getSnapshot(),heading=Math.round(state.heading)%360,direction=['N','NE','E','SE','S','SW','W','NW'][Math.round(state.heading/45)%8];inputs.forEach(input=>input.checked=input.value===state.location);rotation.value=String(heading);rotationOutput.value=heading+'° · '+direction;rotation.setAttribute('aria-valuetext',heading+' degrees, '+direction);status.textContent=state.blocked?'That spot is occupied. Step clear or choose another location.':'Current spot: '+state.locationLabel+'.';};
  const unsubscribe=chair.subscribe(refresh);refresh();dialog.querySelector('.city-radio-close')!.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',onClose);document.body.append(dialog);
  const open=()=>{if(dialog.open)return;onOpen();refresh();dialog.showModal();inputs.find(input=>input.checked)?.focus();};
  const button=document.createElement('button');button.type='button';button.id='city-lounge-chair-open';button.className='city-radio-open';button.textContent='◯  Lounge chair';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);button.addEventListener('click',open);
  return{button,open,isOpen:()=>dialog.open,dispose:()=>{unsubscribe();dialog.removeEventListener('close',onClose);dialog.remove();button.remove();}};
}
