import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {openDatabase,one} from '../server/db.ts';
import {createApp} from '../server/app.ts';
import {seed} from '../server/seed.ts';

test('real registration, private resumable drafts, optional fields and shared tags survive new sessions and restart',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'vtx-signup-')),path=join(dir,'test.sqlite');let db=openDatabase(path);seed(db);
 const origin='http://127.0.0.1:3000';let server=createApp(db,{origin}).listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));
 let base=`http://127.0.0.1:${(server.address() as {port:number}).port}`;
 const clients=new Map<string,{cookie:string;csrf:string}>();
 async function req(who:string,path:string,method='GET',data?:any,status=200){const c=clients.get(who);const response=await fetch(base+path,{method,headers:{origin,'content-type':'application/json',...(c?{cookie:c.cookie,'x-csrf-token':c.csrf}:{})},body:data===undefined?undefined:JSON.stringify(data)});const body=await response.json();assert.equal(response.status,status,`${method} ${path}: ${JSON.stringify(body)}`);if(body.csrf)clients.set(who,{cookie:response.headers.get('set-cookie')?.split(';')[0]||c!.cookie,csrf:body.csrf});return {body,response};}
 const account={name:'Real local athlete',email:'New.Athlete@example.com',password:'TestPassword123!',role:'athlete'};
 try{
  await req('a','/api/onboarding','PUT',{},401);
  await req('a','/api/auth/register','POST',{...account,password:'short'},422);
  await req('a','/api/auth/register','POST',{...account,role:'admin'},422);
  await req('a','/api/auth/register','POST',{...account,email:'new@vtx.test'},422);
  const {body:created,response}=await req('a','/api/auth/register','POST',account,201),uid=created.user.id;
  assert.equal(created.user.role,'athlete');assert.equal(created.user.email,'new.athlete@example.com');assert.equal(created.user.index,undefined);assert.equal(created.user.onboarding.complete,false);assert.equal(created.user.onboarding.step,1);assert.match(response.headers.get('set-cookie')!,/HttpOnly/);
  assert.notEqual(one(db,'SELECT password_hash FROM users WHERE id=?',uid)!.password_hash,account.password);assert.equal('password_hash' in created.user,false);
  await req('a','/api/auth/register','POST',account,409);
  let profile={...created.user.profile,tags:['Vegan']};
  await req('a','/api/onboarding','PUT',{step:2,profile,complete:false});
  const draft=(await req('a','/api/auth/me')).body;assert.equal(draft.user.onboarding.step,2);assert.deepEqual(draft.user.profile.tags,['Vegan']);assert.equal(draft.animationKey,created.animationKey);
  await req('brand','/api/auth/login','POST',{email:'vertice@vtx.test',password:'DemoVTX2026!'});
  assert.equal((await req('brand','/api/people')).body.some((p:any)=>p.id===uid),false);
  await req('brand',`/api/people/${uid}`,'GET',undefined,404);
  await req('brand',`/api/people/${uid}/save`,'POST',{saved:true},404);await req('brand',`/api/people/${uid}/view`,'POST',{},404);
  await req('a','/api/onboarding','PUT',{step:3,profile,complete:true},422);
  await req('a','/api/auth/logout','POST',{});
  const resumed=(await req('a','/api/auth/login','POST',{email:account.email,password:account.password})).body;
  assert.equal(resumed.user.onboarding.step,2);assert.deepEqual(resumed.user.profile.tags,['Vegan']);assert.notEqual(resumed.animationKey,created.animationKey);
  profile={...profile,sports:['Trail running'],region:'Spain',values:['Community'],lookingFor:['Ambassador'],tags:['Vegan','Trail running']};
  await req('a','/api/onboarding','PUT',{step:3,profile,complete:true});
  const complete=(await req('a','/api/auth/me')).body.user;assert.equal(complete.onboarding.complete,true);assert.equal(complete.index,undefined);assert.equal(complete.profile.bio,'');assert.equal(complete.profile.photoUrl,'');
  assert.deepEqual((await req('brand','/api/people')).body.find((p:any)=>p.id===uid).profile.tags,['Vegan','Trail running']);
  await req('a','/api/profile','PUT',{name:account.name,profile:{...profile,tags:['Unknown tag']}},422);
  await req('a','/api/profile','PUT',{name:account.name,profile:{...profile,photoUrl:'javascript:alert(1)'}},422);
  await req('a','/api/profile','PUT',{name:account.name,profile,role:'brand'});assert.equal((await req('a','/api/auth/me')).body.user.role,'athlete');
  const newBrand=(await req('b','/api/auth/register','POST',{...account,email:'new-brand@example.com',name:'New brand',role:'brand'},201)).body;
  await req('b','/api/onboarding','PUT',{step:3,profile:{...profile,sector:''},complete:true},422);
  await req('b','/api/onboarding','PUT',{step:3,profile:{...profile,sector:'Equipment'},complete:true});assert.equal(newBrand.user.role,'brand');
  const badOrigin=await fetch(base+'/api/auth/register',{method:'POST',headers:{origin:'https://other.example','content-type':'application/json'},body:JSON.stringify(account)});assert.equal(badOrigin.status,403);
  await new Promise<void>(r=>server.close(()=>r()));db.close();db=openDatabase(path);server=createApp(db,{origin}).listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));base=`http://127.0.0.1:${(server.address() as {port:number}).port}`;
  const persisted=(await req('a','/api/auth/login','POST',{email:account.email,password:account.password})).body.user;assert.equal(persisted.onboarding.complete,true);assert.deepEqual(persisted.profile.tags,['Vegan','Trail running']);assert.equal(persisted.index,undefined);
 }finally{await new Promise<void>(r=>server.close(()=>r()));db.close();rmSync(dir,{recursive:true,force:true});}
});
