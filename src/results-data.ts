import {date} from './domain';

export function estimatedRoi(sales:number,cost:number){
 return Number.isFinite(sales)&&Number.isFinite(cost)&&sales>=0&&cost>0?(sales-cost)/cost*100:undefined;
}

export function reportDateError(from:string,to:string){
 return (from&&!date.safeParse(from).success)||(to&&!date.safeParse(to).success)||(from&&to&&from>to)
  ?'Choose valid dates with the start on or before the end.':'';
}

export function resultsView(deals:any[],filters:{deal:string;from:string;to:string},brand:boolean){
 const progressRows=deals.filter(deal=>!filters.deal||deal.id===filters.deal);
 const error=brand?reportDateError(filters.from,filters.to):'';
 const within=(value:string)=>(!filters.from||value>=filters.from)&&(!filters.to||value<=filters.to);
 const rows=brand&&!error?progressRows.map(deal=>({
  ...deal,results:deal.results.filter((report:{date:string})=>within(report.date))
 })).filter(deal=>deal.results.length>0):[];
 const totals=rows.flatMap(deal=>deal.results).reduce((sum,report)=>({
  reach:sum.reach+report.reach,engagements:sum.engagements+report.engagements,sales:sum.sales+report.sales,cost:sum.cost+report.cost
 }),{reach:0,engagements:0,sales:0,cost:0});
 return {rows,progressRows,totals,error};
}
