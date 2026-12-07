import {useState} from 'react';
import {Link,useNavigate} from 'react-router-dom';
import {api} from './api';
import {useWorkspace} from './App';
import {emptyAthleteDetails} from './athlete-setup';
import {emptyProfile,normalizePreferences,offerTypes,preferenceLabel,sports,tagCatalog,values,type Profile} from './domain';
import {ActionForm,Card,Chips,Field,Header} from './ui';
import {AthleteCompensation,AthleteIdentity,AthleteLinks,AthletePhoto} from './athlete-fields';
import {InstagramConnection} from './instagram-connection';
import {PublicProfile} from './public-profile';
import {VtxIndex} from './vtx-index';

const steps=['Your profile','Sports & location','Preferences','Connect accounts','Review & publish'];
export function AthleteOnboarding(){
 const {user,reloadUser,refresh}=useWorkspace(),navigate=useNavigate();
 const [step,setStep]=useState(user.athleteStep??1),[name,setName]=useState(user.name);
 const [profile,setProfile]=useState<Profile>({...emptyProfile(),...user.profile});
 const [details,setDetails]=useState(user.athleteDetails??emptyAthleteDetails);
 const [finished,setFinished]=useState(false),[error,setError]=useState(''),[uploading,setUploading]=useState(false),[connected,setConnected]=useState(false);
 const set=<K extends keyof Profile>(key:K,value:Profile[K])=>setProfile(current=>({...current,[key]:value}));
 async function save(next:number,complete=false){
  if(uploading)throw new Error('Wait for your photo to finish uploading.');
  await api('/athlete-setup','PUT',{name,profile,details,step:next,complete});
  await reloadUser();
  if(complete)await refresh();
 }
 async function move(next:number,exit=false){
  setError('');
  try{await save(next);if(exit)navigate('/home');else setStep(next);}
  catch(e){setError((e as Error).message);}
 }
 if(finished||user.onboarding?.complete)return <div className="page onboarding-page">
  <Header title="Your profile is ready"/><VtxIndex profile={profile} evaluation={user.index}/>
  <div className="row left"><Link className="button primary" to="/home">Go to Home</Link><Link className="button" to="/profile">Manage profile</Link></div>
 </div>;
 const options=Array.from(new Set([...offerTypes,'Product testing',...normalizePreferences(profile.lookingFor)]));
 return <div className="page onboarding-page"><Header title="Build your athlete profile"/>
  <nav className="setup-steps" aria-label="Profile setup steps">{steps.map((title,i)=><button type="button" key={title} aria-current={step===i+1?'step':undefined} disabled={uploading} onClick={()=>void move(i+1)}>{i+1}. {title}</button>)}</nav>
  {error&&<p role="alert">{error}</p>}
  <Card><ActionForm label={step===5?'Publish profile':step===4&&!connected?'Continue without connecting':'Save & continue'}
   onSubmit={async()=>{setError('');if(step===5){await save(5,true);setFinished(true);}else{await save(step+1);setStep(step+1);}}}
   secondary={<button type="button" className="button" disabled={uploading} onClick={()=>void move(step,true)}>Save & exit</button>}>
   <h2>{steps[step-1]}</h2>
   {step===1&&<>
    <Field label="Full name"><input required maxLength={300} value={name} onChange={e=>setName(e.target.value)}/></Field>
    <AthletePhoto name={name} value={profile.photoUrl} onChange={value=>set('photoUrl',value)} onUploading={setUploading}/>
    <AthleteIdentity details={details} set={setDetails}/>
    <Field label="Bio (optional)" hint="Up to 300 characters."><textarea rows={4} maxLength={300} value={profile.bio} onChange={e=>set('bio',e.target.value)}/></Field>
   </>}
   {step===2&&<>
    <div className="field"><span>Your sports</span><Chips options={sports} selected={profile.sports} onChange={v=>set('sports',v)}/></div>
    <div className="form-grid">
     <Field label="Country / region"><input aria-label="Setup country" maxLength={300} value={profile.region} onChange={e=>set('region',e.target.value)}/></Field>
     <Field label="City (optional)"><input maxLength={300} value={profile.location} onChange={e=>set('location',e.target.value)}/></Field>
     <Field label="Level (optional)"><select value={profile.level} onChange={e=>set('level',e.target.value)}><option value="">Choose level</option>{['Amateur','Semi-pro','Pro'].map(value=><option key={value}>{value}</option>)}</select></Field>
    </div>
   </>}
   {step===3&&<>
    <div className="field"><span>Collaboration types</span><Chips options={options} selected={normalizePreferences(profile.lookingFor)} label={preferenceLabel} onChange={v=>set('lookingFor',v)}/></div>
    <AthleteCompensation details={details} set={setDetails}/>
    <div className="field"><span>What do you value in a brand?</span><Chips options={values} selected={profile.values} onChange={v=>set('values',v)}/></div>
    <p className="caption">Optional. You can set your preferences later.</p>
   </>}
   {step===4&&<><InstagramConnection returnTo="/onboarding" beforeConnect={()=>save(4)} onConnection={setConnected}/><AthleteLinks details={details} set={setDetails}/></>}
   {step===5&&<>
    <div className="field"><span>Tags brands can use to find you</span><Chips options={tagCatalog} selected={profile.tags} onChange={tags=>set('tags',tags as Profile['tags'])}/></div>
    <InstagramConnection returnTo="/onboarding" beforeConnect={()=>save(5)} selected={profile.tags} onTag={tag=>set('tags',[...profile.tags,tag as Profile['tags'][number]])}/>
    <h3>Preview for brands</h3>
    <PublicProfile person={{id:user.id,role:'athlete',name,profile,index:user.index,publicPronouns:details.sharePronouns?details.pronouns:undefined,publicInstagramUrl:details.instagramUrl,publicStravaUrl:details.stravaUrl}} compact/>
    <p className="caption">Add at least one sport and your country or region to publish.</p>
   </>}
  </ActionForm></Card>
 </div>;
}
