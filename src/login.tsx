import {useEffect,useRef,useState} from 'react';
import {Link,useLocation,useNavigate,useSearchParams} from 'react-router-dom';
import {AppearanceButton} from './appearance';
import {Eye,EyeOff} from 'lucide-react';
import {api,setCsrf,setAnimationSession} from './api';
import {Registration} from './registration';
import type {User} from './domain';
import {ActionForm,Field,Logo} from './ui';

type Role='athlete'|'brand';
const accounts={
 athlete:{lucia:'Lucía Ferrer',marta:'Marta Soler',iker:'Iker Soto',sofia:'Sofía Llorens',diego:'Diego Torres',nerea:'Nerea Aguirre',carla:'Carla Vidal',alex:'Alex Romero',elena:'Elena Costa',javi:'Javi Ortega'},
 brand:{vertice:'Vértice Running',aqualis:'Aqualis Swim',nordpeak:'Nordpeak Outdoor',fuelix:'Fuelix Nutrition',strata:'Strata Bikes'}
};

function RolePhotos({role}:{role:Role}){
 return <div className="entry-photos" aria-hidden="true">{(['athlete','brand'] as const).map(r=><img key={r} className={role===r?'is-visible':''} src={`/assets/landing-${r}.jpg`} alt="" draggable={false} decoding="async"/>)}</div>;
}

function RoleChoice(){
 return <main className="role-gate">
  <header className="gate-header"><Link to="/" aria-label="VTX Athlete home"><Logo/></Link><AppearanceButton/></header>
  <h1 className="sr-only">Choose your account type</h1>
  {(['athlete','brand'] as const).map(role=><Link className={`gate-panel gate-${role}`} to={`/login?role=${role}`} key={role} aria-label={`Continue as ${role==='athlete'?'an athlete':'a brand'}`}>
   <RolePhotos role={role}/><div className="entry-veil"/>
   <div className="gate-panel-content"><span className="gate-role-label">{role==='athlete'?'I’m an athlete':'I’m a brand'}</span><div className="gate-title-row"><h2>{role==='athlete'?'Athlete':'Brand'}</h2><span className="gate-enter" aria-hidden="true">Enter</span></div><p>{role==='athlete'?'Find brands and manage your sponsorships.':'Post offers and find athletes for your brand.'}</p></div>
  </Link>)}

 </main>;
}

export function Login({onLogin}:{onLogin:(u:User)=>void}){
 const location=useLocation(),navigate=useNavigate();
 const [params,setParams]=useSearchParams();
 const role:Role=params.get('role')==='brand'?'brand':'athlete';
 const [emails,setEmails]=useState<Record<Role,string>>({athlete:'lucia@vtx.test',brand:'vertice@vtx.test'});
 const [password,setPassword]=useState('DemoVTX2026!');
 const [visible,setVisible]=useState(false);
 const heading=useRef<HTMLHeadingElement>(null);
 const isLogin=location.pathname==='/login';
 useEffect(()=>{if(isLogin)heading.current?.focus({preventScroll:true});},[isLogin]);
 if(location.pathname==='/register')return <Registration onLogin={onLogin}/>;
 if(!isLogin)return <RoleChoice/>;
 return <div className="reference-login">
  <aside className="entry-scene" data-role={role} aria-label={role==='athlete'?'Athlete area':'Brand area'}>
   <RolePhotos role={role}/><div className="entry-veil"/>
   <div className="entry-caption"><span>{role==='athlete'?'Athlete area':'Brand area'}</span><h2>{role==='athlete'?<>Your performance<br/>deserves a brand<br/>to match.</>:<>Find athletes<br/>who share<br/>your ambition.</>}</h2></div>
  </aside>
  <main className="entry-main">
   <header className="entry-header"><Link to="/" aria-label="VTX Athlete home"><Logo/></Link><div className="entry-actions"><button className="entry-back" type="button" onClick={()=>navigate('/')}>Back</button><AppearanceButton/></div></header>
   <div className="entry-form" key="credentials">
    <div className="segmented entry-role-switch" data-role={role} role="group" aria-label="Account type">{(['athlete','brand'] as const).map(r=><button key={r} type="button" className={role===r?'selected':''} aria-pressed={role===r} onClick={()=>setParams({role:r})}>{r==='athlete'?'Athlete':'Brand'}</button>)}</div>
    <h1 ref={heading} tabIndex={-1}>Log in</h1>
    <p className="entry-form-description">{role==='athlete'?'Your profile, opportunities and sponsorships.':'Your offers, athletes and partnerships.'}</p>
    <ActionForm label={`Log in as ${role}`} onSubmit={async()=>{const d=await api('/auth/login','POST',{email:emails[role],password});setCsrf(d.csrf);setAnimationSession(d.animationKey||'');onLogin(d.user);navigate(d.user.onboarding?.complete===false?'/onboarding':'/home');}}>
     <Field label="Email"><input list={`demo-${role}`} name="username" type="email" autoComplete="username" required value={emails[role]} onChange={e=>setEmails({...emails,[role]:e.target.value})}/><datalist id={`demo-${role}`}>{Object.entries(accounts[role]).map(([slug,name])=><option key={slug} value={`${slug}@vtx.test`}>{name}</option>)}</datalist></Field>
     <div className="field"><label htmlFor="login-password">Password</label><div className="entry-password"><input id="login-password" name="password" type={visible?'text':'password'} autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" className="icon-button" aria-label={visible?'Hide password':'Show password'} aria-pressed={visible} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></div>
    </ActionForm>
    <p className="entry-signup">New here? <Link to={`/register?role=${role}`}>Create {role==='athlete'?'an athlete':'a brand'} account</Link></p><details className="entry-demo"><summary>Demo accounts</summary><p>Synthetic profiles; external services are simulated.</p><Field label="Choose an account"><select value={Object.keys(accounts[role]).some(k=>`${k}@vtx.test`===emails[role])?emails[role]:''} onChange={e=>setEmails({...emails,[role]:e.target.value})}><option value="" disabled>Choose an account</option>{Object.entries(accounts[role]).map(([slug,name])=><option key={slug} value={`${slug}@vtx.test`}>{name}</option>)}</select></Field><p>Demo password: <code>DemoVTX2026!</code></p></details>
   </div>
  </main>
 </div>;
}