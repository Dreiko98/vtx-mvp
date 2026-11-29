import {Link} from 'react-router-dom';
import {useState} from 'react';
import {Plus,MessageCircle} from 'lucide-react';
import {useWorkspace} from './App';
import {Badge,Empty,Fold,Header,Monogram,Score,day,money} from './ui';

export function Dashboard(){
 const {user,dashboard,applications,deals,offers}=useWorkspace();
 const brand=user.role==='brand';
 const awaiting=applications.filter(a=>brand?a.status==='submitted':a.status==='proposed');
 const tasks=deals.flatMap(s=>s.deliverables
  .filter((d:any)=>brand?d.status==='submitted':['pending','changes_requested'].includes(d.status))
  .map((d:any)=>({...d,partner:brand?s.athlete_name:s.brand_name,sid:s.id})))
  .sort((a,b)=>a.due.localeCompare(b.due));
 const unread=applications.reduce((n,a)=>n+a.unread,0);
 const recommendations=[...offers].filter(o=>o.status==='published'&&o.deadline>=new Date().toISOString().slice(0,10)&&!o.myApplicationId)
  .sort((a,b)=>(b.match?.score||0)-(a.match?.score||0)).slice(0,3);
 const conversations=applications.filter(a=>a.last_message).slice(0,3);
 const taskCount=awaiting.length+tasks.length;
 const [showAll,setShowAll]=useState(false);
 const visibleApplications=showAll?awaiting:awaiting.slice(0,3);
 const visibleTasks=showAll?tasks:tasks.slice(0,Math.max(0,3-visibleApplications.length));

 return <div className="page dashboard-page">
  <Header summary eyebrow={brand?user.name:'Overview'} title={brand?'Your overview':`Hi, ${user.name.split(' ')[0]}.`}
   description={taskCount?`${taskCount} ${taskCount===1?'item needs':'items need'} your attention.`:'You’re up to date.'}
   action={<Link className="button primary" to={brand?'/offers':'/offers'}>{brand?<><Plus size={17}/> New opportunity</>:'Browse opportunities'}</Link>}/>

  <div className="overview-ledger" aria-label="Workspace summary">
   <Link to="/applications"><span>{brand?'Applications received':'Applications'}</span><strong>{applications.length}</strong></Link>
   <Link to="/sponsorships"><span>Active sponsorships</span><strong>{dashboard.deals.count}</strong></Link>
   <Link to="/messages"><span>Unread messages</span><strong>{unread}</strong></Link>
  </div>

  <div className="working-layout">
   <div className="working-main">
    <section className="work-section">
     <div className="work-heading"><h2>{brand?'To review':'To do'}</h2><span>{taskCount} {taskCount===1?'item':'items'}</span></div>
     {visibleApplications.map(a=><Link className="work-item" to={`/applications/${a.id}`} key={a.id}>
      <Monogram name={brand?a.athlete_name:a.brand_name} round={brand}/>
      <div className="grow"><strong>{brand?`${a.athlete_name} applied`:`Proposal from ${a.brand_name}`}</strong><p>{a.offer_title}</p></div>
      <span className="row-action">{brand?'Review application':'Review proposal'}</span>
     </Link>)}
     {visibleTasks.map(t=><Link className="work-item" to={`/sponsorships?deal=${t.sid}`} key={t.id}>
      <span className="date-tile">{new Date(t.due+'T12:00').toLocaleDateString('en-GB',{month:'short'})}<b>{new Date(t.due+'T12:00').getDate()}</b></span>
      <div className="grow"><strong>{t.title}</strong><p>{t.partner} · {day(t.due)}</p></div>
      <span className="row-action">{brand?'Review evidence':t.status==='changes_requested'?'See feedback':'Submit evidence'}</span>
     </Link>)}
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
      {recommendations.map(o=><Link className="recommendation" to={`/offers?offer=${o.id}`} key={o.id}><span className="eyebrow">{o.brandName}</span><h3>{o.title}</h3><p>{o.sport} · {money(o.budget)}</p><div className="row"><small>Offer fit</small><Score score={o.match!.score}/></div></Link>)}
      {!recommendations.length&&<p className="muted">There are no new offers to recommend.</p>}
     </>}
     <Link className="text-link" to={brand?'/applications':'/offers'}>{brand?'View applications':'View all opportunities'}</Link>
    </Fold></section>
    <section className="side-section account-summary"><Fold title="Agreement totals"><dl><div><dt>Total value</dt><dd>{money(dashboard.deals.value)}</dd></div><div><dt>Recorded paid</dt><dd>{money(dashboard.deals.paid)}</dd></div></dl><p className="caption">Manually recorded. No payment processing.</p><Link className="text-link" to="/sponsorships">View sponsorships</Link></Fold></section>
   </aside>
  </div>
 </div>;
}
