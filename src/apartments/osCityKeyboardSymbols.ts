/** Fictional service legends for the workstation's projected command row. */
export const CITY_FUTURE_KEY_LEGENDS=[
  {id:'agent-swarm',icon:'agents',label:'Agent swarm',description:'Spawn a squad of specialist AI agents for research, building and watchkeeping.'},
  {id:'mandatory-market',icon:'market',label:'Mandatory Market',description:'Open the employer-imposed shopping portal, sponsored essentials and compliance offers.'},
  {id:'hover-cab',icon:'cab',label:'Hover-cab dispatch',description:'Call an autonomous cab to the building’s pickup dock.'},
  {id:'drone-courier',icon:'drone',label:'Drone courier',description:'Request a parcel pickup or a rooftop delivery drone.'},
  {id:'privacy-shroud',icon:'privacy',label:'Privacy shroud',description:'Mask biometric telemetry and draw a digital curtain over nearby surveillance.'},
  {id:'memory-vault',icon:'vault',label:'Memory vault',description:'Seal a memory capsule and browse a private archive of recorded moments.'},
  {id:'neural-link',icon:'neural',label:'Neural link',description:'Pair a neural interface with the workstation’s local cognitive mesh.'},
  {id:'ar-workspace',icon:'workspace',label:'Spatial workspace',description:'Unfold augmented work surfaces and pin holograms around the room.'},
  {id:'climate-bubble',icon:'climate',label:'Climate bubble',description:'Tune a personal pocket of temperature, breeze and filtered air.'},
  {id:'live-translation',icon:'translate',label:'Live translation',description:'Translate nearby speech and unfamiliar signage into a floating subtitle layer.'},
  {id:'credit-wallet',icon:'wallet',label:'Credit wallet',description:'Open the civic-credit wallet, identity token and corporate allowance.'},
  {id:'telepresence',icon:'presence',label:'Telepresence',description:'Project a remote avatar into a shared meeting or summon a visiting hologram.'},
  {id:'clinic-drone',icon:'medical',label:'Clinic drone',description:'Request a clinic support drone and transmit an in-world diagnostic beacon.'},
  {id:'orbital-uplink',icon:'orbit',label:'Orbital uplink',description:'Connect to orbital relays, satellite channels and off-world messages.'},
  {id:'dream-recorder',icon:'dream',label:'Dream recorder',description:'Capture a dream stream for later playback and nocturnal idea mining.'},
  {id:'hard-disconnect',icon:'disconnect',label:'Emergency disconnect',description:'Sever the workstation’s network, remote-agent and neural links in one move.'},
] as const;

