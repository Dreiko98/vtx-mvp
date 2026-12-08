import {offerTypeLabel} from './domain';
import {Link} from 'react-router-dom';
import {useWorkspace} from './App';
import type {Offer,Person} from './domain';
import {applicationPath} from './routes';
import {offerFit} from './domain';
import {PublicProfile} from './public-profile';
import {Badge,MatchBreakdown,Score,money} from './ui';

export function ProfilePanel({person,offer,onNavigate}:{person:Person;offer?:Offer;onNavigate:()=>void}){
 const {user,offers,applications}=useWorkspace();
 const brand=user.role==='brand';
 const openOffers=offers.filter(o=>o.brandId===person.id&&o.status==='published');
 const athleteApplications=applications.filter(a=>a.athlete_id===person.id&&(!offer||a.offer_id===offer.id));
 return <div className="profile-panel"><div className="profile-panel-main"><PublicProfile person={person}/></div>
  <aside className="profile-action-panel">
   {brand?<>
    <h3>For your opportunity</h3>
    {offer?<><p className="action-offer-name">{offer.title}</p><MatchBreakdown match={offerFit(person.profile,offer)}/></>:<p className="muted">Select an offer in the directory to compare fit.</p>}
    <h3>Applications for this athlete</h3>{athleteApplications.map(a=><div className="profile-application" key={a.id}><strong>{a.offer_title}</strong><Badge status={a.status}/><Link className="button primary" to={applicationPath(a.id)} onClick={onNavigate}>View application</Link></div>)}{!athleteApplications.length&&<p>No application for {offer?'this opportunity':'your brand'}.</p>}
   </>:<>
    <h3>Open opportunities</h3>
    {openOffers.length?openOffers.map(o=><div className="profile-offer" key={o.id}><span className="profile-offer-kind">{offerTypeLabel(o.type)}</span><h4>{o.title}</h4><p>{money(o.budget)}</p><Link className="button" to={`/offers?offer=${o.id}`} onClick={onNavigate}>View opportunity</Link></div>):<p className="muted">No open opportunities right now.</p>}
   </>}
  </aside>
 </div>;
}
