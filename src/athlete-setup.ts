import {z} from 'zod';
import {profileDraftSchema, tagCatalog, url} from './domain.ts';

export const athleteGenders=['Woman','Man','Non-binary','Self-describe'] as const;
export const expectedSupport=['Pay','Equipment','Competition support','Access to services'] as const;
const socialLink=(domains:string[])=>url.refine(value=>!value||domains.includes(URL.parse(value)?.hostname??''),'Enter a link to this platform');
export const athleteDetailsSchema=z.object({
 age:z.number().int().min(1).max(125).nullable().default(null),
 gender:z.enum([...athleteGenders,'']).default(''),
 genderDescription:z.string().trim().max(100).default(''),
 pronouns:z.string().trim().max(60).default(''),
 sharePronouns:z.boolean().default(false),
 expected:z.array(z.enum(expectedSupport)).max(expectedSupport.length).default([]),
 paidOnly:z.boolean().default(false),
 instagramUrl:socialLink(['instagram.com','www.instagram.com']).default(''),
 stravaUrl:socialLink(['strava.com','www.strava.com']).default('')
}).transform(details=>({...details,genderDescription:details.gender==='Self-describe'?details.genderDescription:''}));
export type AthleteDetails=z.output<typeof athleteDetailsSchema>;
export const emptyAthleteDetails=()=>athleteDetailsSchema.parse({});
export const athleteDraftSchema=profileDraftSchema.extend({bio:z.string().trim().max(300).default('')});
export const suggestionSchema=z.object({tag:z.enum(tagCatalog).refine(tag=>tag!=='Vegan'&&tag!=='Vegetarian'),reason:z.string().trim().min(1).max(220)});
export type TagSuggestion=z.infer<typeof suggestionSchema>;
export const importStages=['fetching','metrics','analyzing','preparing'] as const;
export type InstagramStage='idle'|'denied'|'revoked'|'ready'|'partial'|'insufficient'|'failed'|typeof importStages[number];
export interface InstagramStatus {mode:'off'|'synthetic'|'live';stage:InstagramStage;suggestions:TagSuggestion[];retry:boolean;connected:boolean;synthetic:boolean}
