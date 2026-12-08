import {useEffect,useState,type ReactNode} from 'react';
import {useNavigate,useSearchParams} from 'react-router-dom';
import {api} from './api';
import {importStages,type InstagramStage,type InstagramStatus} from './athlete-setup';
import {Chips,Modal} from './ui';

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
type InstagramConnectionProps={
 returnTo:'/onboarding'|'/profile';
 beforeConnect?:()=>Promise<void>;
 renderTags?:(suggested:readonly string[])=>ReactNode;
 selected?:readonly string[];
 onTagsChange?:(tags:string[])=>void;
 manualLink?:ReactNode;
 children?:ReactNode;
};

export function InstagramConnection({returnTo,beforeConnect,renderTags,selected=[],onTagsChange,manualLink,children}:InstagramConnectionProps){
 const [params,setParams]=useSearchParams(),navigate=useNavigate();
 const [details,setDetails]=useState<InstagramStatus>();
 const [panel,setPanel]=useState<'account'|'progress'|null>(params.get('instagram')==='1'?'progress':null);
 const [showLink,setShowLink]=useState(false),[error,setError]=useState(''),[pending,setPending]=useState(false);
 const busy=importStages.some(stage=>details?.stage===stage);
 const canConnect=!!details&&details.mode!=='off';
 const canManage=!!details?.connected||busy;
 const suggestions=details?.suggestions.map(({tag})=>tag)??[];
 const actionLabel=canManage?'Manage Instagram':canConnect?'Connect Instagram':'Add Instagram profile link';
 useEffect(()=>{
  let mounted=true;
  const refresh=async()=>{try{const next=await api<InstagramStatus>('/instagram');if(mounted)setDetails(next);}catch(e){if(mounted)setError((e as Error).message);}};
  void refresh();
  const timer=busy?setInterval(()=>void refresh(),1000):undefined;
  return ()=>{mounted=false;clearInterval(timer);};
 },[busy]);
 useEffect(()=>{
  if(params.get('instagram')==='1'){
   setPanel('progress');
   setParams(value=>{value.delete('instagram');return value;},{replace:true});
  }
 },[params,setParams]);

 function closePanel(){
  if(!pending)setPanel(null);
 }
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
    setPanel(action==='retry'?'progress':null);
   }
  }catch(e){setError((e as Error).message);}
  finally{setPending(false);}
 }
 return <>
  {renderTags?.(suggestions)}
  <section className={renderTags?'athlete-setup-section athlete-social-accounts':'field'} aria-label="Social accounts">
   {renderTags&&<h3>Social accounts</h3>}
   <p>Connect Instagram to get tag suggestions based on your profile.</p>
   {details?.mode==='synthetic'&&<p className="caption">Development mode · synthetic posts and insights.</p>}
   {details&&details.stage!=='idle'&&<p role="status">{messages[details.stage]}</p>}
   {!panel&&error&&<p role="alert">{error}</p>}
   {(canConnect||canManage||(manualLink&&(details||error)))&&<button type="button" className="button" disabled={pending} onClick={()=>{
    setError('');setShowLink(!canConnect&&!canManage);setPanel('account');
   }}>{actionLabel}</button>}
   {children}
  </section>
  {!renderTags&&onTagsChange&&suggestions.length>0&&<div className="field" role="group" aria-label="Suggested tags">
   <h4>Suggested tags</h4>
   <Chips options={suggestions} selected={selected} onChange={onTagsChange} maxSelected={12}/>
  </div>}
  {panel&&<Modal title={panel==='progress'?'Instagram import':actionLabel} onClose={closePanel}>
   {panel==='progress'?<>
    <p role="status" aria-live="polite">{details?messages[details.stage]:'Checking import status…'}</p>
    <p>You can close this window and continue. Import progress is saved.</p>
    <button type="button" className="button" onClick={closePanel}>Continue in VTX</button>
   </>:<>
    {canConnect&&!busy&&<p>With a professional creator or business account, VTX reads a limited sample of recent captions and images and available reach, views and interactions. When enabled for this use, an AI service reviews the sample to suggest topics. Available insights prepare evidence for future Social Performance Index evaluation. Brands see only the tags you choose to publish and the profile link you share.</p>}
    {busy&&details&&<p role="status">{messages[details.stage]} You can close this window and continue.</p>}
    {manualLink&&showLink&&<div onKeyDown={event=>{if(event.key==='Enter'&&event.target instanceof HTMLInputElement)event.preventDefault();}}>
     {manualLink}
     <p className="caption">Your link and visibility choice are saved with your profile.</p>
    </div>}
    <div className="row left">
     {canConnect&&!busy&&<button type="button" className="button primary" disabled={pending} onClick={()=>void request('start')}>Continue to Instagram</button>}
     {details?.retry&&<button type="button" className="button" disabled={pending} onClick={()=>void request('retry')}>Retry import</button>}
     {details?.connected&&<button type="button" className="button" disabled={pending} onClick={()=>void request('disconnect')}>Disconnect Instagram</button>}
     {manualLink&&!showLink&&<button type="button" className="button" disabled={pending} onClick={()=>setShowLink(true)}>Use a profile link instead</button>}
     <button type="button" className="button" disabled={pending} onClick={closePanel}>{showLink||canManage?'Done':'Cancel'}</button>
    </div>
   </>}
   {error&&<p role="alert">{error}</p>}
  </Modal>}
 </>;
}
