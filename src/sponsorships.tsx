import {canSubmitDeliverable,type DeliveryTask} from './delivery';
import {DeliveryHistory,DeliveryReviewActions,SubmitDelivery} from './submissions';
import {useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {Search,ExternalLink,FileText,MessageCircle,Plus,Upload,CalendarDays} from 'lucide-react';
import {api} from './api';
import {resultsPath} from './routes';
import {searchText} from './domain';
import {AgreementForm,DeliverableForm} from './collaboration-forms';
import {useWorkspace} from './App';
import {MasterDetail,useDetailSelection} from './master-detail';
import {ActionForm,Badge,DeliverableBadge,Card,Empty,Field,Fold,Header,Modal,Monogram,day,money,number} from './ui';

interface DeliverySummary {id:string;title:string;status:string;due:string}
interface CollaborationTask extends DeliveryTask {description?:string;note?:string;review_note?:string}
function DeliveryProgress({deliverables}:{deliverables:DeliverySummary[]}){
 const approved=deliverables.filter(d=>d.status==="approved").length;
 return <span className="delivery-progress">
  <small>{approved} / {deliverables.length} approved</small>
  {deliverables.length>0&&<span className="delivery-segments" aria-hidden="true">
   {deliverables.map(d=><i key={d.id} data-status={d.status}/>)}
  </span>}
 </span>;
}

function PdfForm({s,onClose}:{s:any;onClose:()=>void}){
 const {refresh,notify}=useWorkspace();const [file,setFile]=useState<File|null>(null),[note,setNote]=useState('');
 return <Modal title="Attach an external agreement" onClose={onClose}><p className="muted">The agreement is private to the managing brand. Signing happens outside VTX; signatures are not verified.</p><ActionForm label="Attach PDF" onSubmit={async()=>{if(!file)throw new Error('Choose a PDF document.');if(file.size>5*1024*1024)throw new Error('PDF must be no larger than 5 MB.');const data=new FormData();data.set('file',file);data.set('note',note);await api(`/sponsorships/${s.id}/contracts`,'POST',data);await refresh();notify('External agreement attached to the brand record.');onClose();}}><Field label="PDF document" hint="PDF only, maximum 5 MB."><input type="file" accept="application/pdf,.pdf" required onChange={e=>setFile(e.target.files?.[0]||null)}/></Field><Field label="Document description / signature status" hint="For example: externally signed copy received on 1 December."><textarea rows={4} required value={note} onChange={e=>setNote(e.target.value)}/></Field></ActionForm></Modal>;
}
function ResultForm({s,onClose}:{s:any;onClose:()=>void}){
 const {refresh,notify}=useWorkspace();const [d,setD]=useState({date:new Date().toISOString().slice(0,10),reach:0,engagements:0,sales:0,cost:0,source:'',note:'',isDemo:false});const set=(k:string,v:any)=>setD({...d,[k]:v});
 return <Modal title="Add a sourced result report" wide onClose={onClose}><p className="muted">Add a source and a non-overlapping reporting period. No automatic attribution.</p><ActionForm label="Save report" onSubmit={async()=>{await api(`/sponsorships/${s.id}/results`,'POST',d);await refresh();notify('Sourced report saved.');onClose();}}><div className="form-grid"><Field label="Reporting period end"><input type="date" required max={new Date().toISOString().slice(0,10)} value={d.date} onChange={e=>set('date',e.target.value)}/></Field><Field label="Source / reference"><input required maxLength={300} value={d.source} onChange={e=>set('source',e.target.value)} placeholder="Synthetic analytics export, Nov 1–30"/></Field><Field label="Reach"><input type="number" min="0" step="1" required value={d.reach} onChange={e=>set('reach',Number(e.target.value))}/></Field><Field label="Interactions"><input type="number" min="0" step="1" required value={d.engagements} onChange={e=>set('engagements',Number(e.target.value))}/></Field><Field label="Manually attributed sales (EUR)"><input type="number" min="0" step="0.01" required value={d.sales} onChange={e=>set('sales',Number(e.target.value))}/></Field><Field label="Investment (EUR)"><input type="number" min="0" step="0.01" required value={d.cost} onChange={e=>set('cost',Number(e.target.value))}/></Field></div><Field label="Example data"><input type="checkbox" checked={d.isDemo} onChange={e=>set('isDemo',e.target.checked)}/> Mark this report as synthetic example data</Field><Field label="Period, attribution limits & notes"><textarea rows={4} value={d.note} onChange={e=>set('note',e.target.value)} placeholder="State the covered period and how revenue and cost were obtained. Demo figures must be labelled synthetic."/></Field></ActionForm></Modal>;
}
export function Sponsorships(){
 const {user,deals,refresh,notify}=useWorkspace();const [params,setParams]=useSearchParams(),[action,setAction]=useState<{kind:string;data:any;d?:any}|null>(null);const brand=user.role==='brand';
 const [submission,setSubmission]=useState<DeliveryTask|null>(null);
 const filter=params.get('status')||'all',query=params.get('q')||'',list=deals.filter(s=>(filter==='all'||s.status===filter)&&searchText(`${s.athlete_name} ${s.brand_name} ${s.offer_title}`).includes(searchText(query)));
 const active=deals.filter(deal=>deal.status==="active");
 const deliverables:DeliverySummary[]=active.flatMap(deal=>deal.deliverables);
 const nextDelivery=(items:DeliverySummary[])=>items.filter(d=>d.status!=="approved").sort((a,b)=>a.due.localeCompare(b.due))[0];
 const selection=useDetailSelection(list,'deal'),s=selection.selected;
 const taskParam=params.get('deliverable');
 const deliverableId=s?.deliverables.find((task:DeliveryTask)=>task.id===taskParam)?.id;
 const selectedSection=brand&&['documents','agreement'].includes(params.get('section')??'')?'documents':null;

 const tasks:CollaborationTask[]=s?.deliverables??[];
 const canAct=(task:DeliveryTask)=>s?.status==='active'&&(brand?task.status==='submitted':canSubmitDeliverable(task.status));
 const groups=[
  {label:'Needs your action',items:tasks.filter(canAct)},
  {label:'Waiting',items:tasks.filter(task=>task.status!=='approved'&&!canAct(task))},
  {label:'Approved',items:tasks.filter(task=>task.status==='approved')}
 ];
 const update=(key:string,value:string)=>setParams(p=>{if(value==='all'||!value)p.delete(key);else p.set(key,value);p.delete('deal');p.delete('section');p.delete('deliverable');return p;},{replace:true});
 return <div className={'page split-page deals-page '+(selection.detailOpen?'mobile-detail-page':'')}><div className="split-page-heading"><Header title="Sponsorships" action={brand&&<Link className="button primary" to="/offers?new=1">Publish opportunity</Link>}/></div>{brand&&<dl className="deal-metrics"><div><dt>Active collaborations</dt><dd>{active.length}</dd></div><div><dt>Deliverables approved</dt><dd>{deliverables.filter(d=>d.status==="approved").length}<small> / {deliverables.length}</small></dd></div><div><dt>Recorded amounts</dt><dd>{active.some(deal=>deal.value!=null)?money(active.reduce((sum,deal)=>sum+(deal.value??0),0)):"—"}</dd></div></dl>}<div className="split-toolbar"><div className="search-input"><Search size={18}/><input aria-label="Search sponsorships" placeholder="Search sponsorships" value={query} onChange={e=>update('q',e.target.value)}/></div><label className="inline-select sponsorship-status">Status<select aria-label="Sponsorship status" value={filter} onChange={e=>update('status',e.target.value)}><option value="all">All collaborations</option><option value="active">Active</option><option value="completed">Completed</option></select></label></div><MasterDetail label="Sponsorships" selectedId={s?.id} detailOpen={selection.detailOpen} onBack={selection.back} section={selectedSection} deliverableId={deliverableId} memoryKey={`vtx-deals-${user.id}-${query}-${filter}`} list={<><div className="master-count">{list.length} {list.length===1?'collaboration':'collaborations'}</div>{list.map(item=>{const next=nextDelivery(item.deliverables);return <button key={item.id} data-item-id={item.id} className={'master-item collaboration-list-item '+(s?.id===item.id?'is-selected':'')} aria-current={s?.id===item.id?'true':undefined} onClick={()=>selection.select(item.id)}><span className="row left"><Monogram name={brand?item.athlete_name:item.brand_name} round={brand}/><strong>{brand?item.athlete_name:item.brand_name}</strong></span><span>{item.offer_title}</span><Badge status={item.status}/><DeliveryProgress deliverables={item.deliverables}/>{next&&<span className="deal-next"><span><strong>{next.title}</strong><small>{day(next.due)}</small></span><DeliverableBadge status={next.status} due={next.due}/></span>}{brand&&item.value!=null&&<strong className="deal-amount">{money(item.value)}</strong>}</button>;})}{!list.length&&<Empty title="No matching sponsorships"/>}</>} detail={s?<article className="sponsorship-detail">
 <div className="row left"><Monogram name={brand?s.athlete_name:s.brand_name} round={brand}/><div><span className="eyebrow">Collaboration</span><h2>{brand?s.athlete_name:s.brand_name}</h2></div><Badge status={s.status}/></div>
 <p>{s.offer_title}</p><p className="deal-period">{day(s.start_date)} to {day(s.end_date)}</p>
 <div className="actions">
  <Link className="button" to={'/messages?application='+encodeURIComponent(s.application_id)}><MessageCircle size={17}/> Open conversation</Link>
  {brand&&<button type="button" className="button" onClick={event=>{
   const agreement=event.currentTarget.closest('.detail-pane')?.querySelector<HTMLElement>('[data-documents]');
   agreement?.scrollIntoView?.({block:'start'});agreement?.focus({preventScroll:true});
   setParams(p=>{p.set('deal',s.id);p.set('section','agreement');p.delete('deliverable');return p;});
  }}>Agreement · Private</button>}
  {!brand&&<Link className="button" to={resultsPath(s.id)}>View results</Link>}
 </div>
 <section className="detail-section" aria-label="Deliverables">
  <div className="section-heading"><h3>Deliverables</h3><span>{tasks.filter(task=>task.status==='approved').length} of {tasks.length} approved</span>
   {brand&&s.status==='active'&&<button className="button" onClick={()=>setAction({kind:'task',data:s})}><Plus size={16}/> Add deliverable</button>}
  </div>
  {groups.filter(group=>group.items.length).map(group=><section key={group.label} className="deliverables" aria-label={group.label}>
   <h4>{group.label}</h4>
   {group.items.map(d=><section className="deliverable task-block" key={d.id}>
    <CalendarDays size={20} aria-hidden="true"/>
    <div className="grow">
     <h4 tabIndex={-1} data-deliverable-id={d.id}>{d.title}</h4>
     {d.description&&d.description!==d.title&&<p>{d.description}</p>}
     <div className="task-meta"><span>Due {day(d.due)}</span><DeliverableBadge status={d.status} due={d.due}/>
      {s.status==='active'&&d.status!=='approved'&&<small>{brand
       ?d.status==='submitted'?'Review submitted evidence':d.status==='changes_requested'?'Waiting for revised evidence':'Waiting for athlete'
       :d.status==='submitted'?'Waiting for '+s.brand_name:d.status==='changes_requested'?'Review the feedback and resend evidence':'Send evidence for this task'}</small>}
     </div>
     {d.evidence_url&&<a className="text-link evidence-link" href={d.evidence_url} target="_blank" rel="noreferrer"><ExternalLink size={15}/> View evidence</a>}
     {d.note&&<p className="caption">{d.note}</p>}
     {d.review_note&&!d.submissions?.length&&<p className="caption">Feedback: {d.review_note}</p>}
     <DeliveryHistory task={d}/>
     {brand&&canAct(d)&&<DeliveryReviewActions task={d}/>}
    </div>
    {brand&&s.status==='active'&&<button className="button" onClick={()=>setAction({kind:'task',data:s,d})}>Edit task</button>}
    {!brand&&canAct(d)&&<button type="button" className="button primary" onClick={()=>setSubmission(d)}>Submit deliverable</button>}
   </section>)}
  </section>)}
  {!tasks.length&&<Empty title="No deliverables yet"/>}
 </section>
 {brand&&<>
  <section className="detail-section documents-section" id="collaboration-documents" data-documents tabIndex={-1} aria-label="Private agreement">
   <h3>Agreement tracking</h3><p className="pre-line">{s.terms}</p><p>Amount: {s.value==null?'Not recorded':money(s.value)}</p>
   <p>Next review / renewal: {day(s.review_date)}</p><p className="caption">Brand only. Negotiated and signed outside VTX.</p>
   <button className="button" onClick={()=>setAction({kind:'agreement',data:s})}>Edit tracking details</button>
   <div className="section-heading"><h4>External agreements</h4><span>{s.contracts.length} available</span></div>
   {s.contracts.map((document:any)=><a className="list-row" href={'/api/contracts/'+encodeURIComponent(document.id)+'/download'} key={document.id}><FileText size={22}/><div className="grow"><strong>{document.filename}</strong><p>{document.note}</p><small>Attached {day(document.created_at)}</small></div><ExternalLink size={16}/></a>)}
   {!s.contracts.length&&<p>No agreements attached.</p>}
   <button className="button" onClick={()=>setAction({kind:'pdf',data:s})}><Upload size={16}/> Attach external agreement</button>
  </section>
  <section className="detail-section"><h3>Results</h3><p className="caption">{s.results.length} sourced manual reports.</p>
   <Link className="button" to={resultsPath(s.id)}>View results</Link><button className="button" onClick={()=>setAction({kind:'result',data:s})}><Plus size={16}/> Add manual report</button>
  </section>
  <section className="detail-section"><ActionForm label={s.status==='active'?'Complete collaboration':'Reopen collaboration'} onSubmit={async()=>{
   await api('/sponsorships/'+s.id,'PATCH',{status:s.status==='active'?'completed':'active'});await refresh();notify('Collaboration status saved.');
  }}><span className="caption">All deliverables must be approved before closing.</span></ActionForm></section>
 </>}
 </article>:<Empty title="Choose a sponsorship">Select one from the list to see its deliverables and available documents.</Empty>}/>{submission&&<SubmitDelivery task={submission} onClose={()=>setSubmission(null)}/>} {action?.kind==='task'&&<DeliverableForm s={action.data} d={action.d} detailsOnly={action.d?.status==='submitted'} onClose={()=>setAction(null)}/>} {action?.kind==='agreement'&&<AgreementForm s={action.data} onClose={()=>setAction(null)}/>} {action?.kind==='pdf'&&<PdfForm s={action.data} onClose={()=>setAction(null)}/>} {action?.kind==='result'&&<ResultForm s={action.data} onClose={()=>setAction(null)}/>}</div>;
}
