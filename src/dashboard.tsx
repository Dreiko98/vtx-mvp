import {canSubmitDeliverable,type DeliveryTask} from './delivery';
import {deliverablePath} from './routes';
import {SubmitDelivery} from './submissions';
import {IndexGauge} from './index-gauge';
import {Link} from 'react-router-dom';
import {useState} from 'react';
import {hasOfferFitData,compareOfferFit} from './domain';
import {useWorkspace} from './App';
import {Badge,DeliverableBadge,Empty,Fold,Monogram,OfferFitBadge,day,money} from './ui';
import {AthleteHome} from './athlete-home';

export function Dashboard(){
 const {user}=useWorkspace();
 return user.role==='athlete'?<AthleteHome/>:<WorkspaceDashboard/>;
}
function WorkspaceDashboard(){
 const {user,dashboard,applications,deals,offers}=useWorkspace();
 const brand=user.role==='brand',fitReady=hasOfferFitData(user.profile);
 const awaiting=applications.filter(a=>brand?['submitted','shortlisted','proposed','negotiating'].includes(a.status):false);
 const deliveries=deals.filter(s=>s.status==="active").flatMap(s=>s.deliverables
  .map((d:any)=>({...d,partner:brand?s.athlete_name:s.brand_name,sid:s.id})))
  .sort((a,b)=>a.due.localeCompare(b.due));
 const tasks=deliveries.filter(task=>brand?task.status==='submitted':canSubmitDeliverable(task.status));
 const waiting=deliveries.filter(task=>brand?canSubmitDeliverable(task.status):task.status==='submitted');
 const next=tasks[0];
 const nextApplication=awaiting.find(application=>application.status==='submitted');
 const needsProfile=!brand&&(user.onboarding?.complete===false||!fitReady);
 const unread=applications.reduce((n,a)=>n+a.unread,0);
 const recommendations=[...offers].filter(o=>o.status==='published'&&o.deadline>=new Date().toISOString().slice(0,10)&&!o.myApplicationId&&(!user.athleteDetails?.paidOnly||o.compensation.some(value=>value==='Fixed Pay'||value==='Commission')))
  .sort((a,b)=>compareOfferFit(a.match,b.match)).slice(0,3);
 const conversations=applications.filter(a=>a.last_message).slice(0,3);
 const [showAll,setShowAll]=useState(false);
 const [submission,setSubmission]=useState<DeliveryTask|null>(null);
 const visibleTasks=showAll?tasks:tasks.slice(0,3);

 const deliveryRow=(task:DeliveryTask&{sid:string;partner:string},actionable=false)=><div className="delivery-work-row" key={task.id}>
  <Link className="work-item" to={deliverablePath(task.sid,task.id)}>
   <div className="grow"><strong>{task.title}</strong><p>{task.partner} · Due {day(task.due)}</p></div>
   <DeliverableBadge status={task.status} due={task.due}/>
  </Link>
  {actionable&&!brand&&<button className="button" type="button" onClick={()=>setSubmission(task)}>Submit deliverable</button>}
 </div>;

 return <div className="page dashboard-page">
  <section className="home-greeting"><div><time className="home-date">{new Intl.DateTimeFormat("en-GB",{dateStyle:"full"}).format(new Date())}</time><h1>{brand?"Workspace":"Today"}</h1><p className="home-welcome">{`Hi, ${user.name.split(" ")[0]}`}</p>{brand&&!next&&!nextApplication&&<p>No deliverable reviews waiting.</p>}
   {!brand&&<div className="home-next-step">{needsProfile?<><p>{fitReady?'Your profile setup is still in progress.':'Add your sports and location to see which opportunities fit you.'}</p>
    <div className="actions"><Link className="button primary" to={user.onboarding?.complete===false?'/onboarding':'/profile'}>{fitReady?'Continue profile setup':'Complete your profile'}</Link>
    <Link className="home-explore-link" to="/offers?sort=fit">Explore opportunities</Link></div></>:next?<><p>You have {tasks.length===1?'a deliverable':tasks.length+' deliverables'} to submit.</p><Link className="home-explore-link" to="/offers?sort=fit">Explore opportunities</Link></>:<>
    <p>{waiting.length?'Your submitted evidence is with the brand.':'No deliverables need your action.'}</p>
    <Link className="button primary" to="/offers?sort=fit">Explore opportunities</Link>
   </>}</div>}</div>{!brand?<IndexGauge userId={user.id} evaluation={user.index}/>:<span className="greeting-emblem" aria-hidden="true">VTX</span>}</section>

  {next&&(brand||!needsProfile)&&<section className="next-delivery"><div><p>{brand?"Ready for review":"Next deliverable"}</p><h2>{next.title}</h2><p>{next.partner} · Due {day(next.due)}</p></div>{brand?<Link className="button" to={deliverablePath(next.sid,next.id)}>Review deliverable</Link>:<button className="button" type="button" onClick={()=>setSubmission(next)}>Submit deliverable</button>}</section>}


  {brand&&!next&&nextApplication&&<section className="next-delivery"><div><p>New application</p><h2>{nextApplication.athlete_name}</h2><p>{nextApplication.offer_title}</p></div><Link className="button" to={'/applications/'+nextApplication.id}>Review application</Link></section>}

  <div className="overview-ledger" aria-label="Workspace summary">
   <Link to="/applications"><span>{brand?'Applications received':'Applications'}</span><strong>{applications.length}</strong></Link>
   <Link to="/sponsorships"><span>Active collaborations</span><strong>{dashboard.deals.count}</strong></Link>
   <Link to="/messages"><span>Unread messages</span><strong>{unread}</strong></Link>
  </div>

  <div className="working-layout">
   <div className="working-main">
    <section className="work-section" aria-label={brand?'Needs your review':'Needs your action'}>
     <div className="work-heading"><h2>{brand?'Needs your review':'Needs your action'}</h2><span>{tasks.length} {tasks.length===1?'deliverable':'deliverables'}</span></div>
     {visibleTasks.map(task=>deliveryRow(task,true))}
     {tasks.length>3&&<button className="text-link show-all" aria-expanded={showAll} onClick={()=>setShowAll(!showAll)}>{showAll?'Show less':'Show all '+tasks.length+' deliverables'}</button>}
     {!tasks.length&&<Empty title={brand?'No deliverables to review':needsProfile?'Finish your profile to get started':'No deliverables to submit'}/>}
    </section>

    {waiting.length>0&&<section className="work-section" aria-label={brand?'Waiting for athlete':'Waiting for brand'}>
     <div className="work-heading"><h2>{brand?'Waiting for athlete':'Waiting for brand'}</h2><span>{waiting.length} {waiting.length===1?'deliverable':'deliverables'}</span></div>
     {waiting.map(task=>deliveryRow(task))}
    </section>}

    {brand&&awaiting.length>0&&<section className="work-section"><Fold title="Applications">
     {awaiting.map(application=><Link className="work-item" to={'/applications/'+application.id} key={application.id}>
      <Monogram name={application.athlete_name} round/>
      <div className="grow"><strong>{application.athlete_name}</strong><p>{application.offer_title}</p></div>
      <Badge status={application.status}/>
     </Link>)}
    </Fold></section>}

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
