import {createContext,useContext,useEffect,useState,useCallback,type ReactNode} from 'react';
import {NavLink,Link,Navigate,Route,Routes,useNavigate} from 'react-router-dom';
import {Home,Compass,UserRound,MessageCircle,Handshake,Briefcase,ChartNoAxesCombined,LogOut,Menu,X,FileText,ClipboardList,ShieldCheck} from 'lucide-react';
import {api,setCsrf,setAnimationSession} from './api';
import type {User,Offer,Person} from './domain';
import {Logo,Monogram,Loading,ErrorBox,Field,ActionForm} from './ui';
import {Dashboard,Discover,Offers,Results,Contracts} from './pages';
import {Applications,ApplicationDetail,Messages} from './applications';
import {Sponsorships} from './sponsorships';
import {ProfilePage} from './profiles';
import {ProductNav} from './product-nav';
import {FundingCampaigns} from './funding-campaigns';
import {Onboarding} from './onboarding';
import {Login} from './login';

interface Workspace {user:User;offers:Offer[];people:Person[];applications:any[];deals:any[];dashboard:any;refresh:()=>Promise<void>;reloadUser:()=>Promise<void>;notify:(s:string)=>void}
export const WorkspaceContext=createContext<Workspace>(null!);
export const useWorkspace=()=>useContext(WorkspaceContext);
function Shell({user,reloadUser,logout}:{user:User;reloadUser:()=>Promise<void>;logout:()=>Promise<void>}){
 const [night,setNight]=useState(()=>{
  try {
   const saved=localStorage.getItem("vtx-appearance");
   if(saved==="light"||saved==="dark")return saved==="dark";
  } catch {}
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches??false;
 });
 function toggleNight(){
  const next=!night;
  setNight(next);
  try {localStorage.setItem("vtx-appearance",next?"dark":"light");} catch {}
 }
 const [offers,setOffers]=useState<Offer[]>([]),[people,setPeople]=useState<Person[]>([]),[applications,setApplications]=useState<any[]>([]),[deals,setDeals]=useState<any[]>([]),[dashboard,setDashboard]=useState<any>(null),[error,setError]=useState(''),[ready,setReady]=useState(false),[notice,setNotice]=useState('');
 const refresh=useCallback(async()=>{try{const [o,p,a,d,s]=await Promise.all([api<Offer[]>('/offers'),api<Person[]>('/people'),api('/applications'),api('/sponsorships'),api('/dashboard')]);setOffers(o);setPeople(p);setApplications(a);setDeals(d);setDashboard(s);setReady(true);setError('');}catch(e){setError((e as Error).message);throw e;}},[user.id]);
 useEffect(()=>{void refresh().catch(()=>{});const timer=setInterval(()=>void refresh().catch(()=>{}),15000);return()=>clearInterval(timer);},[refresh]);
 useEffect(()=>{if(notice){const t=setTimeout(()=>setNotice(''),4500);return()=>clearTimeout(t);}},[notice]);
 const unread=applications.reduce((s,a)=>s+a.unread,0);
 return <WorkspaceContext.Provider value={{user,offers,people,applications,deals,dashboard,refresh,reloadUser,notify:setNotice}}><div className="product-shell" data-role={user.role} data-theme={night?"dark":"light"}><ProductNav user={user} unread={unread} night={night} onToggleNight={toggleNight} onLogout={()=>void logout().catch(e=>setError(e.message))}/><div className="main-column">{error&&<div className="workspace-error"><ErrorBox error={error}/><button className="button" onClick={()=>void refresh().catch(()=>{})}>Try again</button></div>}{!ready?<Loading/>:<main id="main"><Routes><Route path="/home" element={<Dashboard/>}/><Route path="/discover" element={<Discover/>}/><Route path="/campaigns" element={<FundingCampaigns/>}/><Route path="/offers" element={<Offers/>}/><Route path="/applications" element={<Applications/>}/><Route path="/applications/:id" element={<ApplicationDetail/>}/><Route path="/messages" element={<Messages/>}/><Route path="/sponsorships" element={<Sponsorships/>}/><Route path="/contracts" element={<Contracts/>}/><Route path="/results" element={<Results/>}/><Route path="/onboarding" element={<Onboarding/>}/><Route path="/profile" element={<ProfilePage/>}/><Route path="*" element={<Navigate to="/home" replace/>}/></Routes></main>}</div>{notice&&<div role="status" className="toast">{notice}</div>}</div></WorkspaceContext.Provider>;
}
export default function App(){
 const [user,setUser]=useState<User|null>(null),[loading,setLoading]=useState(true);
 const reloadUser=useCallback(async()=>{const d=await api('/auth/me');setCsrf(d.csrf);setAnimationSession(d.animationKey||'');setUser(d.user);},[]);
 useEffect(()=>{void reloadUser().catch(()=>{}).finally(()=>setLoading(false));},[reloadUser]);
 if(loading)return <Loading/>;
 return user?<Shell key={user.id} user={user} reloadUser={reloadUser} logout={async()=>{await api('/auth/logout','POST',{});setCsrf('');setUser(null);}}/>:<Login onLogin={setUser}/>;
}
