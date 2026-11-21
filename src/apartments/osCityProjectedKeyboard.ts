import * as THREE from 'three';
import {CITY_FUTURE_KEY_LEGENDS,drawCityKeyboardSymbol} from './osCityKeyboardSymbols';

type Legend={id:string;label:string;x:number;y:number;w:number;h:number;shift?:string;altGr?:string;secondary?:string;kind?:'modifier'|'function'|'extra'|'service';isoEnter?:boolean;japanese?:string;icon?:string;description?:string};
export const CITY_JAPANESE_KEY_LEGENDS=[
  {id:'neko-sync',japanese:'猫',label:'NEKO-SYNC'},
  {id:'yume-log',japanese:'夢',label:'YUME.LOG'},
  {id:'yokai-ping',japanese:'妖怪',label:'YŌKAI PING'},
  {id:'kitsune-io',japanese:'狐',label:'KITSUNE I/O'},
  {id:'sakura-rain',japanese:'桜',label:'SAKURA RAIN'},
  {id:'tsuki-shift',japanese:'月',label:'TSUKI SHIFT'},
  {id:'torii-gate',japanese:'鳥居',label:'TORII GATE'},
  {id:'kaiju-boost',japanese:'怪獣',label:'KAIJŪ BOOST'},
  {id:'ramen-cache',japanese:'ラーメン',label:'RAMEN CACHE'},
  {id:'kawaii-plus',japanese:'かわいい',label:'KAWAII++'},
] as const;

