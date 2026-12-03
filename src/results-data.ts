import {date} from './domain';

export function estimatedRoi(sales:number,cost:number){
 return Number.isFinite(sales)&&Number.isFinite(cost)&&sales>=0&&cost>0?(sales-cost)/cost*100:undefined;
}

export function resultsView(deals:any[],filters:{deal:string;from:string;to:string},brand:boolean){
 const invalid=(filters.from&&!date.safeParse(filters.from).success)||(filters.to&&!date.safeParse(filters.to).success)||(filters.from&&filters.to&&filters.from>filters.to);
 const within=(value:string)=>(!filters.from||value>=filters.from)&&(!filters.to||value<=filters.to);
 const rows=invalid?[]:deals.filter(s=>!filters.deal||s.id===filters.deal).map(s=>({...s,results:s.results.filter((r:any)=>within(r.date)),deliverables:brand?s.deliverables:s.deliverables.filter((d:any)=>within(d.due))})).filter(s=>!filters.from&&!filters.to||(brand?s.results.length:s.deliverables.length)>0);
 const totals=rows.flatMap(s=>s.results).reduce((a,r)=>({reach:a.reach+r.reach,engagements:a.engagements+r.engagements,sales:a.sales+r.sales,cost:a.cost+r.cost}),{reach:0,engagements:0,sales:0,cost:0});
 return {rows,totals,error:invalid?'Choose valid dates with the start on or before the end.':''};
}
