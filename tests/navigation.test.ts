import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createElement as h,useState,act} from 'react';
import {MemoryRouter,Routes,Route,useLocation} from 'react-router-dom';
import App,{WorkspaceContext} from '../src/App.tsx';
import {Offers,Discover,Contracts} from '../src/pages.tsx';
import {Sponsorships} from '../src/sponsorships.tsx';
import {Results} from '../src/results.tsx';
import {Dashboard} from '../src/dashboard.tsx';
import {Applications,ApplicationDetail} from '../src/applications.tsx';
import {FundingCampaigns} from '../src/funding-campaigns.tsx';
import {ProfilePage} from '../src/profiles.tsx';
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
 run(db,`INSERT INTO offers(id,brand_id,title,description,sport,region,values_json,type,budget,deadline,start_date,end_date,deliverables,status,created_at) SELECT 'ux-opportunity',brand_id,'UX Trail Team',description,sport,region,values_json,type,budget,'2099-06-01','2099-07-01','2099-12-31',deliverables,'published',created_at FROM offers WHERE brand_id='brand-vertice' LIMIT 1`);
 run(db,`INSERT INTO offers(id,brand_id,title,description,sport,region,values_json,type,budget,deadline,start_date,end_date,deliverables,status,created_at) SELECT 'ux-home',brand_id,'Home Trail Team',description,sport,region,values_json,type,budget,deadline,start_date,end_date,deliverables,status,created_at FROM offers WHERE id='ux-opportunity'`);
 const origin='http://127.0.0.1:3000';
 const previousSynthetic=process.env.INSTAGRAM_SYNTHETIC;process.env.INSTAGRAM_SYNTHETIC='true';
 const server=createApp(db,{origin}).listen(0,'127.0.0.1');
 if(previousSynthetic===undefined)delete process.env.INSTAGRAM_SYNTHETIC;else process.env.INSTAGRAM_SYNTHETIC=previousSynthetic;
 await new Promise<void>(r=>server.once('listening',r));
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
  function Harness(){const [state,setState]=useState(initial);return h(WorkspaceContext.Provider,{value:{user,...state,refresh:async()=>setState(await data()),reloadUser:async()=>{},notify:()=>{}}},h('div',{className:'product-shell'},h(ProductNav,{user,unread:0,onLogout:()=>{}}),h('main',null,h(Probe),h(Routes,null,h(Route,{path:'/offers',element:h(Offers)}),h(Route,{path:'/discover',element:h(Discover)}),h(Route,{path:'/sponsorships',element:h(Sponsorships)}),h(Route,{path:'/contracts',element:h(Contracts)}),h(Route,{path:'/results',element:h(Results)}),h(Route,{path:'/home',element:h(Dashboard)}),h(Route,{path:'/profile',element:h(ProfilePage)}),h(Route,{path:'/applications',element:h(Applications)}),h(Route,{path:'/applications/:id',element:h(ApplicationDetail)}),h(Route,{path:'/campaigns',element:h(FundingCampaigns)})))));}
  root=createRoot(document.getElementById('root')!);await act(async()=>root!.render(h(MemoryRouter,{initialEntries:[path]},h(Harness))));
 }
 function button(text:string){const buttons=Array.from(document.querySelectorAll<HTMLButtonElement>('button'));const el=buttons.find(b=>b.textContent?.trim()===text)||buttons.find(b=>b.textContent?.includes(text));assert.ok(el,`Missing button ${text}`);return el;}
 async function click(el:HTMLElement){await act(async()=>{el.click();await new Promise(r=>setTimeout(r,25));});}
 async function input(selector:string,value:string){const el=document.querySelector(selector) as HTMLInputElement;assert.ok(el);const prototype=el.tagName==='TEXTAREA'?w.HTMLTextAreaElement.prototype:w.HTMLInputElement.prototype;await act(async()=>{Object.getOwnPropertyDescriptor(prototype,'value')!.set!.call(el,value);el.dispatchEvent(new w.Event('input',{bubbles:true}));});}
 async function waitFor(selector:string,attempts=100){for(let i=0;i<attempts;i++){if(document.querySelector(selector))return;await act(async()=>{await new Promise(r=>setTimeout(r,10));});}assert.fail('Timed out waiting for '+selector);}
 async function select(selector:string,value:string){const el=document.querySelector<HTMLSelectElement>(selector)!;assert.ok(el);await act(async()=>{Object.getOwnPropertyDescriptor(w.HTMLSelectElement.prototype,'value')!.set!.call(el,value);el.dispatchEvent(new w.Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,25));});}
 try{
  await login('lucia');
  for(const mobile of [false,true])await t.test(`${mobile?'mobile':'desktop'}: visual Home shows live counts and opens the exact next deliverable`,async()=>{
   narrow=mobile;await render('/home');
   const {deals,applications}=await data();
   const active=deals.filter((deal:any)=>deal.status==='active');
   const tasks=active.flatMap((deal:any)=>deal.deliverables.filter((task:any)=>['pending','changes_requested'].includes(task.status)).map((task:any)=>({...task,sid:deal.id}))).sort((a:any,b:any)=>a.due.localeCompare(b.due));
   assert.deepEqual(Array.from(document.querySelectorAll('.glance-stats strong'),node=>Number(node.textContent)),[active.length,applications.length,applications.reduce((sum:number,a:any)=>sum+a.unread,0)]);
   assert.equal(document.querySelectorAll('.athlete-home details').length,0);
   assert.equal(document.querySelectorAll('.glance-task').length,Math.min(3,tasks.length));
   assert.match(document.querySelector('.glance-focus h2')!.textContent!,new RegExp(tasks[0].title));
   await click(button('Submit deliverable'));assert.equal(document.querySelector('.modal .delivery-context h3')!.textContent,tasks[0].title);
   await click(document.querySelector<HTMLButtonElement>('.modal [aria-label="Close dialog"]')!);
   await click(document.querySelector<HTMLAnchorElement>('.glance-task')!);
   assert.equal(location,'/sponsorships?deal='+tasks[0].sid+'&deliverable='+tasks[0].id);
   assert.ok(document.querySelector(`[data-deliverable-id="${tasks[0].id}"]`));
  });
  await t.test('visual Home handles a new athlete without partnerships or evaluation',async()=>{
   run(db,`INSERT INTO users(id,email,password_hash,role,name,profile,created_at) SELECT 'athlete-glance','glance@vtx.test',password_hash,role,'New athlete',profile,created_at FROM users WHERE id='athlete-lucia'`);
   await login('glance');await render('/home');
   assert.match(document.querySelector('.home-greeting .banner-index')!.textContent!,/Pending evaluation/);
   assert.match(document.querySelector('.glance-clear')!.textContent!,/All caught up/);
   assert.equal(document.querySelector('.glance-empty')!.getAttribute('href'),'/offers?sort=fit');
   assert.equal(document.querySelector('.glance-focus a.button.primary')!.textContent,'Explore opportunities');
   assert.doesNotMatch(document.querySelector('.athlete-home')!.textContent!,/NaN|Infinity|0\/0/);
   await login('lucia');
  });
  await t.test('brand discovery applies, combines and clears offer filters',async()=>{
   run(db,"UPDATE offers SET compensation_json=? WHERE id='offer-vertice-0'",JSON.stringify(['Product Included','Commission']));
   run(db,"UPDATE offers SET compensation_json=? WHERE id='offer-vertice-1'",JSON.stringify(['Fixed Pay']));
   await render('/discover?q=Vert');
   await click(button('Brand Ambassador'));
   assert.ok(document.querySelector('[data-item-id="brand-vertice"]'));
   await click(button('Fixed Pay'));
   assert.equal(document.querySelector('[data-item-id="brand-vertice"]'),null);
   await click(button('Brand Ambassador'));
   assert.ok(document.querySelector('[data-item-id="brand-vertice"]'));
   await click(button('Clear filters'));
   assert.equal(location,'/discover?q=Vert');
   await render('/offers?offer=offer-vertice-0');
   const tags=Array.from(document.querySelectorAll('.opportunity-detail .tags span'),el=>el.textContent);
   assert.deepEqual(tags.slice(0,3),['Brand Ambassador','Product Included','Commission']);
  });
  for(const mobile of [false,true])await t.test(`${mobile?'mobile':'desktop'}: Discover unifies both directories and restores their separate searches`,async()=>{
   narrow=mobile;await render('/offers?q=Home+Trail&sort=fit');
   assert.equal(document.querySelector('main h1')!.textContent,'Discover');
   assert.equal(document.querySelectorAll('.rail-group a[aria-label="Discover"]').length,1);
   assert.equal(document.querySelector('.rail-group a[aria-label="Brands"]'),null);
   assert.equal(document.querySelector('.discover-tabs [aria-current="page"]')!.textContent,'Opportunities');
   await click(document.querySelector<HTMLAnchorElement>('.discover-tabs a[href^="/discover"]')!);
   await input('[aria-label="Search profiles"]','Vert');
   assert.equal(document.querySelector('.discover-tabs [aria-current="page"]')!.textContent,'Brands');
   assert.ok(document.querySelector('.rail-group a[aria-label="Discover"].active'));
   if(mobile)assert.equal(document.querySelector('.athlete-tabs a.is-current')!.textContent,'Discover');
   await click(document.querySelector<HTMLAnchorElement>('.discover-tabs a[href^="/offers"]')!);
   assert.equal(document.querySelector<HTMLInputElement>('[aria-label="Search opportunities"]')!.value,'Home Trail');
   assert.equal(new URLSearchParams(location.split('?')[1]).get('sort'),'fit');
   await click(document.querySelector<HTMLAnchorElement>('.discover-tabs a[href^="/discover"]')!);
   assert.equal(document.querySelector<HTMLInputElement>('[aria-label="Search profiles"]')!.value,'Vert');
  });
  await t.test('mobile Home to Best match cards, concrete fit reasons, filters back and Apply',async()=>{
   narrow=true;await render('/home');
   assert.deepEqual(Array.from(document.querySelectorAll('nav a')).slice(0,5).map(a=>a.textContent),['Home','Profile','Discover','Applications','Sponsorships']);
   const explore=document.querySelector<HTMLAnchorElement>('.glance-opportunities header a[href="/offers?sort=fit"]')!;assert.equal(explore.textContent?.trim(),'Explore opportunities');await click(explore);assert.equal(location,'/offers?sort=fit');
   await input('[aria-label="Search opportunities"]','Home Trail');
   await select('[aria-label="Sport"]','Trail running');
   await select('[aria-label="Collaboration type"]','Ambassador');
   const offer=(await api('/offers')).find((o:any)=>o.id==='ux-home');assert.ok(offer.match);
   const card=document.querySelector('.opportunity-card')!;assert.ok(card.textContent!.includes(offer.match.score+'%'));assert.match(card.textContent!,/Offer Fit/);
   const pane=document.querySelector('.master-pane') as HTMLElement;pane.scrollTop=137;await act(async()=>pane.dispatchEvent(new w.Event('scroll',{bubbles:true})));
   await click(card.querySelector<HTMLButtonElement>('.master-item')!);
   assert.ok(document.querySelector('.opportunity-detail .fit-explanation')!.textContent!.includes(offer.match.score+'%'));
   assert.match(document.querySelector('.fit-explanation')!.textContent!,/athlete lists.*offer requests/);assert.match(document.querySelector('.fit-explanation')!.textContent!,/athlete region.*offer region/);
   await click(button('Back to opportunities'));assert.equal(pane.scrollTop,137);assert.match(location,/sort=fit/);assert.match(location,/q=Home/);const filters=new URLSearchParams(location.split('?')[1]);assert.equal(filters.get('sport'),'Trail running');assert.equal(filters.get('type'),'Ambassador');
   await click(document.querySelector<HTMLButtonElement>('.opportunity-card .master-item')!);await click(button('Apply'));await input('.modal textarea','My synthetic athlete calendar fits this opportunity.');
   await act(async()=>{document.querySelector('.modal form')!.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,70));});
   assert.match(location,/applications\//);await render('/offers?q=Home+Trail');const application=one(db,"SELECT id FROM applications WHERE offer_id='ux-home' AND athlete_id='athlete-lucia'")!;
   assert.equal(document.querySelectorAll('.opportunity-card button').length,1);
   await click(document.querySelector<HTMLButtonElement>('.opportunity-card .master-item')!);assert.equal(document.querySelector('.offer-primary-action a')!.textContent,'View application');
  });
  await t.test('profile links to matching opportunities without a second recommendation list',async()=>{
   await render('/profile');const link=document.querySelector<HTMLAnchorElement>('.profile-next-step a')!;assert.equal(link.textContent,'See matching opportunities');assert.equal(link.getAttribute('href'),'/offers?sort=fit');assert.equal(document.querySelector('.profile-page .opportunity-card'),null);await click(link);assert.equal(location,'/offers?sort=fit');
  });
  await t.test('incomplete profile has no numeric score and can still explore and open Apply',async()=>{
   const complete=user.profile;run(db,'UPDATE users SET profile=? WHERE id=?',JSON.stringify({...complete,sports:[],region:''}),'athlete-lucia');await login('lucia');
   try{
    await render('/home');assert.match(document.querySelector('.home-next-step')!.textContent!,/Add your sports and location/);assert.equal(document.querySelector('.home-next-step a.button.primary')!.textContent,'Complete your profile');
    await click(document.querySelector<HTMLAnchorElement>('.home-explore-link')!);assert.equal(location,'/offers?sort=fit');
    const offers=await api('/offers');assert.ok(offers.every((o:any)=>!o.match));assert.match(document.querySelector('.opportunity-card .offer-fit-label')!.textContent!,/Not enough profile data/);assert.doesNotMatch(document.querySelector('.opportunity-card .offer-fit-label')!.textContent!,/0%/);
    const available=offers.find((o:any)=>!o.myApplicationId&&o.status==='published'&&o.deadline>=new Date().toISOString().slice(0,10));assert.ok(available);await render('/offers?offer='+available.id);
    assert.match(document.querySelector('.opportunity-detail')!.textContent!,/Not enough profile data/);assert.equal(button('Apply').disabled,false);await click(button('Apply'));assert.ok(document.querySelector('.modal textarea'));
   }finally{run(db,'UPDATE users SET profile=? WHERE id=?',JSON.stringify(complete),'athlete-lucia');await login('lucia');}
  });
  await t.test('empty Applications offers one useful next step',async()=>{
   run(db,`INSERT INTO users(id,email,password_hash,role,name,profile,created_at) SELECT 'athlete-empty','empty@vtx.test',password_hash,role,'Empty athlete',profile,created_at FROM users WHERE id='athlete-lucia'`);await login('empty');await render('/applications');
   assert.match(document.querySelector('.empty')!.textContent!,/You haven.t applied yet. Explore opportunities to find your first match./);const link=document.querySelector<HTMLAnchorElement>('.empty-next-step')!;assert.equal(link.textContent,'Explore opportunities');await click(link);assert.equal(location,'/offers?sort=fit');await login('lucia');
  });
  for(const mobile of [false,true])await t.test(`${mobile?'mobile':'desktop'}: search an opportunity, open full brief and retain list state`,async()=>{
   narrow=mobile;await render('/offers');await input('input[aria-label="Search opportunities"]','UX Trail');
   const pane=document.querySelector('.master-pane') as HTMLElement;pane.scrollTop=213;await act(async()=>pane.dispatchEvent(new w.Event('scroll',{bubbles:true})));
   await click(button('UX Trail Team'));assert.match(location,/q=UX/);assert.match(location,/offer=ux-opportunity/);
   assert.equal(document.querySelector('[data-item-id="ux-opportunity"]')!.getAttribute('aria-current'),'true');
   assert.match(document.querySelector('.detail-pane')!.textContent!,/Support offered/);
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
  for(const mobile of [false,true])await t.test(`${mobile?'mobile':'desktop'}: direct agreement link leaves athlete deliverables accessible`,async()=>{
   narrow=mobile;await render('/sponsorships?deal='+deal+'&section=agreement');assert.match(document.querySelector('.detail-pane')!.textContent!,/Deliverables/);
   assert.equal(document.querySelector('[data-documents]'),null);
   assert.doesNotMatch(document.querySelector('.detail-pane')!.textContent!,/Agreement tracking|Amount:|Attach external agreement/);
   assert.equal(document.querySelectorAll('a[href^="/api/contracts/"]').length,0);assert.doesNotMatch(document.querySelector('.detail-pane')!.textContent!,/Agreement · Private/);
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
   await render('/home');
   const reviewLink=document.querySelector<HTMLAnchorElement>('.next-delivery a')!;
   assert.match(reviewLink.getAttribute('href')!,/deal=.+&deliverable=.+/);
   await click(reviewLink);
   const target=new URLSearchParams(location.split('?')[1]).get('deliverable');
   assert.equal((document.activeElement as HTMLElement).dataset.deliverableId,target);
   await render('/sponsorships?deal='+deal+'&deliverable='+deal+'-deliverable-1');
   const task=document.querySelector<HTMLElement>('[data-deliverable-id="'+deal+'-deliverable-1"]')!.closest<HTMLElement>('.task-block')!;assert.match(task.textContent!,/Submitted for review/);
   assert.ok([...task.querySelectorAll('button')].some(b=>b.textContent==='Request changes'));
   await click([...task.querySelectorAll('button')].find(b=>b.textContent==='Approve evidence')!);
   await act(async()=>{document.querySelector('.modal form')!.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,70));});
   assert.equal(one(db,'SELECT status FROM deliverables WHERE id=?',deal+'-deliverable-1')!.status,'approved');
   await render('/sponsorships?deal='+deal);assert.match(document.querySelector('[data-deliverable-id="'+deal+'-deliverable-1"]')!.closest('.task-block')!.textContent!,/Approved/);
   const results=Array.from(document.querySelectorAll<HTMLAnchorElement>('a')).find(a=>a.textContent==='View results')!;await click(results);assert.equal(location,'/results?deal='+deal);assert.equal(document.querySelectorAll('.result-partner-block').length,1);
   assert.match(document.querySelector('.result-deliverables')!.textContent!,/Approved/);
   const exactTotal=one(db,'SELECT SUM(sales) n FROM results WHERE sponsorship_id=?',deal)!.n;assert.ok(document.querySelector('.report-totals')!.textContent!.includes(new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(exactTotal)));
   await render(location);assert.equal(document.querySelectorAll('.result-partner-block').length,1);
   await input('[aria-label="Results period from"]','2099-01-01');assert.ok(document.querySelector('.result-source'));
   await click(button('Apply dates'));
   assert.equal(document.querySelectorAll('.result-source').length,0);
   assert.equal(document.querySelectorAll('.result-partner-block').length,1);
   assert.match(document.querySelector('.roi-stat')!.textContent!,/Not available/);
   assert.match(document.querySelector('.result-deliverables')!.textContent!,/Approved/);
   await click(button('Clear dates'));assert.ok(document.querySelector('.result-source'));assert.equal(location,'/results?deal='+deal);
   await render('/results?deal='+deal);assert.match(document.querySelector('.result-source')!.textContent!,/Synthetic example report/);
  });
  await t.test('applications in other states open their own detail instead of a recruitment fallback',async()=>{
   const id=one(db,"SELECT a.id FROM applications a JOIN offers o ON o.id=a.offer_id WHERE o.brand_id='brand-vertice' AND a.status='reviewing' LIMIT 1")!.id;for(const state of ['submitted','reviewing','proposed','shortlisted','rejected','withdrawn']){run(db,'UPDATE applications SET status=? WHERE id=?',state,id);await render('/applications');await click(document.querySelector<HTMLAnchorElement>(`td a[href="/applications/${id}"]`)!);await waitFor('.application-status-bar');assert.equal(location,'/applications/'+id);assert.ok(document.querySelector('.index-card'));}
  });
  await t.test('funding examples retain segment filters and identify the missing VTX connection',async()=>{
   await render('/campaigns');await waitFor('.stack .card');assert.match(document.querySelector('.page')!.textContent!,/authorized VTX campaigns API/);await select('select','club');assert.equal(document.querySelectorAll('.stack .card').length,1);assert.match(document.querySelector('.stack')!.textContent!,/club/);
  });
  await t.test('athlete sees the approved review state but cannot obtain the brand agreement or amount',async()=>{
   await login('lucia');await render('/sponsorships?deal='+deal);assert.match(document.querySelector('[data-deliverable-id="'+deal+'-deliverable-1"]')!.closest('.task-block')!.textContent!,/Approved/);await render('/results?deal='+deal);assert.match(document.querySelector('.result-deliverables')!.textContent!,/Approved/);
   const privateId=one(db,'SELECT id FROM contracts WHERE sponsorship_id=?',deal)!.id;
   await assert.rejects(api('/contracts/'+privateId+'/download'));const safe=await api('/sponsorships/'+deal);assert.equal('value' in safe,false);assert.equal('terms' in safe,false);assert.deepEqual(safe.contracts,[]);await login('vertice');
  });
  await t.test('registration UI saves and resumes a real athlete draft, explains pending Index, and exposes the chosen tag to brands',async()=>{
   await api('/auth/logout','POST',{});if(root)await act(async()=>root!.unmount());root=createRoot(document.getElementById('root')!);
   narrow=true;await act(async()=>root!.render(h(MemoryRouter,{initialEntries:['/register?role=athlete']},h(App))));await waitFor('.entry-form input[autocomplete="name"]');
   await input('.entry-form input[autocomplete="name"]','Signup flow athlete');await input('.entry-form input[type="email"]','signup-flow@example.com');await input('.entry-form input[type="password"]','ValidPassword123!');
   await act(async()=>{document.querySelector('.entry-form form')!.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,80));});await waitFor('.onboarding-page');
   async function submitSetup(){await act(async()=>{document.querySelector('.onboarding-page form')!.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,80));});}
   assert.equal(document.querySelectorAll('.athlete-steps .athlete-step').length,3);
   assert.equal(document.querySelector('.onboarding-page form'),null);
   await click(document.querySelector<HTMLButtonElement>('.athlete-step.identity')!);
   assert.ok(document.querySelector('dialog[open] .athlete-profile-form'));
   assert.equal(document.activeElement?.textContent,'Profile basics');
   const nameInput='.onboarding-page input[required]:not([type=number]):not([aria-label])';
   assert.equal(document.querySelector<HTMLInputElement>(nameInput)!.value,'Signup flow athlete');
   await input(nameInput,'Signup flow athlete edited');
   await input('.onboarding-page input[type=number]','31');
   await select('.onboarding-page select[required]','Prefer not to say');
   await click(Array.from(document.querySelectorAll('label')).find(el=>el.textContent?.includes('Show my age range to brands'))!);
   await click(button('Trail running'));await input('[aria-label="Setup country"]','Spain');
   await act(async()=>{document.querySelector('dialog')!.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,80));});
   assert.equal(document.querySelector('.onboarding-page form'),null);
   assert.equal(document.activeElement,document.querySelector<HTMLButtonElement>('.athlete-step.identity')!);
   assert.equal((await api('/auth/me')).user.athleteDetails.age,31);
   await click(document.querySelector<HTMLButtonElement>('.athlete-step.identity')!);
   await submitSetup();await click(button('Save & exit'));await waitFor('.home-next-step');
   assert.match(document.querySelector('.banner-index')!.textContent!,/Pending evaluation/);assert.equal(document.querySelector('.banner-index svg'),null);
   await click(document.querySelector<HTMLAnchorElement>('.home-next-step a[href="/onboarding"]')!);await waitFor('.onboarding-page');
   assert.equal(document.querySelector('.onboarding-page form'),null);
   await click(document.querySelector<HTMLButtonElement>('.athlete-step.preferences')!);
   assert.match(document.querySelector('dialog h2')!.textContent!,/Partnership preferences/);
   const ambassador=button('Brand Ambassador');
   await click(document.querySelector<HTMLElement>('.athlete-collaboration-guide summary')!);
   assert.equal(document.querySelectorAll('.athlete-collaboration-guide[open] dt').length,6);
   assert.equal(ambassador.getAttribute('aria-pressed'),'false');
   await click(button('Back'));
   assert.equal(document.querySelector<HTMLInputElement>('.onboarding-page input[type=number]')!.value,'31');
   await submitSetup();await click(button('Skip preferences'));await waitFor('.athlete-social-accounts > button');
   assert.equal(document.querySelector('dialog .athlete-step-body fieldset > section')!.getAttribute('aria-labelledby'),'athlete-review-tags-title');
   assert.equal(document.querySelectorAll('.athlete-social-accounts > button').length,1);
   assert.equal(document.querySelector('input[value*="instagram.com"]'),null);
   await click(button('Connect Instagram'));await waitFor('[role="dialog"]');
   assert.match(document.querySelector('[role="dialog"]')!.textContent!,/limited sample/);
   assert.equal((await api('/instagram')).stage,'idle');
   await click(button('Use a profile link instead'));
   await input('[role="dialog"] input[type="url"]','https://www.instagram.com/example.athlete/');
   await click(button('Done'));
   assert.equal(document.querySelector('[role="dialog"]'),null);
   assert.ok(document.querySelector('.story-layout a[href="https://www.instagram.com/example.athlete/"]'));
   await click(button('Connect Instagram'));
   await click(button('Continue to Instagram'));await waitFor('[role="dialog"][aria-label="Instagram import"]');
   await click(button('Continue in VTX'));assert.equal(document.querySelector('[role="dialog"]'),null);
   assert.ok(document.querySelector('dialog[open]'));
   await waitFor('[aria-label="Suggested tags"] .chip',300);
   assert.match(document.querySelector('.story-name')!.textContent!,/25–34/);
   const strength=(scope:string)=>Array.from(document.querySelectorAll<HTMLButtonElement>(scope+' .chip')).find(chip=>chip.textContent?.trim()==='Strength training')!;
   const suggested='[aria-label="Suggested tags"]',catalog='[aria-label="Tag catalog"]';
   assert.equal(document.querySelectorAll('.athlete-social-accounts > button').length,1);
   assert.doesNotMatch(document.querySelector(suggested)!.textContent!,/synthetic training log/i);
   await click(strength(suggested));
   assert.equal(strength(catalog).getAttribute('aria-pressed'),'true');
   assert.match(document.querySelector('.story-tags')!.textContent!,/Strength training/);
   await click(strength(catalog));
   assert.equal(strength(suggested).getAttribute('aria-pressed'),'false');
   assert.doesNotMatch(document.querySelector('.story-tags')?.textContent||'',/Strength training/);
   await click(button('Vegan'));await submitSetup();await waitFor('.index-state');
   assert.match(document.querySelector('.index-state')!.textContent!,/Pending evaluation/);
   await click(Array.from(document.querySelectorAll<HTMLAnchorElement>('a')).find(a=>a.textContent==='Go to Home')!);await waitFor('.home-greeting');
   const fresh=(await api('/auth/me')).user;assert.equal(fresh.onboarding.complete,true);assert.equal(fresh.index,undefined);assert.deepEqual(fresh.profile.tags,['Vegan']);
   await click(document.querySelector<HTMLAnchorElement>('nav a[href="/profile"]')!);await waitFor('.profile-page');await click(button('Edit profile'));await click(button('Adventure'));
   await act(async()=>{document.querySelector('.profile-page form')!.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await new Promise(r=>setTimeout(r,80));});assert.deepEqual((await api('/auth/me')).user.profile.tags,['Vegan','Adventure']);

   if(root)await act(async()=>root!.unmount());root=undefined;await api('/auth/logout','POST',{});await login('vertice');narrow=false;
   await render('/discover?tag=Vegan&q=Signup');assert.equal(document.querySelectorAll('.master-item').length,1);assert.match(document.querySelector('.master-item')!.textContent!,/Signup flow athlete/);
   await render('/discover?order=spi');const ids=Array.from(document.querySelectorAll<HTMLElement>('.master-item')).map(el=>el.dataset.itemId);assert.equal(ids[0],'athlete-iker');assert.ok(ids.indexOf(fresh.id)>2);
   await render('/sponsorships');assert.ok(document.querySelector('.search-input'));assert.match(document.querySelector('h1')!.textContent!,/Sponsorships/);const pin=document.querySelector<HTMLButtonElement>('.rail-pin')!;if(pin.getAttribute('aria-pressed')!=='true')await click(pin);assert.equal(document.querySelector('.nav-rail')!.getAttribute('data-pinned'),'true');assert.ok(document.querySelector('.master-item'));
  });
  await t.test('brand documents live only inside the collaboration and legacy URL opens that section',async()=>{
   narrow=false;await render(`/contracts?deal=${deal}`);assert.deepEqual(Array.from(document.querySelectorAll('nav a')).slice(0,3).map(a=>a.getAttribute('href')),['/home','/sponsorships','/applications']);assert.ok(document.querySelector('nav a[aria-label="Open Calls"]'));assert.match(location,/sponsorships\?deal=.*section=documents/);assert.ok(document.querySelector('[data-documents] a[href^="/api/contracts/"]'));
   await render('/results');assert.ok(document.querySelectorAll('.result-partner-block').length>1);assert.equal(document.querySelectorAll('.report-context details').length,0);
  });
 }finally{if(root)await act(async()=>root!.unmount());globalThis.fetch=nativeFetch;await new Promise<void>(r=>server.close(()=>r()));db.close();dom.window.close();}
});
