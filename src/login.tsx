import {useEffect,useRef,useState} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import {AppearanceButton} from './appearance';
import {Eye,EyeOff} from 'lucide-react';
import {EntryRoleSwitch,useEntryRole,type EntryRole} from './entry-role';
import {useEntrySession} from './entry-session';
import {Registration} from './registration';
import type {User} from './domain';
import {ActionForm,Field,Logo} from './ui';

const accounts={
 athlete:{lucia:'Lucía Ferrer',marta:'Marta Soler',iker:'Iker Soto',sofia:'Sofía Llorens',diego:'Diego Torres',nerea:'Nerea Aguirre',carla:'Carla Vidal',alex:'Alex Romero',elena:'Elena Costa',javi:'Javi Ortega'},
 brand:{vertice:'Vértice Running',aqualis:'Aqualis Swim',nordpeak:'Nordpeak Outdoor',fuelix:'Fuelix Nutrition',strata:'Strata Bikes'}
};

function RolePhotos({role}:{role:EntryRole}){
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
 const {pathname}=useLocation(),role=useEntryRole();
 if(pathname==='/register')return <Registration role={role} onLogin={onLogin}/>;
 if(pathname!=='/login')return <RoleChoice/>;
 return <LoginScreen role={role} onLogin={onLogin}/>;
}

function LoginScreen({role,onLogin}:{role:EntryRole;onLogin:(user:User)=>void}){
 const navigate=useNavigate(),heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{heading.current?.focus({preventScroll:true});},[]);
 return <div className="reference-login">
  <aside className="entry-scene" data-role={role} aria-label={role==='athlete'?'Athlete area':'Brand area'}>
   <RolePhotos role={role}/><div className="entry-veil"/>
   <div className="entry-caption"><span>{role==='athlete'?'Athlete area':'Brand area'}</span><h2>{role==='athlete'?<>Your performance<br/>deserves a brand<br/>to match.</>:<>Find athletes<br/>who share<br/>your ambition.</>}</h2></div>
  </aside>
  <main className="entry-main">
   <header className="entry-header"><Link to="/" aria-label="VTX Athlete home"><Logo/></Link><div className="entry-actions"><button className="entry-back" type="button" onClick={()=>navigate('/')}>Back</button><AppearanceButton/></div></header>
   <div className="entry-form" key="credentials">
    <EntryRoleSwitch role={role}/>
    <h1 ref={heading} tabIndex={-1}>Log in as {role}</h1>
    <p className="entry-form-description">{role==='athlete'?'Your profile, opportunities and sponsorships.':'Your offers, athletes and partnerships.'}</p>
    <LoginFields key={role} role={role} onLogin={onLogin}/>
   </div>
  </main>
 </div>;
}

function LoginFields({role,onLogin}:{role:EntryRole;onLogin:(user:User)=>void}){
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[visible,setVisible]=useState(false);
 const submit=useEntrySession('login',role,onLogin);
 return <>
    <ActionForm label={`Log in as ${role}`} busyLabel="Logging in…" focusError onSubmit={()=>submit({email,password})}>
     <Field label="Email"><input list={`demo-${role}`} name="username" type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></Field><datalist id={`demo-${role}`}>{Object.entries(accounts[role]).map(([slug,name])=><option key={slug} value={`${slug}@vtx.test`}>{name}</option>)}</datalist>
     <div className="field"><label htmlFor="login-password">Password</label><div className="entry-password"><input id="login-password" name="password" type={visible?'text':'password'} autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" className="icon-button" aria-label={visible?'Hide password':'Show password'} aria-pressed={visible} onClick={()=>setVisible(!visible)}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></div>
    </ActionForm>
    <p className="entry-signup">New here? <Link to={`/register?role=${role}`}>Create {role==='athlete'?'an athlete':'a brand'} account</Link></p><details className="entry-demo"><summary>Demo accounts</summary><p>Synthetic profiles; external services are simulated.</p><Field label="Choose an account"><select value={Object.keys(accounts[role]).some(k=>`${k}@vtx.test`===email)?email:''} onChange={e=>{setEmail(e.target.value);setPassword("DemoVTX2026!");}}><option value="" disabled>Choose an account</option>{Object.entries(accounts[role]).map(([slug,name])=><option key={slug} value={`${slug}@vtx.test`}>{name}</option>)}</select></Field><p>Demo password: <code>DemoVTX2026!</code></p></details>
 </>;
}