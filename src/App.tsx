import {createContext,useContext,useEffect,useState,useCallback,type ReactNode} from 'react';
import {NavLink,Link,Navigate,Route,Routes,useNavigate} from 'react-router-dom';
import {Home,Compass,UserRound,MessageCircle,Handshake,Briefcase,ChartNoAxesCombined,LogOut,Menu,X,FileText,ClipboardList,ShieldCheck} from 'lucide-react';
import {api,setCsrf} from './api';
import type {User,Offer,Person} from './domain';
import {Logo,Monogram,Loading,ErrorBox,Field,ActionForm} from './ui';
import {Dashboard,Discover,Offers,Results,Contracts} from './pages';
import {Applications,ApplicationDetail,Messages} from './applications';
import {Sponsorships} from './sponsorships';
import {ProfilePage} from './profiles';
import {ProductNav} from './product-nav';

interface Workspace {user:User;offers:Offer[];people:Person[];applications:any[];deals:any[];dashboard:any;refresh:()=>Promise<void>;reloadUser:()=>Promise<void>;notify:(s:string)=>void}
const Context=createContext<Workspace>(null!);
export const useWorkspace=()=>useContext(Context);
const names:Record<string,string>={lucia:'Lucía Ferrer',marta:'Marta Soler',iker:'Iker Soto',sofia:'Sofía Llorens',diego:'Diego Torres',nerea:'Nerea Aguirre',carla:'Carla Vidal',alex:'Alex Romero',elena:'Elena Costa',javi:'Javi Ortega',vertice:'Vértice Running',aqualis:'Aqualis Swim',nordpeak:'Nordpeak Outdoor',fuelix:'Fuelix Nutrition',strata:'Strata Bikes'};
function Login({onLogin}:{onLogin:(u:User)=>void}){
 const [role,setRole]=useState<'athlete'|'brand'>('athlete'),[email,setEmail]=useState('lucia@vtx.test'),[password,setPassword]=useState('DemoVTX2026!');
 const slugs=role==='athlete'?Object.keys(names).slice(0,10):Object.keys(names).slice(10);
 return <div className="login-page"><aside className="login-photo"><img src={`/assets/landing-${role}.jpg`} alt={role==='athlete'?'Endurance athlete in training':'Outdoor performance and equipment'}/><div className="photo-shade"/><Link to="/" className="login-logo"><Logo/></Link><div className="login-story"><p className="eyebrow">VTX Athlete</p><h1>{role==='athlete'?'Athletes & sponsors.':'Brands & athletes.'}</h1><p>{role==='athlete'?'Find opportunities and keep track of your sponsorships.':'Find athletes and manage your collaborations.'}</p></div><span className="photo-caption">ENDURANCE SPORT</span></aside><main className="login-main"><div className="login-top"><Logo/><span className="demo-tag">LOCAL DEMO</span></div><div className="login-form"><h2>Sign in</h2><div className="segmented">{(['athlete','brand'] as const).map(r=><button key={r} className={role===r?'selected':''} onClick={()=>{setRole(r);setEmail(`${r==='athlete'?'lucia':'vertice'}@vtx.test`);}}>{r==='athlete'?'I’m an athlete':'I’m a brand'}</button>)}</div><ActionForm label="Sign in" onSubmit={async()=>{const d=await api('/auth/login','POST',{email,password});setCsrf(d.csrf);onLogin(d.user);}}><Field label="Demo account"><select value={slugs.includes(email.split('@')[0])?email:''} onChange={e=>setEmail(e.target.value)}><option value="" disabled>Choose an account</option>{slugs.map(s=><option key={s} value={`${s}@vtx.test`}>{names[s]}</option>)}</select></Field><Field label="Password"><input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></Field></ActionForm><p className="caption">Demo password: <code>DemoVTX2026!</code></p><details className="login-demo-details"><summary>About this demo</summary><p>10 synthetic athlete profiles and 5 brands. Changes are saved. Instagram, Strava and other external services are not connected.</p></details></div><footer>VTX Athlete · Athletes and brand partnerships</footer></main></div>;
}
function Shell({user,reloadUser,logout}:{user:User;reloadUser:()=>Promise<void>;logout:()=>Promise<void>}){
 const [offers,setOffers]=useState<Offer[]>([]),[people,setPeople]=useState<Person[]>([]),[applications,setApplications]=useState<any[]>([]),[deals,setDeals]=useState<any[]>([]),[dashboard,setDashboard]=useState<any>(null),[error,setError]=useState(''),[ready,setReady]=useState(false),[notice,setNotice]=useState('');
 const refresh=useCallback(async()=>{try{const [o,p,a,d,s]=await Promise.all([api<Offer[]>('/offers'),api<Person[]>('/people'),api('/applications'),api('/sponsorships'),api('/dashboard')]);setOffers(o);setPeople(p);setApplications(a);setDeals(d);setDashboard(s);setReady(true);setError('');}catch(e){setError((e as Error).message);throw e;}},[user.id]);
 useEffect(()=>{void refresh().catch(()=>{});const timer=setInterval(()=>void refresh().catch(()=>{}),15000);return()=>clearInterval(timer);},[refresh]);
 useEffect(()=>{if(notice){const t=setTimeout(()=>setNotice(''),4500);return()=>clearTimeout(t);}},[notice]);
 const unread=applications.reduce((s,a)=>s+a.unread,0);
 return <Context.Provider value={{user,offers,people,applications,deals,dashboard,refresh,reloadUser,notify:setNotice}}><div className="product-shell"><ProductNav user={user} unread={unread} onLogout={()=>void logout().catch(e=>setError(e.message))}/><div className="main-column">{error&&<div className="workspace-error"><ErrorBox error={error}/><button className="button" onClick={()=>void refresh().catch(()=>{})}>Try again</button></div>}{!ready?<Loading/>:<main id="main"><Routes><Route path="/home" element={<Dashboard/>}/><Route path="/discover" element={<Discover/>}/><Route path="/offers" element={<Offers/>}/><Route path="/applications" element={<Applications/>}/><Route path="/applications/:id" element={<ApplicationDetail/>}/><Route path="/messages" element={<Messages/>}/><Route path="/sponsorships" element={<Sponsorships/>}/><Route path="/contracts" element={<Contracts/>}/><Route path="/results" element={<Results/>}/><Route path="/profile" element={<ProfilePage/>}/><Route path="*" element={<Navigate to="/home" replace/>}/></Routes></main>}</div>{notice&&<div role="status" className="toast">{notice}</div>}</div></Context.Provider>;
}
export default function App(){
 const [user,setUser]=useState<User|null>(null),[loading,setLoading]=useState(true);
 const reloadUser=useCallback(async()=>{const d=await api('/auth/me');setCsrf(d.csrf);setUser(d.user);},[]);
 useEffect(()=>{void reloadUser().catch(()=>{}).finally(()=>setLoading(false));},[reloadUser]);
 if(loading)return <Loading/>;
 return user?<Shell key={user.id} user={user} reloadUser={reloadUser} logout={async()=>{await api('/auth/logout','POST',{});setCsrf('');setUser(null);}}/>:<Login onLogin={setUser}/>;
}
