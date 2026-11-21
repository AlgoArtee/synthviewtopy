import * as THREE from 'three';

type KeyLegend={id:string;label:string;description?:string;japanese?:string;kind?:string;x:number;y:number;w:number;h:number};

/** Hover/tap identification keeps the projected service keys free of words. */
export function createCityKeyboardHints(scene:THREE.Scene,camera:THREE.Camera,canvas:HTMLCanvasElement,blocked:()=>boolean){
  const keyboard=scene.getObjectByName('Desk · projected cyan keyboard'),tooltip=document.createElement('div');tooltip.className='city-keyboard-keyhint';tooltip.id='city-keyboard-keyhint';tooltip.setAttribute('role','tooltip');tooltip.hidden=true;document.body.append(tooltip);
  let selected:KeyLegend|undefined,lastHover=0;
  const hide=()=>{tooltip.hidden=true;selected=undefined;};
  function keyAt(hit:THREE.Intersection){
    if(hit.object!==keyboard||!hit.uv)return;
    const [width,height]=keyboard.userData.keyboard.logicalResolution as number[],px=hit.uv.x*width,py=(1-hit.uv.y)*height;
    return(keyboard.userData.keyLegends as KeyLegend[]).find(k=>(k.kind==='service'||k.kind==='extra')&&px>=k.x+4&&px<=k.x+k.w-4&&py>=k.y+4&&py<=k.y+k.h-4);
  }
  function showHit(hit:THREE.Intersection,x:number,y:number){
    const key=keyAt(hit);if(!key)return false;selected=key;const title=document.createElement('strong'),description=document.createElement('span');title.textContent=key.label;description.textContent=key.description??key.japanese??'';tooltip.replaceChildren(title,description);tooltip.hidden=false;
    tooltip.style.left=Math.max(12,Math.min(x+14,innerWidth-316))+'px';tooltip.style.top=Math.max(12,Math.min(y+18,innerHeight-110))+'px';return true;
  }
  function hover(event:PointerEvent){
    if(!keyboard||event.pointerType==='touch'||blocked()||document.querySelector('dialog[open]')){hide();return;}
    const now=performance.now();if(now-lastHover<80)return;lastHover=now;
    const bounds=canvas.getBoundingClientRect(),ray=new THREE.Raycaster();ray.layers.mask=camera.layers.mask;ray.far=12;camera.updateMatrixWorld();ray.setFromCamera(new THREE.Vector2((event.clientX-bounds.left)/bounds.width*2-1,1-(event.clientY-bounds.top)/bounds.height*2),camera);
    const candidate=ray.intersectObject(keyboard,false)[0];if(!candidate||!keyAt(candidate)){hide();return;}
    ray.far=candidate.distance+.001;
    const first=ray.intersectObject(scene,true).find(hit=>{for(let o:THREE.Object3D|null=hit.object;o;o=o.parent)if(!o.visible)return false;const m=(hit.object as THREE.Mesh).material;return !m||(Array.isArray(m)?m:[m]).some(material=>material.visible&&(!material.transparent||material.opacity>.5));});
    if(first?.object!==keyboard||!showHit(candidate,event.clientX,event.clientY))hide();
  }
  const leave=(event:PointerEvent)=>{if(event.pointerType!=='touch')hide();};
  canvas.addEventListener('pointermove',hover);canvas.addEventListener('pointerleave',leave);document.addEventListener('pointerdown',hide,true);
  return{showHit,getSnapshot:()=>selected?{visible:!tooltip.hidden,id:selected.id,label:selected.label,kind:selected.kind}:undefined,dispose:()=>{canvas.removeEventListener('pointermove',hover);canvas.removeEventListener('pointerleave',leave);document.removeEventListener('pointerdown',hide,true);tooltip.remove();}};
}
