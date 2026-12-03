import {useEffect,useState} from 'react';
import type {DemoIndexEvaluation} from './domain';
import {getAnimationSession} from './api';

export function IndexGauge({userId,evaluation}:{userId:string;evaluation?:DemoIndexEvaluation}){
 const score=evaluation?.kind==='synthetic-example'?evaluation.score:undefined;
 const key=`vtx-gauge-${userId}-${getAnimationSession()||'local'}`;
 const [animateFirst]=useState(()=>{if(score===undefined)return false;try{return !sessionStorage.getItem(key);}catch{return false;}});
 const [display,setDisplay]=useState(animateFirst?0:score??0);
 useEffect(()=>{
  if(score===undefined)return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  try{sessionStorage.setItem(key,'seen');}catch{}
  if(!animateFirst||reduced||!window.requestAnimationFrame){setDisplay(score);return;}
  let frame=0,start:number|undefined;
  const animate=(time:number)=>{start??=time;const t=Math.min((time-start)/1100,1);setDisplay(Math.round(score*(1-(1-t)**3)));if(t<1)frame=window.requestAnimationFrame(animate);};
  frame=window.requestAnimationFrame(animate);return()=>window.cancelAnimationFrame(frame);
 },[score,key,animateFirst]);
 return <section className="banner-index" aria-label="Your VTX Index"><span>VTX Index</span>{score===undefined?<strong>Pending evaluation</strong>:<><svg viewBox="0 0 220 130" role="img" aria-label={`VTX Index ${score} out of 100, synthetic example`}><path d="M 20 110 A 90 90 0 0 1 200 110" pathLength="100" className="gauge-track"/><path d="M 20 110 A 90 90 0 0 1 200 110" pathLength="100" className="gauge-fill" strokeDasharray={`${display} 100`}/><line x1="110" y1="110" x2="32" y2="110" className="gauge-needle" transform={`rotate(${display*1.8} 110 110)`}/><circle cx="110" cy="110" r="6"/><text x="110" y="88" textAnchor="middle">{display}</text></svg><strong className="gauge-final">{score}/100</strong><small>Synthetic example</small></>}</section>;
}
