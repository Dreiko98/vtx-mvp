import {ChevronDown} from 'lucide-react';
import {Link} from 'react-router-dom';
import {useWorkspace} from './App';
import type {Match,Offer,Person} from './domain';
import {applicationPath} from './routes';
import {PublicProfile} from './public-profile';
import {Badge,MatchFactors} from './ui';
import {VtxIndex} from './vtx-index';

export function ProfilePanel({person,offer,match}:{person:Person;offer?:Offer;match?:Match}){
 const {applications}=useWorkspace();
 const athleteApplications=applications.filter(application=>application.athlete_id===person.id&&(!offer||application.offer_id===offer.id));
 return <>
  {offer&&<section aria-label="Offer fit" className="directory-fit-banner" key={person.id+':'+offer.id}>
   {match?<details>
    <summary className="directory-fit-summary">
     <span><span className="directory-fit-label">Offer fit</span><strong>{offer.title}</strong></span>
     <b className="directory-fit-score">{match.score}%</b><ChevronDown size={18} aria-hidden="true"/>
    </summary>
    <div className="directory-fit-factors"><MatchFactors match={match}/></div>
   </details>:<div className="directory-fit-summary">
    <span><span className="directory-fit-label">Offer fit</span><strong>{offer.title}</strong></span>
    <p>Not enough profile data</p>
   </div>}
  </section>}
  <PublicProfile person={person} showIndex={false} afterIdentity={<>
  <section className="detail-section" aria-label="VTX Index"><VtxIndex profile={person.profile} evaluation={person.index}/></section>
  <section className="detail-section"><h3>Applications for this athlete</h3>
   {athleteApplications.map(application=><div className="profile-application" key={application.id}>
    <strong>{application.offer_title}</strong><Badge status={application.status}/><Link className="button primary" to={applicationPath(application.id)}>View application</Link>
   </div>)}
   {!athleteApplications.length&&<p>No application for {offer?'this opportunity':'your brand'}.</p>}
  </section>
 </>}/>
 </>;
}
