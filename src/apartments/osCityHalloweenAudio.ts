/** Original wind, spectral voices, bells and distant machinery, synthesized on this device. */
export async function renderHalloweenSoundscape() {
  const rate=24000,duration=24,ctx=new OfflineAudioContext(2,rate*duration,rate);
  const bus=ctx.createGain();bus.gain.value=.7;bus.connect(ctx.destination);
  let seed=1031;const noise=ctx.createBuffer(1,rate*duration,rate),data=noise.getChannelData(0);
  for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/4294967296*2-1;}
  const wind=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),windGain=ctx.createGain();wind.buffer=noise;filter.type='bandpass';filter.Q.value=.8;
  filter.frequency.setValueAtTime(260,0);filter.frequency.linearRampToValueAtTime(680,12);filter.frequency.linearRampToValueAtTime(260,24);
  for(let i=0;i<=24;i++)windGain.gain.setValueAtTime(.055+.035*(1+Math.sin(i*Math.PI/6)),i);
  wind.connect(filter);filter.connect(windGain);windGain.connect(bus);wind.start();
  const tone=(t:number,d:number,hz:number,volume:number,pan:number,end=hz)=>{
    const o=ctx.createOscillator(),g=ctx.createGain(),p=ctx.createStereoPanner();o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+d);p.pan.value=pan;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(volume,t+Math.min(.6,d*.15));g.gain.exponentialRampToValueAtTime(.00001,t+d);
    o.connect(g);g.connect(p);p.connect(bus);o.start(t);o.stop(t+d);
  };
  // Soft inharmonic bell tails and vowel-like glides, with no recorded voices.
  for(const t of [1,7,13,19])for(const [ratio,amp] of [[1,.13],[2.76,.035],[4.07,.015]])tone(t,4,196*ratio,amp,Math.sin(t)*.7);
  for(const t of [3,11,17]){tone(t,4,370,.055,-.65,155);tone(t+.2,3.7,373,.035,.65,159);}
  tone(0,24,49,.035,0);tone(0,24,50.4,.025,.4);
  const buffer=await ctx.startRendering();
  for(let c=0;c<2;c++){const a=buffer.getChannelData(c);for(let i=0;i<a.length;i++)a[i]*=Math.min(1,i/(rate*.8),(a.length-1-i)/(rate*.8));}
  return buffer;
}

export function createCityHalloweenAudio(notify:()=>void) {
  let active=false,playing=false,loading=false,volume=35,disposed=false,ticket=0,error:string|null=null;
  let context:AudioContext|undefined,gain:GainNode|undefined,source:AudioBufferSourceNode|undefined,buffer:Promise<AudioBuffer>|undefined;
  try{const v=Number(localStorage.getItem('north-city-halloween-volume-v1'));if(localStorage.getItem('north-city-halloween-volume-v1')!==null&&Number.isFinite(v))volume=Math.max(0,Math.min(100,v));}catch{/* Optional storage. */}
  const stop=()=>{ticket++;source?.stop();source?.disconnect();source=undefined;playing=loading=false;notify();};
  const play=async()=>{
    if(disposed||!active)return;stop();const request=++ticket;loading=true;error=null;notify();
    try{
      if(!context){context=new AudioContext();gain=context.createGain();gain.connect(context.destination);}
      const resumed=context.resume();buffer??=renderHalloweenSoundscape();const rendered=await buffer;await resumed;
      if(request!==ticket||disposed||!active)return;
      if(document.hidden){stop();return;}
      gain!.gain.value=volume/100;source=context.createBufferSource();source.buffer=rendered;source.loop=true;source.connect(gain!);source.start();playing=true;loading=false;notify();
    }catch{if(request!==ticket||disposed)return;buffer=undefined;playing=loading=false;error='Unable to play sounds. Try Play sounds again.';notify();}
  };
  const visibility=()=>{if(document.hidden){stop();void context?.suspend();}};document.addEventListener('visibilitychange',visibility);
  return {play,stop,setActive:(value:boolean)=>{active=value;if(!active)stop();},
    setVolume:(value:number)=>{if(disposed||!Number.isFinite(value))return;volume=Math.max(0,Math.min(100,value));if(gain)gain.gain.setTargetAtTime(volume/100,context!.currentTime,.05);try{localStorage.setItem('north-city-halloween-volume-v1',String(volume));}catch{/* Optional storage. */}notify();},
    snapshot:()=>({active,playing,loading,volume,error,context:context?.state??'uninitialized',sounds:['spectral wind','inharmonic bells','ghostly glides','distant machinery']}),
    dispose:()=>{if(disposed)return;disposed=true;stop();document.removeEventListener('visibilitychange',visibility);void context?.close();},
  };
}
