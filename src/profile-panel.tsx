import {Link} from 'react-router-dom';
import {useWorkspace} from './App';
import type {Offer,Person} from './domain';
import {compatibility} from './domain';
import {PublicProfile} from './public-profile';
import {MatchBreakdown,Score,money} from './ui';

export function ProfilePanel({person,offer,onNavigate}:{person:Person;offer?:Offer;onNavigate:()=>void}){
 const {user,offers,applications}=useWorkspace();
 const brand=user.role==='brand';
 const openOffers=offers.filter(o=>o.brandId===person.id&&o.status==='published');
 const application=offer?applications.find(a=>a.athlete_id===person.id&&a.offer_id===offer.id):undefined;
 return <div className="profile-panel"><div className="profile-panel-main"><PublicProfile person={person}/></div>
  <aside className="profile-action-panel">
   {brand?<>
    <h3>For your opportunity</h3>
    {offer?<><p className="action-offer-name">{offer.title}</p><div className="profile-fit-summary"><span>Offer fit</span><Score score={compatibility(person.profile,offer).score}/></div><MatchBreakdown match={compatibility(person.profile,offer)}/></>:<p className="muted">Select an offer in the directory to compare fit.</p>}
    <Link className="button primary" to={application?`/applications/${application.id}`:'/offers'} onClick={onNavigate}>{application?'Review application':'Open your offers'}</Link>
   </>:<>
    <h3>Open opportunities</h3>
    {openOffers.length?openOffers.map(o=><div className="profile-offer" key={o.id}><span className="profile-offer-kind">{o.type}</span><h4>{o.title}</h4><p>{money(o.budget)}</p><Link className="button" to={`/offers?offer=${o.id}`} onClick={onNavigate}>View opportunity</Link></div>):<p className="muted">No open opportunities right now.</p>}
   </>}
  </aside>
 </div>;
}
