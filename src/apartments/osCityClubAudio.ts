/** Original club loops, synthesized locally; optional personal audio stays on this device. */
export const CITY_CLUB_TRACKS = [
  {id:'noir',name:'Midnight Drive',description:'96 BPM · dark synthwave'},
  {id:'pulse',name:'Ultraviolet',description:'120 BPM · minimal house'},
  {id:'afterhours',name:'After Hours',description:'80 BPM · noir downtempo'},
  {id:'haunted',name:'Haunted Loop',description:'104 BPM · spectral bells, ghost synths & dark electro'},
] as const;
type Track = typeof CITY_CLUB_TRACKS[number]['id'];

export async function renderClubTrack(track:Track) {
  const bpm=track==='haunted'?104:track==='pulse'?120:track==='afterhours'?80:96,beat=60/bpm,duration=32*beat,rate=24000;
  const ctx=new OfflineAudioContext(2,Math.ceil(duration*rate),rate),bus=ctx.createGain();bus.gain.value=.65;bus.connect(ctx.destination);
  const delay=ctx.createDelay(1),feedback=ctx.createGain();delay.delayTime.value=beat*.75;feedback.gain.value=.22;bus.connect(delay);delay.connect(feedback);feedback.connect(delay);delay.connect(ctx.destination);
  const hz=(n:number)=>440*2**((n-69)/12);
  const note=(t:number,d:number,n:number,amp:number,type:OscillatorType='sine',pan=0,slide=hz(n))=>{
    const osc=ctx.createOscillator(),gain=ctx.createGain(),stereo=ctx.createStereoPanner();osc.type=type;osc.frequency.setValueAtTime(hz(n),t);osc.frequency.exponentialRampToValueAtTime(slide,t+d);
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(amp,t+.008);gain.gain.exponentialRampToValueAtTime(.00001,t+d);stereo.pan.value=pan;
    osc.connect(gain);gain.connect(stereo);stereo.connect(bus);osc.start(t);osc.stop(t+d);
  };
  let seed=741;const noise=ctx.createBuffer(1,rate,rate),samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;samples[i]=seed/4294967296*2-1;}
  const hat=(t:number,amp:number,frequency=6500)=>{
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();src.buffer=noise;filter.type='highpass';filter.frequency.value=frequency;gain.gain.setValueAtTime(amp,t);gain.gain.exponentialRampToValueAtTime(.00001,t+.12);src.connect(filter);filter.connect(gain);gain.connect(bus);src.start(t);src.stop(t+.13);
  };
  for(let i=0;i<32;i++){
    const t=i*beat,root=(track==='haunted'?[33,30,29,28]:[33,29,36,28])[Math.floor(i/8)];
    if(track!=='afterhours'||i%2===0)note(t,.24,45,.6,'sine',0,38);
    if(i%2)hat(t,.16,1500);hat(t+beat*.5,.075);
    note(t,beat*.78,root,.16,'triangle');
    const intervals=track==='haunted'?[0,6,12,15]:track==='pulse'?[0,7,10,14]:[0,7,12,15];
    if(i%4===0)for(const interval of intervals)note(t,beat*3.7,root+12+interval,.035,'triangle',interval%3*.3-.3);
    const melody=track==='afterhours'?[12,15,19,22,19,15,10,7]:track==='pulse'?[12,19,22,19,15,19,24,22]:[12,19,24,27,24,19,15,19];
    for(let j=0;j<(track==='afterhours'?1:2);j++)note(t+j*beat*.5,beat*1.1,root+12+melody[(i*2+j)%8],.075,'sine',Math.sin(i)*.6);
    if(track==='haunted'){
      if(i%4===0){note(t,beat*3.5,root+48,.13,'sine',Math.sin(i)*.7);note(t,beat*2.9,root+66,.035,'sine',-.5);}
      if(i%8===2){note(t,beat*4,root+36,.075,'sine',-.6,hz(root+29));note(t+.13,beat*3.5,root+36.12,.04,'sine',.6,hz(root+29.2));}
    }
  }
  const buffer=await ctx.startRendering();let peak=0;
  for(let c=0;c<2;c++)for(const v of buffer.getChannelData(c))peak=Math.max(peak,Math.abs(v));
  for(let c=0;c<2;c++){const data=buffer.getChannelData(c);for(let i=0;i<data.length;i++)data[i]*=.8/Math.max(.8,peak)*Math.min(1,i/120,(data.length-1-i)/120);}
  return buffer;
}

