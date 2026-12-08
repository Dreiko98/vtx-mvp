import express, {type Request, type Response, type NextFunction} from 'express';
import helmet from 'helmet';
import multer from 'multer';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { all, hashToken, id, one, run, transaction, verifyPassword, passwordHash, type DB } from './db.ts';
import {canSubmitDeliverable} from '../src/delivery.ts';
import {evidenceFile,evidenceLimits} from './delivery-files.ts';
import {demoIndex} from './demo-index.ts';
import {athleteDetailsSchema,athleteDraftSchema,emptyAthleteDetails,athleteIdentityError,publicAthleteDetails,publicAthleteProfile,type AthleteDetails} from '../src/athlete-setup.ts';
import {createInstagram} from './instagram.ts';
import { offerFit, date, offerSchema, profileSchema, profileDraftSchema, emptyProfile, url } from '../src/domain.ts';

class HttpError extends Error {constructor(public status:number,message:string){super(message);}}
function check(condition:unknown,status:number,message:string):asserts condition{if(!condition)throw new HttpError(status,message);}
const json=(v:string)=>JSON.parse(v);
const today=()=>new Date().toISOString().slice(0,10);
type AuthRequest=Request & {user:Record<string,any>;session:Record<string,any>};
const short=z.string().trim().min(1).max(300);
const long=z.string().trim().min(1).max(6000);
const money=z.number().min(0).max(1e8);
const collaborationSchema=z.object({startDate:date,endDate:date,terms:long,reviewDate:date.nullable().default(null),amount:money.nullable().default(null)}).refine(v=>v.startDate<=v.endDate,'End date must follow start date').refine(v=>!v.reviewDate||v.reviewDate>=v.startDate,'Review must not precede the start');
const taskSchema=z.object({title:short,description:long,due:date,status:z.enum(['pending','submitted','changes_requested','approved']).default('pending'),evidenceUrl:url.default(''),note:z.string().trim().max(2000).default('')});
const evidenceRequired=(status:string)=>status==='submitted'||status==='approved';

