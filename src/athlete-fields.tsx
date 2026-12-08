import {useEffect,useState} from 'react';
import {api} from './api';
import {athleteGenders,expectedSupport,publicAthleteDetails,type AthleteDetails} from './athlete-setup';
import {Chips,Field,Monogram} from './ui';

export function AthleteIdentity({details,set,required=false}:{details:AthleteDetails;set:(value:AthleteDetails)=>void;required?:boolean}){
 const shared=publicAthleteDetails(details);
 return <div>
  <Field label={required?"Age in years (required)":"Age in years"} hint={shared.publicAgeRange?'Brands see '+shared.publicAgeRange+'. Your exact age stays private.':'Your exact age stays private.'}><input required={required} type="number" min={1} max={125} value={details.age??''} onChange={e=>set({...details,age:e.target.value===''?null:e.target.valueAsNumber})}/></Field>
  <AthleteVisibility label="Show my age range to brands" checked={details.shareAgeRange} onChange={shareAgeRange=>set({...details,shareAgeRange})}/>
  <Field label={required?"Gender response (required)":"Gender"} hint={shared.publicGender?'Visible to brands.':'Private.'}><select required={required} value={details.gender} onChange={e=>set({...details,gender:e.target.value as AthleteDetails['gender'],shareGender:e.target.value==='Prefer not to say'?false:details.shareGender})}><option value="">Choose a response</option>{athleteGenders.map(value=><option key={value}>{value}</option>)}</select></Field>
  {details.gender==='Self-describe'&&<Field label="Describe your gender"><input required={required} maxLength={100} value={details.genderDescription} onChange={e=>set({...details,genderDescription:e.target.value})}/></Field>}
  {details.gender!=='Prefer not to say'&&<AthleteVisibility label="Show my gender to brands" checked={details.shareGender} onChange={shareGender=>set({...details,shareGender})}/>}
  <Field label="Pronouns (optional)" hint={shared.publicPronouns?'Visible to brands.':'Private.'}><input maxLength={60} value={details.pronouns} onChange={e=>set({...details,pronouns:e.target.value})}/></Field>
  <AthleteVisibility label="Show my pronouns to brands" checked={details.sharePronouns} onChange={sharePronouns=>set({...details,sharePronouns})}/>
 </div>;
}
export function AthleteVisibility({label,checked,onChange}:{label:string;checked:boolean;onChange:(value:boolean)=>void}){
 return <label className="athlete-visibility"><input type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)}/> {label}</label>;
}
export function AthleteCompensation({details,set}:{details:AthleteDetails;set:(value:AthleteDetails)=>void}){
 return <><div className="field" role="group" aria-label="Expected compensation"><span>What would you like to receive?</span><Chips options={expectedSupport} selected={details.expected} onChange={value=>set({...details,expected:value as AthleteDetails['expected']})}/></div>
 <label><input type="checkbox" checked={details.paidOnly} onChange={e=>set({...details,paidOnly:e.target.checked})}/> Only recommend paid collaborations</label></>;
}
export function AthleteLinks({details,set,platform='both'}:{details:AthleteDetails;set:(value:AthleteDetails)=>void;platform?:'both'|'instagram'|'strava'}){
 return <div className={platform==='both'?'form-grid':'athlete-social-link'}>
  {platform!=='strava'&&<div><Field label="Instagram profile link (optional)"><input type="url" maxLength={1000} value={details.instagramUrl} onChange={e=>set({...details,instagramUrl:e.target.value})}/></Field>
   <AthleteVisibility label="Show my Instagram link to brands" checked={details.shareInstagram} onChange={shareInstagram=>set({...details,shareInstagram})}/></div>}
  {platform!=='instagram'&&<div><Field label="Strava profile link (optional)"><input type="url" maxLength={1000} value={details.stravaUrl} onChange={e=>set({...details,stravaUrl:e.target.value})}/></Field>
   <AthleteVisibility label="Show my Strava link to brands" checked={details.shareStrava} onChange={shareStrava=>set({...details,shareStrava})}/></div>}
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
