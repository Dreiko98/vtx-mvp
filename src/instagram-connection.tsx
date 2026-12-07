import {useEffect,useState} from 'react';
import {useNavigate,useSearchParams} from 'react-router-dom';
import {api} from './api';
import {importStages,type InstagramStage,type InstagramStatus} from './athlete-setup';
import {Modal} from './ui';

const messages:Record<InstagramStage,string>={
 idle:'Instagram is optional.',
 fetching:'Fetching posts…',
 metrics:'Checking available insights…',
 analyzing:'Analyzing the content…',
 preparing:'Preparing your tags…',
 ready:'Import finished. Review any suggested tags before adding them to your profile.',
 partial:'Instagram granted partial permissions. Some insights or content could not be collected.',
 insufficient:'The sample did not return usable insights.',
 denied:'Instagram authorization was declined.',
 revoked:'Instagram access expired or was revoked. Reconnect to import again.',
 failed:'The Instagram import could not finish.'
};
export function InstagramConnection({returnTo,beforeConnect,onTag,onConnection,selected=[]}:{returnTo:'/onboarding'|'/profile';beforeConnect?:()=>Promise<void>;onTag?:(tag:string)=>void;onConnection?:(connected:boolean)=>void;selected?:readonly string[]}){
 const [params,setParams]=useSearchParams(),navigate=useNavigate();
 const [details,setDetails]=useState<InstagramStatus>(),[progress,setProgress]=useState(params.get('instagram')==='1'),[error,setError]=useState(''),[pending,setPending]=useState(false);
 const busy=importStages.some(stage=>details?.stage===stage);
 useEffect(()=>{
  let mounted=true;
  const refresh=async()=>{try{const next=await api<InstagramStatus>('/instagram');if(mounted)setDetails(next);}catch(e){if(mounted)setError((e as Error).message);}};
  void refresh();
  const timer=busy?setInterval(()=>void refresh(),1000):undefined;
  return ()=>{mounted=false;clearInterval(timer);};
 },[busy]);
 useEffect(()=>{onConnection?.(!!details?.connected);},[details?.connected,onConnection]);
 useEffect(()=>{
  if(params.get('instagram')==='1'){
   setProgress(true);
   setParams(value=>{value.delete('instagram');return value;},{replace:true});
  }
 },[params,setParams]);
 async function request(action:'start'|'retry'|'disconnect'){
  setPending(true);setError('');
  try{
   if(action==='start'){
    await beforeConnect?.();
    const target=await api<{url:string}>('/instagram/start','POST',{returnTo});
    if(target.url.startsWith('/')){setDetails(await api('/instagram'));navigate(target.url,{replace:true});}
    else window.location.assign(target.url);
   }else{
    setDetails(await api(action==='retry'?'/instagram/retry':'/instagram',action==='retry'?'POST':'DELETE'));
    if(action==='retry')setProgress(true);
   }
  }catch(e){setError((e as Error).message);}
  finally{setPending(false);}
 }
 return <div className="field">
  <h3>Instagram</h3>
  <p>With a professional creator or business account, VTX reads a limited sample of recent captions and images and available reach, views and interactions. When enabled for this use, an AI service reviews the sample to suggest topics. Available insights prepare evidence for future Social Performance Index evaluation. Brands see only the tags you choose to publish and the profile link you share.</p>
  {details?.mode==='synthetic'&&<p className="caption">Development mode · synthetic posts and insights.</p>}
  {details?.mode==='off'&&<p className="caption">Automatic connection is unavailable. You can share a profile link and choose tags manually.</p>}
  {details&&details.stage!=='idle'&&<p role="status">{messages[details.stage]}</p>}
  {error&&<p role="alert">{error}</p>}
  <div className="row left">
   {details&&details.mode!=='off'&&!busy&&<button type="button" className="button" disabled={pending} onClick={()=>void request('start')}>{details.connected?'Reconnect Instagram':'Connect Instagram'}</button>}
   {details?.retry&&<button type="button" className="button" disabled={pending} onClick={()=>void request('retry')}>Retry import</button>}
   {busy&&<button type="button" className="button" onClick={()=>setProgress(true)}>View import progress</button>}
   {details?.connected&&<button type="button" className="button" disabled={pending} onClick={()=>void request('disconnect')}>Disconnect Instagram</button>}
  </div>
  {onTag&&!!details?.suggestions.length&&<div>
   <h4>Private tag suggestions</h4>
   <ul>{details.suggestions.map(({tag,reason})=><li key={tag}><strong>{tag}</strong> · {reason} <button type="button" className="button" disabled={selected.includes(tag)||selected.length>=12} onClick={()=>onTag(tag)}>{selected.includes(tag)?'Selected':'Add tag'}</button></li>)}</ul>
  </div>}
  {progress&&<Modal title="Instagram import" onClose={()=>setProgress(false)}>
   <p role="status" aria-live="polite">{details?messages[details.stage]:'Checking import status…'}</p>
   <p>You can close this window and continue. Import progress is saved.</p>
   <button type="button" className="button" onClick={()=>setProgress(false)}>Continue in VTX</button>
  </Modal>}
 </div>;
}
