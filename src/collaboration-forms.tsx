import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {api} from './api';
import {deliverableStates,deliverableLabels} from './domain';
import {useWorkspace} from './App';
import {ActionForm,Field,Modal} from './ui';

export function AgreementForm({application,s,onClose}:{application?:any;s?:any;onClose:()=>void}){
 const {refresh,notify}=useWorkspace(),navigate=useNavigate();
 const [d,setD]=useState({startDate:s?.start_date||application?.start_date||'',endDate:s?.end_date||application?.end_date||'',terms:s?.terms||'',reviewDate:s?.review_date||'',amount:s?.value==null?'':String(s.value)});
 const set=(k:string,v:string)=>setD(v0=>({...v0,[k]:v}));
 return <Modal title={s?'Agreement tracking':'Open collaboration tracking'} wide onClose={onClose}><p className="muted">Negotiate and sign outside VTX. This record tracks the collaboration; it does not sign or verify an agreement.</p><ActionForm label={s?'Save tracking details':'Open active collaboration'} onSubmit={async()=>{
  const body={...d,amount:d.amount===''?null:Number(d.amount),reviewDate:d.reviewDate||null};
  const result=await api(s?`/sponsorships/${s.id}/agreement`:`/applications/${application.id}/collaboration`,s?'PUT':'POST',body);
  await refresh();notify('Collaboration tracking saved.');onClose();if(!s)navigate(`/sponsorships?deal=${result.id}`);
 }}><div className="form-grid"><Field label="Start date"><input type="date" required value={d.startDate} onChange={e=>set('startDate',e.target.value)}/></Field><Field label="End date"><input type="date" required min={d.startDate} value={d.endDate} onChange={e=>set('endDate',e.target.value)}/></Field><Field label="Next review / renewal (optional)"><input type="date" min={d.startDate} value={d.reviewDate} onChange={e=>set('reviewDate',e.target.value)}/></Field><Field label="Amount in EUR (optional)" hint="Leave blank when the amount is not recorded. Brand only."><input type="number" min="0" step="0.01" value={d.amount} onChange={e=>set('amount',e.target.value)}/></Field></div><Field label="Operational terms" hint="Brand only. Attach the externally signed agreement after opening the collaboration."><textarea required rows={4} maxLength={6000} value={d.terms} onChange={e=>set('terms',e.target.value)} placeholder="Equipment, responsibilities and review arrangements"/></Field></ActionForm></Modal>;
}

export function DeliverableForm({s,d,detailsOnly,onClose}:{s:any;d?:any;detailsOnly?:boolean;onClose:()=>void}){
 const {refresh,notify}=useWorkspace();
 const [v,setV]=useState({title:d?.title||'',description:d?.description||d?.title||'',due:d?.due||s.end_date,status:d?.status||'pending',evidenceUrl:d?.evidence_url||'',note:d?.note||''});
 const set=(k:string,value:string)=>setV(old=>({...old,[k]:value}));
 return <Modal title={d?'Edit task':'Create deliverable'} onClose={onClose}><ActionForm label="Save deliverable" onSubmit={async()=>{await api(d?`/deliverables/${d.id}`:`/sponsorships/${s.id}/deliverables`,d?'PATCH':'POST',v);await refresh();notify('Deliverable saved.');onClose();}}><Field label="Title"><input required maxLength={300} value={v.title} onChange={e=>set('title',e.target.value)} placeholder="Publish a reel"/></Field><Field label="Description"><textarea required maxLength={6000} rows={3} value={v.description} onChange={e=>set('description',e.target.value)}/></Field><Field label="Due date"><input type="date" min={s.start_date} max={s.end_date} required value={v.due} onChange={e=>set('due',e.target.value)}/></Field>{!detailsOnly&&!d?.submissions?.length&&<><Field label="Evidence link"><input type="url" required={['approved','submitted'].includes(v.status)} value={v.evidenceUrl} onChange={e=>set('evidenceUrl',e.target.value)} placeholder="https://…"/></Field><Field label="Status"><select value={v.status} onChange={e=>set('status',e.target.value)}>{deliverableStates.map(state=><option key={state} value={state}>{deliverableLabels[state]}</option>)}</select></Field></>}<Field label="Coordination note"><textarea rows={2} maxLength={2000} value={v.note} onChange={e=>set('note',e.target.value)}/></Field></ActionForm></Modal>;
}
