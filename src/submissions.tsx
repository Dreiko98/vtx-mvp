import {useId,useState,type FormEvent} from 'react';
import {Upload} from 'lucide-react';
import {api} from './api';
import {useWorkspace} from './App';
import {url,deliverableLabels} from './domain';
import {evidenceExtensions,maxEvidenceBytes,type DeliveryTask} from './delivery';
import {ActionForm,day,ErrorBox,Field,Modal} from './ui';

export function SubmitDelivery({task,onClose}:{task:DeliveryTask;onClose:()=>void}){
 const {refresh,notify}=useWorkspace();
 const formId=useId();
 const [kind,setKind]=useState<'file'|'link'>('file');
 const [file,setFile]=useState<File|null>(null);
 const [link,setLink]=useState('');
 const [note,setNote]=useState('');
 const [touched,setTouched]=useState(false);
 const [busy,setBusy]=useState(false);
 const [serverError,setServerError]=useState('');
 const linkError=!link.trim()?'Paste a link to the evidence.':url.safeParse(link).success?'':'Enter a valid HTTP or HTTPS link.';
 const fileError=!file?'Choose a file.':file.size>maxEvidenceBytes?'Choose a file no larger than 20 MB.':!file.size||!(/\.(jpe?g|png|mp4|pdf)$/i.test(file.name))?'Choose a JPG, PNG, MP4 or PDF.':'';
 const fieldError=(touched&&(kind==='file'?fileError:linkError))||( /^(File|Evidence|evidenceUrl):/.test(serverError)?serverError.replace(/^[^:]+:\s*/,''):'');
 const generalError=fieldError?'':serverError;
 function changeKind(next:'file'|'link'){setKind(next);setTouched(false);setServerError('');setFile(null);}
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  setTouched(true);
  if(busy||(kind==='file'?fileError:linkError))return;
  setBusy(true);setServerError('');
  const body=new FormData();
  if(kind==='file'&&file)body.set('file',file);
  if(kind==='link')body.set('evidenceUrl',link.trim());
  body.set('note',note.trim());
  try{await api('/deliverables/'+encodeURIComponent(task.id)+'/submissions','POST',body);}
  catch(error){setServerError((error as Error).message);setBusy(false);return;}
  await refresh().catch(()=>{});
  notify('Deliverable submitted for review.');
  onClose();
 }
 return <Modal title="Submit deliverable" onClose={()=>{if(!busy)onClose();}}>
  <div className="delivery-context"><h3>{task.title}</h3><p>Due {day(task.due)}</p></div>
  <form className="form" onSubmit={submit} noValidate>
   <fieldset disabled={busy}>
    <legend>Evidence</legend>
    <div className="delivery-kind">
     <button type="button" className={'button '+(kind==='file'?'selected':'')} aria-pressed={kind==='file'} onClick={()=>changeKind('file')}>Attach a file</button>
     <button type="button" className={'button '+(kind==='link'?'selected':'')} aria-pressed={kind==='link'} onClick={()=>changeKind('link')}>Paste a link</button>
    </div>
    {kind==='file'?<label className="field delivery-file"><span><Upload size={18}/> Evidence file</span><input type="file" accept={evidenceExtensions} aria-invalid={!!fieldError} aria-describedby={formId} onChange={event=>{setFile(event.target.files?.[0]??null);setTouched(true);setServerError('');}}/><small>JPG, PNG, MP4 or PDF. Up to 20 MB.</small></label>:<Field label="Evidence link"><input type="url" aria-invalid={!!fieldError} aria-describedby={formId} placeholder="https://…" value={link} onBlur={()=>setTouched(true)} onChange={event=>{setLink(event.target.value);setServerError('');}}/></Field>}
    <div id={formId}><ErrorBox error={fieldError}/></div>
    <Field label="Note (optional)"><textarea rows={3} maxLength={2000} value={note} onChange={event=>setNote(event.target.value)}/></Field>
    <ErrorBox error={generalError}/>
    <div className="form-actions"><button type="submit" className="button primary">{busy?'Submitting…':'Submit deliverable'}</button></div>
   </fieldset>
  </form>
 </Modal>;
}

type ReviewDecision='approved'|'changes_requested';

export function DeliveryReviewActions({task}:{task:DeliveryTask}){
 const {refresh,notify}=useWorkspace();
 const [decision,setDecision]=useState<ReviewDecision|null>(null);
 const [note,setNote]=useState('');
 const attempt=task.submissions?.[0];
 if(attempt?attempt.review_status:!task.evidence_url)return null;
 const approve=decision==='approved';
 const label=approve?'Approve evidence':'Request changes';
 const path='/deliverables/'+encodeURIComponent(task.id);
 return <>
  <div className="actions">
   <button type="button" className="button primary" onClick={()=>{setNote('');setDecision('approved');}}>Approve evidence</button>
   <button type="button" className="button" onClick={()=>{setNote('');setDecision('changes_requested');}}>Request changes</button>
  </div>
  {decision&&<Modal title={label} onClose={()=>setDecision(null)}>
   <div className="delivery-context"><h3>{task.title}</h3>{attempt&&<p>Submitted {day(attempt.created_at)}</p>}</div>
   <ActionForm label={label} onSubmit={async()=>{
    if(!approve&&!note.trim())throw new Error('Explain what the athlete should change.');
    await api(attempt?path+'/submissions/'+encodeURIComponent(attempt.id)+'/review':path+'/review','POST',{status:decision,note});
    await refresh().catch(()=>{});
    notify(approve?'Evidence approved.':'Changes requested.');
    setDecision(null);
   }}>
    <Field label={approve?'Feedback (optional)':'Describe the changes needed'}><textarea required={!approve} rows={4} maxLength={2000} value={note} onChange={event=>setNote(event.target.value)}/></Field>
   </ActionForm>
  </Modal>}
 </>;
}

export function DeliveryHistory({task}:{task:DeliveryTask}){
 const attempts=task.submissions??[];
 if(!attempts.length)return null;
 return <section className="delivery-history" aria-label="Submission history">
  <h5>Submission history</h5>
  <ol>{attempts.map((attempt,index)=>{
   const href='/api/deliverables/'+encodeURIComponent(task.id)+'/submissions/'+encodeURIComponent(attempt.id)+'/download';
   return <li key={attempt.id}>
    <div className="delivery-attempt"><strong>{index===0?'Latest submission':'Earlier submission'}</strong><span className={'badge '+(attempt.review_status??'submitted')}>{deliverableLabels[attempt.review_status??'submitted']}</span></div>
    <p className="caption">{attempt.author_name} · {day(attempt.created_at)}</p>
    {attempt.evidence_url?<a className="text-link" href={attempt.evidence_url} target="_blank" rel="noreferrer">Open evidence link</a>:<a className="text-link" href={href}>Download attachment</a>}
    {attempt.note&&<p className="pre-line">{attempt.note}</p>}
    {attempt.reviewed_at&&<p className="caption">{attempt.reviewer_name} · {day(attempt.reviewed_at)}</p>}
    {attempt.review_note&&<p className="pre-line">{attempt.review_note}</p>}
   </li>;
  })}</ol>
 </section>;
}