export function createCityClubAudio(notify:()=>void) {
  let selected:string='noir',volume=40,playing=false,loading=false,error:string|null=null,disposed=false,ticket=0;
  let context:AudioContext|undefined,gain:GainNode|undefined,analyser:AnalyserNode|undefined,source:AudioBufferSourceNode|undefined;
  let local:HTMLAudioElement|undefined,localUrl:string|undefined,localName:string|undefined;
  const cache=new Map<Track,Promise<AudioBuffer>>(),samples=new Float32Array(128);
  let halloween=false,previousSelection:string|undefined;
  try{const saved=JSON.parse(localStorage.getItem('north-city-neon-club-audio-v1')??'null');if(CITY_CLUB_TRACKS.some(t=>t.id===saved?.selected))selected=saved.selected;if(Number.isFinite(saved?.volume))volume=Math.max(0,Math.min(100,saved.volume));}catch{/* Optional storage. */}
  const save=()=>{const choice=halloween?previousSelection:selected;try{localStorage.setItem('north-city-neon-club-audio-v1',JSON.stringify({selected:choice==='local'?'noir':choice,volume}));}catch{/* Optional storage. */}};
  const stop=()=>{ticket++;source?.stop();source?.disconnect();source=undefined;local?.pause();playing=false;loading=false;notify();};
  const play=async()=>{
    if(disposed)return;stop();const request=++ticket;loading=true;error=null;notify();
    try{
      if(selected==='local'&&local){const player=local;player.volume=volume/100;await player.play();if(request!==ticket){player.pause();return;}}
      else{
        if(!context){context=new AudioContext();gain=context.createGain();analyser=context.createAnalyser();analyser.fftSize=256;gain.connect(analyser);analyser.connect(context.destination);}
        gain!.gain.value=volume/100*.65;const resumed=context.resume(),track=selected as Track;
        if(!cache.has(track))cache.set(track,renderClubTrack(track));const buffer=await cache.get(track);await resumed;if(request!==ticket||disposed)return;
        source=context.createBufferSource();source.buffer=buffer!;source.loop=true;source.connect(gain!);source.start();
      }
      if(document.hidden){stop();return;}loading=false;playing=true;notify();
    }catch{if(request!==ticket||disposed)return;loading=false;playing=false;error='Unable to play this track. Choose another or try Play again.';notify();}
  };
  const select=(id:string)=>{if(disposed||(!CITY_CLUB_TRACKS.some(t=>t.id===id)&&!(id==='local'&&local))||id===selected)return;const active=playing||loading;stop();selected=id;save();if(active)void play();else notify();};
  const visibility=()=>{if(document.hidden){stop();void context?.suspend();}};document.addEventListener('visibilitychange',visibility);
  return {play,stop,select,
    setHalloween:(active:boolean)=>{if(disposed||active===halloween)return;if(active){previousSelection=selected;halloween=true;select('haunted');}else{const previous=previousSelection??'noir';halloween=false;previousSelection=undefined;select(previous);}},
    loadFile:(file:File)=>{stop();local?.removeAttribute('src');if(localUrl)URL.revokeObjectURL(localUrl);localUrl=URL.createObjectURL(file);local=new Audio(localUrl);local.loop=true;localName=file.name;selected='local';error=null;notify();},
    setVolume:(v:number)=>{if(!Number.isFinite(v)||disposed)return;volume=Math.max(0,Math.min(100,v));if(gain)gain.gain.setTargetAtTime(volume/100*.65,context!.currentTime,.03);if(local)local.volume=volume/100;save();notify();},
    snapshot:()=>{let level=0;if(playing&&analyser&&selected!=='local'){analyser.getFloatTimeDomainData(samples);level=Math.sqrt(samples.reduce((sum,v)=>sum+v*v,0)/samples.length);}return {selected,volume,playing,loading,error,localName,localTime:local?.currentTime??0,context:context?.state??'uninitialized',level};},
    dispose:()=>{if(disposed)return;disposed=true;stop();document.removeEventListener('visibilitychange',visibility);if(local){local.removeAttribute('src');local.load();}if(localUrl)URL.revokeObjectURL(localUrl);cache.clear();void context?.close();},
  };
}
