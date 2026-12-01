import {useEffect,useId,useRef,useState,type ReactNode} from 'react';
import {createPortal} from 'react-dom';

/** Fixed overlay: no disclosure reflow, no page scroll and native button keyboard activation. */
export function InfoTip({label,children}:{label:string;children:ReactNode}){
 const id=useId(),button=useRef<HTMLButtonElement>(null),[position,setPosition]=useState<{left:number;top:number}|null>(null);
 useEffect(()=>{
  if(!position)return;
  const close=()=>setPosition(null),outside=(e:PointerEvent)=>{if(!button.current?.contains(e.target as Node)&&!(e.target as Element).closest?.('[data-metric-tip]'))close();};
  window.addEventListener('resize',close);document.addEventListener('scroll',close,true);document.addEventListener('pointerdown',outside);
  return()=>{window.removeEventListener('resize',close);document.removeEventListener('scroll',close,true);document.removeEventListener('pointerdown',outside);};
 },[position]);
 return <><button ref={button} className="metric-help-button" aria-label={`About ${label}`} aria-expanded={!!position} aria-describedby={position?id:undefined} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();setPosition(null);}}} onBlur={()=>setPosition(null)} onClick={()=>{
  if(position){setPosition(null);return;}const r=button.current!.getBoundingClientRect();setPosition({left:Math.max(12,Math.min(r.left,window.innerWidth-332)),top:r.bottom+210>window.innerHeight?Math.max(12,r.top-200):r.bottom+8});
 }}>?</button>{position&&createPortal(<div id={id} role="tooltip" data-metric-tip className="metric-help" style={position}><strong>{label}</strong><div>{children}</div></div>,document.body)}</>;
}
