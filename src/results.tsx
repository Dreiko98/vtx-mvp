import {useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {resultsView,estimatedRoi,reportDateError} from './results-data';
import {deliverableNextStep} from './domain';
import {collaborationPath,deliverablePath} from './routes';
import {useWorkspace} from './App';
import {Empty,ErrorBox,Field,Header,DeliverableBadge,day,money,number} from './ui';
import {InfoTip} from './info-tip';
import type {DeliveryTask} from './delivery';

function ReportDates({from,to,onApply}:{from:string;to:string;onApply:(from:string,to:string)=>void}){
 const [draftFrom,setFrom]=useState(from),[draftTo,setTo]=useState(to),[error,setError]=useState('');
 return <form className="results-filters report-date-form" aria-label="Report dates" noValidate onSubmit={event=>{
  event.preventDefault();
  const invalid=!event.currentTarget.checkValidity()?'Enter complete report dates.':reportDateError(draftFrom,draftTo);
  setError(invalid);
  if(!invalid)onApply(draftFrom,draftTo);
 }}>
  <Field label="Report end date from"><input aria-label="Results period from" type="date" value={draftFrom} onChange={event=>setFrom(event.target.value)}/></Field>
  <Field label="Report end date to"><input aria-label="Results period to" type="date" value={draftTo} onChange={event=>setTo(event.target.value)}/></Field>
  <div className="report-date-actions">
   <button type="submit" className="button primary">Apply dates</button>
   <button type="button" className="button" onClick={()=>{setFrom('');setTo('');setError('');onApply('','');}}>Clear dates</button>
  </div>
  <ErrorBox error={error}/>
 </form>;
}

export function Results(){
 const {user,deals}=useWorkspace(),brand=user.role==='brand';
 const [params,setParams]=useSearchParams();
 const filters={deal:params.get('deal')||'',from:params.get('from')||'',to:params.get('to')||''};
 const {rows,progressRows,totals,error}=resultsView(deals,filters,brand);
 const reports=rows.flatMap(deal=>deal.results),hasDemo=reports.some(report=>report.is_demo);
 const roi=estimatedRoi(totals.sales,totals.cost);
 const roiLabel=roi===undefined?'Not available':new Intl.NumberFormat('en-GB',{minimumFractionDigits:1,maximumFractionDigits:1}).format(roi)+'%';
 const allTasks:DeliveryTask[]=progressRows.flatMap(deal=>deal.deliverables);
 const approved=allTasks.filter(task=>task.status==='approved').length;
 const range=error?'Invalid dates':filters.from&&filters.to?day(filters.from)+' to '+day(filters.to)
  :filters.from?'From '+day(filters.from):filters.to?'Through '+day(filters.to):'All report dates';
 const applyDates=(from:string,to:string)=>setParams(previous=>{
  if(from)previous.set('from',from);else previous.delete('from');
  if(to)previous.set('to',to);else previous.delete('to');
  return previous;
 },{replace:true});
 return <div className="page results-page">
  <Header title="Results"/>
  <div className="results-filters results-collaboration">
   <Field label="Collaboration"><select aria-label="Results collaboration" value={filters.deal} onChange={event=>{
    const value=event.target.value;
    setParams(previous=>{if(value)previous.set('deal',value);else previous.delete('deal');return previous;},{replace:true});
   }}>
    <option value="">All collaborations</option>
    {filters.deal&&!deals.some(deal=>deal.id===filters.deal)&&<option value={filters.deal}>Collaboration unavailable</option>}
    {deals.map(deal=><option key={deal.id} value={deal.id}>{brand?deal.athlete_name:deal.brand_name} / {deal.offer_title} / {day(deal.start_date)}</option>)}
   </select></Field>
  </div>
  {brand&&<section aria-labelledby="reported-performance">
   <h2 id="reported-performance">Reported performance</h2>
   <ReportDates key={JSON.stringify([filters.from,filters.to])} from={filters.from} to={filters.to} onApply={applyDates}/>
   <p role="status" className="applied-report-range"><strong>Applied range:</strong> {range}</p>
   <ErrorBox error={error}/>
   {!error&&<p className="caption">Reports are included by their recorded period end date. {hasDemo?'Includes demo data · Manual attribution.':'Manually entered reports · Manual attribution.'}</p>}
   <div className="stats-grid report-totals with-roi">
    <div className="stat"><span>Reported reach <InfoTip label="Reported reach"><p>Sum of the included reports. People may be counted in more than one report.</p></InfoTip></span><strong>{reports.length?number(totals.reach):'—'}</strong></div>
    <div className="stat"><span>Attributed sales</span><strong>{reports.length?money(totals.sales):'—'}</strong></div>
    <div className="stat"><span>Recorded investment</span><strong>{totals.cost>0?money(totals.cost):'Not recorded'}</strong></div>
    <div className="stat roi-stat"><span>Estimated ROI</span><strong>{roiLabel}</strong></div>
   </div>
   <p className="caption">Estimated ROI = (attributed sales − recorded investment) ÷ recorded investment × 100. This uses manually reported sales and costs in the applied range. A positive recorded investment is required.</p>
   {!error&&(rows.length?<div className="results-partners">{rows.flatMap(deal=>deal.results.map((report:any)=><article className="result-source" key={report.id}>
    <div className="row"><h3>Period ending {day(report.date)}</h3><span className={'badge '+(report.is_demo?'draft':'reviewing')}>{report.is_demo?'Synthetic example report':'Manual report'}</span></div>
    <p>{deal.athlete_name} · {deal.offer_title}</p>
    <dl className="report-breakdown">
     <div><dt>Reach</dt><dd>{number(report.reach)}</dd></div><div><dt>Interactions</dt><dd>{number(report.engagements)}</dd></div>
     <div><dt>Attributed sales</dt><dd>{money(report.sales)}</dd></div><div><dt>Recorded investment</dt><dd>{report.cost>0?money(report.cost):'Not recorded'}</dd></div>
    </dl>
    <p><strong>Source:</strong> {report.source}</p>{report.note&&<p>{report.note}</p>}
    <p className="caption">Entered by {report.author_name} on {day(report.created_at)}</p>
   </article>))}</div>:<Empty title={filters.from||filters.to?'No reports in this period':'No sourced reports recorded'}/>)}
  </section>}
  <section className="results-progress" aria-labelledby="results-progress">
   <h2 id="results-progress">{brand?'Deliverables right now':'Deliverable progress'}</h2>
   <div className="stats-grid report-totals">
    <div className="stat"><span>Approved deliverables <InfoTip label="Approved deliverables"><p>Current task states for the selected collaborations.</p></InfoTip></span>
     <strong>{approved} of {allTasks.length}</strong><small>Approved in selected collaborations</small>
    </div>
   </div>
   {!progressRows.length&&<Empty title="No collaborations in this view"/>}
   <div className="results-partners">{progressRows.map(deal=>{
    const tasks:DeliveryTask[]=deal.deliverables,done=tasks.filter(task=>task.status==='approved').length;
    return <section className="result-partner-block" key={deal.id}>
     <header><span className="eyebrow">{brand?'Athlete':'Brand'}</span><h2>{brand?deal.athlete_name:deal.brand_name}</h2><h3>{deal.offer_title}</h3><p>{day(deal.start_date)} to {day(deal.end_date)}</p></header>
     <section className="result-deliverables">
      <h3>Deliverable status</h3><p className="progress-heading">{done} of {tasks.length} deliverables approved</p>
      <ul className="result-task-list">{tasks.map(task=><li key={task.id}>
       <div className="grow"><Link className="text-link" to={deliverablePath(deal.id,task.id)}>{task.title}</Link><p>Due {day(task.due)}</p><p className="caption">{deliverableNextStep(task.status,brand)}</p></div>
       <DeliverableBadge status={task.status}/>
      </li>)}</ul>
     </section>
     <Link className="button" to={collaborationPath(deal.id)}>View collaboration</Link>
    </section>;
   })}</div>
  </section>
 </div>;
}
