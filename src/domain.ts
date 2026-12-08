import { z } from 'zod';

export const sports = ['Trail running','Road running','Triathlon','Cycling','Swimming','Ultra trail','Climbing'] as const;
export const offerTypes = ['Ambassador','Content','Event Appearance','Athlete Sponsorship','Affiliate Program'] as const;
const offerTypeLabels = {
 Ambassador:'Brand Ambassador', Content:'Content Creation', 'Event Appearance':'Event Appearance',
 'Athlete Sponsorship':'Athlete Sponsorship', 'Affiliate Program':'Affiliate Program'
} satisfies Record<typeof offerTypes[number],string>;
export const isOfferType = (type:string):type is typeof offerTypes[number] => Object.hasOwn(offerTypeLabels,type);
export const offerTypeLabel = (type:string) => isOfferType(type)?offerTypeLabels[type]:type;
export const compensationOptions = ['Fixed Pay','Product Included','Commission','Discount','Covered Expenses'] as const;
export type Compensation = typeof compensationOptions[number];
export function isActiveOffer(offer:Pick<Offer,'status'|'deadline'>,today=new Date().toISOString().slice(0,10)){
 return offer.status==='published'&&offer.deadline>=today;
}
export function matchingBrandIds(offers:readonly Pick<Offer,'brandId'|'status'|'deadline'|'type'|'compensation'>[],types:readonly string[],compensations:readonly string[],today=new Date().toISOString().slice(0,10)){
 return new Set(offers.filter(offer=>isActiveOffer(offer,today)
  &&(!types.length||(isOfferType(offer.type)&&types.includes(offer.type)))
  &&(!compensations.length||offer.compensation.some(value=>compensations.includes(value)))).map(offer=>offer.brandId));
}
export function normalizePreferences(preferences:string[]){
 return [...new Set(preferences.map(type=>type==='Event'?'Event Appearance':type==='Sponsorship'?'Athlete Sponsorship':type))];
}
export const preferenceLabel = (type:string) => type==='Product'?'Product Included':offerTypeLabel(normalizePreferences([type])[0]);
export const values = ['Sustainability','Community','Performance',"Women’s sport",'Adventure','Inclusion','Grassroots sport'];
export const tagCatalog=[...sports,'Vegan','Vegetarian','Sustainability','Community','Adventure','Women in sport','Strength training','Mobility','Recovery','Wellbeing','Plant-based recipes'] as const;
const optionalText=z.string().trim().max(300).default('');
const text = z.string().trim().min(1).max(300);
const long = z.string().trim().min(1).max(6000);
export const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s => !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s, 'Use a valid date');
export const url = z.string().trim().max(1000).refine(v => !v || /^https?:\/\//i.test(v) && URL.canParse(v), 'Use an http or https URL');
export const profileSchema = z.object({
 headline: optionalText, location: optionalText, region: text, bio: z.string().trim().max(6000).default(''), sports: z.array(text).min(1).max(12), values: z.array(text).min(1).max(12),
 website: url, contact: optionalText, availability: optionalText, lookingFor: z.array(text).min(1).max(8),
 socials: z.array(z.object({network:text,handle:text,url,followers:z.number().int().min(0).max(1e9),engagement:z.number().min(0).max(100)})).max(8),
 audience: z.string().max(1000), training: z.string().max(1500),
 competitions: z.array(z.object({year:z.number().int().min(1950).max(2100),name:text,result:text,url,sport:z.string().max(100).optional()})).max(40),
 experience: z.array(z.object({name:text,role:text,period:text,description:z.string().max(2000)})).max(20),
 tags:z.array(z.enum(tagCatalog)).max(12).default([]),photoUrl:z.union([url,z.string().regex(/^\/api\/athlete-photo\/[a-f0-9-]{36}$/)]).default(''),
 sector: z.string().max(300), teamSize: z.string().max(100), level: z.string().max(100)
});
export const profileDraftSchema=profileSchema.extend({region:z.string().trim().max(300),sports:z.array(text).max(12),values:z.array(text).max(12),lookingFor:z.array(text).max(8)});
export function emptyProfile(){return profileDraftSchema.parse({headline:'',location:'',region:'',bio:'',sports:[],values:[],website:'',contact:'',availability:'',lookingFor:[],socials:[],audience:'',training:'',competitions:[],experience:[],sector:'',teamSize:'',level:''});}
export type Profile = z.infer<typeof profileSchema>;
export interface DemoIndexEvaluation {kind:'synthetic-example';score:number;dimensions:Record<'TPI'|'API'|'SPI',{score:number;note:string}>;source:string}
export interface Person {id:string;name:string;role:'athlete'|'brand';profile:Profile;index?:DemoIndexEvaluation;publicAgeRange?:string;publicGender?:string;publicPronouns?:string;publicInstagramUrl?:string;publicStravaUrl?:string;saved?:boolean;views?:number}
export interface User extends Person {email:string;athleteDetails?:import('./athlete-setup.ts').AthleteDetails;athleteStep?:number;onboarding?:{step:number;complete:boolean}}
export const searchText=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
export const offerSchema = z.object({title:text,description:long,sport:z.enum([...sports,'Any endurance']),region:text,values:z.array(text).min(1).max(12),type:z.enum(offerTypes),compensation:z.array(z.enum(compensationOptions)).max(compensationOptions.length).transform(items=>[...new Set(items)]).optional(),budget:z.number().min(0).max(1e8),deadline:date,startDate:date,endDate:date,deliverables:long,status:z.enum(['draft','published','closed'])}).refine(v=>v.startDate<=v.endDate,{message:'End date must follow start date',path:['endDate']}).refine(v=>v.deadline<=v.endDate,{message:'Deadline must be before the end date',path:['deadline']});
export type OfferInput = Omit<z.infer<typeof offerSchema>,'compensation'>&{compensation:Compensation[]};
export interface Offer extends OfferInput {id:string;brandId:string;brandName:string;brandProfile:Profile;createdAt:string;applicationCount:number;myApplicationId?:string;myStatus?:string;match?:Match}
export interface Match {score:number;factors:{label:string;points:number;maximum:number;reason:string}[];source:string}
export function hasOfferFitData(profile:Partial<Profile>){
 return !!profile.region?.trim()&&[profile.sports,profile.values,profile.lookingFor].every(items=>Array.isArray(items)&&items.length>0&&items.every(v=>typeof v==='string'&&!!v.trim()));
}
export function offerFit(profile:Profile,offer:Pick<Offer,'sport'|'region'|'values'|'type'>):Match|undefined{
 return hasOfferFitData(profile)?compatibility(profile,offer):undefined;
}
export function compareOfferFit(a?:Match,b?:Match){return !a?(b?1:0):!b?-1:b.score-a.score;}
// Match the existing Score component thresholds; this is offer fit, never an athlete Index.
export function offerFitLabel(match?:Match){return match?`${match.score>=80?'Strong fit':match.score>=60?'Moderate fit':'Limited fit'} · ${match.score}%`:'Not enough profile data';}
export function compatibility(profile:Profile, offer:Pick<Offer,'sport'|'region'|'values'|'type'>):Match {
 const sport = offer.sport==='Any endurance'||profile.sports.includes(offer.sport);
 const region = offer.region.toLowerCase()==='anywhere'||profile.region.toLowerCase()===offer.region.toLowerCase();
 const shared=offer.values.filter(v=>profile.values.includes(v));
 const preferred=normalizePreferences(profile.lookingFor).includes(offer.type);
 const factors=[{label:'Sport',points:sport?40:0,maximum:40,reason:`${sport?'Sport matches':'Sport does not match'}: athlete lists ${profile.sports.join(', ')}; the offer requests ${offer.sport}.`},
 {label:'Region',points:region?25:0,maximum:25,reason:`${region?'Location matches':'Location differs'}: athlete region is ${profile.region}; the offer region is ${offer.region}.`},
 {label:'Shared values',points:Math.round(20*shared.length/Math.max(1,offer.values.length)),maximum:20,reason:shared.length?shared.join(' · '):'No shared values declared.'},
 {label:'Collaboration type',points:preferred?15:0,maximum:15,reason:preferred?'This is a preferred collaboration type.':'This type is not a declared preference.'}];
 return {score:factors.reduce((s,f)=>s+f.points,0),factors,source:'Rule-based fit · declared synthetic profiles · not a VTX Index or a performance prediction'};
}
export const statusLabels:Record<string,string>={submitted:'Submitted',reviewing:'In review',shortlisted:'Selected',negotiating:'Selection pending',proposed:'Selection pending',accepted:'Collaboration opened',rejected:'Rejected',withdrawn:'Withdrawn',pending:'Pending',active:'Active',completed:'Completed',published:'Published',draft:'Draft',closed:'Closed',approved:'Completed',changes_requested:'Changes requested'};

export const deliverableStates=['pending','submitted','changes_requested','approved'] as const;
export const deliverableLabels:Record<string,string>={pending:'Pending',submitted:'Submitted for review',changes_requested:'Changes requested',approved:'Approved'};
export function deliverableNextStep(status:string,brand:boolean){return brand?(status==='submitted'?'Review the evidence and approve or request changes.':status==='changes_requested'?'Coordinate the requested changes with the athlete.':status==='approved'?'Approved. No further review needed.':'Await evidence or update the task with the athlete.'):(status==='submitted'?'The brand is reviewing your evidence.':status==='changes_requested'?'Coordinate the requested changes with the brand.':status==='approved'?'Approved by the brand.':'Coordinate the evidence and deadline with the brand.');}
export function offerSupport(offer:{type:string;budget:number;compensation?:Compensation[]}){if(offer.compensation?.length)return {label:'Declared support value (EUR)',note:'The declared value covers the listed support. Confirm the amounts and terms with the brand.'};return {label:offer.type==='Product'?'Estimated product value (EUR)':'Declared support value (EUR)',note:offer.type==='Product'?'Product support; this is an estimated value, not a cash payment.':'The brief does not separate cash, equipment and expenses. This value is not a confirmed cash payment; confirm the support mix with the brand.'};}