// Small, consistent stroke pictograms rather than font-dependent emoji.
const paths:Record<string,string[]>={
  escape:['M10 4H4v16h6','M9 12h12m-5-5 5 5-5 5'],
  tab:['M3 12h15m-5-5 5 5-5 5M21 5v14'],
  backspace:['M9 5h12v14H9L2 12Z','m12 9 6 6m0-6-6 6'],
  enter:['M19 4v9H5m5-5-5 5 5 5'],
  caps:['M12 3 3 12h5v6h8v-6h5Z','M8 22h8'],
  shift:['M12 3 3 12h5v9h8v-9h5Z'],
  control:['m5 15 7-8 7 8'],
  alt:['M3 17h7l5-10h6M3 7h5l4 6'],
  altgr:['M3 17h7l5-10h6M3 7h5l4 6','M18 19h3m-1.5-1.5v3'],
  window:['M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z'],
  menu:['M4 6h16M4 12h16M4 18h16'],
  space:['M3 8v8h18V8'],
  print:['M7 8V3h10v5M7 17H3V9h18v8h-4','M7 14h10v8H7ZM17 11h1'],
  scroll:['M8 3v18m-4-4 4 4 4-4M17 21V3m-4 4 4-4 4 4'],
  pause:['M7 4v16M17 4v16'],
  insert:['M4 4h16v16H4ZM8 12h8M12 8v8'],
  delete:['M3 5h12l7 7-7 7H3Z','m7 9 6 6m0-6-6 6'],
  home:['m2 11 10-9 10 9M5 9v12h14V9M10 21v-7h4v7'],
  end:['M3 12h15m-5-5 5 5-5 5M21 4v16'],
  pageup:['m5 15 7-7 7 7M5 3h14'],
  pagedown:['m5 9 7 7 7-7M5 21h14'],
  num:['M4 4h5v5H4ZM15 4h5v5h-5ZM4 15h5v5H4ZM15 15h5v5h-5Z'],
  keyboard:['M2 5h20v14H2ZM5 9h1m3 0h1m3 0h1m3 0h1M5 12h1m3 0h1m3 0h1m3 0h1M7 16h10'],
  agents:['M8 3h8v7H8ZM12 1v2M10 6h.1m3.9 0h.1M8 13h8v4H8ZM12 10v3M12 17v3H4v2m8-2h8v2M2 22h4m12 0h4'],
  market:['M5 8h14l2 14H3ZM8 8V6a4 4 0 0 1 8 0v2','M7 15q5-6 10 0-5 6-10 0ZM12 13v4'],
  cab:['M5 8 7 4h10l2 4M3 8h18v11H3ZM5 19v3m14-3v3M6 12h3m6 0h3M10 1h4v3'],
  drone:['M1 4a3 3 0 1 0 6 0 3 3 0 1 0-6 0M17 4a3 3 0 1 0 6 0 3 3 0 1 0-6 0M1 20a3 3 0 1 0 6 0 3 3 0 1 0-6 0M17 20a3 3 0 1 0 6 0 3 3 0 1 0-6 0','m6 6 4 4m8-4-4 4m-8 8 4-4m8 4-4-4M9 9h6v6H9Z'],
  privacy:['M12 2 21 6v6q0 7-9 11-9-4-9-11V6Z','M6 12q6-7 12 0-6 7-12 0M5 4l14 16'],
  vault:['M4 5q8-6 16 0v14q-8 6-16 0ZM4 5q8 6 16 0M4 10q8 6 16 0','M10 16h4v4h-4ZM11 16v-2h2v2'],
  neural:['M8 23v-5q-7-5-4-12 4-9 14-2 3 3 3 8l2 4h-5v6h-6','M9 6h6v6H9ZM6 8h3m6 0h3M12 3v3m0 6v4'],
  workspace:['m12 3 9 5v10l-9 5-9-5V8ZM3 8l9 5 9-5M12 13v10','M1 5V1h4M19 1h4v4M23 19v4h-4M5 23H1v-4'],
  climate:['M8 17H5a4 4 0 0 1 0-8 6 6 0 0 1 11-2 5 5 0 0 1 4 10H8','M3 21q3-3 6 0t6 0t6 0M2 2l2 2M9 1v2M17 1l-1 2'],
  translate:['M2 3h15v12H8l-5 5v-5H2ZM6 12l4-7 4 7M8 9h4','M18 7h4v12h-4l-4 4v-5'],
  wallet:['M3 5h17v16H3ZM3 8h17M14 11h8v7h-8ZM17 14h1','M6 2h10'],
  presence:['M6 2h12v20H6ZM9 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0M8 18q0-7 8 0M1 7h2m-2 5h2m18-5h2m-2 5h2'],
  medical:['M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M9 7h6v3h3v4h-3v3H9v-3H6v-4h3Z','M1 3h4M3 1v4M19 3h4M21 1v4M1 21h4M19 21h4'],
  orbit:['M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M3 17C-1 10 19-3 22 6s-16 20-19 11','M18 1h5v5m0-5-6 6'],
  dream:['M17 2C5 1 0 15 10 21q8 4 13-5C12 20 7 7 17 2Z','M19 4v5m-2.5-2.5h5M3 21q3-3 6 0t6 0'],
  disconnect:['M8 2h8l6 6v8l-6 6H8l-6-6V8ZM12 5v8','M7 8a7 7 0 1 0 10 0'],
};

export function drawCityKeyboardSymbol(c:CanvasRenderingContext2D,icon:string,x:number,y:number,size:number,color:string){
  c.save();c.translate(x-size/2,y-size/2);c.scale(size/24,size/24);c.strokeStyle=color;c.lineWidth=1.6;c.lineCap='round';c.lineJoin='round';
  for(const d of paths[icon]??paths.keyboard)c.stroke(new Path2D(d));
  c.restore();
}
