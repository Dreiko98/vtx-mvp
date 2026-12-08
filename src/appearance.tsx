import {createContext,useContext,useLayoutEffect,useState,type ReactNode} from 'react';
import {Moon,Sun} from 'lucide-react';

type Theme='light'|'dark';
const AppearanceContext=createContext<{night:boolean;toggle:()=>void}|null>(null);
const query='(prefers-color-scheme: dark)';
const preferenceKey='vtx-appearance';
export const useAppearance=()=>useContext(AppearanceContext);

export function AppearanceProvider({children}:{children:ReactNode}){
 const [preference,setPreference]=useState<Theme|null>(()=>{
  try {
   const saved=localStorage.getItem(preferenceKey);
   return saved==='light'||saved==='dark'?saved:null;
  } catch {return null;}
 });
 const [systemNight,setSystemNight]=useState(()=>window.matchMedia?.(query)?.matches??false);
 const night=preference?preference==='dark':systemNight;
 useLayoutEffect(()=>{
  const media=window.matchMedia?.(query);
  const update=()=>setSystemNight(media?.matches??false);
  media?.addEventListener?.('change',update);
  return ()=>media?.removeEventListener?.('change',update);
 },[]);
 useLayoutEffect(()=>{
  document.documentElement.dataset.theme=night?'dark':'light';
  return ()=>{delete document.documentElement.dataset.theme;};
 },[night]);
 const toggle=()=>{
  const next=night?'light':'dark';
  setPreference(next);
  try {localStorage.setItem(preferenceKey,next);} catch {}
 };
 return <AppearanceContext.Provider value={{night,toggle}}>{children}</AppearanceContext.Provider>;
}

export function AppearanceButton(){
 const appearance=useAppearance();
 if(!appearance)return null;
 return <button type="button" className="icon-button appearance-toggle" aria-label="Night mode" aria-pressed={appearance.night} onClick={appearance.toggle}>
  {appearance.night?<Sun size={20}/>:<Moon size={20}/>}
 </button>;
}
