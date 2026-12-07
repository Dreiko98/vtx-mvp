import {useLayoutEffect,useRef,useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {ArrowUpRight} from 'lucide-react';
import {api} from './api';
import {useWorkspace} from './App';
import {athleteIdentityError,emptyAthleteDetails,publicAthleteDetails,publicAthleteProfile} from './athlete-setup';
import {emptyProfile,normalizePreferences,offerTypes,preferenceLabel,sports,tagCatalog,values,type Profile} from './domain';
import {ActionForm,Chips,Field,Header} from './ui';
import {AthleteCompensation,AthleteIdentity,AthleteLinks,AthletePhoto,AthleteVisibility} from './athlete-fields';
import {InstagramConnection} from './instagram-connection';
import {PublicProfile} from './public-profile';
import {VtxIndex} from './vtx-index';

const sections=[
 {title:'Your profile',image:'/assets/landing-athlete.jpg',className:'identity'},
 {title:'Partnership preferences',image:'/assets/landing-brand.jpg',className:'preferences'},
 {title:'Review & publish',image:'/assets/profile-cover.jpg',className:'review'}
];
const easing='cubic-bezier(.2,.7,.25,1)';
const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function AthleteOnboarding(){
 const {user,reloadUser,refresh}=useWorkspace(),navigate=useNavigate();
 const [step,setStep]=useState(user.athleteStep??1),[name,setName]=useState(user.name);
 const [profile,setProfile]=useState<Profile>({...emptyProfile(),...user.profile});
 const [details,setDetails]=useState(user.athleteDetails??emptyAthleteDetails);
 const [open,setOpen]=useState(step>1||profile.sports.length>0||details.age!==null);
 const [finished,setFinished]=useState(false),[error,setError]=useState(''),[uploading,setUploading]=useState(false),[busy,setBusy]=useState(false);
 const heading=useRef<HTMLHeadingElement>(null),panel=useRef<HTMLElement>(null),locked=useRef(false);
 const entrance=useRef<{direction:number;origin?:DOMRect}|null>(null);
 const set=<K extends keyof Profile>(key:K,value:Profile[K])=>setProfile(current=>({...current,[key]:value}));
 useLayoutEffect(()=>{
  const transition=entrance.current,element=panel.current;
  if(!transition||!element||!open)return;
  entrance.current=null;
  heading.current?.focus({preventScroll:true});
  if(!transition.origin&&element.getBoundingClientRect().top<0)element.scrollIntoView?.({block:'start'});
  if(reduceMotion()||!element.animate)return;
  const destination=element.getBoundingClientRect();
  const origin=transition.origin;
  const from=origin&&destination.width&&destination.height
   ?'translate('+ (origin.left-destination.left)+'px,'+(origin.top-destination.top)+'px) scale('+origin.width/destination.width+','+origin.height/destination.height+')'
   :transition.direction<0?'scale(1.035)':'scale(.965)';
  const animation=element.animate([{transform:from,opacity:origin?0.45:0.72},{transform:'none',opacity:1}],{duration:origin?360:260,easing});
  return ()=>animation.cancel();
 },[open,step]);

 async function save(next:number,complete=false){
  if(uploading)throw new Error('Wait for your photo to finish uploading.');
  await api('/athlete-setup','PUT',{name,profile,details,step:next,complete});
  await reloadUser();
  if(complete)await refresh();
 }
 async function move(next:number,options:{exit?:boolean;origin?:DOMRect;complete?:boolean;validate?:boolean}={}){
  if(locked.current)return;
  locked.current=true;setBusy(true);setError('');
  try{
   if(options.validate||options.complete){
    const failure=athleteIdentityError(details)||(!profile.sports.length||!profile.region.trim()?'Choose a sport and enter your country or region.':'');
    if(failure){
     if(step!==1&&options.complete){
      await save(1);
      entrance.current={direction:-1};setStep(1);
      setError(failure);
      return;
     }
     throw new Error(failure);
    }
   }
   await save(next,options.complete);
   if(options.complete){setFinished(true);return;}
   if(options.exit){navigate('/home');return;}
   if(open&&next===step)return;
   const direction=next<step?-1:1;
   if(open&&panel.current?.animate&&!reduceMotion()){
    const animation=panel.current.animate([{transform:'none',opacity:1},{transform:direction>0?'scale(.965)':'scale(1.035)',opacity:0.5}],{duration:150,easing,fill:'forwards'});
    try{await animation.finished;}catch{return;}
    animation.cancel();
   }
   entrance.current={direction,origin:options.origin};
   setStep(next);setOpen(true);
  }catch(e){setError((e as Error).message);}
  finally{locked.current=false;setBusy(false);}
 }
 if(finished||user.onboarding?.complete)return <div className="page onboarding-page">
  <Header title="Your profile is ready"/><VtxIndex profile={profile} evaluation={user.index}/>
  <div className="row left"><Link className="button primary" to="/home">Go to Home</Link><Link className="button" to="/profile">Manage profile</Link></div>
 </div>;
 const options=Array.from(new Set([...offerTypes,'Product testing',...normalizePreferences(profile.lookingFor)]));
 const section=sections[step-1];
 return <div className="page onboarding-page athlete-onboarding" data-panel-open={open}>
  <Header title="Build your athlete profile"/>
  <nav className="athlete-steps" aria-label="Profile setup steps">{sections.map((item,i)=><button type="button" className={'athlete-step '+item.className} key={item.title}
   aria-current={open&&step===i+1?'step':undefined} aria-controls={open&&step===i+1?'athlete-step-panel':undefined} disabled={uploading||busy}
   onClick={e=>void move(i+1,{origin:open?undefined:e.currentTarget.getBoundingClientRect()})}>
   <img src={item.image} alt=""/><span className="athlete-step-caption"><span>{item.title}</span><ArrowUpRight size={20} aria-hidden="true"/></span>
  </button>)}</nav>
  {error&&<p className="athlete-setup-error" role="alert">{error}</p>}
  {open&&<section ref={panel} id="athlete-step-panel" className="athlete-step-panel" key={step} aria-labelledby="athlete-step-heading">
   <div className="athlete-step-heading"><span>Step {step} of {sections.length}</span><h2 id="athlete-step-heading" ref={heading} tabIndex={-1}>{section.title}</h2></div>
   <ActionForm label={step===3?'Publish profile':'Save & continue'}
    onSubmit={()=>move(step===3?3:step+1,{complete:step===3,validate:step===1})}
    secondary={<>
     {step>1&&<button type="button" className="button" disabled={uploading||busy} onClick={()=>void move(step-1)}>Back</button>}
     {step===2&&<button type="button" className="button" disabled={busy} onClick={()=>void move(3)}>Skip preferences</button>}
     <button type="button" className="button" disabled={uploading||busy} onClick={()=>void move(step,{exit:true})}>Save & exit</button>
    </>}>
    {step===1&&<>
     <div className="athlete-setup-grid">
      <div>
       <Field label="Full name" hint="Visible to brands when you publish."><input required maxLength={300} value={name} onChange={e=>setName(e.target.value)}/></Field>
       <AthletePhoto name={name} value={profile.photoUrl} onChange={value=>set('photoUrl',value)} onUploading={setUploading}/>
       <AthleteVisibility label="Show my photo to brands" checked={details.sharePhoto} onChange={sharePhoto=>setDetails({...details,sharePhoto})}/>
       <Field label="Bio (optional)" hint="Up to 300 characters."><textarea rows={4} maxLength={300} value={profile.bio} onChange={e=>set('bio',e.target.value)}/></Field>
       <AthleteVisibility label="Show my bio to brands" checked={details.shareBio} onChange={shareBio=>setDetails({...details,shareBio})}/>
      </div>
      <AthleteIdentity details={details} set={setDetails} required/>
     </div>
     <div className="athlete-setup-section">
      <h3>Sports & location</h3>
      <div className="field" role="group" aria-label="Your sports"><span>Your sports</span><Chips options={sports} selected={profile.sports} onChange={v=>set('sports',v)}/></div>
      <div className="form-grid">
       <Field label="Country / region" hint="Your sports and region appear in brand discovery."><input required aria-label="Setup country" maxLength={300} value={profile.region} onChange={e=>set('region',e.target.value)}/></Field>
       <div><Field label="City (optional)"><input maxLength={300} value={profile.location} onChange={e=>set('location',e.target.value)}/></Field>
        <AthleteVisibility label="Show my city to brands" checked={details.shareCity} onChange={shareCity=>setDetails({...details,shareCity})}/></div>
       <div><Field label="Level (optional)"><select value={profile.level} onChange={e=>set('level',e.target.value)}><option value="">Choose level</option>{['Amateur','Semi-pro','Pro'].map(value=><option key={value}>{value}</option>)}</select></Field>
        <AthleteVisibility label="Show my level to brands" checked={details.shareLevel} onChange={shareLevel=>setDetails({...details,shareLevel})}/></div>
      </div>
     </div>
    </>}
    {step===2&&<>
     <div className="field"><span>Collaboration types</span><Chips options={options} selected={normalizePreferences(profile.lookingFor)} label={preferenceLabel} onChange={v=>set('lookingFor',v)}/></div>
     <AthleteCompensation details={details} set={setDetails}/>
     <div className="field"><span>What do you value in a brand?</span><Chips options={values} selected={profile.values} onChange={v=>set('values',v)}/></div>
    </>}
    {step===3&&<>
     <InstagramConnection returnTo="/onboarding" beforeConnect={()=>save(3)} selected={profile.tags} onTag={tag=>set('tags',[...profile.tags,tag as Profile['tags'][number]])}/>
     <AthleteLinks details={details} set={setDetails}/>
     <div className="athlete-setup-section field"><span>Tags brands can use to find you</span><Chips options={tagCatalog} selected={profile.tags} onChange={tags=>set('tags',tags as Profile['tags'])}/></div>
     <div className="athlete-setup-section">
      <h3>Preview for brands</h3>
      <PublicProfile person={{id:user.id,role:'athlete',name,profile:publicAthleteProfile(profile,details),index:user.index,...publicAthleteDetails(details)}} compact/>
     </div>
    </>}
   </ActionForm>
  </section>}
 </div>;
}
