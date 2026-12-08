import {useCallback,useEffect,useRef,useState} from 'react';
import {Link,useParams,useSearchParams} from 'react-router-dom';
import {MessageCircle,Search,Send,LayoutList,Columns3,UserRound,Handshake} from 'lucide-react';
import {api} from './api';
import {useWorkspace} from './App';
import {statusLabels} from './domain';
import {ActionForm,Badge,Card,Empty,ErrorBox,Field,FilterBar,Fold,Header,Loading,Modal,Monogram,MatchBreakdown,TextPreview,day} from './ui';
import {PublicProfile} from './profiles';
import {VtxIndex} from './vtx-index';
import {applicationPath,collaborationPath} from './routes';
import {useNarrow} from './master-detail';
import {AgreementForm} from './collaboration-forms';

export function Applications(){
 const {user,applications,offers,deals}=useWorkspace(),mobile=useNarrow();const brand=user.role==='brand';const [params,setParams]=useSearchParams();
 const [query,setQuery]=useState(''),[board,setBoard]=useState(false);const status=params.get('status')||'all',offer=params.get('offer')||'all';
 const selectionStatus=(v:string)=>['proposed','negotiating'].includes(v)?'reviewing':v;
 const list=applications.filter(a=>(status==='all'||selectionStatus(a.status)===status)&&(offer==='all'||a.offer_id===offer)&&`${a.athlete_name} ${a.brand_name} ${a.offer_title}`.toLowerCase().includes(query.toLowerCase()));
 const change=(key:string,value:string)=>{setParams(p=>{if(value==='all')p.delete(key);else p.set(key,value);return p;});};
 return <div className="page"><Header eyebrow={brand?'Recruitment':'Opportunities'} title={brand?'Applications':'My applications'} description={brand?'Evaluate athletes and select collaboration partners.':'Check your selection status and coordinate with brands.'}/><FilterBar count={Number(status!=='all')+Number(offer!=='all')} onReset={()=>setParams({})} search={<div className="search-input"><Search size={18}/><input aria-label="Search applications" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search people or opportunities…"/></div>}><select aria-label="Application status" value={status} onChange={e=>change('status',e.target.value)}><option value="all">All statuses</option>{['submitted','reviewing','shortlisted','accepted','rejected','withdrawn'].map(v=><option key={v} value={v}>{statusLabels[v]}</option>)}</select><select aria-label="Filter by opportunity" value={offer} onChange={e=>change('offer',e.target.value)}><option value="all">All opportunities</option>{offers.filter(o=>applications.some(a=>a.offer_id===o.id)).map(o=><option key={o.id} value={o.id}>{o.title}</option>)}</select>{!mobile&&<button className="button" onClick={()=>setBoard(!board)}>{board?<LayoutList size={17}/>:<Columns3 size={17}/>} {board?'List':'Board'}</button>}</FilterBar><div className="results-label"><span>{list.length} applications</span></div>{board&&list.length>0&&!mobile?<div className="kanban">{['submitted','reviewing','shortlisted','accepted','rejected','withdrawn'].filter(s=>status==='all'||status===s).map(s=><section key={s} className="kanban-column"><div className="row"><h3>{statusLabels[s]}</h3><span>{list.filter(a=>selectionStatus(a.status)===s).length}</span></div>{list.filter(a=>selectionStatus(a.status)===s).map(a=><Link className="kanban-card" key={a.id} to={applicationPath(a.id)}><Monogram name={brand?a.athlete_name:a.brand_name} round={brand}/><h3>{brand?a.athlete_name:a.brand_name}</h3><p>{a.offer_title}</p><small>Applied {day(a.created_at)}</small>{a.unread>0&&<span className="red">{a.unread} unread messages</span>}</Link>)}{!list.some(a=>selectionStatus(a.status)===s)&&<p className="caption">No applications</p>}</section>)}</div>:<Card>{mobile?<div className="application-mobile-cards">{list.map(a=>{const collaboration=deals.find(s=>s.application_id===a.id);return <article className="application-summary-card" key={a.id}><span className="eyebrow">{brand?a.athlete_name:a.brand_name}</span><h2>{a.offer_title}</h2><Badge status={a.status}/><p>Applied {day(a.created_at)}</p><Link className="button primary" to={collaboration?collaborationPath(collaboration.id):applicationPath(a.id)}>{collaboration?'View collaboration':'View application'}</Link>{collaboration&&<Link className="text-link" to={applicationPath(a.id)}>View application</Link>}</article>;})}</div>:<div className="table-scroll"><table><thead><tr><th>{brand?'Athlete':'Brand'}</th><th>Opportunity</th><th>Applied</th><th>Status</th><th>Conversation</th></tr></thead><tbody>{list.map(a=><tr key={a.id}><td><Link className="inline-person" to={applicationPath(a.id)}><Monogram name={brand?a.athlete_name:a.brand_name} round={brand}/><strong>{brand?a.athlete_name:a.brand_name}</strong></Link></td><td><Link to={applicationPath(a.id)}>{a.offer_title}</Link></td><td>{day(a.created_at)}</td><td><Link to={applicationPath(a.id)} aria-label={`Open application: ${a.athlete_name}, ${a.offer_title}, ${statusLabels[a.status]}`}><Badge status={a.status}/></Link></td><td><Link className="text-link" to={`/messages?application=${a.id}`}><MessageCircle size={16}/> {a.unread>0?`${a.unread} unread`:'Open chat'}</Link></td></tr>)}</tbody></table></div>}{!list.length&&<Empty title={applications.length?'No matches for these filters':'No applications here yet'}>{applications.length?'Try another search or clear the filters.':brand?'Published opportunities can receive applications from athlete accounts.':"You haven't applied yet. Explore opportunities to find your first match."}</Empty>}{!applications.length&&!brand&&<Link className="button primary empty-next-step" to="/offers?sort=fit">Explore opportunities</Link>}</Card>}</div>;
}

export function ApplicationDetail(){const {id}=useParams();return <ApplicationDetailBody key={id} id={id!}/>;}
function ApplicationDetailBody({id}:{id:string}){
 const {user,refresh,notify}=useWorkspace();const brand=user.role==='brand';
 const [a,setA]=useState<any>(null),[error,setError]=useState(''),[opening,setOpening]=useState(false),[profile,setProfile]=useState(false);
 const [status,setStatus]=useState(''),[note,setNote]=useState(''),[confirmReject,setConfirmReject]=useState(false);
 const load=useCallback(async()=>{try{setA(await api('/applications/'+id));setError('');}catch(e){setError((e as Error).message);}},[id]);
 useEffect(()=>{void load();const timer=setInterval(()=>void load(),15000);return()=>clearInterval(timer);},[load]);
 async function updated(){await load();await refresh();}
 if(error&&!a)return <div className="page"><ErrorBox error={error}/><Link to="/applications" className="button">Back to applications</Link></div>;
 if(!a)return <Loading/>;
 const closed=['accepted','rejected','withdrawn'].includes(a.status);
 const tracking=Boolean(a.sponsorshipId);
 const canOpen=brand&&!tracking&&['shortlisted','accepted'].includes(a.status);
 const canSelect=brand&&!closed&&!tracking;
 const nextStep=tracking?'Follow deliverables in the collaboration.':canOpen?'Open collaboration tracking when you’re ready. Negotiate and sign outside VTX.'
  :a.status==='rejected'?'The brand declined this application.':a.status==='withdrawn'?'The athlete withdrew this application.'
  :brand?'Review the application and choose a selection decision.'
  :['shortlisted','accepted'].includes(a.status)?'You’ve been selected. The brand can now open collaboration tracking.':'Awaiting brand decision.';
 const selectionLabel=status==='shortlisted'?'Select athlete':status==='rejected'?'Review rejection':status==='reviewing'?'Mark in review':'Update status';
 async function saveDecision(decision:string){
  await api('/applications/'+a.id+'/status','PATCH',{status:decision,note});
  setStatus('');setNote('');setConfirmReject(false);await updated();notify('Selection status saved.');
 }
 const selectionForm=canSelect&&<ActionForm label={selectionLabel} onSubmit={async()=>{
  if(!status||status===a.status)throw new Error('Choose a different selection decision.');
  if(status==='rejected'){setConfirmReject(true);return;}
  await saveDecision(status);
 }}>
  <Field label="Selection decision"><select aria-label="Selection decision" required value={status} onChange={event=>setStatus(event.target.value)}>
   <option value="">Choose a decision</option>{['reviewing','shortlisted','rejected'].filter(value=>value!==a.status).map(value=><option key={value} value={value}>{statusLabels[value]}</option>)}
  </select></Field>
  <Field label="Status history note (optional)"><textarea rows={2} maxLength={2000} value={note} onChange={event=>setNote(event.target.value)}/></Field>
 </ActionForm>;
 return <div className={'page '+(brand?'brand-athlete-review':'')}>
  <Link className="text-link back-link" to="/applications">Back to applications</Link>
  <Header summary title={brand?a.athlete_name:a.brand_name} description={a.offer_title}
   action={<Link className="button" to={'/messages?application='+encodeURIComponent(a.id)}><MessageCircle size={17}/> Open conversation</Link>}/>
  <div className="application-status-bar">
   <strong>Current status</strong><Badge status={a.status}/><span>Applied {day(a.created_at)}</span>
   {brand?<a className="text-link" href="#athlete-profile"><UserRound size={16}/> Athlete profile</a>:<button className="text-link" onClick={()=>setProfile(true)}><UserRound size={16}/> View profile</button>}
  </div>
  <ErrorBox error={error}/>
  <Card title="Next step" className="application-next-step">
   <p>{nextStep}</p>
   {tracking&&<Link className="button primary" to={collaborationPath(a.sponsorshipId)}><Handshake size={16}/> View collaboration</Link>}
   {canOpen&&<button className="button primary" onClick={()=>setOpening(true)}>Open collaboration tracking</button>}
   {canSelect&&(canOpen?<Fold title="Change selection decision">{selectionForm}</Fold>:selectionForm)}
  </Card>
  <div className={brand?'brand-review-grid':'two-column application-columns'}>
   <div className="stack">
    {brand&&<section id="athlete-profile" className="brand-review-profile" aria-label="Athlete profile"><PublicProfile showIndex={false} person={{id:a.athlete_id,name:a.athlete_name,role:'athlete',index:a.athleteIndex,profile:a.athlete_profile,...a.athletePublicDetails}}/></section>}
    <Card title="The introduction"><TextPreview text={a.motivation}/></Card>
    {!brand&&!closed&&!tracking&&<Card title="Your application"><ActionForm label="Withdraw application" onSubmit={async()=>{
     await api('/applications/'+a.id+'/status','PATCH',{status:'withdrawn',note:'The athlete withdrew their application.'});await updated();
    }}><p className="caption">You can withdraw while the application is open.</p></ActionForm></Card>}
   </div>
   <aside className={brand?'brand-review-decisions story-aside':undefined}>
    {brand&&<><VtxIndex profile={a.athlete_profile} evaluation={a.athleteIndex}/><Card title="Offer Fit" className="review-offer-fit"><h3>{a.offer_title}</h3><MatchBreakdown match={a.offerFit}/></Card></>}
    <Fold title="Status history"><ol className="timeline">{[...a.events].reverse().map((event:any)=><li key={event.id}><Badge status={event.status}/><strong>{event.actor_name}</strong><small>{day(event.created_at)}</small></li>)}</ol></Fold>
   </aside>
  </div>
  {opening&&canOpen&&<AgreementForm application={a} onClose={()=>setOpening(false)}/>}
  {confirmReject&&canSelect&&<Modal title="Reject application?" onClose={()=>setConfirmReject(false)}>
   <ActionForm label="Reject application" onSubmit={()=>saveDecision('rejected')}><p>This closes the application for {a.athlete_name}.</p></ActionForm>
  </Modal>}
  {profile&&<Modal title="Profile" wide onClose={()=>setProfile(false)}><PublicProfile person={{id:a.brand_id,name:a.brand_name,role:'brand',profile:a.brand_profile}}/></Modal>}
 </div>;
}

export function Messages(){
 const {user,applications,refresh,notify}=useWorkspace();const [params,setParams]=useSearchParams();const [query,setQuery]=useState('');const selected=params.get('application')||applications[0]?.id||'';
 const a=applications.find(a=>a.id===selected);const [messages,setMessages]=useState<any[]>([]),[draft,setDraft]=useState(''),[error,setError]=useState(''),[loading,setLoading]=useState(false),[sending,setSending]=useState(false);const bottom=useRef<HTMLDivElement>(null);
 const brand=user.role==='brand';
 const load=useCallback(async()=>{if(!selected)return;try{const rows=await api(`/applications/${selected}/messages`);setMessages(rows);await api(`/applications/${selected}/read`,'POST',{});setError('');}catch(e){setError((e as Error).message);}},[selected]);
 useEffect(()=>{setMessages([]);setDraft('');setLoading(true);void load().then(()=>refresh()).catch(e=>setError(e.message)).finally(()=>setLoading(false));const timer=setInterval(()=>void load(),12000);return()=>clearInterval(timer);},[load,refresh]);
 useEffect(()=>{bottom.current?.scrollIntoView({block:'nearest'});},[messages.length]);
 async function send(e:React.FormEvent){e.preventDefault();if(!draft.trim()||sending)return;setSending(true);setError('');try{await api(`/applications/${selected}/messages`,'POST',{text:draft});setDraft('');await load();await refresh();}catch(e){setError((e as Error).message);}finally{setSending(false);}}
 return <div className="messages-page"><div className="message-list"><header><p className="eyebrow red">Conversations</p><h1>Messages</h1><div className="search-input"><Search size={18}/><input aria-label="Search conversations" placeholder="Search conversations…" value={query} onChange={e=>setQuery(e.target.value)}/></div></header><div className="conversation-rows">{applications.filter(a=>`${a.brand_name} ${a.athlete_name} ${a.offer_title}`.toLowerCase().includes(query.toLowerCase())).map(a=><button className={'conversation-row '+(selected===a.id?'active':'')} key={a.id} onClick={()=>setParams({application:a.id})}><Monogram name={brand?a.athlete_name:a.brand_name} round={brand}/><div className="grow"><div className="row"><strong>{brand?a.athlete_name:a.brand_name}</strong>{a.unread>0&&<b className="unread-count">{a.unread}</b>}</div><small>{a.offer_title}</small><p>{a.last_message||'Start the conversation'}</p></div></button>)}{!applications.length&&<Empty title="No conversations yet">Apply to an offer to start a conversation.</Empty>}</div></div><section className="chat">{a?<><header><Monogram name={brand?a.athlete_name:a.brand_name} round={brand}/><div className="grow"><h3>{brand?a.athlete_name:a.brand_name}</h3><p>{a.offer_title}</p></div><Link className="button" to={applicationPath(a.id)}>View application</Link></header><div className="chat-context"><Badge status={a.status}/><span>Private conversation</span></div><div className="chat-body">{loading?<Loading/>:messages.length?messages.map(m=><div className={'message '+(m.sender_id===user.id?'mine':'theirs')} key={m.id}><p>{m.text}</p><small>{m.sender_name} · {new Date(m.created_at).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}{m.sender_id===user.id&&(m.read_at?' · Read':' · Sent')}</small></div>):<Empty title="No messages yet">Send a message below.</Empty>}<div ref={bottom}/></div><ErrorBox error={error}/><form className="chat-compose" onSubmit={send}><label className="sr-only" htmlFor="message">Message</label><textarea id="message" rows={2} required maxLength={6000} value={draft} onChange={e=>setDraft(e.target.value)} placeholder={`Write to ${brand?a.athlete_name:a.brand_name}…`}/><button className="button primary" disabled={sending||!draft.trim()} type="submit"><Send size={18}/><span>Send</span></button></form></>:<Empty title="Select a conversation">Your messages stay attached to the opportunity.</Empty>}</section></div>;
}