export function createApp(db:DB,options:{origin?:string;secureCookie?:boolean}={}){
 const athleteSetup=(uid:string)=>one(db,'SELECT step,preferences FROM athlete_setup WHERE user_id=?',uid);
 const detailsOf=(setup:ReturnType<typeof athleteSetup>):AthleteDetails=>setup?athleteDetailsSchema.parse(json(setup.preferences)):emptyAthleteDetails();
 const person=(row:Record<string,any>,own=false)=>{
  const athlete=row.role==='athlete',details=athlete?detailsOf(athleteSetup(row.id)):undefined;
  const profile={tags:[],photoUrl:'',...json(row.profile)};
  return {id:row.id,name:row.name,role:row.role,profile:details&&!own?publicAthleteProfile(profile,details):profile,index:athlete?demoIndex(db,row.id):undefined,
   ...(details?publicAthleteDetails(details):{})};
 };
 const authUser=(row:Record<string,any>)=>{
  const setup=row.role==='athlete'?athleteSetup(row.id):undefined;
  return {...person(row,true),email:row.email,onboarding:{step:row.onboarding_step,complete:!!row.onboarding_complete},
   athleteStep:row.role==='athlete'?Math.min(setup?.step??1,3):undefined,athleteDetails:row.role==='athlete'?detailsOf(setup):undefined};
 };
 const app=express(); const origin=options.origin||'http://127.0.0.1:3000';
 const instagram=createInstagram(db,origin);
 app.disable('x-powered-by');
 app.use(helmet({contentSecurityPolicy:false}));
 app.use('/api',(_req,res,next)=>{res.set('Cache-Control','no-store');next();});
 app.use(express.json({limit:'100kb'}));
 app.post('/api/instagram/deauthorize',express.urlencoded({extended:false,limit:'8kb'}),(req,res)=>{
  check(instagram.deauthorize(req.body?.signed_request),400,'Invalid Instagram deauthorization.');
  res.sendStatus(200);
 });
 app.use('/api',(req,res,next)=>{
  if(!['GET','HEAD','OPTIONS'].includes(req.method)){
   if(req.get('origin')!==origin)return res.status(403).json({error:'Request origin is not allowed.'});
  }
  next();
 });
 const attempts=new Map<string,{count:number;until:number}>();
 function issueSession(req:Request,res:Response,user:Record<string,any>,status=200){
  const now=Date.now(),token=randomBytes(32).toString('hex'),csrf=randomBytes(32).toString('hex');
  run(db,'DELETE FROM sessions WHERE expires_at < ?',now);
  const previous=req.headers.cookie?.match(/(?:^|;\s*)vtx_session=([a-f0-9]{64})(?:;|$)/)?.[1];
  if(previous)run(db,'DELETE FROM sessions WHERE token_hash=?',hashToken(previous));
  const digest=hashToken(token);run(db,'INSERT INTO sessions(token_hash,user_id,csrf,expires_at) VALUES (?,?,?,?)',digest,user.id,csrf,now+7*86400000);
  res.cookie('vtx_session',token,{httpOnly:true,sameSite:'lax',secure:options.secureCookie||false,maxAge:7*86400000,path:'/'});
  res.status(status).json({user:authUser(user),csrf,animationKey:digest.slice(0,20)});
 }
 const registrations=new Map<string,{count:number;until:number}>();
 app.post('/api/auth/register',(req,res)=>{
  const now=Date.now(),key=req.ip||'local';let attempt=registrations.get(key);
  if(!attempt||attempt.until<now){attempt={count:0,until:now+15*60*1000};registrations.set(key,attempt);}
  check(attempt.count<10,429,'Too many registration attempts. Try again in 15 minutes.');attempt.count++;
  const d=z.object({role:z.enum(['athlete','brand']),name:short,email:z.email().max(254),password:z.string().min(10).max(128)}).parse(req.body);
  const email=d.email.toLowerCase();check(!email.endsWith('@vtx.test'),422,'This domain is reserved for demo accounts. Use your own email.');
  check(!one(db,'SELECT id FROM users WHERE email=?',email),409,'An account with this email already exists. Sign in instead.');
  const uid=id();run(db,'INSERT INTO users(id,email,password_hash,role,name,profile,onboarding_step,onboarding_complete) VALUES (?,?,?,?,?,?,?,?)',uid,email,passwordHash(d.password),d.role,d.name,JSON.stringify(emptyProfile()),1,0);
  issueSession(req,res,one(db,'SELECT * FROM users WHERE id=?',uid)!,201);
 });
 app.post('/api/auth/login',(req,res)=>{
  const key=req.ip||'local'; const now=Date.now(); let attempt=attempts.get(key);
  if(!attempt||attempt.until<now){attempt={count:0,until:now+15*60*1000};attempts.set(key,attempt);}
  check(attempt.count<20,429,'Too many sign-in attempts. Try again in 15 minutes.'); attempt.count++;
  const data=z.object({email:z.email().max(254),password:z.string().min(1).max(200),role:z.enum(['athlete','brand']).optional()}).parse(req.body);
  const user=one(db,'SELECT * FROM users WHERE email=?',data.email.toLowerCase());
  // Use a real stored hash even on unknown accounts to avoid a fast missing-user path.
  const fallback=one(db,'SELECT password_hash FROM users LIMIT 1');
  const valid=(user||fallback)&&verifyPassword(data.password,(user||fallback)!.password_hash);
  check(user&&valid,401,'Email or password is incorrect.');
  check(!data.role||user.role===data.role,403,'This account belongs to a different role. Choose its account type and try again.');
  attempts.delete(key);
  issueSession(req,res,user);
 });
 app.use('/api',(request,res,next)=>{
  const req=request as AuthRequest;
  const token=req.headers.cookie?.match(/(?:^|;\s*)vtx_session=([a-f0-9]{64})(?:;|$)/)?.[1];
  const session=token?one(db,'SELECT * FROM sessions WHERE token_hash=? AND expires_at>?',hashToken(token),Date.now()):undefined;
  if(!session)return res.status(401).json({error:'Please sign in to continue.'});
  req.session=session;req.user=one(db,'SELECT * FROM users WHERE id=?',session.user_id)!;
  if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.get('x-csrf-token')!==session.csrf)return res.status(403).json({error:'Your session needs to be refreshed. Please reload.'});
  next();
 });
 const route=(method:'get'|'post'|'patch'|'put'|'delete',path:string,handler:(req:AuthRequest,res:Response)=>any)=>app[method](path,(req,res)=>handler(req as AuthRequest,res));
 const role=(req:AuthRequest,r:string)=>check(req.user.role===r,403,'This action is not available for your account.');
 const event=(aid:string,actor:string,status:string,note:string)=>run(db,'INSERT INTO application_events(id,application_id,actor_id,status,note) VALUES (?,?,?,?,?)',id(),aid,actor,status,note);
 function application(req:AuthRequest,aid:string){
  const a=one(db,`SELECT a.*,o.brand_id,o.title AS offer_title,o.status AS offer_status,o.budget,o.deliverables AS offer_deliverables,o.start_date,o.end_date,o.type,ath.name AS athlete_name,b.name AS brand_name,ath.profile AS athlete_profile,b.profile AS brand_profile FROM applications a JOIN offers o ON o.id=a.offer_id JOIN users ath ON ath.id=a.athlete_id JOIN users b ON b.id=o.brand_id WHERE a.id=? AND (a.athlete_id=? OR o.brand_id=?)`,aid,req.user.id,req.user.id);
  check(a,404,'Application not found.');return a;
 }
 function sponsorship(req:AuthRequest,sid:string){
  const s=one(db,`SELECT s.id,s.application_id,s.status,s.paid,s.payment_note,s.created_at,
   COALESCE(s.start_date,p.start_date) AS start_date,COALESCE(s.end_date,p.end_date) AS end_date,
   COALESCE(s.operational_terms,p.terms) AS terms,s.review_date,CASE WHEN s.operational_terms IS NULL THEN p.value ELSE s.amount END AS value,
   a.athlete_id,o.brand_id,o.title AS offer_title,o.type,ath.name AS athlete_name,b.name AS brand_name
   FROM sponsorships s JOIN proposals p ON p.id=s.proposal_id JOIN applications a ON a.id=s.application_id JOIN offers o ON o.id=a.offer_id JOIN users ath ON ath.id=a.athlete_id JOIN users b ON b.id=o.brand_id WHERE s.id=? AND (a.athlete_id=? OR o.brand_id=?)`,sid,req.user.id,req.user.id);
  check(s,404,'Sponsorship not found.');return s;
 }
 function offerRow(req:AuthRequest,o:Record<string,any>){
  const own=o.brand_id===req.user.id;
  const mine=one(db,'SELECT id,status FROM applications WHERE offer_id=? AND athlete_id=?',o.id,req.user.id);
  return {id:o.id,brandId:o.brand_id,brandName:o.brand_name,brandProfile:json(o.brand_profile),title:o.title,description:o.description,sport:o.sport,region:o.region,values:json(o.values_json),type:o.type,compensation:json(o.compensation_json),budget:o.budget,deadline:o.deadline,startDate:o.start_date,endDate:o.end_date,deliverables:o.deliverables,status:o.status,createdAt:o.created_at,
   applicationCount:own?Number(one(db,'SELECT COUNT(*) AS n FROM applications WHERE offer_id=?',o.id)!.n):0,myApplicationId:mine?.id,myStatus:mine?.status,
   match:req.user.role==='athlete'?offerFit(json(req.user.profile),{sport:o.sport,region:o.region,values:json(o.values_json),type:o.type}):undefined};
 }
 route('get','/api/auth/me',(req,res)=>res.json({user:authUser(req.user),csrf:req.session.csrf,animationKey:req.session.token_hash.slice(0,20)}));
 route('post','/api/auth/logout',(req,res)=>{run(db,'DELETE FROM sessions WHERE token_hash=?',req.session.token_hash);res.clearCookie('vtx_session',{path:'/'});res.json({ok:true});});
 const athleteSetupInput=z.object({step:z.number().int().min(1).max(3),name:short,profile:profileDraftSchema,details:athleteDetailsSchema,complete:z.boolean().default(false)});
 function validatePhoto(uid:string,photoUrl:string){
  if(photoUrl.startsWith('/api/athlete-photo/'))check(one(db,'SELECT 1 FROM athlete_photos WHERE id=? AND user_id=?',photoUrl.split('/').at(-1)!,uid),422,'Choose a photo uploaded to your account.');
 }
 function discardOtherPhotos(uid:string,photoUrl:string){
  const keep=photoUrl.startsWith('/api/athlete-photo/')?photoUrl.split('/').at(-1)!:'';
  run(db,'DELETE FROM athlete_photos WHERE user_id=? AND id<>?',uid,keep);
 }
 function saveAthleteDetails(uid:string,step:number,details:AthleteDetails){
  run(db,`INSERT INTO athlete_setup(user_id,step,preferences) VALUES (?,?,?)
   ON CONFLICT(user_id) DO UPDATE SET step=excluded.step,preferences=excluded.preferences`,uid,step,JSON.stringify(details));
 }
 route('put','/api/athlete-setup',(req,res)=>{
  role(req,'athlete');
  check(!req.user.onboarding_complete,409,'Manage your published profile from Profile.');
  const d=athleteSetupInput.parse(req.body);
  if(d.profile.bio!==json(req.user.profile).bio)athleteDraftSchema.parse(d.profile);
  if(d.complete){
   const identityError=athleteIdentityError(d.details);
   check(!identityError,422,identityError);
   check(d.profile.sports.length&&d.profile.region,422,'Choose a sport and enter your country or region before publishing.');
  }
  validatePhoto(req.user.id,d.profile.photoUrl);
  transaction(db,()=>{
   saveAthleteDetails(req.user.id,d.step,d.details);
   run(db,'UPDATE users SET name=?,profile=?,onboarding_complete=? WHERE id=?',d.name,JSON.stringify(d.profile),Number(d.complete),req.user.id);
   discardOtherPhotos(req.user.id,d.profile.photoUrl);
  });
  res.json({ok:true});
 });
 const photoUpload=multer({storage:multer.memoryStorage(),limits:{fileSize:2*1024*1024,files:1,fields:0,parts:2}}).single('photo');
 app.post('/api/athlete-photo',(request,res,next)=>{
  const req=request as AuthRequest;role(req,'athlete');photoUpload(req,res,error=>{
   if(error){next(new HttpError(422,error.code==='LIMIT_FILE_SIZE'?'Choose a photo no larger than 2 MB.':'The photo could not be uploaded.'));return;}
   try{
    check(req.file,422,'Choose a JPEG or PNG photo.');
    const format=evidenceFile(req.file);
    check(format&&(format.mime==='image/jpeg'||format.mime==='image/png'),422,'Choose a JPEG or PNG photo.');
    const photoId=id();
    transaction(db,()=>{
     discardOtherPhotos(req.user.id,json(req.user.profile).photoUrl||'');
     run(db,'INSERT INTO athlete_photos(id,user_id,mime,bytes) VALUES (?,?,?,?)',photoId,req.user.id,format.mime,req.file!.buffer);
    });
    res.json({url:'/api/athlete-photo/'+photoId});
   }catch(error){next(error);}
  });
 });
 route('get','/api/athlete-photo/:id',(req,res)=>{
  const uid=String(req.params.id),photo=one(db,`SELECT p.mime,p.bytes FROM athlete_photos p JOIN users u ON u.id=p.user_id LEFT JOIN athlete_setup setup ON setup.user_id=u.id
   WHERE p.id=? AND (u.id=? OR (?='brand' AND u.onboarding_complete=1 AND COALESCE(json_extract(setup.preferences,'$.sharePhoto'),1)=1 AND json_extract(u.profile,'$.photoUrl')=?))`,uid,req.user.id,req.user.role,'/api/athlete-photo/'+uid);
  check(photo,404,'Photo not found.');
  res.type(photo.mime).send(Buffer.from(photo.bytes));
 });
 route('get','/api/instagram',(req,res)=>{role(req,'athlete');res.json(instagram.status(req.user.id));});
 route('post','/api/instagram/start',(req,res)=>{
  role(req,'athlete');
  const d=z.object({returnTo:z.enum(['/onboarding','/profile']),scenario:z.string().optional()}).parse(req.body);
  const target=instagram.start(req.user.id,req.session.token_hash,d.returnTo,d.scenario);
  check(target,409,'Instagram connection is unavailable or an import is already in progress.');
  res.json(target);
 });
 route('get','/api/instagram/callback',async(req,res)=>{
  role(req,'athlete');
  const d=z.object({state:z.string(),code:z.string().optional(),error:z.string().optional()}).parse(req.query);
  const target=await instagram.finish(req.user.id,req.session.token_hash,d.state,d.code||'',!!d.error);
  check(target,400,'This Instagram authorization has expired. Return to VTX to reconnect.');
  res.redirect(303,target);
 });
 route('post','/api/instagram/retry',(req,res)=>{
  role(req,'athlete');check(instagram.retry(req.user.id),409,'Reconnect Instagram to retry.');
  res.json(instagram.status(req.user.id));
 });
 route('delete','/api/instagram',(req,res)=>{role(req,'athlete');instagram.disconnect(req.user.id);res.json(instagram.status(req.user.id));});
 route('put','/api/onboarding',(req,res)=>{
  role(req,'brand');
  const d=z.object({step:z.number().int().min(1).max(3),profile:profileDraftSchema,complete:z.boolean().default(false)}).parse(req.body);
  if(d.complete){profileSchema.parse(d.profile);if(req.user.role==='brand')check(!!d.profile.sector.trim(),422,'Add your brand sector.');}
  run(db,'UPDATE users SET profile=?,onboarding_step=?,onboarding_complete=? WHERE id=?',JSON.stringify(d.profile),d.complete?3:d.step,Number(d.complete),req.user.id);
  res.json({ok:true});
 });
 route('put','/api/profile',(req,res)=>{
  const profile=req.user.role==='athlete'?profileDraftSchema:profileSchema;
  const data=z.object({name:short,profile,athleteDetails:athleteDetailsSchema.optional()}).parse(req.body);
  if(req.user.role==='athlete'&&data.profile.bio!==json(req.user.profile).bio)athleteDraftSchema.parse(data.profile);
  if(req.user.role==='athlete'&&req.user.onboarding_complete)check(data.profile.sports.length&&data.profile.region,422,'Choose a sport and enter your country or region.');
  validatePhoto(req.user.id,data.profile.photoUrl);
  transaction(db,()=>{
   run(db,'UPDATE users SET name=?,profile=? WHERE id=?',data.name,JSON.stringify(data.profile),req.user.id);
   if(req.user.role==='athlete'){
    if(data.athleteDetails)saveAthleteDetails(req.user.id,Math.min(athleteSetup(req.user.id)?.step??3,3),data.athleteDetails);
    discardOtherPhotos(req.user.id,data.profile.photoUrl);
   }
  });
  res.json({ok:true});
 });
 route('get','/api/people',(req,res)=>{
  const people=all(db,'SELECT id,name,role,profile FROM users WHERE role<>? AND onboarding_complete=1 ORDER BY name',req.user.role);
  res.json(people.map(p=>({...person(p),saved:!!one(db,'SELECT 1 FROM saved_profiles WHERE user_id=? AND target_id=?',req.user.id,p.id)})));
 });
 route('get','/api/people/:id',(req,res)=>{
  const p=one(db,'SELECT id,name,role,profile FROM users WHERE id=? AND (role<>? OR id=?) AND (onboarding_complete=1 OR id=?)',String(req.params.id),req.user.role,req.user.id,req.user.id);check(p,404,'Profile not found.');res.json(person(p,p.id===req.user.id));
 });
 route('post','/api/people/:id/view',(req,res)=>{
  const p=one(db,'SELECT id FROM users WHERE id=? AND role<>? AND onboarding_complete=1',String(req.params.id),req.user.role);check(p,404,'Profile not found.');
  run(db,'INSERT OR IGNORE INTO profile_views(viewer_id,target_id,date) VALUES (?,?,?)',req.user.id,p.id,today());res.json({ok:true});
 });
 route('post','/api/people/:id/save',(req,res)=>{
  const p=one(db,'SELECT id FROM users WHERE id=? AND role<>? AND onboarding_complete=1',String(req.params.id),req.user.role);check(p,404,'Profile not found.');
  const {saved}=z.object({saved:z.boolean()}).parse(req.body);
  if(saved)run(db,'INSERT OR IGNORE INTO saved_profiles(user_id,target_id) VALUES (?,?)',req.user.id,p.id);else run(db,'DELETE FROM saved_profiles WHERE user_id=? AND target_id=?',req.user.id,p.id);
  res.json({ok:true});
 });
 route('get','/api/offers',(req,res)=>{
  const rows=all(db,`SELECT o.*,u.name AS brand_name,u.profile AS brand_profile FROM offers o JOIN users u ON u.id=o.brand_id WHERE ${req.user.role==='brand'?'o.brand_id=?':"o.status IN ('published','closed')"} ORDER BY o.created_at DESC,o.id`,...(req.user.role==='brand'?[req.user.id]:[]));
  res.json(rows.map(o=>offerRow(req,o)));
 });
 route('post','/api/offers',(req,res)=>{
  role(req,'brand');const d=offerSchema.parse(req.body);check(d.status!=='published'||d.deadline>=today(),422,'Choose a future application deadline.');const oid=id();
  run(db,'INSERT INTO offers(id,brand_id,title,description,sport,region,values_json,type,compensation_json,budget,deadline,start_date,end_date,deliverables,status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',oid,req.user.id,d.title,d.description,d.sport,d.region,JSON.stringify(d.values),d.type,JSON.stringify(d.compensation??[]),d.budget,d.deadline,d.startDate,d.endDate,d.deliverables,d.status);res.status(201).json({id:oid});
 });
 route('put','/api/offers/:id',(req,res)=>{
  role(req,'brand');const o=one(db,'SELECT * FROM offers WHERE id=? AND brand_id=?',String(req.params.id),req.user.id);check(o,404,'Offer not found.');
  const d=offerSchema.parse(req.body);
  check(d.status!=='published'||d.deadline>=today()||(o.status==='published'&&d.deadline===o.deadline),422,'Choose a future application deadline.');
  run(db,'UPDATE offers SET title=?,description=?,sport=?,region=?,values_json=?,type=?,compensation_json=?,budget=?,deadline=?,start_date=?,end_date=?,deliverables=?,status=? WHERE id=?',d.title,d.description,d.sport,d.region,JSON.stringify(d.values),d.type,d.compensation===undefined?o.compensation_json:JSON.stringify(d.compensation),d.budget,d.deadline,d.startDate,d.endDate,d.deliverables,d.status,o.id);res.json({ok:true});
 });
 route('post','/api/offers/:id/apply',(req,res)=>{
  role(req,'athlete');const {motivation}=z.object({motivation:long}).parse(req.body);
  const o=one(db,"SELECT * FROM offers WHERE id=? AND status='published'",String(req.params.id));check(o,404,'Open offer not found.');check(o.deadline>=today(),409,'This application deadline has passed.');
  check(!one(db,'SELECT id FROM applications WHERE offer_id=? AND athlete_id=?',o.id,req.user.id),409,'You have already applied to this offer.');
  const aid=id();transaction(db,()=>{run(db,'INSERT INTO applications(id,offer_id,athlete_id,motivation,status) VALUES (?,?,?,?,?)',aid,o.id,req.user.id,motivation,'submitted');event(aid,req.user.id,'submitted','Application submitted.');});res.status(201).json({id:aid});
 });
 route('get','/api/applications',(req,res)=>{
  res.json(all(db,`SELECT a.*,o.title AS offer_title,o.brand_id,o.type,ath.name AS athlete_name,b.name AS brand_name,
   (SELECT COUNT(*) FROM messages m WHERE m.application_id=a.id AND m.sender_id<>? AND m.read_at IS NULL) AS unread,
   (SELECT text FROM messages m WHERE m.application_id=a.id ORDER BY created_at DESC,rowid DESC LIMIT 1) AS last_message,
   COALESCE((SELECT MAX(created_at) FROM messages m WHERE m.application_id=a.id),a.created_at) AS updated_at
   FROM applications a JOIN offers o ON o.id=a.offer_id JOIN users ath ON ath.id=a.athlete_id JOIN users b ON b.id=o.brand_id WHERE a.athlete_id=? OR o.brand_id=? ORDER BY updated_at DESC`,req.user.id,req.user.id,req.user.id));
 });
 route('get','/api/applications/:id',(req,res)=>{
  const a=application(req,String(req.params.id));
  const offer=one(db,'SELECT * FROM offers WHERE id=?',a.offer_id)!;
  const {budget:omittedBudget,offer_deliverables:omittedDeliverables,...safe}=a;
  const details=detailsOf(athleteSetup(a.athlete_id)),athleteProfile=json(a.athlete_profile);
  res.json({...safe,athleteIndex:demoIndex(db,a.athlete_id),athlete_profile:req.user.role==='brand'?publicAthleteProfile(athleteProfile,details):athleteProfile,
   athletePublicDetails:publicAthleteDetails(details),brand_profile:json(a.brand_profile),
   offerFit:offerFit(json(a.athlete_profile),{sport:offer.sport,region:offer.region,values:json(offer.values_json),type:offer.type}),
   events:all(db,'SELECT e.id,e.status,e.created_at,u.name AS actor_name FROM application_events e JOIN users u ON u.id=e.actor_id WHERE application_id=? ORDER BY e.created_at,e.rowid',a.id),
   sponsorshipId:one(db,'SELECT id FROM sponsorships WHERE application_id=?',a.id)?.id});
 });
 route('patch','/api/applications/:id/status',(req,res)=>{
  const a=application(req,String(req.params.id));const d=z.object({status:z.enum(['reviewing','shortlisted','rejected','withdrawn']),note:z.string().trim().max(2000).default('')}).parse(req.body);
  check(!['accepted','rejected','withdrawn'].includes(a.status),409,'This application is already closed.');
  if(req.user.role==='athlete')check(d.status==='withdrawn',403,'Athletes may only withdraw their own application.');else check(d.status!=='withdrawn',403,'Only the athlete can withdraw an application.');
  check(a.status!==d.status,409,'The application already has that status.');
  transaction(db,()=>{run(db,"UPDATE proposals SET status='superseded' WHERE application_id=? AND status='pending'",a.id);run(db,'UPDATE applications SET status=? WHERE id=?',d.status,a.id);event(a.id,req.user.id,d.status,d.note||'Application status updated.');});res.json({ok:true});
 });
 route('get','/api/applications/:id/messages',(req,res)=>{
  const a=application(req,String(req.params.id));res.json(all(db,'SELECT m.*,u.name AS sender_name FROM messages m JOIN users u ON u.id=m.sender_id WHERE application_id=? ORDER BY m.created_at,m.rowid',a.id));
 });
 route('post','/api/applications/:id/read',(req,res)=>{const a=application(req,String(req.params.id));run(db,'UPDATE messages SET read_at=? WHERE application_id=? AND sender_id<>? AND read_at IS NULL',new Date().toISOString(),a.id,req.user.id);res.json({ok:true});});
 route('post','/api/applications/:id/messages',(req,res)=>{
  const a=application(req,String(req.params.id));const {text}=z.object({text:long}).parse(req.body);const mid=id();run(db,'INSERT INTO messages(id,application_id,sender_id,text) VALUES (?,?,?,?)',mid,a.id,req.user.id,text);res.status(201).json({id:mid});
 });
 // Legacy proposal actions are retired; keep their URLs explicit for older clients.
 route('post','/api/applications/:id/proposals',(_req,_res)=>{throw new HttpError(410,'Negotiation happens outside VTX. Open a collaboration from a selected athlete.');});
 route('post','/api/proposals/:id/respond',(_req,_res)=>{throw new HttpError(410,'Proposal acceptance is retired. Agreements are signed outside VTX.');});
 route('post','/api/applications/:id/collaboration',(req,res)=>{
  const a=application(req,String(req.params.id));role(req,'brand');
  check(['shortlisted','accepted'].includes(a.status),409,'Select the athlete before opening a collaboration.');
  check(!one(db,'SELECT id FROM sponsorships WHERE application_id=?',a.id),409,'A collaboration already exists for this application.');
  const d=collaborationSchema.parse(req.body),sid=id(),pid=id();
  transaction(db,()=>{
   // A private legacy snapshot satisfies existing foreign keys; it is never a sent proposal.
   run(db,'INSERT INTO proposals(id,application_id,value,start_date,end_date,terms,deliverables,status) VALUES (?,?,?,?,?,?,?,?)',pid,a.id,d.amount??0,d.startDate,d.endDate,d.terms,'[]','accepted');
   run(db,'INSERT INTO sponsorships(id,application_id,proposal_id,start_date,end_date,operational_terms,review_date,amount) VALUES (?,?,?,?,?,?,?,?)',sid,a.id,pid,d.startDate,d.endDate,d.terms,d.reviewDate,d.amount);
   run(db,"UPDATE proposals SET status='superseded' WHERE application_id=? AND status='pending'",a.id);
   run(db,"UPDATE applications SET status='accepted' WHERE id=?",a.id);
   event(a.id,req.user.id,'accepted','The brand opened collaboration tracking. Signing takes place outside VTX.');
  });res.status(201).json({id:sid});
 });
 function submissions(deliverableId:string){
  return all(db,`SELECT ds.id,ds.created_at,ds.evidence_url,ds.filename,ds.note,ds.review_status,ds.review_note,ds.reviewed_at,
   author.name AS author_name,reviewer.name AS reviewer_name
   FROM deliverable_submissions ds JOIN users author ON author.id=ds.author_id LEFT JOIN users reviewer ON reviewer.id=ds.reviewer_id
   WHERE deliverable_id=? ORDER BY ds.rowid DESC`,deliverableId);
 }
 function visibleCollaboration(req:AuthRequest,sid:string){
  const s=sponsorship(req,sid),brand=req.user.role==='brand';
  const {terms,value,paid,payment_note,review_date,...shared}=s;
  return {...shared,...(brand?{terms,value,paid,payment_note,review_date}:{}),
   deliverables:all(db,'SELECT * FROM deliverables WHERE sponsorship_id=? ORDER BY due,rowid',sid).map(d=>({...d,submissions:submissions(d.id)})),
   contracts:brand?all(db,'SELECT id,filename,note,created_at,uploaded_by FROM contracts WHERE sponsorship_id=? ORDER BY created_at DESC',sid):[],
   results:brand?all(db,'SELECT r.*,u.name AS author_name FROM results r JOIN users u ON u.id=r.author_id WHERE sponsorship_id=? ORDER BY date DESC',sid):[]};
 }
 route('get','/api/sponsorships',(req,res)=>{
  const ids=all(db,'SELECT s.id FROM sponsorships s JOIN applications a ON a.id=s.application_id JOIN offers o ON o.id=a.offer_id WHERE a.athlete_id=? OR o.brand_id=? ORDER BY s.created_at DESC',req.user.id,req.user.id);
  res.json(ids.map(({id:sid})=>visibleCollaboration(req,sid)));
 });
 route('get','/api/sponsorships/:id',(req,res)=>res.json(visibleCollaboration(req,String(req.params.id))));
 route('put','/api/sponsorships/:id/agreement',(req,res)=>{
  const s=sponsorship(req,String(req.params.id));role(req,'brand');const d=collaborationSchema.parse(req.body);
  check(!one(db,'SELECT id FROM deliverables WHERE sponsorship_id=? AND (due<? OR due>?)',s.id,d.startDate,d.endDate),422,'Existing deliverable dates must remain within the collaboration period.');
  run(db,'UPDATE sponsorships SET start_date=?,end_date=?,operational_terms=?,review_date=?,amount=? WHERE id=?',d.startDate,d.endDate,d.terms,d.reviewDate,d.amount,s.id);res.json({ok:true});
 });
 route('patch','/api/sponsorships/:id',(req,res)=>{
  const s=sponsorship(req,String(req.params.id));role(req,'brand');const d=z.object({status:z.enum(['active','completed']),paid:money.optional(),paymentNote:z.string().trim().max(2000).optional()}).parse(req.body);
  if(d.paid!==undefined&&s.value!==null)check(d.paid<=s.value,422,'Recorded payment cannot exceed the recorded amount.');
  if(d.status==='completed')check(!one(db,"SELECT id FROM deliverables WHERE sponsorship_id=? AND status<>'approved'",s.id),409,'Complete all deliverables before closing the collaboration.');
  run(db,'UPDATE sponsorships SET status=?,paid=?,payment_note=? WHERE id=?',d.status,d.paid??s.paid,d.paymentNote??s.payment_note,s.id);res.json({ok:true});
 });
 route('post','/api/sponsorships/:id/deliverables',(req,res)=>{
  const s=sponsorship(req,String(req.params.id));role(req,'brand');check(s.status==='active',409,'This collaboration is completed.');const d=taskSchema.parse(req.body);
  check(d.due>=s.start_date&&d.due<=s.end_date,422,'The deadline must be within the collaboration period.');const did=id();
  check(!evidenceRequired(d.status)||d.evidenceUrl,422,'Add evidence before marking a deliverable completed or submitted.');
  run(db,'INSERT INTO deliverables(id,sponsorship_id,title,description,due,status,evidence_url,note) VALUES (?,?,?,?,?,?,?,?)',did,s.id,d.title,d.description,d.due,d.status,d.evidenceUrl,d.note);res.status(201).json({id:did});
 });
 function delivery(req:AuthRequest){
  const d=one(db,'SELECT * FROM deliverables WHERE id=?',String(req.params.id));
  check(d,404,'Deliverable not found.');
  return {d,s:sponsorship(req,d.sponsorship_id)};
 }
 route('get','/api/deliverables/:id',(req,res)=>{
  const {d}=delivery(req);
  res.json({...d,submissions:submissions(d.id)});
 });
 route('patch','/api/deliverables/:id',(req,res)=>{
  role(req,'brand');
  const data=taskSchema.parse(req.body);
  transaction(db,()=>{
   const {d,s}=delivery(req);
   check(s.status==='active',409,'This collaboration is completed.');
   check(data.due>=s.start_date&&data.due<=s.end_date,422,'The deadline must be within the collaboration period.');
   const hasSubmission=one(db,'SELECT id FROM deliverable_submissions WHERE deliverable_id=? LIMIT 1',d.id);
   if(hasSubmission){
    check(data.status===d.status,409,'Refresh before editing, or use the submission review to change the status.');
    run(db,'UPDATE deliverables SET title=?,description=?,due=?,note=?,updated_at=? WHERE id=?',data.title,data.description,data.due,data.note,new Date().toISOString(),d.id);
    return;
   }
   check(!evidenceRequired(data.status)||data.evidenceUrl,422,'Add evidence before marking a deliverable completed or submitted.');
   run(db,'UPDATE deliverables SET title=?,description=?,due=?,status=?,evidence_url=?,note=?,updated_at=? WHERE id=?',data.title,data.description,data.due,data.status,data.evidenceUrl,data.note,new Date().toISOString(),d.id);
  });
  res.json({ok:true});
 });
 const uploadEvidence=multer({storage:multer.memoryStorage(),limits:evidenceLimits}).single('file');
 app.post('/api/deliverables/:id/submissions',(request,res,next)=>{
  const req=request as unknown as AuthRequest;
  role(req,'athlete');
  const initial=delivery(req);
  check(initial.s.status==='active'&&canSubmitDeliverable(initial.d.status),409,'This deliverable is no longer accepting submissions. Refresh to see its current status.');
  uploadEvidence(req,res,error=>{
   if(error instanceof multer.MulterError)return next(new HttpError(422,error.code==='LIMIT_FILE_SIZE'?'File: Choose a file no larger than 20 MB.':'File: The upload could not be processed.'));
   if(error)return next(new HttpError(422,'File: The upload could not be processed.'));
   try{
    const data=z.object({evidenceUrl:url.default(''),note:z.string().trim().max(2000).default('')}).parse(req.body??{});
    const file=req.file,format=file?evidenceFile(file):null;
    check(!file||format,422,'File: Choose a valid JPG, PNG, MP4 or PDF.');
    check(Boolean(data.evidenceUrl)!==Boolean(file),422,'Evidence: Add either a link or a file.');
    const sid=id(),now=new Date().toISOString();
    transaction(db,()=>{
     const {d,s}=delivery(req);
     check(s.athlete_id===req.user.id,403,'Only the assigned athlete can submit evidence.');
     check(s.status==='active'&&canSubmitDeliverable(d.status),409,'This deliverable is no longer accepting submissions. Refresh to see its current status.');
     const filename=format?sid+'.'+format.ext:null;
     run(db,'INSERT INTO deliverable_submissions(id,deliverable_id,author_id,created_at,evidence_url,filename,content_type,document,note) VALUES (?,?,?,?,?,?,?,?,?)',sid,d.id,req.user.id,now,data.evidenceUrl,filename,format?.mime??null,file?.buffer??null,data.note);
     run(db,"UPDATE deliverables SET status='submitted',review_note='',updated_at=? WHERE id=?",now,d.id);
    });
    res.status(201).json({id:sid});
   }catch(error){next(error);}
  });
 });
 function reviewDelivery(req:AuthRequest,res:Response){
  role(req,'brand');
  const review=z.object({status:z.enum(['approved','changes_requested']),note:z.string().trim().max(2000).default('')}).parse(req.body);
  check(review.status!=='changes_requested'||review.note,422,'Note: Explain what the athlete should change.');
  transaction(db,()=>{
   const {d,s}=delivery(req);
   check(s.brand_id===req.user.id,403,'Only the managing brand can review evidence.');
   const latest=one(db,'SELECT id,review_status FROM deliverable_submissions WHERE deliverable_id=? ORDER BY rowid DESC LIMIT 1',d.id);
   const reviewable=latest?latest.id===req.params.submissionId&&latest.review_status===null:!req.params.submissionId&&!!d.evidence_url;
   check(s.status==='active'&&d.status==='submitted'&&reviewable,409,'This submission is no longer awaiting review. Refresh to see the latest attempt.');
   const now=new Date().toISOString();
   if(latest)run(db,'UPDATE deliverable_submissions SET review_status=?,review_note=?,reviewer_id=?,reviewed_at=? WHERE id=?',review.status,review.note,req.user.id,now,latest.id);
   run(db,'UPDATE deliverables SET status=?,review_note=?,updated_at=? WHERE id=?',review.status,review.note,now,d.id);
  });
  res.json({ok:true});
 }
 route('post','/api/deliverables/:id/submissions/:submissionId/review',reviewDelivery);
 route('post','/api/deliverables/:id/review',reviewDelivery);
 route('get','/api/deliverables/:id/submissions/:submissionId/download',(req,res)=>{
  const {d}=delivery(req);
  const file=one(db,'SELECT filename,content_type,document FROM deliverable_submissions WHERE id=? AND deliverable_id=? AND document IS NOT NULL',String(req.params.submissionId),d.id);
  check(file,404,'Attachment not found.');
  res.set({'Content-Type':file.content_type,'Content-Disposition':'attachment; filename="'+file.filename+'"','Content-Security-Policy':"default-src 'none'; sandbox"});
  res.send(Buffer.from(file.document));
 });
 route('get','/api/funding-campaigns',(req,res)=>{
  role(req,'brand');res.json(all(db,"SELECT f.*,(SELECT COUNT(*) FROM campaign_interest i WHERE i.campaign_id=f.id AND i.brand_id=?) AS interested FROM funding_campaigns f WHERE f.status='active' AND f.deadline>=? ORDER BY f.deadline",req.user.id,today()));
 });
 route('post','/api/funding-campaigns/:id/interest',(req,res)=>{
  role(req,'brand');const c=one(db,"SELECT id FROM funding_campaigns WHERE id=? AND status='active' AND deadline>=?",String(req.params.id),today());check(c,404,'Active campaign not found.');
  const d=z.object({interested:z.boolean()}).parse(req.body);
  if(d.interested)run(db,'INSERT OR IGNORE INTO campaign_interest(campaign_id,brand_id) VALUES (?,?)',c.id,req.user.id);else run(db,'DELETE FROM campaign_interest WHERE campaign_id=? AND brand_id=?',c.id,req.user.id);
  res.json({ok:true});
 });
 const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:5*1024*1024,files:1,fields:1,fieldSize:3000}});
 app.post('/api/sponsorships/:id/contracts',upload.single('file'),(request,res)=>{
  const req=request as AuthRequest;const s=sponsorship(req,String(req.params.id));role(req,'brand');const file=req.file;
  check(file&&file.buffer.subarray(0,5).toString()==='%PDF-'&&file.mimetype==='application/pdf',422,'Choose a PDF document (up to 5 MB).');
  const note=z.string().trim().min(1).max(2000).parse(req.body.note);const cid=id();
  const filename=file.originalname.replace(/[^a-zA-Z0-9 ._-]/g,'_').slice(0,160)||'contract.pdf';
  run(db,'INSERT INTO contracts(id,sponsorship_id,uploaded_by,filename,document,note) VALUES (?,?,?,?,?,?)',cid,s.id,req.user.id,filename,file.buffer,note);res.status(201).json({id:cid});
 });
 route('get','/api/contracts/:id/download',(req,res)=>{
  const c=one(db,'SELECT * FROM contracts WHERE id=?',String(req.params.id));check(c,404,'Document not found.');sponsorship(req,c.sponsorship_id);role(req,'brand');
  res.set({'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="${c.filename}"`,'Content-Security-Policy':"default-src 'none'; sandbox"});res.send(Buffer.from(c.document));
 });
 route('post','/api/sponsorships/:id/results',(req,res)=>{
  const s=sponsorship(req,String(req.params.id));role(req,'brand');const d=z.object({date,reach:z.number().int().min(0).max(1e10),engagements:z.number().int().min(0).max(1e10),sales:money,cost:money,source:short,note:z.string().trim().max(2000),isDemo:z.boolean().default(false)}).parse(req.body);
  check(d.date<=today(),422,'Results cannot be dated in the future.');check(!one(db,'SELECT id FROM results WHERE sponsorship_id=? AND date=?',s.id,d.date),409,'A report already exists for that date. Use a different reporting period to avoid double counting.');
  const rid=id();run(db,'INSERT INTO results(id,sponsorship_id,author_id,date,reach,engagements,sales,cost,source,note,is_demo) VALUES (?,?,?,?,?,?,?,?,?,?,?)',rid,s.id,req.user.id,d.date,d.reach,d.engagements,d.sales,d.cost,d.source,d.note,Number(d.isDemo));res.status(201).json({id:rid});
 });
 route('get','/api/dashboard',(req,res)=>{
  const isBrand=req.user.role==='brand';
  const apps=all(db,'SELECT a.status,COUNT(*) AS count FROM applications a JOIN offers o ON o.id=a.offer_id WHERE '+(isBrand?'o.brand_id=?':'a.athlete_id=?')+' GROUP BY a.status',req.user.id);
  const deals=one(db,'SELECT COUNT(*) AS count,COALESCE(SUM(CASE WHEN s.operational_terms IS NULL THEN p.value ELSE s.amount END),0) AS value,COALESCE(SUM(s.paid),0) AS paid FROM sponsorships s JOIN proposals p ON p.id=s.proposal_id JOIN applications a ON a.id=s.application_id JOIN offers o ON o.id=a.offer_id WHERE '+(isBrand?'o.brand_id=?':'a.athlete_id=?')+" AND s.status='active'",req.user.id);
  const results=one(db,'SELECT COALESCE(SUM(r.reach),0) AS reach,COALESCE(SUM(r.engagements),0) AS engagements,COALESCE(SUM(r.sales),0) AS sales,COALESCE(SUM(r.cost),0) AS cost FROM results r JOIN sponsorships s ON s.id=r.sponsorship_id JOIN applications a ON a.id=s.application_id JOIN offers o ON o.id=a.offer_id WHERE '+(isBrand?'o.brand_id=?':'a.athlete_id=?'),req.user.id);
  res.json({applications:apps,deals:isBrand?deals:{count:deals!.count},results:isBrand?results:{reach:0,engagements:0,sales:0,cost:0},views:one(db,'SELECT COUNT(*) AS count FROM profile_views WHERE target_id=?',req.user.id)!.count,saved:one(db,'SELECT COUNT(*) AS count FROM saved_profiles WHERE target_id=?',req.user.id)!.count});
 });
 app.use('/api',(_req,res)=>res.status(404).json({error:'Endpoint not found.'}));
 app.use((err:Error, _req:Request,res:Response,_next:NextFunction)=>{
  if(err instanceof z.ZodError)return res.status(422).json({error:err.issues.map(i=>`${i.path.join('.')||'Form'}: ${i.message}`).join('\n')});
  if(err instanceof HttpError)return res.status(err.status).json({error:err.message});
  if(err instanceof multer.MulterError)return res.status(422).json({error:err.code==='LIMIT_FILE_SIZE'?'PDF must be no larger than 5 MB.':'The upload could not be processed.'});
  if(err instanceof SyntaxError)return res.status(400).json({error:'Invalid request data.'});
  console.error(err);res.status(500).json({error:'Something went wrong. Please try again.'});
 });
 return app;
}
