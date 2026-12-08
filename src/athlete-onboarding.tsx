import {useLayoutEffect,useRef,useState} from 'react';
import {Link,useNavigate,useSearchParams} from 'react-router-dom';
import {ArrowRight,X} from 'lucide-react';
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
 {title:'Profile basics',image:'/assets/onboarding-profile.jpg',className:'identity'},
 {title:'Partnership preferences',image:'/assets/onboarding-partnership.jpg',className:'preferences'},
 {title:'Review visibility',image:'/assets/profile-cover.jpg',className:'review'}
];
const collaborationGuide=[
 ['Ambassador','Represent a brand on an ongoing basis, such as for an entire season.'],
 ['Content','Create or publish specific work for a brand, such as photos, videos or reels.'],
 ['Event Appearance','Attend or take part in an event at a brand’s request, such as a launch or a talk.'],
 ['Athlete Sponsorship','Get support for your sport, such as equipment, entry fees or travel.'],
 ['Affiliate Program','Earn commission on sales attributed to your link or code.'],
 ['Product testing','Try a product and share your feedback with the brand.']
] as const;
const easing='cubic-bezier(.2,.7,.25,1)';
const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function cardTransform(panel:DOMRect,card:DOMRect){
 if(!panel.width||!panel.height||!card.width||!card.height)return 'scale(.96)';
 return `translate(${card.left-panel.left}px,${card.top-panel.top}px) scale(${card.width/panel.width},${card.height/panel.height})`;
}

