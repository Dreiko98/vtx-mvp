import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {openDatabase,one,run} from '../server/db.ts';
import {seed} from '../server/seed.ts';
import {createInstagram,purgeInstagram} from '../server/instagram.ts';
import {importStages,type InstagramStage} from '../src/athlete-setup.ts';

const uid='athlete-lucia';
const origin='https://vtx.example';
const configure=(values:Record<string,string>)=>{
 const snapshot={...process.env};
 Object.assign(process.env,values);
 return ()=>{for(const key of Object.keys(values)){if(snapshot[key]===undefined)delete process.env[key];else process.env[key]=snapshot[key];}};
};
async function waitForStatus(service:ReturnType<typeof createInstagram>,expected:InstagramStage){
 for(let attempt=0;attempt<120;attempt++){
  const status=service.status(uid);
  if(!importStages.some(stage=>status.stage===stage)){assert.equal(status.stage,expected);return status;}
  await delay(25);
 }
 assert.fail('Instagram import stayed in progress');
}

test('synthetic imports progress, report partial and insufficient data, and can be retried or disconnected',async()=>{
 const restore=configure({INSTAGRAM_SYNTHETIC:'true',INSTAGRAM_IMPORT_ENABLED:'false',NODE_ENV:'test'});
 const db=openDatabase(':memory:');seed(db);
 try{
  const service=createInstagram(db,origin);
  assert.equal(service.start(uid,'local','/onboarding','denied')?.url,'/onboarding?instagram=1');
  assert.equal(service.status(uid).stage,'denied');
  for(const scenario of ['partial','insufficient','failed'] as const){
   service.start(uid,'local','/onboarding',scenario);
   assert.equal(service.status(uid).stage,'fetching');
   assert.equal(service.start(uid,'local','/onboarding','ready'),null);
   assert.equal((await waitForStatus(service,scenario)).retry,true);
  }
  assert.equal(service.retry(uid),true);
  const completed=await waitForStatus(service,'ready');
  assert.ok(completed.suggestions.some(value=>value.tag==='Strength training'));
  assert.doesNotMatch(one(db,'SELECT profile FROM users WHERE id=?',uid)!.profile,/Strength training/);
  const result=JSON.parse(one(db,'SELECT result FROM instagram_imports WHERE user_id=?',uid)!.result);
  assert.equal(result.metrics.find((row:{metric:string})=>row.metric==='views').value,0);
  service.start(uid,'local','/profile','ready');
  service.disconnect(uid);await delay(400);
  assert.equal(service.status(uid).stage,'idle');
  assert.equal(service.retry(uid),false);
  assert.equal(one(db,'SELECT * FROM instagram_imports WHERE user_id=?',uid),undefined);
 }finally{db.close();restore();}
});

test('Instagram OAuth consumes session-bound state, keeps evidence private, and accepts signed revocation',async()=>{
 const restore=configure({INSTAGRAM_IMPORT_ENABLED:'true',INSTAGRAM_SYNTHETIC:'false',INSTAGRAM_APP_ID:'123456',INSTAGRAM_APP_SECRET:'test-secret',INSTAGRAM_TOKEN_KEY:Buffer.alloc(32,42).toString('base64'),INSTAGRAM_GRAPH_VERSION:'v25.0',INSTAGRAM_AI_APPROVED:'false',NODE_ENV:'test'});
 const db=openDatabase(':memory:');seed(db);
 run(db,'INSERT INTO sessions VALUES (?,?,?,?)','session-one',uid,'csrf',Date.now()+60000);
 const nativeFetch=globalThis.fetch;
 globalThis.fetch=async (input,options)=>{
  const path=new URL(String(input));
  if(path.pathname==='/oauth/access_token'){
   assert.equal((options?.body as FormData).get('code'),'sample-code');
   return Response.json({data:[{access_token:'secret-token',user_id:'9876543210',permissions:'instagram_business_basic,instagram_business_manage_insights'}]});
  }
  assert.equal(path.hostname,'graph.instagram.com');
  assert.equal(new Headers(options?.headers).get('authorization'),'Bearer secret-token');
  if(path.pathname.endsWith('/media'))return Response.json({data:[{id:'100123',timestamp:new Date(Date.now()-60000).toISOString(),media_type:'IMAGE',caption:'Private caption'}]});
  const metric=path.searchParams.get('metric');
  return Response.json({data:metric==='views'?[{name:'views',values:[{value:0}]}]:[]});
 };
 try{
  const service=createInstagram(db,origin);
  const authorization=new URL(service.start(uid,'session-one','/profile',null)!.url);
  assert.equal(authorization.searchParams.get('scope'),'instagram_business_basic,instagram_business_manage_insights');
  const state=authorization.searchParams.get('state')!;
  assert.equal(await service.finish(uid,'other-session',state,'sample-code',false),null);
  assert.equal(await service.finish(uid,'session-one',state,'sample-code',false),'/profile?instagram=1');
  assert.equal(await service.finish(uid,'session-one',state,'sample-code',false),null);
  const status=await waitForStatus(service,'ready');
  const stored=one(db,'SELECT credentials,result,authorized_at FROM instagram_imports WHERE user_id=?',uid)!;
  assert.doesNotMatch(stored.credentials,/secret-token/);
  assert.doesNotMatch(stored.result,/Private caption/);
  assert.deepEqual(JSON.parse(stored.result).metrics.map(({metric,value}:{metric:string;value:number})=>[metric,value]),[['views',0]]);
  assert.doesNotMatch(JSON.stringify(status),/secret-token|metrics|Private caption/);
  purgeInstagram(db,Date.now()+3600001);
  assert.equal(one(db,'SELECT credentials FROM instagram_imports WHERE user_id=?',uid)!.credentials,null);
  const payload=Buffer.from(JSON.stringify({algorithm:'HMAC-SHA256',user_id:'9876543210',issued_at:Math.floor(stored.authorized_at/1000)})).toString('base64url');
  const signature=createHmac('sha256','test-secret').update(payload).digest('base64url');
  assert.equal(service.deauthorize('fake.'+payload),false);
  assert.equal(service.deauthorize(signature+'.'+payload),true);
  assert.equal(service.status(uid).stage,'idle');
 }finally{globalThis.fetch=nativeFetch;db.close();restore();}
});
