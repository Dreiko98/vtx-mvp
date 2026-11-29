import {Link} from 'react-router-dom';
import {useWorkspace} from './App';
import {Empty,Fold,Header,day,money,number} from './ui';

export function Results(){
 const {user,dashboard,deals}=useWorkspace();
 const r=dashboard.results,roi=r.cost?(r.sales-r.cost)/r.cost*100:null;
 return <div className="page results-page">
  <Header title="Results" action={<Link className="button primary" to="/sponsorships">Add report</Link>}/>
  <div className="report-context"><span>Manual reports · Demo figures</span><details><summary>How these figures work</summary><p>Reach, revenue and costs are entered by the participants with a source. No external analytics or sales attribution is connected.</p><p>Revenue ROI = (revenue − cost) ÷ cost × 100. This is not profit. No ratio is shown when cost is zero. Reporting periods must not overlap.</p></details></div>
  <div className="stats-grid report-totals">
   <div className="stat"><span>Declared reach</span><strong>{number(r.reach)}</strong></div>
   <div className="stat"><span>Declared revenue</span><strong>{money(r.sales)}</strong></div>
   <div className="stat"><span>Revenue ROI</span><strong>{roi===null?'—':`${roi.toFixed(1)}%`}</strong></div>
  </div>
  <h2>By partnership</h2>
  {deals.map(s=>{
   const totals=s.results.reduce((a:any,r:any)=>({reach:a.reach+r.reach,engagements:a.engagements+r.engagements,sales:a.sales+r.sales,cost:a.cost+r.cost}),{reach:0,engagements:0,sales:0,cost:0});
   return <Fold key={s.id} title={<div className="report-partner"><strong>{user.role==='brand'?s.athlete_name:s.brand_name}</strong><span>{s.results.length} {s.results.length===1?'report':'reports'} · {money(totals.sales)}</span></div>}>
    <p className="caption">{s.offer_title}</p>
    <dl className="report-breakdown"><div><dt>Reach</dt><dd>{number(totals.reach)}</dd></div><div><dt>Interactions</dt><dd>{number(totals.engagements)}</dd></div><div><dt>Revenue</dt><dd>{money(totals.sales)}</dd></div><div><dt>Cost</dt><dd>{money(totals.cost)}</dd></div></dl>
    {s.results.map((report:any)=><Fold key={report.id} title={day(report.date)}><p><strong>Source:</strong> {report.source}</p><p>{report.note}</p><p className="caption">{report.author_name} · Added {day(report.created_at)}</p></Fold>)}
    <Link className="text-link" to={`/sponsorships?deal=${s.id}`}>Manage reports</Link>
   </Fold>;
  })}
  {!deals.length&&<Empty title="No results yet">Reports will appear when you have a sponsorship.</Empty>}
 </div>;
}
