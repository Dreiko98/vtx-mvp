import {MapPin,Link as LinkIcon} from 'lucide-react';
import {VtxIndex} from './vtx-index';
import type {Person} from './domain';
import {Fold,Monogram,TextPreview,number} from './ui';

export function PublicProfile({person,compact=false}:{person:Person;compact?:boolean}){
 const p=person.profile,athlete=person.role==='athlete';
 return <div className={'public-profile simple-profile '+(compact?'compact':'')} data-profile>
  <div className="social-profile-cover" aria-hidden="true"/><div className="profile-identity social-profile-identity">{p.photoUrl?<img className="profile-avatar" src={p.photoUrl} alt={person.name+' profile'} referrerPolicy="no-referrer"/>:<Monogram name={person.name} round={athlete}/>}<div><h2>{person.name}</h2><p>{athlete?p.sports.join(' / ')||'Sports not added':p.sector}</p><p className="location"><MapPin size={15}/>{[p.location,p.region].filter(Boolean).join(', ')||'Location not added'}{athlete&&p.level&&` / ${p.level}`}</p></div></div>
  <div className="profile-bio"><TextPreview text={p.bio||'Add a short bio to tell your story.'}/></div>
  {(p.tags||[]).length>0&&<div className="tags profile-tags">{p.tags.map(tag=><span key={tag}>{tag}</span>)}</div>}
  {athlete&&<VtxIndex profile={p} evaluation={person.index}/>}
  <div className="profile-sections">
   {athlete&&<Fold title={`Race results (${p.competitions.length})`}>
    {p.competitions.map((c,i)=><div className="race-row" key={i}><span className="race-year">{c.year}</span><div><strong>{c.name}</strong><p>{c.result}</p>{c.sport&&<span className="badge draft">{c.sport}</span>}{c.url&&<a href={c.url} target="_blank" rel="noreferrer" className="text-link">Source</a>}</div></div>)}
   </Fold>}
   <Fold title={`Socials & audience (${p.socials.length})`}>
    {p.socials.map((s,i)=><div className="social-row" key={i}><div><strong>{s.network}</strong><p>{s.handle}</p>{s.url&&<a href={s.url} target="_blank" rel="noreferrer" className="text-link">Profile link</a>}</div><div><strong>{number(s.followers)}</strong>{s.engagement>0&&<small>{s.engagement.toFixed(1)}% engagement</small>}</div></div>)}
    <TextPreview text={p.audience}/><p className="caption">Manually declared figures. No networks are connected.</p>
   </Fold>
   <Fold title={`Partnership experience (${p.experience.length})`}>
    {p.experience.map((s,i)=><div className="experience-row" key={i}><h3>{s.name}</h3><p>{s.role} · {s.period}</p><TextPreview text={s.description}/></div>)}
    {!p.experience.length&&<p className="muted">No experience listed.</p>}
   </Fold>
   <Fold title="Partnership preferences">
    <p>{p.lookingFor.join(' · ')}</p><p>{p.availability}</p><h3>Values</h3><div className="tags">{p.values.map(v=><span key={v}>{v}</span>)}</div>
    {!athlete&&<p>Team: {p.teamSize||'Independent'} · Sports: {p.sports.join(' · ')}</p>}
   </Fold>
   {athlete&&<Fold title="Training summary"><TextPreview text={p.training||'No training data declared.'}/><p className="caption">Manually entered. Strava and Garmin are not connected.</p></Fold>}
   <Fold title="Contact"><p>{p.contact}</p>{p.website&&<a className="text-link" href={p.website} target="_blank" rel="noreferrer"><LinkIcon size={14}/> Website</a>}</Fold>
  </div>
 </div>;
}
