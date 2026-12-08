import {useEffect,useRef,useState} from 'react';
import {useAppearance} from './appearance';
import {NavLink,useLocation} from 'react-router-dom';
import {Home,Compass,Briefcase,Handshake,ClipboardList,MessageCircle,ChartNoAxesCombined,UserRound,LogOut,Menu,X,Pin,PinOff,ChevronDown,Heart,Moon,Sun} from 'lucide-react';
import type {User} from './domain';
import {Logo,Monogram} from './ui';
import {useNarrow} from './master-detail';

export function ProductNav({user,unread,onLogout}:{user:User;unread:number;onLogout:()=>void}){
 const appearance=useAppearance(),night=appearance?.night,onToggleNight=appearance?.toggle;
 const mobile=useNarrow(),{pathname}=useLocation();
 const [open,setOpen]=useState(false),[pinned,setPinned]=useState(()=>{try{return localStorage.getItem('vtx-nav-pinned')==='true';}catch{return false;}});
 const toggle=useRef<HTMLButtonElement>(null),rail=useRef<HTMLElement>(null);
 useEffect(()=>{setOpen(false);},[pathname]);
 useEffect(()=>{try{localStorage.setItem('vtx-nav-pinned',String(pinned));}catch{}},[pinned]);
 useEffect(()=>{
  if(!mobile||!open)return;
  rail.current?.querySelector<HTMLElement>('a')?.focus();
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){setOpen(false);toggle.current?.focus();}if(e.key==='Tab'){
   const nodes=Array.from(rail.current?.querySelectorAll<HTMLElement>('a,button,summary')||[]).filter(n=>n.getClientRects().length);
   const first=nodes[0],last=nodes[nodes.length-1];
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
  }};
  document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key);
 },[mobile,open]);
 const groups=user.role==='athlete'?[{label:'Your journey',items:[['/home','Home',Home],['/profile','Profile',UserRound],['/offers','Opportunities',Briefcase],['/applications','Applications',ClipboardList],['/sponsorships','Sponsorships',Handshake]]},{label:'Tools',items:[['/messages','Messages',MessageCircle],['/results','Results',ChartNoAxesCombined],['/discover','Brands',Compass]]}]:[{label:'Workspace',items:[['/home','Home',Home],['/sponsorships','Sponsorships',Handshake],['/applications','Applications',ClipboardList],['/results','Results',ChartNoAxesCombined],['/messages','Messages',MessageCircle]]},
  {label:'Discover',items:[['/offers',user.role==='brand'?'Open Calls':'Opportunities',Briefcase],['/discover',user.role==='brand'?'Athletes':'Brands',Compass],...(user.role==='brand'?[['/campaigns','Funding campaigns',Heart]]:[])]},
  {label:'You',items:[['/profile','Profile',UserRound]]}];
 const tabs=[["/home","Today",Home],["/offers","Deals",Briefcase],["/messages","Messages",MessageCircle],["/profile","Profile",UserRound]] as const;
 return <>
  <header className="mobile-nav-bar"><button ref={toggle} className="icon-button" aria-label="Open navigation" aria-expanded={open} aria-controls="vtx-navigation" onClick={()=>setOpen(!open)}><Menu/></button><Logo/><span>{user.role==='brand'?'Brand':'Athlete'}</span>{onToggleNight&&<button type="button" className="icon-button mobile-appearance" aria-label="Night mode" aria-pressed={night} onClick={onToggleNight}>{night?<Sun size={20}/>:<Moon size={20}/>}</button>}</header>
  {mobile&&open&&<button className="nav-scrim" aria-label="Close navigation" onClick={()=>{setOpen(false);toggle.current?.focus();}}/>}
  <aside ref={rail} id="vtx-navigation" className="nav-rail" data-pinned={pinned} data-mobile-open={open} inert={mobile&&!open} aria-label="Workspace navigation">
   <div className="rail-brand"><span className="rail-mark">VT<span>X</span></span><span className="nav-label">ATHLETE</span><button className="rail-close icon-button" aria-label="Close navigation" onClick={()=>{setOpen(false);toggle.current?.focus();}}><X size={20}/></button></div>
   <button className="rail-pin" aria-label={pinned?'Unpin navigation':'Pin navigation open'} aria-pressed={pinned} onClick={()=>setPinned(!pinned)}>{pinned?<PinOff size={20}/>:<Pin size={20}/>}<span className="nav-label">{pinned?'Unpin menu':'Keep menu open'}</span></button>
   <nav aria-label="Main navigation">{groups.map(g=><div className="rail-group" key={g.label}><span className="rail-group-label nav-label">{g.label}</span>{g.items.map(([to,label,Icon]:any)=><NavLink key={to} to={to} aria-label={label} title={label} onClick={()=>setOpen(false)}><Icon size={21}/><span className="nav-label">{label}</span>{to==='/messages'&&unread>0&&<b className="rail-unread" aria-label={`${unread} unread`}>{unread}</b>}</NavLink>)}</div>)}</nav>
   <div className="rail-account"><details className="rail-account-menu"><summary aria-label={`Account: ${user.name}`} title="Account menu"><Monogram name={user.name} round/><span className="nav-label">{user.name}</span><ChevronDown size={16} className="nav-label"/></summary><div className="rail-account-options"><small>{user.email.endsWith('@vtx.test')?'Synthetic demo account':user.role==='athlete'?'Athlete account':'Brand account'}</small>{onToggleNight&&<button type="button" aria-pressed={night} onClick={onToggleNight}>{night?<Sun size={18}/>:<Moon size={18}/>} Night mode</button>}<button onClick={onLogout}><LogOut size={18}/> Sign Out</button></div></details></div>
  </aside>
  {mobile&&user.role==="athlete"&&<nav className="athlete-tabs" aria-label="Athlete shortcuts" inert={open}>{tabs.map(([to,label,Icon])=><NavLink key={to} to={to} className={({isActive})=>isActive||to==="/offers"&&["/sponsorships","/applications"].some(path=>pathname===path||pathname.startsWith(path+"/"))?"is-current":""}><Icon size={21}/><span>{label}</span>{to==="/messages"&&unread>0&&<b aria-label={unread+" unread"}>{unread}</b>}</NavLink>)}</nav>}
 </>;
}
