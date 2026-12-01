import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createElement as h,useState,act} from 'react';
import {MemoryRouter,Routes,Route,useLocation} from 'react-router-dom';
import {WorkspaceContext} from '../src/App.tsx';
import {Offers,Discover,Contracts} from '../src/pages.tsx';
import {Sponsorships} from '../src/sponsorships.tsx';
import {Results} from '../src/results.tsx';
import {Dashboard} from '../src/dashboard.tsx';
import {Applications,ApplicationDetail} from '../src/applications.tsx';
import {FundingCampaigns} from '../src/funding-campaigns.tsx';
import {ProductNav} from '../src/product-nav.tsx';
import {api,setCsrf} from '../src/api.ts';
import {createApp} from '../server/app.ts';
import {openDatabase,one,run} from '../server/db.ts';
import {seed} from '../server/seed.ts';
import {enrich} from '../server/enrich.ts';

test('desktop and mobile interaction paths preserve orientation, mutations and private data',async t=>{
 const dom=new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>',{url:'http://127.0.0.1:3000'}),w=dom.window;
 let narrow=false;const mediaListeners=new Set<()=>void>();
 Object.defineProperty(w,'matchMedia',{value:()=>({get matches(){return narrow;},media:'(max-width: 760px)',addEventListener:(_n:string,fn:()=>void)=>mediaListeners.add(fn),removeEventListener:(_n:string,fn:()=>void)=>mediaListeners.delete(fn)})});
 for(const [key,value] of Object.entries({window:w,document:w.document,navigator:w.navigator,HTMLElement:w.HTMLElement,HTMLInputElement:w.HTMLInputElement,HTMLTextAreaElement:w.HTMLTextAreaElement,sessionStorage:w.sessionStorage,localStorage:w.localStorage,IS_REACT_ACT_ENVIRONMENT:true}))Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
 const {createRoot}=await import('react-dom/client');
 const db=openDatabase(':memory:');seed(db);enrich(db);
 run(db,`INSERT INTO offers SELECT 'ux-opportunity',brand_id,'UX Trail Team',description,sport,region,values_json,type,budget,'2099-06-01','2099-07-01','2099-12-31',deliverables,'published',created_at FROM offers WHERE brand_id='brand-vertice' LIMIT 1`);
 const origin='http://127.0.0.1:3000',server=createApp(db,{origin}).listen(0,'127.0.0.1');await new Promise<void>(r=>server.once('listening',r));
 const base=`http://127.0.0.1:${(server.address() as {port:number}).port}`,nativeFetch=globalThis.fetch;let cookie='',user:any;
 globalThis.fetch=async(input:any,init:any={})=>{
  const headers=new Headers(init.headers);headers.set('origin',origin);if(cookie)headers.set('cookie',cookie);
  const response=await nativeFetch(typeof input==='string'&&input.startsWith('/api')?base+input:input,{...init,headers});
  const set=response.headers.get('set-cookie');if(set)cookie=set.split(';')[0];return response;
 };
 async function login(slug:string){const d=await api('/auth/login','POST',{email:`${slug}@vtx.test`,password:'DemoVTX2026!'});user=d.user;setCsrf(d.csrf);}
 async function data(){const [offers,people,applications,deals,dashboard]=await Promise.all([api('/offers'),api('/people'),api('/applications'),api('/sponsorships'),api('/dashboard')]);return {offers,people,applications,deals,dashboard};}
 let root:ReturnType<typeof createRoot>|undefined,location='';
 function Probe(){const l=useLocation();location=l.pathname+l.search;return null;}
 async function render(path:string){
  if(root)await act(async()=>root!.unmount());
  const initial=await data();
  function Harness(){const [state,setState]=useState(initial);return h(WorkspaceContext.Provider,{value:{user,...state,refresh:async()=>setState(await data()),reloadUser:async()=>{},notify:()=>{}}},h('div',{className:'product-shell'},h(ProductNav,{user,unread:0,onLogout:()=>{}}),h('main',null,h(Probe),h(Routes,null,h(Route,{path:'/offers',element:h(Offers)}),h(Route,{path:'/discover',element:h(Discover)}),h(Route,{path:'/sponsorships',element:h(Sponsorships)}),h(Route,{path:'/contracts',element:h(Contracts)}),h(Route,{path:'/results',element:h(Results)}),h(Route,{path:'/home',element:h(Dashboard)}),h(Route,{path:'/applications',element:h(Applications)}),h(Route,{path:'/applications/:id',element:h(ApplicationDetail)}),h(Route,{path:'/campaigns',element:h(FundingCampaigns)})))));}
  root=createRoot(document.getElementById('root')!);await act(async()=>root!.render(h(MemoryRouter,{initialEntries:[path]},h(Harness))));
 }
 function button(text:string){const el=Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find(b=>b.textContent?.includes(text));assert.ok(el,`Missing button ${text}`);return el;}
 async function click(el:HTMLElement){await act(async()=>{el.click();await new Promise(r=>setTimeout(r,25));});}
 async function input(selector:string,value:string){const el=document.querySelector(selector) as HTMLInputElement;assert.ok(el);const prototype=el.tagName==='TEXTAREA'?w.HTMLTextAreaElement.prototype:w.HTMLInputElement.prototype;await act(async()=>{Object.getOwnPropertyDescriptor(prototype,'value')!.set!.call(el,value);el.dispatchEvent(new w.Event('input',{bubbles:true}));});}
 async function waitFor(selector:string){for(let i=0;i<100;i++){if(document.querySelector(selector))return;await act(async()=>{await new Promise(r=>setTimeout(r,10));});}assert.fail('Timed out waiting for '+selector);}
 async function select(selector:string,value:string){const el=document.querySelector<HTMLSelectElement>(selector)!;assert.ok(el);await act(async()=>{Object.getOwnPropertyDescriptor(w.HTMLSelectElement.prototype,'value')!.set!.call(el,value);el.dispatchEvent(new w.Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,25));});}
 try{
  await login('lucia');
  for(const mobile of [false,true])await t.test(`${mobile?'mobile':'desktop'}: search an opportunity, open full brief and retain list state`,async()=>{
   narrow=mobile;await render('/offers');await input('input[aria-label="Search opportunities"]','UX Trail');
   const pane=document.querySelector('.master-pane') as HTMLElement;pane.scrollTop=213;await act(async()=>pane.dispatchEvent(new w.Event('scroll',{bubbles:true})));
   await click(button('UX Trail Team'));assert.match(location,/q=UX/);assert.match(location,/offer=ux-opportunity/);
   assert.equal(document.querySelector('[data-item-id="ux-opportunity"]')!.getAttribute('aria-current'),'true');
   assert.match(document.querySelector('.detail-pane')!.textContent!,/What the brand offers/);
   const detail=document.querySelector('.detail-pane') as HTMLElement;detail.scrollTop=300;
   if(mobile){assert.ok(document.querySelector('.detail-is-open'));await click(button('Back to opportunities'));assert.equal(pane.scrollTop,213);assert.equal((document.querySelector('[aria-label="Search opportunities"]') as HTMLInputElement).value,'UX Trail');await click(button('UX Trail Team'));assert.equal(detail.scrollTop,0);}
  });
  await t.test('changing the desktop selection resets only the detail scroll',async()=>{
   narrow=false;await render('/offers');const pane=document.querySelector('.master-pane') as HTMLElement,detail=document.querySelector('.detail-pane') as HTMLElement;
   pane.scrollTop=117;detail.scrollTop=360;await click(document.querySelectorAll<HTMLButtonElement>('.master-item')[1]);
   assert.equal(detail.scrollTop,0);assert.equal(pane.scrollTop,117);assert.equal(document.querySelectorAll('.master-item[aria-current="true"]').length,1);
  });
  await t.test('apply through the existing API and persist the application',async()=>{
   await render('/offers?offer=ux-opportunity');
   assert.ok(document.querySelector('.offer-primary-action .button.primary'));await click(button('Apply'));await input('textarea','My synthetic training calendar fits this endurance programme.');
   const form=document.querySelector('.modal form')!;await act(async()=>{form.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,60));});
   assert.match(location,/\/applications\//);assert.ok(one(db,"SELECT id FROM applications WHERE offer_id='ux-opportunity' AND athlete_id='athlete-lucia'"));
  });
  for(const mobile of [false,true])await t.test(`${mobile?'mobile':'desktop'}: visible brand Save, Saved view and return keep filters`,async()=>{
   narrow=mobile;await render('/discover?q=Vert');const row=document.querySelector<HTMLButtonElement>('.master-item')!;await click(row);
   assert.match(document.querySelector('.detail-pane')!.textContent!,/Open opportunities/);
   const save=document.querySelector<HTMLButtonElement>('.detail-title-row button')!;const before=!!one(db,"SELECT 1 FROM saved_profiles WHERE user_id='athlete-lucia' AND target_id='brand-vertice'");
   await click(save);assert.equal(!!one(db,"SELECT 1 FROM saved_profiles WHERE user_id='athlete-lucia' AND target_id='brand-vertice'"),!before);
   if(before)await click(document.querySelector<HTMLButtonElement>('.detail-title-row button')!);
   if(mobile){await click(button('Back to brands'));assert.equal((document.querySelector('[aria-label="Search profiles"]') as HTMLInputElement).value,'Vert');}
   assert.ok(document.querySelector('.saved-toggle'));assert.equal(document.querySelectorAll('.marketplace-sports').length,0);await click(document.querySelector<HTMLButtonElement>('.saved-toggle')!);assert.match(location,/saved=true/);assert.ok(document.querySelector('.master-item'));
  });
  const deal='demo-v2-application-lucia-active-a-sponsorship';
  for(const mobile of [false,true])await t.test(`${mobile?'mobile':'desktop'}: own deliverables and Documents do not expose brand agreement`,async()=>{
   narrow=mobile;await render(`/sponsorships?deal=${deal}`);assert.match(document.querySelector('.detail-pane')!.textContent!,/Deliverables/);
   assert.match(document.querySelector('[data-documents]')!.textContent!,/No documents available to your account/);
   assert.doesNotMatch(document.querySelector('.detail-pane')!.textContent!,/Agreement tracking|Amount:|Attach external agreement/);
   assert.equal(document.querySelectorAll('a[href^="/api/contracts/"]').length,0);await click(button('Manage Documents'));assert.match(location,/section=documents/);
  });
  await t.test('accessible metric help uses an overlay, closes on Escape and does not change content flow',async()=>{
   await render('/results');const b=document.querySelector<HTMLButtonElement>('button[aria-label="About Approved deliverables"]')!;assert.ok(b);const page=document.querySelector('.results-page')!,before=page.textContent;
   b.focus();await click(b);assert.equal(b.getAttribute('aria-expanded'),'true');const tip=document.querySelector('[role="tooltip"]') as HTMLElement;assert.ok(tip);assert.equal(tip.parentElement,document.body);assert.equal(page.textContent,before);assert.equal(document.activeElement,b);
   await act(async()=>b.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true})));assert.equal(b.getAttribute('aria-expanded'),'false');assert.equal(document.querySelector('[role="tooltip"]'),null);
  });
  await t.test('Profile has its own icon link, Sign Out stays in account and greeting has no browse button',async()=>{
   narrow=false;await render('/home');assert.ok(document.querySelector('nav a[aria-label="Profile"] svg'));assert.equal(document.querySelector('nav a[href="/contracts"]'),null);assert.ok(document.querySelector('.rail-account-options button'));assert.match(document.querySelector('.home-greeting')!.textContent!,/Hi, Luc/);assert.doesNotMatch(document.querySelector('.home-greeting')!.textContent!,/Browse/);
   const pin=document.querySelector<HTMLButtonElement>('.rail-pin')!;await click(pin);assert.equal(pin.getAttribute('aria-pressed'),'true');assert.equal(localStorage.getItem('vtx-nav-pinned'),'true');
  });
  await t.test('mobile navigation opens by touch activation and Escape returns keyboard focus',async()=>{
   narrow=true;await render('/home');const toggle=document.querySelector<HTMLButtonElement>('[aria-label="Open navigation"]')!;
   await click(toggle);assert.equal(toggle.getAttribute('aria-expanded'),'true');assert.equal(document.querySelector('.nav-rail')!.getAttribute('data-mobile-open'),'true');
   await act(async()=>document.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true})));assert.equal(toggle.getAttribute('aria-expanded'),'false');assert.equal(document.activeElement,toggle);
  });
  await login('vertice');
  await t.test('Index fixture is consistent in Athletes, profile and exact application; no fallback to Open Calls',async()=>{
   narrow=false;await render('/discover?q=Lucia');await click(document.querySelector<HTMLButtonElement>('.master-item')!);
   assert.match(document.querySelector('.master-item .index-preview')!.textContent!,/84\/100/);
   assert.match(document.querySelector('.detail-pane .index-card')!.textContent!,/84\/100/);
   const link=document.querySelector<HTMLAnchorElement>('a[href="/applications/demo-v2-application-lucia-active-a"]');assert.ok(link,'Each application must have an explicit ID link even with no offer selected');
   assert.equal(document.querySelector('.profile-action-panel a[href="/offers"]'),null);
   await click(link);await waitFor('.application-status-bar');assert.equal(location,'/applications/demo-v2-application-lucia-active-a');
   assert.match(document.querySelector('.index-card')!.textContent!,/84\/100/);
  });
  await t.test('Lucia Season partners status opens the exact application; deliverable review persists into the filtered report',async()=>{
   narrow=false;await render('/applications');
   const link=document.querySelector<HTMLAnchorElement>('td a[aria-label*="Season partners"][href="/applications/demo-v2-application-lucia-active-a"]');assert.ok(link);
   await click(link);await waitFor('.application-status-bar');assert.equal(location,'/applications/demo-v2-application-lucia-active-a');
   const view=Array.from(document.querySelectorAll<HTMLAnchorElement>('a')).find(a=>a.textContent?.includes('View collaboration'))!;assert.equal(view.getAttribute('href'),'/sponsorships?deal='+deal);await click(view);
   const task=document.querySelectorAll<HTMLElement>('.task-block')[1];assert.match(task.textContent!,/Submitted for review/);await click(task.querySelector<HTMLButtonElement>('button')!);
   await select('.modal select','approved');await act(async()=>{document.querySelector('.modal form')!.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,70));});
   assert.equal(one(db,'SELECT status FROM deliverables WHERE id=?',deal+'-deliverable-1')!.status,'approved');
   await render('/sponsorships?deal='+deal);assert.match(document.querySelectorAll('.task-block')[1].textContent!,/Approved/);
   const results=Array.from(document.querySelectorAll<HTMLAnchorElement>('a')).find(a=>a.textContent==='View results')!;await click(results);assert.equal(location,'/results?deal='+deal);assert.equal(document.querySelectorAll('.result-partner-block').length,1);
   assert.match(document.querySelector('.result-deliverables')!.textContent!,/Approved/);
   const exactTotal=one(db,'SELECT SUM(sales) n FROM results WHERE sponsorship_id=?',deal)!.n;assert.ok(document.querySelector('.report-totals')!.textContent!.includes(new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(exactTotal)));
   await render(location);assert.equal(document.querySelectorAll('.result-partner-block').length,1);
   await input('[aria-label="Results period from"]','2099-01-01');assert.equal(document.querySelectorAll('.result-partner-block').length,0);assert.match(document.querySelector('.report-totals')!.textContent!,/0/);
   await render('/results?deal='+deal);assert.match(document.querySelector('.result-source')!.textContent!,/Synthetic example report/);
  });
  await t.test('applications in other states open their own detail instead of a recruitment fallback',async()=>{
   const id=one(db,"SELECT a.id FROM applications a JOIN offers o ON o.id=a.offer_id WHERE o.brand_id='brand-vertice' AND a.status='reviewing' LIMIT 1")!.id;for(const state of ['submitted','reviewing','proposed','shortlisted','rejected','withdrawn']){run(db,'UPDATE applications SET status=? WHERE id=?',state,id);await render('/applications');await click(document.querySelector<HTMLAnchorElement>(`td a[href="/applications/${id}"]`)!);await waitFor('.application-status-bar');assert.equal(location,'/applications/'+id);assert.ok(document.querySelector('.index-card'));}
  });
  await t.test('funding examples retain segment filters and identify the missing VTX connection',async()=>{
   await render('/campaigns');await waitFor('.stack .card');assert.match(document.querySelector('.page')!.textContent!,/authorized VTX campaigns API/);await select('select','club');assert.equal(document.querySelectorAll('.stack .card').length,1);assert.match(document.querySelector('.stack')!.textContent!,/club/);
  });
  await t.test('athlete sees the approved review state but cannot obtain the brand agreement or amount',async()=>{
   await login('lucia');await render('/sponsorships?deal='+deal);assert.match(document.querySelectorAll('.task-block')[1].textContent!,/Approved/);await render('/results?deal='+deal);assert.match(document.querySelector('.result-deliverables')!.textContent!,/Approved/);
   const privateId=one(db,'SELECT id FROM contracts WHERE sponsorship_id=?',deal)!.id;
   await assert.rejects(api('/contracts/'+privateId+'/download'));const safe=await api('/sponsorships/'+deal);assert.equal('value' in safe,false);assert.equal('terms' in safe,false);assert.deepEqual(safe.contracts,[]);await login('vertice');
  });
  await t.test('brand documents live only inside the collaboration and legacy URL opens that section',async()=>{
   narrow=false;await render(`/contracts?deal=${deal}`);assert.match(location,/sponsorships\?deal=.*section=documents/);assert.ok(document.querySelector('[data-documents] a[href^="/api/contracts/"]'));
   await render('/results');assert.ok(document.querySelectorAll('.result-partner-block').length>1);assert.equal(document.querySelectorAll('.report-context details').length,0);
  });
 }finally{if(root)await act(async()=>root!.unmount());globalThis.fetch=nativeFetch;await new Promise<void>(r=>server.close(()=>r()));db.close();dom.window.close();}
});
