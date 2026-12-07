import {useEffect,useState} from 'react';
import {api} from './api';
import {athleteGenders,expectedSupport,type AthleteDetails} from './athlete-setup';
import {Chips,Field,Monogram} from './ui';

export function AthleteIdentity({details,set}:{details:AthleteDetails;set:(value:AthleteDetails)=>void}){
 return <><div className="form-grid">
  <Field label="Age in years (optional · private)"><input type="number" min={1} max={125} value={details.age??''} onChange={e=>set({...details,age:e.target.value===''?null:e.target.valueAsNumber})}/></Field>
  <Field label="Gender (optional · private)"><select value={details.gender} onChange={e=>set({...details,gender:e.target.value as AthleteDetails['gender']})}><option value="">Prefer not to say</option>{athleteGenders.map(value=><option key={value}>{value}</option>)}</select></Field>
  {details.gender==='Self-describe'&&<Field label="Describe your gender (private)"><input maxLength={100} value={details.genderDescription} onChange={e=>set({...details,genderDescription:e.target.value})}/></Field>}
  <Field label="Pronouns (optional)"><input maxLength={60} value={details.pronouns} onChange={e=>set({...details,pronouns:e.target.value})}/></Field>
 </div><label><input type="checkbox" checked={details.sharePronouns} onChange={e=>set({...details,sharePronouns:e.target.checked})}/> Show my pronouns to brands</label></>;
}
export function AthleteCompensation({details,set}:{details:AthleteDetails;set:(value:AthleteDetails)=>void}){
 return <><div className="field" role="group" aria-label="Expected compensation"><span>What would you like to receive?</span><Chips options={expectedSupport} selected={details.expected} onChange={value=>set({...details,expected:value as AthleteDetails['expected']})}/></div>
 <label><input type="checkbox" checked={details.paidOnly} onChange={e=>set({...details,paidOnly:e.target.checked})}/> Only recommend paid collaborations</label></>;
}
export function AthleteLinks({details,set}:{details:AthleteDetails;set:(value:AthleteDetails)=>void}){
 return <div className="form-grid">
  <Field label="Instagram profile link (optional)" hint="Brands can open this link when you publish your profile."><input type="url" maxLength={1000} value={details.instagramUrl} onChange={e=>set({...details,instagramUrl:e.target.value})}/></Field>
  <Field label="Strava profile link (optional)" hint="Shares your profile link with brands."><input type="url" maxLength={1000} value={details.stravaUrl} onChange={e=>set({...details,stravaUrl:e.target.value})}/></Field>
 </div>;
}
export function AthletePhoto({name,value,onChange,onUploading}:{name:string;value:string;onChange:(value:string)=>void;onUploading:(value:boolean)=>void}){
 const [preview,setPreview]=useState(''),[error,setError]=useState(''),[uploading,setUploading]=useState(false);
 useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview);},[preview]);
 async function upload(file?:File){
  if(!file)return;
  setUploading(true);onUploading(true);setError('');
  try{
   const data=new FormData();data.append('photo',file);
   const response=await api<{url:string}>('/athlete-photo','POST',data);
   setPreview(URL.createObjectURL(file));onChange(response.url);
  }catch(e){setError((e as Error).message);}
  finally{setUploading(false);onUploading(false);}
 }
 return <div className="field">
  <div className="row left">{value?<img className="profile-avatar" src={preview||value} alt="Profile photo preview"/>:<Monogram name={name} round/>}
  {value&&<button type="button" className="button" disabled={uploading} onClick={()=>{setPreview('');onChange('');}}>Remove photo</button>}</div>
  <Field label={value?'Change profile photo':'Upload profile photo'} hint="JPEG or PNG, up to 2 MB.">
   <input type="file" accept="image/jpeg,image/png" disabled={uploading} onChange={e=>{void upload(e.target.files?.[0]);e.target.value='';}}/>
  </Field>{uploading&&<p role="status">Uploading photo…</p>}{error&&<p role="alert">{error}</p>}
 </div>;
}
