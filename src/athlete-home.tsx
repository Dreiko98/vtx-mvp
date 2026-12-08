import {useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowUpRight,ArrowRight,Check,ClipboardList,Compass,Handshake,MessageCircle,Send,UserRound} from 'lucide-react';
import {useWorkspace} from './App';
import {compareOfferFit,hasOfferFitData,isActiveOffer} from './domain';
import {canSubmitDeliverable,type DeliveryTask} from './delivery';
import {collaborationPath,deliverablePath} from './routes';
import {IndexGauge} from './index-gauge';
import {SubmitDelivery} from './submissions';
import {DeliverableBadge,Monogram,OfferFitBadge,day} from './ui';

export function AthleteHome(){
 const {user,deals,applications,offers}=useWorkspace();
 const [submission,setSubmission]=useState<DeliveryTask|null>(null);
 const active=deals.filter(deal=>deal.status==='active');
 const tasks=active.flatMap(deal=>deal.deliverables.map((task:DeliveryTask)=>({...task,partner:deal.brand_name,sid:deal.id})))
  .sort((a,b)=>a.due.localeCompare(b.due));
 const actionable=tasks.filter(task=>canSubmitDeliverable(task.status));
 const waiting=tasks.filter(task=>task.status==='submitted');
 const next=actionable[0];
 const needsProfile=user.onboarding?.complete===false||!hasOfferFitData(user.profile);
 const unread=applications.reduce((sum,application)=>sum+application.unread,0);
 const recommendations=[...offers].filter(offer=>isActiveOffer(offer)&&!offer.myApplicationId&&
  (!user.athleteDetails?.paidOnly||offer.compensation.some(kind=>kind==='Fixed Pay'||kind==='Commission')))
  .sort((a,b)=>compareOfferFit(a.match,b.match)).slice(0,2);
 const date=new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short'}).format(new Date());
 return <div className="page athlete-home">
  <header className="home-greeting glance-greeting">
   <div><time>{date}</time><h1>Hi, {user.name.split(' ')[0]}</h1></div>
   <Link className="glance-profile" to="/profile" aria-label="View your profile">
    {user.profile.photoUrl?<img src={user.profile.photoUrl} alt="" referrerPolicy="no-referrer"/>:<Monogram name={user.name} round/>}<ArrowUpRight size={17} aria-hidden="true"/>
   </Link>
  </header>

  <div className="glance-top">
   <section className="glance-focus home-next-step" aria-label="Your next step">
    <div className="glance-focus-content">
     <span className="glance-kicker">{needsProfile?'Your next step':next?'Up next':'Your next match'}</span>
     <h2>{needsProfile?'Make it yours.':next?next.title:'Find your next partner.'}</h2>
     {needsProfile?<p>Add your sports and location to see which opportunities fit you.</p>:next?<p>{next.partner} <span aria-hidden="true">·</span> {day(next.due)}</p>:null}
     <div className="glance-focus-actions">{needsProfile?<>
      <Link className="button primary" to={user.onboarding?.complete===false?'/onboarding':'/profile'}><UserRound size={17} aria-hidden="true"/>Complete your profile<ArrowRight size={17} aria-hidden="true"/></Link>
      <Link className="home-explore-link" to="/offers?sort=fit">Explore opportunities</Link>
     </>:next?<button className="button primary" onClick={()=>setSubmission(next)}><Send size={17} aria-hidden="true"/>Submit deliverable<ArrowRight size={17} aria-hidden="true"/></button>
      :<Link className="button primary home-explore-link" to="/offers?sort=fit"><Compass size={17} aria-hidden="true"/>Explore opportunities<ArrowRight size={17} aria-hidden="true"/></Link>}
     </div>
    </div>
   </section>
   <div className="glance-index"><IndexGauge userId={user.id} evaluation={user.index}/><Link to="/profile" aria-label="View VTX Index in your profile"><ArrowUpRight size={18}/></Link></div>
  </div>

  <nav className="glance-stats" aria-label="Workspace summary">
   <Link to="/sponsorships?status=active"><Handshake aria-hidden="true" size={21}/><strong>{active.length}</strong><span>Active partnerships</span><ArrowUpRight size={16} aria-hidden="true"/></Link>
   <Link to="/applications"><ClipboardList aria-hidden="true" size={21}/><strong>{applications.length}</strong><span>Applications</span><ArrowUpRight size={16} aria-hidden="true"/></Link>
   <Link to="/messages" className={unread?'has-unread':''}><MessageCircle aria-hidden="true" size={21}/><strong>{unread}</strong><span>Unread messages</span><ArrowUpRight size={16} aria-hidden="true"/></Link>
  </nav>

  <div className="glance-bottom">
   <section className="glance-panel" aria-labelledby="glance-deliverables">
    <header><h2 id="glance-deliverables">Deliverables <span className="glance-count">{actionable.length}</span></h2><Link to="/sponsorships">View all <ArrowUpRight size={16} aria-hidden="true"/></Link></header>
    <div className="glance-task-list">{actionable.slice(0,3).map(task=><Link className="glance-task" key={task.id} to={deliverablePath(task.sid,task.id)}>
     <span className="glance-task-date"><b>{new Date(task.due+'T12:00:00').getDate()}</b><small>{new Date(task.due+'T12:00:00').toLocaleDateString('en-GB',{month:'short'})}</small></span>
     <div><strong>{task.title}</strong><small>{task.partner}</small><DeliverableBadge status={task.status} due={task.due}/></div><ArrowUpRight size={18} aria-hidden="true"/>
    </Link>)}</div>
    {!actionable.length&&<div className="glance-clear"><Check size={25} aria-hidden="true"/><strong>All caught up</strong></div>}
    {waiting.length>0&&<Link className="glance-waiting" to="/sponsorships"><span className="glance-dot"/><strong>{waiting.length}</strong> Awaiting review <ArrowUpRight size={16} aria-hidden="true"/></Link>}
   </section>

   <section className="glance-panel" aria-labelledby="glance-partnerships"><header><h2 id="glance-partnerships">Partnerships</h2><Link to="/sponsorships">View all <ArrowUpRight size={16} aria-hidden="true"/></Link></header>
    <div className="glance-partners">{active.slice(0,2).map(deal=>{
     const total=deal.deliverables.length,approved=deal.deliverables.filter((task:DeliveryTask)=>task.status==='approved').length;
     return <Link key={deal.id} to={collaborationPath(deal.id)} className="glance-partner"><Monogram name={deal.brand_name}/><div><strong>{deal.brand_name}</strong><small>{deal.offer_title}</small>
      <progress value={approved} max={total||1} aria-label={`${deal.brand_name}, ${deal.offer_title}: ${approved} of ${total} deliverables approved`}/><span>{approved}/{total} approved</span></div><ArrowUpRight size={18} aria-hidden="true"/></Link>;
    })}</div>
    {!active.length&&<Link className="glance-empty" to="/offers?sort=fit"><Handshake size={26} aria-hidden="true"/><strong>Your first partnership starts here</strong><span>Explore opportunities <ArrowRight size={16} aria-hidden="true"/></span></Link>}
   </section>
  </div>

  <section className="glance-opportunities" aria-labelledby="glance-opportunities"><header><h2 id="glance-opportunities">For you</h2><Link className="home-explore-link" to="/offers?sort=fit">Explore opportunities <ArrowUpRight size={16} aria-hidden="true"/></Link></header>
   <div>{recommendations.map(offer=><Link className="glance-offer" key={offer.id} to={'/offers?sort=fit&offer='+encodeURIComponent(offer.id)}><Monogram name={offer.brandName}/><div><small>{offer.brandName}</small><h3>{offer.title}</h3><span>{offer.sport} · {day(offer.deadline)}</span><OfferFitBadge match={offer.match}/></div><ArrowUpRight size={20} aria-hidden="true"/></Link>)}</div>
   {!recommendations.length&&<Link className="glance-no-offers" to="/offers?sort=fit">View opportunities <ArrowRight size={17} aria-hidden="true"/></Link>}
  </section>
  {submission&&<SubmitDelivery task={submission} onClose={()=>setSubmission(null)}/>}
 </div>;
}
