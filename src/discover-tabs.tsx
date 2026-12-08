import {useEffect} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {Briefcase,Building2} from 'lucide-react';
import {useWorkspace} from './App';

// Keep existing deep links and each directory's filters when switching views.
export function DiscoverTabs({active}:{active:'opportunities'|'brands'}){
 const {user}=useWorkspace(),location=useLocation();
 const prefix=`vtx-discover-${user.id}-`;
 useEffect(()=>{
  try{sessionStorage.setItem(prefix+active,location.pathname+location.search);}catch{}
 },[prefix,active,location.pathname,location.search]);
 const destination=(tab:string,path:string)=>{
  try{const saved=sessionStorage.getItem(prefix+tab);if(saved&&(saved===path||saved.startsWith(path+'?')))return saved;}catch{}
  return path;
 };
 return <nav className="discover-tabs" aria-label="Discover views">
  <Link to={destination('opportunities','/offers')} aria-current={active==='opportunities'?'page':undefined}><Briefcase size={18} aria-hidden="true"/>Opportunities</Link>
  <Link to={destination('brands','/discover')} aria-current={active==='brands'?'page':undefined}><Building2 size={18} aria-hidden="true"/>Brands</Link>
 </nav>;
}
