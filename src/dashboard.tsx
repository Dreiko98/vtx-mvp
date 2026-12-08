import {canSubmitDeliverable,type DeliveryTask} from './delivery';
import {SubmitDelivery} from './submissions';
import {IndexGauge} from './index-gauge';
import {Link} from 'react-router-dom';
import {useState} from 'react';
import {Plus,MessageCircle} from 'lucide-react';
import {hasOfferFitData,compareOfferFit} from './domain';
import {useWorkspace} from './App';
import {Badge,DeliverableBadge,Empty,Fold,Header,Monogram,OfferFitBadge,Score,day,money} from './ui';

export function Dashboard(){
 const {user,dashboard,applications,deals,offers}=useWorkspace();
 const brand=user.role==='brand',fitReady=hasOfferFitData(user.profile);
 const awaiting=applications.filter(a=>brand?['submitted','shortlisted','proposed','negotiating'].includes(a.status):false);
 const tasks=deals.filter(s=>s.status==="active").flatMap(s=>s.deliverables
  .filter((d:any)=>d.status!=='approved')
  .map((d:any)=>({...d,partner:brand?s.athlete_name:s.brand_name,sid:s.id})))
  .sort((a,b)=>a.due.localeCompare(b.due));
 const next=tasks.find(t=>brand?t.status==="submitted":["pending","changes_requested"].includes(t.status));
 const unread=applications.reduce((n,a)=>n+a.unread,0);
 const recommendations=[...offers].filter(o=>o.status==='published'&&o.deadline>=new Date().toISOString().slice(0,10)&&!o.myApplicationId&&(!user.athleteDetails?.paidOnly||o.compensation.some(value=>value==='Fixed Pay'||value==='Commission')))
  .sort((a,b)=>compareOfferFit(a.match,b.match)).slice(0,3);
 const conversations=applications.filter(a=>a.last_message).slice(0,3);
 const taskCount=awaiting.length+tasks.length;
 const [showAll,setShowAll]=useState(false);
 const [submission,setSubmission]=useState<DeliveryTask|null>(null);
 const visibleApplications=showAll?awaiting:awaiting.slice(0,3);
 const visibleTasks=showAll?tasks:tasks.slice(0,Math.max(0,3-visibleApplications.length));

 return <div className="page dashboard-page">
  <section className="home-greeting"><div><time className="home-date">{new Intl.DateTimeFormat("en-GB",{dateStyle:"full"}).format(new Date())}</time><h1>{brand?"Workspace":"Today"}</h1><p className="home-welcome">{`Hi, ${user.name.split(" ")[0]}`}</p><p>{taskCount?`${taskCount} ${taskCount===1?'item needs':'items need'} your attention.`:'You are up to date.'}</p>{!brand&&<div className="home-next-step">{!fitReady&&<p>Add your sports and location to see which opportunities fit you.</p>}<div className="actions"><Link className="button primary" to={fitReady?'/offers?sort=fit':user.onboarding?.complete===false?'/onboarding':'/profile'}>{fitReady?'Explore opportunities':'Complete your profile'}</Link>{fitReady&&user.onboarding?.complete===false&&<Link className="home-explore-link" to="/onboarding">Continue profile setup</Link>}{!fitReady&&<Link className="home-explore-link" to="/offers?sort=fit">Explore opportunities</Link>}</div></div>}</div>{!brand?<IndexGauge userId={user.id} evaluation={user.index}/>:<span className="greeting-emblem" aria-hidden="true">VTX</span>}</section>

  {next&&<section className="next-delivery"><div><p>{brand?"Ready for review":"Next deliverable"}</p><h2>{next.title}</h2><p>{next.partner} · Due {day(next.due)}</p></div>{brand?<Link className="button" to={`/sponsorships?deal=${encodeURIComponent(next.sid)}`}>Review deliverable</Link>:<button className="button" type="button" onClick={()=>setSubmission(next)}>Submit deliverable</button>}</section>}

  <div className="overview-ledger" aria-label="Workspace summary">
   <Link to="/applications"><span>{brand?'Applications received':'Applications'}</span><strong>{applications.length}</strong></Link>
   <Link to="/sponsorships"><span>Active collaborations</span><strong>{dashboard.deals.count}</strong></Link>
   <Link to="/messages"><span>Unread messages</span><strong>{unread}</strong></Link>
  </div>

  <div className="working-layout">
   <div className="working-main">
    <section className="work-section">
     <div className="work-heading"><h2>{brand?'To review':'Deliverables'}</h2><span>{taskCount} {taskCount===1?'item':'items'}</span></div>
     {visibleApplications.map(a=><Link className="work-item" to={`/applications/${a.id}`} key={a.id}>
      <Monogram name={brand?a.athlete_name:a.brand_name} round={brand}/>
      <div className="grow"><strong>{brand?`${a.athlete_name} applied`:`Selection update from ${a.brand_name}`}</strong><p>{a.offer_title}</p></div>
      <span className="row-action">{brand?'Review application':'View application'}</span>
     </Link>)}
     {visibleTasks.map(t=><div className="delivery-work-row" key={t.id}><Link className="work-item" to={`/sponsorships?deal=${t.sid}`}>
      <span className="date-tile">{new Date(t.due+'T12:00').toLocaleDateString('en-GB',{month:'short'})}<b>{new Date(t.due+'T12:00').getDate()}</b></span>
      <div className="grow"><strong>{t.title}</strong><p>{t.partner} · {day(t.due)}</p></div>
      <DeliverableBadge status={t.status} due={t.due}/>
     </Link>{!brand&&canSubmitDeliverable(t.status)&&<button className="button" type="button" onClick={()=>setSubmission(t)}>Submit deliverable</button>}</div>)}
     {taskCount>3&&<button className="text-link show-all" aria-expanded={showAll} onClick={()=>setShowAll(!showAll)}>{showAll?'Show less':`Show all ${taskCount} items`}</button>}
     {!taskCount&&<Empty title="Nothing waiting on you"/>}
    </section>

    <section className="work-section"><Fold title="Recent conversations">
     {conversations.map(a=><Link className="work-item conversation-preview" to={`/messages?application=${a.id}`} key={a.id}>
      <Monogram name={brand?a.athlete_name:a.brand_name} round={brand}/>
      <div className="grow"><div className="row"><strong>{brand?a.athlete_name:a.brand_name}</strong><small>{day(a.updated_at)}</small></div><p>{a.last_message}</p><small>{a.offer_title}</small></div>
      {a.unread>0&&<span className="unread-count">{a.unread}</span>}
     </Link>)}
     {!conversations.length&&<Empty title="No messages yet"/>}
     <Link className="text-link" to="/messages">All messages</Link>
    </Fold></section>
   </div>

   <aside className="working-aside">
    <section className="side-section"><Fold title={brand?'Applications by status':'Offers to consider'}>
     {brand?<>
      {dashboard.applications.map((a:any)=><Link className="status-count-row" to={`/applications?status=${a.status}`} key={a.status}><Badge status={a.status}/><strong>{a.count}</strong></Link>)}
      {!applications.length&&<p className="muted">Publish an opportunity to receive applications.</p>}
     </>:<>
      {recommendations.map(o=><Link className="recommendation" to={`/offers?offer=${o.id}`} key={o.id}><span className="eyebrow">{o.brandName}</span><h3>{o.title}</h3><p>{o.sport} · {money(o.budget)}</p><div className="row"><OfferFitBadge match={o.match}/></div></Link>)}
      {!recommendations.length&&<p className="muted">There are no new offers to recommend.</p>}
     </>}
     <Link className="text-link" to={brand?'/applications':'/offers'}>{brand?'View applications':'View all opportunities'}</Link>
    </Fold></section>
    {brand&&<section className="side-section account-summary"><Fold title="Agreement totals"><dl><div><dt>Recorded amounts</dt><dd>{money(dashboard.deals.value)}</dd></div><div><dt>Recorded paid</dt><dd>{money(dashboard.deals.paid)}</dd></div></dl><p className="caption">Amounts omitted from individual records are excluded. No payment processing.</p><Link className="text-link" to="/sponsorships">View collaborations</Link></Fold></section>}
   </aside>
  </div>
  {submission&&<SubmitDelivery task={submission} onClose={()=>setSubmission(null)}/>}
 </div>;
}
