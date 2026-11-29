import {useState} from 'react';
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
 return <aside className="login-visual" aria-label="Endurance sport">
  <div className="login-visual-photos">
   {(['athlete','brand'] as const).map(r=><img key={r} className={role===r?'is-visible':''} src={`/assets/landing-${r}.jpg`} alt={r==='athlete'?'Endurance athlete in training':'Outdoor performance and equipment'} aria-hidden={r!==role} draggable={false} decoding="async"/>)}
  </div>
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
   <div className="login-form">
    <div className="login-brand-row"><Link to="/" aria-label="VTX Athlete home"><Logo/></Link><span className="demo-tag">Demo data</span></div>
    <h1>Sign in</h1>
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
