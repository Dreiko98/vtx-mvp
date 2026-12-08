import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resultsView,estimatedRoi} from '../src/results-data.ts';
import {deliverableLabels,offerSupport} from '../src/domain.ts';

test('sales-based estimated ROI supports losses and requires positive finite investment',()=>{
 assert.ok(Math.abs(estimatedRoi(15680,3720)!-321.505376344086)<0.000001);
 assert.equal(estimatedRoi(0,100),-100);
 assert.equal(estimatedRoi(100,100),0);
 for(const cost of [0,-1,NaN,Infinity])assert.equal(estimatedRoi(100,cost),undefined);
 assert.equal(estimatedRoi(NaN,100),undefined);
 const deals=[{id:'a',deliverables:[],results:[{date:'2026-11-01',reach:0,engagements:0,sales:200,cost:100},{date:'2026-12-01',reach:0,engagements:0,sales:900,cost:100}]}];
 const {totals}=resultsView(deals,{deal:'a',from:'2026-11-01',to:'2026-11-30'},true);
 assert.equal(estimatedRoi(totals.sales,totals.cost),100);
});

test('result filters use collaboration IDs and inclusive report-end dates for both rows and totals',()=>{
 const tasks=[{id:'d',status:'submitted',due:'2026-12-10'}];
 const deals=[{id:'one',athlete_name:'Lucia',deliverables:tasks,results:[{date:'2026-11-01',reach:10,engagements:2,sales:80,cost:30,source:'A'},{date:'2026-11-30',reach:20,engagements:4,sales:120,cost:40,source:'B'}]},
 {id:'two',athlete_name:'Lucia',deliverables:tasks,results:[{date:'2026-11-30',reach:100,engagements:20,sales:500,cost:100,source:'C'}]}];
 const selected=resultsView(deals,{deal:'one',from:'2026-11-30',to:'2026-11-30'},true);
 assert.equal(selected.rows.length,1);assert.equal(selected.rows[0].id,'one');assert.deepEqual(selected.totals,{reach:20,engagements:4,sales:120,cost:40});assert.equal(selected.rows[0].results[0].source,'B');
 assert.equal(selected.rows[0].deliverables.length,1,'Current task state is independent of report period');
 assert.equal(resultsView(deals,{deal:'missing',from:'',to:''},true).rows.length,0);
 const empty=resultsView(deals,{deal:'',from:'2026-12-01',to:''},true);
 assert.equal(empty.rows.length,0);
 assert.equal(empty.progressRows.length,2);
 assert.equal(estimatedRoi(empty.totals.sales,empty.totals.cost),undefined);
 assert.ok(resultsView(deals,{deal:'',from:'2026-12-30',to:'2026-11-01'},true).error);
 assert.ok(resultsView(deals,{deal:'',from:'2026-02-31',to:''},true).error);
 const athlete=resultsView(deals,{deal:'one',from:'2026-12-11',to:'2026-12-11'},false);
 assert.equal(athlete.rows.length,0);assert.equal(athlete.progressRows[0].deliverables.length,1);
 assert.deepEqual(Object.values(deliverableLabels),['Pending','Submitted for review','Changes requested','Approved']);
 assert.match(offerSupport({type:'Product',budget:500}).note,/not a cash payment/);
 assert.match(offerSupport({type:'Ambassador',budget:500}).note,/expenses/);
});
