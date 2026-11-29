import {useEffect,useRef,useState,type PointerEvent} from 'react';
import {Link} from 'react-router-dom';
import {Eye,EyeOff} from 'lucide-react';
import {api,setCsrf} from './api';
import type {User} from './domain';
import {ActionForm,Field,Logo} from './ui';

type Role='athlete'|'brand';
const accounts={
 athlete:{lucia:'Lucía Ferrer',marta:'Marta Soler',iker:'Iker Soto',sofia:'Sofía Llorens',diego:'Diego Torres',nerea:'Nerea Aguirre',carla:'Carla Vidal',alex:'Alex Romero',elena:'Elena Costa',javi:'Javi Ortega'},
 brand:{vertice:'Vértice Running',aqualis:'Aqualis Swim',nordpeak:'Nordpeak Outdoor',fuelix:'Fuelix Nutrition',strata:'Strata Bikes'}
};

function LoginVisual({role}:{role:Role}){
 const scene=useRef<HTMLElement>(null);
 const frame=useRef<number|null>(null);
 const enabled=useRef(false);
 const position=useRef({x:0,y:0});
 function reset(){
  if(frame.current!==null)cancelAnimationFrame(frame.current);
  frame.current=null;
  scene.current?.style.setProperty('--photo-x','0px');
  scene.current?.style.setProperty('--photo-y','0px');
  scene.current?.style.setProperty('--route-x','0px');
 }
 useEffect(()=>{
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const pointer=matchMedia('(hover: hover) and (pointer: fine)');
  const update=()=>{enabled.current=!reduced.matches&&pointer.matches;if(!enabled.current)reset();};
  update();reduced.addEventListener('change',update);pointer.addEventListener('change',update);
  return()=>{reduced.removeEventListener('change',update);pointer.removeEventListener('change',update);reset();};
 },[]);
 function move(e:PointerEvent<HTMLElement>){
  if(!enabled.current||e.pointerType!=='mouse')return;
  const bounds=e.currentTarget.getBoundingClientRect();
  position.current={x:(e.clientX-bounds.left)/bounds.width-.5,y:(e.clientY-bounds.top)/bounds.height-.5};
  if(frame.current!==null)return;
  frame.current=requestAnimationFrame(()=>{
   frame.current=null;
   scene.current?.style.setProperty('--photo-x',`${position.current.x*-18}px`);
   scene.current?.style.setProperty('--photo-y',`${position.current.y*-14}px`);
   scene.current?.style.setProperty('--route-x',`${position.current.x*8}px`);
  });
 }
 return <aside className="login-visual" ref={scene} onPointerMove={move} onPointerLeave={reset} data-role={role}>
  <div className="login-visual-photos">
   {(['athlete','brand'] as const).map(r=><img key={r} className={role===r?'is-visible':''} src={`/assets/landing-${r}.jpg`} alt={r==='athlete'?'Endurance athlete in training':'Outdoor performance and equipment'} aria-hidden={r!==role} draggable={false} decoding="async"/>)}
   <svg className="login-route" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path className="route-guide" d="M-40 660 C80 660 150 530 250 555 S370 660 425 490 S275 390 360 255 S510 240 650 100"/>
    <path key={role} className="route-draw" pathLength="1" d={role==='athlete'?'M-40 660 C80 660 150 530 250 555 S370 660 425 490 S275 390 360 255 S510 240 650 100':'M650 100 C510 240 445 120 360 255 S480 320 425 490 S350 580 250 555 S80 660 -40 660'}/>
   </svg>
   <span className="login-visual-wordmark" aria-hidden="true">VTX</span>
  </div>
  <Link to="/" className="login-scene-logo" aria-label="VTX Athlete home"><Logo/></Link>
  <div className="login-visual-footer"><div><span className="login-visual-label">VTX Athlete</span><h1>{role==='athlete'?'Athletes & sponsors.':'Brands & athletes.'}</h1></div><span className="login-visual-role" key={role}>{role==='athlete'?'Athlete access':'Brand access'}</span></div>
 </aside>;
}

export function Login({onLogin}:{onLogin:(u:User)=>void}){
 const [role,setRole]=useState<Role>('athlete');
 const [email,setEmail]=useState('lucia@vtx.test');
 const [password,setPassword]=useState('DemoVTX2026!');
 const [visible,setVisible]=useState(false);
 return <div className="login-page interactive-login">
  <LoginVisual role={role}/>
  <main className="login-main">
   <div className="login-top"><Logo/><span className="demo-tag">Demo data</span></div>
   <div className="login-form">
    <h2>Sign in</h2>
    <div className="segmented login-role-switch" data-role={role} role="group" aria-label="Account type">
     {(['athlete','brand'] as const).map(r=><button type="button" key={r} className={role===r?'selected':''} aria-pressed={role===r} onClick={()=>{setRole(r);setEmail(`${r==='athlete'?'lucia':'vertice'}@vtx.test`);}}>{r==='athlete'?'I’m an athlete':'I’m a brand'}</button>)}
    </div>
    <ActionForm label="Sign in" onSubmit={async()=>{const d=await api('/auth/login','POST',{email,password});setCsrf(d.csrf);onLogin(d.user);}}>
     <Field label="Demo account"><select autoComplete="username" name="username" value={email} onChange={e=>setEmail(e.target.value)}>{Object.entries(accounts[role]).map(([slug,name])=><option key={slug} value={`${slug}@vtx.test`}>{name}</option>)}</select></Field>
     <div className="field"><label htmlFor="login-password">Password</label><div className="login-password"><input id="login-password" name="password" type={visible?'text':'password'} autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" className="icon-button" aria-label={visible?'Hide password':'Show password'} aria-pressed={visible} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></div>
    </ActionForm>
    <p className="caption">Demo password: <code>DemoVTX2026!</code></p>
    <details className="login-demo-details"><summary>About this demo</summary><p>10 synthetic athlete profiles and 5 brands. Changes are saved. Instagram, Strava and other external services are not connected.</p></details>
   </div>
  </main>
 </div>;
}
