import {useRef} from 'react';
import {Link,NavLink,useLocation} from 'react-router-dom';
import {ChevronDown,LogOut,UserRound} from 'lucide-react';
import type {User} from './domain';
import {Logo,Monogram} from './ui';

// Navigation reference: Opendorse's public marketplace and "Manage deals" split.
// https://help.opendorse.com/en/articles/6434033-pitch-a-fan-deal-from-the-marketplace
export function ProductNav({user,unread,onLogout}:{user:User;unread:number;onLogout:()=>void}){
 const {pathname}=useLocation();
 const menu=useRef<HTMLDetailsElement>(null);
 const discovery=['/discover','/offers'].includes(pathname);
 const messages=pathname==='/messages';
 const management=!discovery&&!messages&&pathname!=='/profile';
 const tabs=discovery
  ?[['/discover',user.role==='brand'?'Athletes':'Brands'],['/offers',user.role==='brand'?'Your offers':'Opportunities']]
  :management?[['/home','Overview'],['/applications','Applications'],['/sponsorships','Sponsorships'],['/contracts','Documents'],['/results','Results']]:[];
 return <>
  <header className="product-topbar">
   <Link className="product-logo" to="/home" aria-label="VTX Athlete home"><Logo/></Link>
   <nav className="product-primary" aria-label="Main navigation">
    <Link to={user.role==='brand'?'/discover':'/offers'} className={discovery?'current':''} aria-current={discovery?'true':undefined}>Discover</Link>
    <Link to="/home" className={management?'current':''} aria-current={management?'true':undefined}>Manage</Link>
    <Link to="/messages" className={messages?'current':''} aria-current={messages?'true':undefined}>Messages{unread>0&&<span className="unread-count">{unread}</span>}</Link>
   </nav>
   <div className="product-account">
    <details className="demo-disclosure"><summary>Demo data</summary><p>Profiles and sample metrics are synthetic. External services are not connected.</p></details>
    <details className="account-menu" ref={menu}>
     <summary aria-label={`Account: ${user.name}`}><Monogram name={user.name} round/><span>{user.name}</span><ChevronDown size={15}/></summary>
     <div className="account-menu-content"><p>{user.role==='brand'?'Brand account':'Athlete account'}</p><Link to="/profile" onClick={()=>{if(menu.current)menu.current.open=false;}}><UserRound size={17}/>My profile</Link><button onClick={()=>{if(menu.current)menu.current.open=false;onLogout();}}><LogOut size={17}/>Sign out</button></div>
    </details>
   </div>
  </header>
  {tabs.length>0&&<nav className="product-section-nav" aria-label={discovery?'Discovery sections':'Management sections'}>{tabs.map(([to,label])=><NavLink key={to} to={to} end={to==='/home'}>{label}</NavLink>)}</nav>}
 </>;
}
