import {useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {api} from './api';
import {useWorkspace} from './App';
import {sports,values,offerTypes,normalizePreferences,preferenceLabel,tagCatalog,emptyProfile,type Profile} from './domain';
import {ActionForm,Card,Chips,Field,Header} from './ui';
import {VtxIndex} from './vtx-index';

import {AthleteOnboarding} from './athlete-onboarding';

export function Onboarding(){
 const {user}=useWorkspace();
 return user.role==='athlete'?<AthleteOnboarding/>:<BrandOnboarding/>;
}

function BrandOnboarding(){
 const {user,reloadUser,refresh}=useWorkspace(),navigate=useNavigate(),athlete=user.role==='athlete';
 const [step,setStep]=useState(user.onboarding?.step||1),[p,setP]=useState<Profile>({...emptyProfile(),...user.profile}),[finished,setFinished]=useState(false),[saved,setSaved]=useState('');
 const set=(key:keyof Profile,value:any)=>setP(old=>({...old,[key]:value}));
 async function save(next:number,complete=false){await api('/onboarding','PUT',{step:next,profile:p,complete});await reloadUser();await refresh();setSaved('Profile saved. You can return at any time.');}
 if(finished)return <div className="page onboarding-page"><Header title="Your profile is ready"/><p>Your information is saved. Here is what each Index dimension represents.</p><div className="index-introduction">{[['TPI','Training','Training history and consistency.'],['API','Athletic Performance / Competition','Competition results and performance.'],['SPI','Social','Social presence and audience.']].map(([code,title,note],i)=><Card key={code} className={`intro-dimension dimension-${i}`} title={`${code} — ${title}`}><p>{note}</p></Card>)}</div>{athlete?<VtxIndex profile={p} evaluation={user.index}/>:<p>Your brand profile is saved. VTX Index evaluates athletes, not brands.</p>}<p className="caption">For new athletes, an agreed Index calculation and verified training, competition and social inputs are still pending. Offer Fit uses your declared sport, region, values and support preferences separately.</p><Link className="button primary" to="/home">Go to Home</Link></div>;
 return <div className="page onboarding-page"><Header title={athlete?'Build your athlete profile':'Set up your brand profile'}/><nav className="setup-steps" aria-label="Profile setup steps">{['Profile basics','Partnership preferences','Your story'].map((title,i)=><button key={title} aria-current={step===i+1?'step':undefined} onClick={()=>setStep(i+1)}>{i+1}. {title}</button>)}</nav><p className="caption">{user.onboarding?.complete===false&&<>Draft · Not visible in the directory. </>}Save at any step and return from Profile.</p><p role="status">{saved}</p><Card><ActionForm label={step===3?'Finish profile':'Save & continue'} secondary={<button className="button" type="button" onClick={async()=>{try{await save(step);navigate('/home');}catch(e){setSaved((e as Error).message);}}}>Save & exit</button>} onSubmit={async()=>{if(step<3){await save(step+1);setStep(step+1);}else{await save(3,true);setFinished(true);}}}>
 {step===1&&<><h2>Sports & location</h2><div className="field"><span>{athlete?'Your sports':'Sports your brand supports'}</span><Chips options={[...sports]} selected={p.sports} onChange={v=>set('sports',v)}/></div><Field label="Country / region" hint="Used to compare you with an opportunity's location."><input aria-label="Setup country" value={p.region} maxLength={300} onChange={e=>set('region',e.target.value)}/></Field><Field label="City (optional)"><input value={p.location} maxLength={300} onChange={e=>set('location',e.target.value)}/></Field>{!athlete&&<Field label="Brand sector"><input value={p.sector} maxLength={300} onChange={e=>set('sector',e.target.value)}/></Field>}</>}
 {step===2&&<><h2>Partnership preferences</h2><div className="field"><span>Values</span><Chips options={values} selected={p.values} onChange={v=>set('values',v)}/></div><div className="field"><span>Types of support</span><Chips options={Array.from(new Set([...offerTypes,...normalizePreferences(p.lookingFor)]))} selected={normalizePreferences(p.lookingFor)} label={preferenceLabel} onChange={v=>set('lookingFor',v)}/></div><div className="field"><span>Profile tags (optional)</span><Chips options={[...tagCatalog]} selected={p.tags||[]} onChange={v=>set('tags',v)}/></div></>}
 {step===3&&<><h2>Your story</h2><Field label="Profile photo URL (optional)"><input type="url" value={p.photoUrl||''} onChange={e=>set('photoUrl',e.target.value)}/></Field><Field label="Bio (optional)"><textarea rows={4} maxLength={6000} value={p.bio} onChange={e=>set('bio',e.target.value)}/></Field><Field label="Website (optional)"><input type="url" value={p.website} onChange={e=>set('website',e.target.value)}/></Field>{athlete&&<Field label="Training summary (optional)"><textarea rows={3} value={p.training} maxLength={1500} onChange={e=>set('training',e.target.value)}/></Field>}<p className="caption">To finish, add at least one sport, your region, a value and a support preference{!athlete?' plus your sector':''}. Optional sections can be completed later.</p></>}
 </ActionForm></Card></div>;
}
