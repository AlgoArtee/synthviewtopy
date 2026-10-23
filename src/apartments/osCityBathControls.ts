import { CITY_BATH_COLORS, type CityBath } from './osCityBath';

export function createCityBathControls(bath:CityBath,onOpen:()=>void,onClose:()=>void){
  const dialog=document.createElement('dialog');dialog.id='city-bath-dialog';dialog.className='city-bath-dialog';dialog.setAttribute('aria-labelledby','city-bath-title');
  dialog.innerHTML=`<header><div><p>SOAK / RINSE</p><h2 id="city-bath-title">Bath & shower</h2></div><button type="button" id="city-bath-close" aria-label="Close bathtub controls">×</button></header>
    <label class="city-bath-level" for="city-bath-level">Water level <output id="city-bath-percent">0%</output></label>
    <progress id="city-bath-level" max="100" value="0"></progress>
    <div class="city-bath-actions"><button type="button" id="city-bath-fill">Fill tub</button><button type="button" id="city-bath-stop">Stop</button><button type="button" id="city-bath-drain">Drain tub</button></div>
    <div class="city-bath-actions city-shower-actions" role="group" aria-label="Shower outlet"><button type="button" id="city-bath-rain" aria-pressed="false">Rain shower</button><button type="button" id="city-bath-hand" aria-pressed="false">Hand shower</button></div>
    <p id="city-bath-status" role="status"></p>
    <fieldset><legend>Water color</legend><div class="city-bath-colors"></div></fieldset>
    <label class="city-bath-custom" for="city-bath-color">Custom color <input type="color" id="city-bath-color"></label>
    <p class="city-bath-note">Choose the tap or a shower outlet. Water collects in the tub and stops automatically when full. Stop holds the water; Drain empties it.</p>`;
  const fill=dialog.querySelector<HTMLButtonElement>('#city-bath-fill')!,stop=dialog.querySelector<HTMLButtonElement>('#city-bath-stop')!,drain=dialog.querySelector<HTMLButtonElement>('#city-bath-drain')!;
  const rain=dialog.querySelector<HTMLButtonElement>('#city-bath-rain')!,hand=dialog.querySelector<HTMLButtonElement>('#city-bath-hand')!;
  const progress=dialog.querySelector<HTMLProgressElement>('progress')!,percent=dialog.querySelector<HTMLOutputElement>('output')!,status=dialog.querySelector<HTMLParagraphElement>('#city-bath-status')!,custom=dialog.querySelector<HTMLInputElement>('#city-bath-color')!;
  const colors:HTMLButtonElement[]=[];
  for(const item of CITY_BATH_COLORS){
    const button=document.createElement('button');button.type='button';button.dataset.bathColor=item.id;button.setAttribute('aria-label',item.label+' water');button.title=item.label;
    const swatch=document.createElement('span');swatch.style.background=item.color;swatch.setAttribute('aria-hidden','true');button.append(swatch,document.createTextNode(item.label));
    button.addEventListener('click',()=>bath.setColor(item.color));dialog.querySelector('.city-bath-colors')!.append(button);colors.push(button);
  }
  function refresh(){
    const s=bath.getSnapshot();progress.value=s.percent;percent.textContent=s.percent+'%';custom.value=s.color;
    fill.disabled=(s.flow==='filling'&&s.outlet==='tap')||s.level>=1;stop.disabled=s.flow==='idle';drain.disabled=s.flow==='draining'||s.level<=0;
    rain.disabled=hand.disabled=s.level>=1;
    rain.setAttribute('aria-pressed',String(s.shower.outlet==='rain'));hand.setAttribute('aria-pressed',String(s.shower.outlet==='hand'));
    const message=s.flow==='filling'?(s.outlet==='rain'?'Rain shower running…':s.outlet==='hand'?'Hand shower running…':'Filling…'):s.flow==='draining'?'Draining…':s.level>=1?'Full · water off':s.level<=0?'Empty':'Water held · water off';
    if(status.textContent!==message)status.textContent=message;
    colors.forEach((button,i)=>button.setAttribute('aria-pressed',String(CITY_BATH_COLORS[i].color===s.color)));
  }
  fill.addEventListener('click',bath.fill);stop.addEventListener('click',bath.stop);drain.addEventListener('click',bath.drain);
  rain.addEventListener('click',()=>bath.shower('rain'));hand.addEventListener('click',()=>bath.shower('hand'));
  custom.addEventListener('input',()=>bath.setColor(custom.value));
  dialog.querySelector('#city-bath-close')!.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',onClose);
  const unsubscribe=bath.subscribe(refresh);document.body.append(dialog);refresh();
  const open=()=>{if(dialog.open)return;onOpen();refresh();dialog.showModal();(fill.disabled?(stop.disabled?drain:stop):fill).focus();};
  const button=document.createElement('button');button.type='button';button.id='city-bath-open';button.className='city-bath-open';button.textContent='Bath & shower · water & color';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);button.addEventListener('click',open);
  return {button,open,isOpen:()=>dialog.open,dispose(){unsubscribe();dialog.removeEventListener('close',onClose);dialog.remove();button.remove();}};
}
