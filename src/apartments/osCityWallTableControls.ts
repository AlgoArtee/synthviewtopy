import type {CityWallTable} from './osCityWallTable';

export function createCityWallTableControls(table:CityWallTable,onOpen:()=>void,onClose:()=>void){
  const dialog=document.createElement('dialog');dialog.id='city-table-dialog';dialog.className='city-radio-dialog city-table-dialog';dialog.setAttribute('aria-labelledby','city-table-title');
  dialog.innerHTML='<header><div><p>RECESSED LIBRARY / NORTH CITY</p><h2 id="city-table-title">Wall table</h2></div><button type="button" class="city-radio-close" aria-label="Close wall table">×</button></header><p class="city-radio-intro">Unfold the table beside the reading pillow. Chamomile tea is served when the table is fully extended.</p>';
  const fieldset=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent='Table position';fieldset.append(legend);
  const list=document.createElement('div');list.className='city-radio-programs';fieldset.append(list);
  const inputs:HTMLInputElement[]=[];
  for(const option of table.options){const label=document.createElement('label');label.className='city-radio-program';const input=document.createElement('input');input.type='radio';input.name='city-table-mode';input.value=option.id;input.id='city-table-'+option.id;const copy=document.createElement('span'),title=document.createElement('strong'),description=document.createElement('small');title.textContent=option.label;description.textContent=option.description;copy.append(title,description);label.append(input,copy);list.append(label);inputs.push(input);input.addEventListener('change',()=>{if(input.checked)table.setMode(input.value);});}
  const status=document.createElement('p');status.id='city-table-status';status.className='city-weather-summary';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
  const note=document.createElement('p');note.className='city-radio-note';note.textContent='Your table position is saved in this browser.';dialog.append(fieldset,status,note);
  const refresh=()=>{const s=table.getSnapshot();inputs.forEach(input=>input.checked=input.value===s.mode);status.textContent=s.obstructed?'Step clear of the table to let it finish moving.':s.transitioning?'Moving to '+s.modeLabel.toLowerCase()+'…':s.mode==='folded'?'Folded flat against the wall.':s.mode==='half'?'Half extended · 53 cm deep.':'Fully extended · 106 cm deep.';};
  const unsubscribe=table.subscribe(refresh);refresh();dialog.querySelector('.city-radio-close')!.addEventListener('click',()=>dialog.close());dialog.addEventListener('close',onClose);document.body.append(dialog);
  const open=()=>{if(dialog.open)return;onOpen();refresh();dialog.showModal();inputs.find(i=>i.checked)?.focus();};
  const button=document.createElement('button');button.type='button';button.id='city-table-open';button.className='city-radio-open city-table-open';button.textContent='▱  Wall table';button.setAttribute('aria-haspopup','dialog');button.setAttribute('aria-controls',dialog.id);button.addEventListener('click',open);
  return{button,open,isOpen:()=>dialog.open,dispose:()=>{unsubscribe();dialog.removeEventListener('close',onClose);dialog.remove();button.remove();}};
}