export function AthleteOnboarding(){
 const {user,reloadUser,refresh}=useWorkspace(),navigate=useNavigate();
 const [params]=useSearchParams();
 const returningFromInstagram=params.get('instagram')==='1';
 const [step,setStep]=useState(returningFromInstagram?3:user.athleteStep??1),[name,setName]=useState(user.name);
 const [profile,setProfile]=useState<Profile>({...emptyProfile(),...user.profile});
 const [details,setDetails]=useState(user.athleteDetails??emptyAthleteDetails);
 const [open,setOpen]=useState(returningFromInstagram);
 const [finished,setFinished]=useState(false),[error,setError]=useState(''),[uploading,setUploading]=useState(false),[busy,setBusy]=useState(false);
 const heading=useRef<HTMLHeadingElement>(null),dialogRef=useRef<HTMLDialogElement>(null),body=useRef<HTMLDivElement>(null);
 const cards=useRef<Array<HTMLButtonElement|null>>([]),restoreCard=useRef<number|null>(null),locked=useRef(false);
 const entrance=useRef<{direction:number;origin?:DOMRect}|null>(null);
 const set=<K extends keyof Profile>(key:K,value:Profile[K])=>setProfile(current=>({...current,[key]:value}));
 useLayoutEffect(()=>{
  const dialog=dialogRef.current;
  if(!dialog||!open){
   if(restoreCard.current!==null){
    cards.current[restoreCard.current-1]?.focus({preventScroll:true});
    restoreCard.current=null;
   }
   return;
  }
  if(!dialog.open){
   if(dialog.showModal)dialog.showModal();
   else dialog.open=true;
  }
  if(body.current)body.current.scrollTop=0;
  heading.current?.focus({preventScroll:true});
  const transition=entrance.current;
  entrance.current=null;
  if(!transition||reduceMotion())return;
  const origin=transition.origin;
  const element=origin?dialog:body.current;
  if(!element?.animate)return;
  const from=origin?cardTransform(dialog.getBoundingClientRect(),origin):transition.direction<0?'scale(1.02)':'scale(.98)';
  const animation=element.animate([{transform:from,opacity:origin?0.45:0.75},{transform:'none',opacity:1}],{duration:origin?340:200,easing});
  return ()=>animation.cancel();
 },[open,step]);

 function openSection(next:number){
  entrance.current={direction:1,origin:cards.current[next-1]?.getBoundingClientRect()};
  setError('');setStep(next);setOpen(true);
 }

 async function closeSection(){
  if(locked.current||uploading)return;
  locked.current=true;setBusy(true);setError('');
  try{
   await save(step);
   const dialog=dialogRef.current,card=cards.current[step-1];
   card?.scrollIntoView?.({block:'nearest'});
   if(dialog?.animate&&card&&!reduceMotion()){
    const {transform,opacity}=window.getComputedStyle(dialog);
    dialog.getAnimations().forEach(animation=>animation.cancel());
    const animation=dialog.animate([
     {transform,opacity},
     {transform:cardTransform(dialog.getBoundingClientRect(),card.getBoundingClientRect()),opacity:0.4}
    ],{duration:230,easing,fill:'forwards'});
    await animation.finished;
   }
   restoreCard.current=step;
   setOpen(false);
  }catch(e){setError((e as Error).message);}
  finally{locked.current=false;setBusy(false);}
 }

 async function save(next:number,complete=false){
  if(uploading)throw new Error('Wait for your photo to finish uploading.');
  await api('/athlete-setup','PUT',{name,profile,details,step:next,complete});
  await reloadUser();
  if(complete)await refresh();
 }
 async function move(next:number,options:{exit?:boolean;complete?:boolean;validate?:boolean}={}){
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
   entrance.current={direction:next<step?-1:1};
   setStep(next);
  }catch(e){setError((e as Error).message);}
  finally{locked.current=false;setBusy(false);}
 }
 if(finished||user.onboarding?.complete)return <div className="page onboarding-page">
  <Header title="Your profile is ready"/><VtxIndex profile={profile} evaluation={user.index}/>
  <div className="row left"><Link className="button primary" to="/home">Go to Home</Link><Link className="button" to="/profile">Manage profile</Link></div>
 </div>;
 const options=Array.from(new Set([...offerTypes,'Product testing',...normalizePreferences(profile.lookingFor)]));
 const section=sections[step-1];
 const basicsReady=Boolean(name.trim()&&profile.sports.length&&profile.region.trim()&&!athleteIdentityError(details));
 const nextSection=basicsReady?Math.max(1,user.athleteStep??1,returningFromInstagram?3:1):1;
 return <div className="page onboarding-page athlete-onboarding">
  <Header title="Set up your athlete profile"/>
  <nav className="athlete-steps" aria-label="Profile setup steps">{sections.map((item,i)=><button ref={element=>{cards.current[i]=element;}} type="button" className={'athlete-step '+item.className} key={item.title}
   aria-haspopup="dialog" aria-current={nextSection===i+1?'true':undefined} onClick={()=>openSection(i+1)}>
   <img src={item.image} alt=""/><span className="athlete-step-caption"><span>{item.title}{nextSection===i+1?' · Next':i===0&&basicsReady?' · Complete':i===1&&nextSection===3?' · Optional':''}</span><ArrowRight size={22} aria-hidden="true"/></span>
  </button>)}</nav>
  {open&&<dialog ref={dialogRef} className="athlete-step-dialog" aria-labelledby="athlete-step-heading" aria-modal="true"
   onCancel={e=>{e.preventDefault();void closeSection();}}
   onKeyDown={e=>{if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();void closeSection();}}}
   onClick={e=>{if(e.target===e.currentTarget)void closeSection();}}>
   <div className="athlete-step-heading">
    <div><h2 id="athlete-step-heading" ref={heading} tabIndex={-1}>{section.title}</h2></div>
    <button className="icon-button" type="button" aria-label="Close setup dialog" onClick={()=>void closeSection()} disabled={uploading||busy}><X size={24}/></button>
   </div>
   <div ref={body} className="athlete-step-body">
   {error&&<p className="athlete-setup-error" role="alert">{error}</p>}
   <ActionForm key={step} disabled={busy||uploading} className={step===1?'athlete-profile-form':''} label={step===3?'Publish profile':'Save & continue'}
    onSubmit={()=>move(step===3?3:step+1,{complete:step===3,validate:step===1})}
    secondary={<>
     {step>1&&<button type="button" className="button" disabled={uploading||busy} onClick={()=>void move(step-1)}>Back</button>}
     {step===2&&<button type="button" className="button" disabled={busy} onClick={()=>void move(3)}>Skip preferences</button>}
     <button type="button" className="button" disabled={uploading||busy} onClick={()=>void move(step,{exit:true})}>Save & exit</button>
    </>}>
    {step===1&&<>
     <div className="athlete-setup-section">
      <h3>Sports & location</h3>
      <div className="field" role="group" aria-label="Your sports"><span>Your sports (required)</span><Chips options={sports} selected={profile.sports} onChange={v=>set('sports',v)}/></div>
      <Field label="Country / region (required)" hint="Brands can see your sport and region after you publish."><input required aria-label="Setup country" maxLength={300} value={profile.region} onChange={e=>set('region',e.target.value)}/></Field>
      <Field label="Level (optional)"><select value={profile.level} onChange={e=>set('level',e.target.value)}><option value="">Choose level</option>{['Amateur','Semi-pro','Pro'].map(value=><option key={value}>{value}</option>)}</select></Field>
      <AthleteVisibility label="Show my level to brands" checked={details.shareLevel} onChange={shareLevel=>setDetails({...details,shareLevel})}/>
      <Field label="City (optional)"><input maxLength={300} value={profile.location} onChange={e=>set('location',e.target.value)}/></Field>
      <AthleteVisibility label="Show my city to brands" checked={details.shareCity} onChange={shareCity=>setDetails({...details,shareCity})}/>
     </div>
       <Field label="Full name" hint="Visible to brands when you publish."><input required maxLength={300} value={name} onChange={e=>setName(e.target.value)}/></Field>
       <AthletePhoto name={name} value={profile.photoUrl} onChange={value=>set('photoUrl',value)} onUploading={setUploading}/>
       <AthleteVisibility label="Show my photo to brands" checked={details.sharePhoto} onChange={sharePhoto=>setDetails({...details,sharePhoto})}/>
       <Field label="Bio (optional)" hint="Up to 300 characters."><textarea rows={4} maxLength={300} value={profile.bio} onChange={e=>set('bio',e.target.value)}/></Field>
       <AthleteVisibility label="Show my bio to brands" checked={details.shareBio} onChange={shareBio=>setDetails({...details,shareBio})}/>
     <AthleteIdentity details={details} set={setDetails} required/>

    </>}
    {step===2&&<>
     <div className="field" role="group" aria-label="Collaboration types">
      <span>Collaboration types you want</span>
      <Chips options={options} selected={normalizePreferences(profile.lookingFor)} label={preferenceLabel} onChange={v=>set('lookingFor',v)}/>
      <details className="athlete-collaboration-guide">
       <summary>What do these mean?</summary>
       <dl>{collaborationGuide.map(([type,description])=><div key={type}><dt>{preferenceLabel(type)}</dt><dd>{description}</dd></div>)}</dl>
      </details>
     </div>
     <AthleteCompensation details={details} set={setDetails}/>
     <div className="field"><span>What do you value in a brand?</span><Chips options={values} selected={profile.values} onChange={v=>set('values',v)}/></div>
    </>}
    {step===3&&<>
     <p className="caption">Preview what brands will see. Your profile stays private until you publish.</p>
     <InstagramConnection returnTo="/onboarding" beforeConnect={()=>save(3)}
      manualLink={<AthleteLinks details={details} set={setDetails} platform="instagram"/>}
      renderTags={suggested=><section className="field athlete-review-tags" aria-labelledby="athlete-review-tags-title">
       <h3 id="athlete-review-tags-title">Tags brands can use to find you</h3>
       {suggested.length>0&&<div className="field" role="group" aria-label="Suggested tags">
        <span>Suggested tags</span>
        <Chips options={suggested} selected={profile.tags} onChange={tags=>set('tags',tags as Profile['tags'])} maxSelected={12}/>
       </div>}
       <div role="group" aria-label="Tag catalog">
        <Chips options={tagCatalog} selected={profile.tags} onChange={tags=>set('tags',tags as Profile['tags'])} maxSelected={12}/>
       </div>
      </section>}>
      <AthleteLinks details={details} set={setDetails} platform="strava"/>
     </InstagramConnection>
     <div className="athlete-setup-section">
      <h3>Preview for brands</h3>
      <PublicProfile person={{id:user.id,role:'athlete',name,profile:publicAthleteProfile(profile,details),index:user.index,...publicAthleteDetails(details)}} compact/>
     </div>
    </>}
   </ActionForm>
   </div>
  </dialog>}
 </div>;
}
