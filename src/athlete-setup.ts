import {z} from 'zod';
import {profileDraftSchema, tagCatalog, url, type Profile} from './domain.ts';

export const athleteGenders=['Woman','Man','Non-binary','Self-describe','Prefer not to say'] as const;
export const expectedSupport=['Pay','Equipment','Competition support','Access to services'] as const;
const socialLink=(domains:string[])=>url.refine(value=>!value||domains.includes(URL.parse(value)?.hostname??''),'Enter a link to this platform');
export const athleteDetailsSchema=z.object({
 age:z.number().int().min(1).max(125).nullable().default(null),
 gender:z.enum([...athleteGenders,'']).default(''),
 genderDescription:z.string().trim().max(100).default(''),
 pronouns:z.string().trim().max(60).default(''),
 sharePronouns:z.boolean().default(false),
 shareAgeRange:z.boolean().default(false),
 shareGender:z.boolean().default(false),
 sharePhoto:z.boolean().default(true),
 shareBio:z.boolean().default(true),
 shareCity:z.boolean().default(true),
 shareLevel:z.boolean().default(true),
 shareInstagram:z.boolean().default(true),
 shareStrava:z.boolean().default(true),
 expected:z.array(z.enum(expectedSupport)).max(expectedSupport.length).default([]),
 paidOnly:z.boolean().default(false),
 instagramUrl:socialLink(['instagram.com','www.instagram.com']).default(''),
 stravaUrl:socialLink(['strava.com','www.strava.com']).default('')
}).transform(details=>({...details,genderDescription:details.gender==='Self-describe'?details.genderDescription:''}));
export type AthleteDetails=z.output<typeof athleteDetailsSchema>;
export const emptyAthleteDetails=()=>athleteDetailsSchema.parse({});
export const ageRanges=[
 {max:17,label:'Under 18'}, {max:24,label:'18–24'}, {max:34,label:'25–34'},
 {max:44,label:'35–44'}, {max:54,label:'45–54'}, {max:64,label:'55–64'}, {max:125,label:'65+'}
] as const;
export function publicAthleteDetails(details:AthleteDetails){
 const age=details.shareAgeRange?details.age:null;
 return {
  publicAgeRange:age===null?undefined:ageRanges.find(range=>age<=range.max)?.label,
  publicGender:details.shareGender&&details.gender!=='Prefer not to say'
   ?(details.gender==='Self-describe'?details.genderDescription:details.gender)||undefined:undefined,
  publicPronouns:details.sharePronouns?details.pronouns||undefined:undefined,
  publicInstagramUrl:details.shareInstagram?details.instagramUrl||undefined:undefined,
  publicStravaUrl:details.shareStrava?details.stravaUrl||undefined:undefined
 };
}
export function publicAthleteProfile(profile:Profile,details:AthleteDetails){
 return {...profile,photoUrl:details.sharePhoto?profile.photoUrl:'',
  bio:details.shareBio?profile.bio:'',location:details.shareCity?profile.location:'',
  level:details.shareLevel?profile.level:''};
}
export function athleteIdentityError(details:AthleteDetails){
 if(details.age===null||!Number.isInteger(details.age)||details.age<1||details.age>125)return 'Enter your age in years.';
 if(!details.gender)return 'Choose a response for gender.';
 if(details.gender==='Self-describe'&&!details.genderDescription.trim())return 'Describe your gender or choose another response.';
 return '';
}
export const athleteDraftSchema=profileDraftSchema.extend({bio:z.string().trim().max(300).default('')});
export const suggestionSchema=z.object({tag:z.enum(tagCatalog).refine(tag=>tag!=='Vegan'&&tag!=='Vegetarian'),reason:z.string().trim().min(1).max(220)});
export type TagSuggestion=z.infer<typeof suggestionSchema>;
export const importStages=['fetching','metrics','analyzing','preparing'] as const;
export type InstagramStage='idle'|'denied'|'revoked'|'ready'|'partial'|'insufficient'|'failed'|typeof importStages[number];
export interface InstagramStatus {mode:'off'|'synthetic'|'live';stage:InstagramStage;suggestions:TagSuggestion[];retry:boolean;connected:boolean;synthetic:boolean}
