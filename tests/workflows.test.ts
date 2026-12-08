import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Server } from 'node:http';
import { createApp } from '../server/app.ts';
import { openDatabase, one } from '../server/db.ts';
import { seed, DEMO_PASSWORD } from '../server/seed.ts';

test('shared workflows, server authorization and persistence', async t=>{
 const dir=mkdtempSync(join(tmpdir(),'vtx-test-')),path=join(dir,'test.sqlite');let db=openDatabase(path);seed(db);
 const origin='http://127.0.0.1:3000';let server:Server,base='';
 async function start(){server=createApp(db,{origin}).listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));base=`http://127.0.0.1:${(server.address() as {port:number}).port}`;}
 async function stop(){await new Promise<void>((r,j)=>server.close(e=>e?j(e):r()));}
 await start();
 const clients=new Map<string,{cookie:string;csrf:string}>();
 async function req(who:string,path:string,method='GET',data?:any,expected=200){
  const c=clients.get(who);const form=data instanceof FormData;
  const r=await fetch(base+path,{method,headers:{origin,...(form?{}:{'content-type':'application/json'}),...(c?{cookie:c.cookie,'x-csrf-token':c.csrf}:{})},body:data===undefined?undefined:form?data:JSON.stringify(data)});
  const content=r.headers.get('content-type')||'';const body=content.includes('json')?await r.json():Buffer.from(await r.arrayBuffer());assert.equal(r.status,expected,`${who} ${method} ${path}: ${JSON.stringify(body)}`);return {r,body};
 }
 async function login(who:string){const {r,body}=await req('', '/api/auth/login','POST',{email:`${who}@vtx.test`,password:DEMO_PASSWORD});clients.set(who,{cookie:r.headers.get('set-cookie')!.split(';')[0],csrf:body.csrf});return body;}
 let oid='',aid='',sid='',pid='',did='',cid='';
 try{
 await t.test('15 complete seeded identities; no prototype private settings',()=>{
  assert.equal(one(db,"SELECT COUNT(*) n FROM users WHERE role='athlete'")!.n,10);assert.equal(one(db,"SELECT COUNT(*) n FROM users WHERE role='brand'")!.n,5);
  assert.equal(seed(db),false);assert.ok(one(db,'SELECT password_hash FROM users LIMIT 1')!.password_hash!==DEMO_PASSWORD);
 });
 await t.test('unauthenticated requests, invalid credentials, CSRF and origin are rejected',async()=>{
  await req('', '/api/offers','GET',undefined,401);await req('','/api/auth/login','POST',{email:'lucia@vtx.test',password:'wrong'},401);
  await login('lucia');await login('vertice');await login('marta');await login('aqualis');
  const c=clients.get('lucia')!;
  const missing=await fetch(base+'/api/auth/logout',{method:'POST',headers:{origin,cookie:c.cookie}});assert.equal(missing.status,403);
  const foreign=await fetch(base+'/api/auth/logout',{method:'POST',headers:{origin:'https://untrusted.test',cookie:c.cookie,'x-csrf-token':c.csrf}});assert.equal(foreign.status,403);
 });
 await t.test('brand publishes; athlete applies; brand reviews; athlete sees status',async()=>{
  const d={title:'Integration test trail team',description:'A real persisted test offer.',sport:'Trail running',region:'Spain',values:['Community'],type:'Ambassador',compensation:['Product Included','Commission'],budget:2200,deadline:'2027-08-01',startDate:'2027-08-02',endDate:'2027-12-31',deliverables:'Two posts and a season report',status:'draft'};
  oid=(await req('vertice','/api/offers','POST',d,201)).body.id;
  assert.equal((await req('lucia','/api/offers')).body.some((o:any)=>o.id===oid),false);
  assert.deepEqual((await req('vertice','/api/offers')).body.find((o:any)=>o.id===oid).compensation,d.compensation);
  await req('aqualis',`/api/offers/${oid}`,'PUT',{...d,status:'published'},404);
  await req('vertice',`/api/offers/${oid}`,'PUT',{...d,status:'published',compensation:['Product Included','Covered Expenses']});
  const published=(await req('lucia','/api/offers')).body.find((o:any)=>o.id===oid);assert.equal(published.match.score,100);
  assert.deepEqual(published.compensation,['Product Included','Covered Expenses']);
  aid=(await req('lucia',`/api/offers/${oid}/apply`,'POST',{motivation:'My community and race calendar fit this programme.'},201)).body.id;
  await req('lucia',`/api/offers/${oid}/apply`,'POST',{motivation:'Duplicate'},409);
  await req('vertice',`/api/applications/${aid}/status`,'PATCH',{status:'reviewing',note:'We are reviewing your race calendar.'});
  assert.equal((await req('lucia',`/api/applications/${aid}`)).body.status,'reviewing');
  assert.ok((await req('vertice','/api/applications')).body.some((a:any)=>a.id===aid));
 });
 await t.test('other accounts cannot read or mutate private applications and messages',async()=>{
  for(const who of ['marta','aqualis']){
   await req(who,`/api/applications/${aid}`,'GET',undefined,404);await req(who,`/api/applications/${aid}/messages`,'GET',undefined,404);
   await req(who,`/api/applications/${aid}/status`,'PATCH',{status:'rejected'},404);
   assert.equal((await req(who,'/api/applications')).body.some((a:any)=>a.id===aid),false);
  }
  await req('lucia',`/api/applications/${aid}/status`,'PATCH',{status:'shortlisted'},403);
  await req('lucia','/api/offers','POST',{},403);
 });
 await t.test('messages are shared, read receipts persist, scripts remain plain text',async()=>{
  await req('lucia',`/api/applications/${aid}/messages`,'POST',{text:'Hello <script>alert(1)</script>'},201);
  assert.equal((await req('vertice',`/api/applications/${aid}/messages`)).body[0].text,'Hello <script>alert(1)</script>');
  assert.equal((await req('vertice','/api/applications')).body.find((a:any)=>a.id===aid).unread,1);
  await req('vertice',`/api/applications/${aid}/read`,'POST',{});
  assert.equal((await req('vertice','/api/applications')).body.find((a:any)=>a.id===aid).unread,0);
 });
 await t.test('profile editing and saved profiles persist; scores use new declared profile',async()=>{
  const {body:{user}}=await req('lucia','/api/auth/me');user.profile.bio='Updated persistent synthetic athlete biography.';
  await req('lucia','/api/profile','PUT',{name:user.name,profile:user.profile});
  await req('vertice','/api/people/athlete-lucia/save','POST',{saved:true});
  assert.equal((await req('vertice','/api/people')).body.find((p:any)=>p.id==='athlete-lucia').saved,true);
  assert.equal((await req('vertice','/api/people/athlete-lucia')).body.profile.bio,user.profile.bio);
  await req('vertice','/api/people/athlete-lucia/view','POST',{});await req('vertice','/api/people/athlete-lucia/view','POST',{});
  assert.equal((await req('lucia','/api/dashboard')).body.views,1);
 });
 await t.test('selected athlete opens a brand-managed collaboration without an amount or proposal acceptance',async()=>{
  const d={startDate:'2027-08-02',endDate:'2027-12-31',terms:'Equipment support and a monthly operational review.',reviewDate:'2027-10-01',amount:null};
  await req('vertice',`/api/applications/${aid}/proposals`,'POST',{},410);
  await req('lucia','/api/proposals/legacy/respond','POST',{accept:true},410);
  await req('vertice',`/api/applications/${aid}/collaboration`,'POST',d,409);
  await req('vertice',`/api/applications/${aid}/status`,'PATCH',{status:'shortlisted'});
  await req('aqualis',`/api/applications/${aid}/collaboration`,'POST',d,404);
  await req('lucia',`/api/applications/${aid}/collaboration`,'POST',d,403);
  sid=(await req('vertice',`/api/applications/${aid}/collaboration`,'POST',d,201)).body.id;
  await req('vertice',`/api/applications/${aid}/collaboration`,'POST',d,409);
  const brand=(await req('vertice',`/api/sponsorships/${sid}`)).body;
  assert.equal(brand.value,null);assert.equal(brand.review_date,'2027-10-01');assert.equal(brand.terms,d.terms);
  const athlete=(await req('lucia',`/api/sponsorships/${sid}`)).body;
  for(const field of ['value','terms','paid','payment_note','review_date','proposal_id'])assert.equal(field in athlete,false,field+' must stay private');
  const application=(await req('lucia',`/api/applications/${aid}`)).body;
  assert.equal('proposals' in application,false);assert.equal(application.offerFit.score,100);
  await req('vertice',`/api/sponsorships/${sid}/agreement`,'PUT',{...d,amount:2000});
  assert.equal((await req('vertice',`/api/sponsorships/${sid}`)).body.value,2000);
  await req('lucia',`/api/sponsorships/${sid}/agreement`,'PUT',d,403);
  await req('aqualis',`/api/sponsorships/${sid}/agreement`,'PUT',d,404);
  await req('vertice',`/api/applications/${aid}/status`,'PATCH',{status:'rejected'},409);
 });
 await t.test('Design Fair: create Publish a reel, save evidence, complete and reload; isolate other brands',async()=>{
  const d={title:'Publish a reel',description:'Publish a training reel with equipment disclosure.',due:'2027-09-01',status:'pending',evidenceUrl:'',note:''};
  await req('lucia',`/api/sponsorships/${sid}/deliverables`,'POST',d,403);
  await req('aqualis',`/api/sponsorships/${sid}/deliverables`,'POST',d,404);
  await req('vertice',`/api/sponsorships/${sid}/deliverables`,'POST',{...d,due:'2028-01-01'},422);
  did=(await req('vertice',`/api/sponsorships/${sid}/deliverables`,'POST',d,201)).body.id;
  await req('vertice',`/api/deliverables/${did}`,'PATCH',{...d,status:'approved'},422);
  await req('vertice',`/api/deliverables/${did}`,'PATCH',{...d,evidenceUrl:'javascript:alert(1)'},422);
  await req('lucia',`/api/deliverables/${did}`,'PATCH',d,403);
  await req('aqualis',`/api/deliverables/${did}`,'PATCH',d,404);
  await req('aqualis',`/api/deliverables/${did}`,'GET',undefined,404);
  await req('aqualis',`/api/sponsorships/${sid}`,'GET',undefined,404);
  await req('vertice',`/api/sponsorships/${sid}`,'PATCH',{status:'completed'},409);
  await req('vertice',`/api/deliverables/${did}`,'PATCH',{...d,evidenceUrl:'https://example.com/reel',status:'pending'});
  await req('vertice',`/api/deliverables/${did}`,'PATCH',{...d,evidenceUrl:'https://example.com/reel',status:'approved'});
  const reloaded=(await req('lucia',`/api/deliverables/${did}`)).body;
  assert.equal(reloaded.description,d.description);assert.equal(reloaded.status,'approved');assert.equal(reloaded.evidence_url,'https://example.com/reel');
  assert.equal('value' in reloaded,false);assert.equal('terms' in reloaded,false);
  await req('vertice',`/api/sponsorships/${sid}`,'PATCH',{status:'active',paid:3000,paymentNote:''},422);
  await req('vertice',`/api/sponsorships/${sid}`,'PATCH',{status:'active',paid:500,paymentNote:'Manual record'});
 });
 await t.test('athlete submissions preserve history and keep evidence and review scoped to the collaboration',async()=>{
  const task={title:'Send race photos',description:'Evidence for race coverage.',due:'2027-09-10',status:'pending',evidenceUrl:'https://example.com/previous',note:''};
  const {body:{id}}=await req('vertice',`/api/sponsorships/${sid}/deliverables`,'POST',task,201);
  const apiPath=`/api/deliverables/${id}`,submissions=apiPath+'/submissions';
  await req('marta',submissions,'POST',{evidenceUrl:'https://example.com/first'},404);
  await req('lucia',submissions,'POST',{evidenceUrl:'ftp://example.com/invalid'},422);
  const invalid=new FormData();
  invalid.set('file',new Blob(['not a PDF'],{type:'application/pdf'}),'invalid.pdf');
  await req('lucia',submissions,'POST',invalid,422);
  assert.equal((await req('lucia',apiPath)).body.status,'pending');
  assert.equal(one(db,'SELECT count(*) AS n FROM deliverable_submissions WHERE deliverable_id=?',id)?.n,0);
  const {body:first}=await req('lucia',submissions,'POST',{evidenceUrl:'https://example.com/first',note:'First attempt'},201);
  await req('lucia',submissions,'POST',{evidenceUrl:'https://example.com/duplicate'},409);
  await req('vertice',apiPath,'PATCH',{...task,status:'approved'},409);
  await req('lucia',submissions+'/'+first.id+'/review','POST',{status:'approved'},403);
  await req('aqualis',submissions+'/'+first.id+'/review','POST',{status:'approved'},404);
  await req('vertice',submissions+'/'+first.id+'/review','POST',{status:'changes_requested'},422);
  await req('vertice',submissions+'/'+first.id+'/review','POST',{status:'changes_requested',note:'Include the finish.'});
  const valid=new FormData();
  const pdf=Buffer.from('%PDF-1.7\n%%EOF');
  valid.set('file',new Blob([pdf],{type:'application/pdf'}),'race.pdf');
  const {body:second}=await req('lucia',submissions,'POST',valid,201);
  await req('vertice',submissions+'/'+first.id+'/review','POST',{status:'approved'},409);
  const download=submissions+'/'+second.id+'/download';
  await req('marta',download,'GET',undefined,404);
  await req('aqualis',download,'GET',undefined,404);
  await req('',download,'GET',undefined,401);
  assert.deepEqual((await req('vertice',download)).body,pdf);
  assert.deepEqual((await req('lucia',download)).body,pdf);
  await req('vertice',submissions+'/'+second.id+'/review','POST',{status:'approved',note:'Approved.'});
  const {body:final}=await req('lucia',apiPath);
  assert.equal(final.status,'approved');
  assert.equal(final.evidence_url,task.evidenceUrl);
  assert.deepEqual(final.submissions.map((a:any)=>[a.id,a.review_status,a.review_note]),[[second.id,'approved','Approved.'],[first.id,'changes_requested','Include the finish.']]);
  assert.ok(final.submissions.every((a:any)=>!('document' in a)));
 });
 await t.test('external agreement and financial results are brand-private even when athlete can read deliverables',async()=>{
  const bad=new FormData();bad.set('file',new Blob(['not a PDF'],{type:'application/pdf'}),'bad.pdf');bad.set('note','Invalid document');await req('vertice',`/api/sponsorships/${sid}/contracts`,'POST',bad,422);
  const form=new FormData();form.set('file',new Blob(['%PDF-1.4\n%%EOF'],{type:'application/pdf'}),'agreement.pdf');form.set('note','External signed copy; signature unverified.');
  cid=(await req('vertice',`/api/sponsorships/${sid}/contracts`,'POST',form,201)).body.id;
  const downloaded=await req('vertice',`/api/contracts/${cid}/download`);assert.ok(downloaded.body.toString().startsWith('%PDF-'));
  await req('lucia',`/api/contracts/${cid}/download`,'GET',undefined,403);await req('aqualis',`/api/contracts/${cid}/download`,'GET',undefined,404);
  await req('lucia',`/api/sponsorships/${sid}/contracts`,'POST',form,403);
  const report={date:'2026-11-22',reach:5000,engagements:250,sales:400,cost:200,source:'Synthetic test analytics export',note:'Manual attribution.'};
  await req('lucia',`/api/sponsorships/${sid}/results`,'POST',report,403);
  await req('vertice',`/api/sponsorships/${sid}/results`,'POST',report,201);
  await req('vertice',`/api/sponsorships/${sid}/results`,'POST',report,409);
  const s=(await req('vertice',`/api/sponsorships/${sid}`)).body;assert.equal(s.results[0].sales,400);assert.equal(s.contracts.length,1);assert.equal(s.paid,500);
  const safe=(await req('lucia',`/api/sponsorships/${sid}`)).body;assert.deepEqual(safe.contracts,[]);assert.deepEqual(safe.results,[]);
  assert.equal('value' in (await req('lucia','/api/dashboard')).body.deals,false);
  await req('marta',`/api/sponsorships/${sid}/results`,'POST',{},404);
 });
 await t.test('funding campaigns are distinct from Open Calls and demo interest is persistent and private',async()=>{
  const campaigns=(await req('vertice','/api/funding-campaigns')).body;
  assert.deepEqual(new Set(campaigns.map((c:any)=>c.segment)),new Set(['athlete','club','team']));
  assert.ok(campaigns.every((c:any)=>c.source.includes('not connected to VTX')));
  const c=campaigns[0];await req('vertice',`/api/funding-campaigns/${c.id}/interest`,'POST',{interested:true});
  assert.equal((await req('vertice','/api/funding-campaigns')).body.find((v:any)=>v.id===c.id).interested,1);
  assert.equal((await req('aqualis','/api/funding-campaigns')).body.find((v:any)=>v.id===c.id).interested,0);
  await req('lucia','/api/funding-campaigns','GET',undefined,403);
  await req('vertice','/api/funding-campaigns/missing/interest','POST',{interested:true},404);
 });
 await t.test('data survives logout, new sessions and a full server/database restart',async()=>{
  const old=clients.get('lucia')!;await req('lucia','/api/auth/logout','POST',{});await req('lucia','/api/auth/me','GET',undefined,401);
  await stop();db.close();db=openDatabase(path);await start();await login('lucia');await login('vertice');
  assert.notEqual(clients.get('lucia')!.cookie,old.cookie);assert.equal((await req('lucia',`/api/applications/${aid}`)).body.status,'accepted');
  assert.equal((await req('lucia','/api/auth/me')).body.user.profile.bio,'Updated persistent synthetic athlete biography.');
  assert.equal((await req('vertice',`/api/applications/${aid}/messages`)).body.length,1);
  assert.ok((await req('lucia','/api/sponsorships')).body.some((s:any)=>s.id===sid));
  const task=(await req('vertice',`/api/deliverables/${did}`)).body;assert.equal(task.title,'Publish a reel');assert.equal(task.status,'approved');assert.equal(task.evidence_url,'https://example.com/reel');
  assert.equal((await req('vertice',`/api/sponsorships/${sid}`)).body.review_date,'2027-10-01');
  await req('lucia',`/api/contracts/${cid}/download`,'GET',undefined,403);
  await req('aqualis',`/api/contracts/${cid}/download`,'GET',undefined,404);
 });
 }finally{await stop();db.close();rmSync(dir,{recursive:true,force:true});}
});