/** ISO-DE positions with symbolic modifiers, Japanese legends and service icons. */
export function createCityProjectedKeyboard(){
  const u=80,left=40,keys:Legend[]=[];
  const add=(id:string,label:string,x:number,y:number,w=1,h=64,extra:Partial<Legend>={})=>keys.push({...extra,id,label,x:left+x*u,y:y+96,w:w*u,h});
  const row=(specs:{label:string;w?:number;shift?:string;altGr?:string;kind?:'modifier';icon?:string}[],y:number)=>{let x=0;for(const [i,s] of specs.entries()){add(`row-${y}-${i}`,s.label,x,y,s.w??1,64,s);x+=s.w??1;}};
  add('escape','Esc',0,132,1,44,{kind:'function',icon:'escape'});
  for(let i=0;i<12;i++)add(`f${i+1}`,`F${i+1}`,2+Math.floor(i/4)*4.5+i%4,132,1,44,{kind:'function'});
  for(const [i,label] of ['Druck','Rollen','Pause'].entries())add(`system-${i}`,label,15.5+i,132,1,44,{kind:'function',icon:['print','scroll','pause'][i]});
  row([
    {label:'^',shift:'°'},{label:'1',shift:'!'},{label:'2',shift:'"',altGr:'²'},{label:'3',shift:'§',altGr:'³'},
    {label:'4',shift:'$'},{label:'5',shift:'%'},{label:'6',shift:'&'},{label:'7',shift:'/',altGr:'{'},
    {label:'8',shift:'(',altGr:'['},{label:'9',shift:')',altGr:']'},{label:'0',shift:'=',altGr:'}'},
    {label:'ß',shift:'?',altGr:'\\'},{label:'´',shift:'`'},{label:'Rücktaste',w:2,kind:'modifier',icon:'backspace'},
  ],202);
  add('tab','Tab',0,274,1.5,64,{kind:'modifier',icon:'tab'});
  for(const [i,label] of [...'QWERTZUIOPÜ'].entries())add(`letter-${label}`,label,1.5+i,274,1,64,{altGr:label==='Q'?'@':label==='E'?'€':undefined});
  add('plus','+',12.5,274,1,64,{shift:'*',altGr:'~'});
  add('enter','Eingabe',13.5,274,1.5,136,{kind:'modifier',isoEnter:true});
  add('caps','Feststell',0,346,1.75,64,{kind:'modifier',icon:'caps'});
  for(const [i,label] of [...'ASDFGHJKLÖÄ'].entries())add(`letter-${label}`,label,1.75+i,346);
  add('hash','#',12.75,346,1,64,{shift:"'"});
  add('shift-left','Umsch',0,418,1.25,64,{kind:'modifier',icon:'shift'});add('iso-less','<',1.25,418,1,64,{shift:'>',altGr:'|'});
  for(const [i,label] of [...'YXCVBNM'].entries())add(`letter-${label}`,label,2.25+i,418,1,64,{altGr:label==='M'?'µ':undefined});
  add('comma',',',9.25,418,1,64,{shift:';'});add('period','.',10.25,418,1,64,{shift:':'});add('hyphen','-',11.25,418,1,64,{shift:'_'});add('shift-right','Umsch',12.25,418,2.75,64,{kind:'modifier',icon:'shift'});
  row([{label:'Strg',w:1.25,kind:'modifier',icon:'control'},{label:'Win',w:1.25,kind:'modifier',icon:'window'},{label:'Alt',w:1.25,kind:'modifier',icon:'alt'},{label:'Leertaste',w:6.25,icon:'space'},{label:'Alt Gr',w:1.25,kind:'modifier',icon:'altgr'},{label:'Win',w:1.25,kind:'modifier',icon:'window'},{label:'Menü',w:1.25,kind:'modifier',icon:'menu'},{label:'Strg',w:1.25,kind:'modifier',icon:'control'}],490);
  for(const [i,label] of ['Einfg','Pos1','Bild ↑','Entf','Ende','Bild ↓'].entries())add(`navigation-${i}`,label,15.5+i%3,202+Math.floor(i/3)*72,1,64,{kind:'modifier',icon:['insert','home','pageup','delete','end','pagedown'][i]});
  add('arrow-up','↑',16.5,418);add('arrow-left','←',15.5,490);add('arrow-down','↓',16.5,490);add('arrow-right','→',17.5,490);
  for(const [i,label] of ['Num','/','*','−'].entries())add(`numpad-top-${i}`,label,19+i,202,1,64,{icon:i===0?'num':undefined});
  for(const [i,label] of ['7','8','9','4','5','6','1','2','3'].entries())add(`numpad-${label}`,label,19+i%3,274+Math.floor(i/3)*72,1,64,{secondary:['⌂','↑','⇞','←','','→','↘','↓','⇟'][i]});
  add('numpad-plus','+',22,274,1,136);add('numpad-enter','Enter',22,418,1,136,{kind:'modifier',icon:'enter'});add('numpad-zero','0',19,490,2,64,{secondary:'⊕'});add('numpad-comma',',',21,490,1,64,{secondary:'⌦'});
  const standardKeyCount=keys.length;
  for(const [i,k] of CITY_JAPANESE_KEY_LEGENDS.entries())keys.push({...k,x:left+i*184,y:136,w:184,h:70,kind:'extra'});
  for(const [i,k] of CITY_FUTURE_KEY_LEGENDS.entries())keys.push({...k,x:left+i*115,y:36,w:115,h:76,kind:'service'});

  // Render in logical pixels at 2× density. All legends stay registered with
  // the key borders, with mipmaps/anisotropy preserving their oblique view.
  const canvas=document.createElement('canvas');canvas.width=3840;canvas.height=1472;const c=canvas.getContext('2d')!;c.scale(2,2);
  c.clearRect(0,0,1920,736);c.fillStyle='rgba(6,28,39,.37)';c.fillRect(14,18,1892,693);c.strokeStyle='rgba(58,196,226,.88)';c.lineWidth=1.7;c.strokeRect(14,18,1892,693);
  const text=(value:string,x:number,y:number,size:number,color:string,align:CanvasTextAlign='center',japanese=false)=>{c.font=`${japanese?600:650} ${size}px ${japanese?'"Yu Gothic", "MS Gothic", sans-serif':'"Segoe UI", Arial, sans-serif'}`;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(value,x,y);};
  for(const key of keys){
    const x=key.x+4,y=key.y+4,w=key.w-8,h=key.h-8;
    c.beginPath();
    if(key.isoEnter){c.moveTo(x,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h);c.lineTo(x+20,y+h);c.lineTo(x+20,y+64);c.lineTo(x,y+64);c.closePath();}
    else c.roundRect(x,y,w,h,5);
    const service=key.kind==='service',imposed=key.id==='mandatory-market',disconnect=key.id==='hard-disconnect';
    c.fillStyle=service?'rgba(18,32,48,.90)':key.kind==='extra'?'rgba(37,27,59,.86)':key.kind==='modifier'?'rgba(10,31,43,.85)':'rgba(7,29,42,.82)';c.fill();c.strokeStyle=service?(imposed?'#e8b47a':disconnect?'#df8b9c':'#8fcde9'):key.kind==='extra'?'#c0a2eb':'#55c9df';c.lineWidth=service||key.kind==='extra'?1.6:1.15;c.stroke();
    if(key.kind==='extra'){text(key.japanese!,x+w/2,y+h/2,35,'#f0defe','center',true);continue;}
    if(key.isoEnter){drawCityKeyboardSymbol(c,'enter',x+w/2+7,y+h/2,38,'#e4f8ff');continue;}
    if(key.icon){drawCityKeyboardSymbol(c,key.icon,x+w/2,y+h/2,service?39:key.kind==='function'?24:29,imposed?'#f5cf9c':disconnect?'#f1a6b3':service?'#d6edff':'#e3f6fc');continue;}
    if(key.shift){text(key.shift,x+12,y+15,19,'#bde5ed','left');text(key.label,x+12,y+h-16,28,'#ecfbff','left');}
    else if(key.secondary!==undefined){text(key.label,x+w/2,y+22,29,'#e9fbff');if(key.secondary)text(key.secondary,x+w/2,y+h-10,15,'#a9d8e5');}
    else text(key.label,x+w/2,y+h/2,key.kind==='function'?21:key.label.length>1?21:30,'#e9fbff');
    if(key.altGr)text(key.altGr,x+w-10,y+h-12,18,'#d9c5ef','right');
  }
  drawCityKeyboardSymbol(c,'keyboard',58,682,28,'#afe6ee');drawCityKeyboardSymbol(c,'neural',1813,682,25,'#c2abd9');drawCityKeyboardSymbol(c,'dream',1860,682,25,'#c2abd9');
  const texture=new THREE.CanvasTexture(canvas);texture.name='Workstation · German ISO keyboard with Japanese dreambank';texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=16;
  return{texture,keys,metadata:{layout:'ISO-DE QWERTZ',symbolicModifiers:true,standardKeyCount,japaneseKeyCount:CITY_JAPANESE_KEY_LEGENDS.length,serviceKeyCount:CITY_FUTURE_KEY_LEGENDS.length,labelledKeyCount:keys.length,isoEnter:true,decimalSeparator:',',alphabetRows:['QWERTZUIOPÜ+','ASDFGHJKLÖÄ#','<YXCVBNM,.-'],japaneseKeys:CITY_JAPANESE_KEY_LEGENDS.map(k=>({...k})),futureServices:CITY_FUTURE_KEY_LEGENDS.map(k=>({...k})),logicalResolution:[1920,736],textureResolution:[canvas.width,canvas.height]}};
}
