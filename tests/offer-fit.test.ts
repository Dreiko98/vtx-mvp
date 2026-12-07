import {test} from 'node:test';
import assert from 'node:assert/strict';
import {openDatabase,one} from '../server/db.ts';
import {seed} from '../server/seed.ts';
import {compatibility,offerFit,hasOfferFitData,compareOfferFit,offerFitLabel} from '../src/domain.ts';

test('offer fit preserves the formula, requires its declared inputs and sorts unknown after a valid zero',()=>{
 const db=openDatabase(':memory:');
 try{
  seed(db);const p=JSON.parse(one(db,"SELECT profile FROM users WHERE id='athlete-lucia'")!.profile);
  const offer={sport:p.sports[0],region:p.region,values:p.values,type:p.lookingFor[0]};
  const fit=offerFit(p,offer)!;assert.ok(hasOfferFitData(p));assert.deepEqual(fit,compatibility(p,offer));assert.equal(fit.score,100);assert.match(offerFitLabel(fit),/Strong fit.*100%/);
  for(const patch of [{sports:[]},{sports:[' ']},{region:' '},{values:[]},{lookingFor:[]}]){assert.equal(hasOfferFitData({...p,...patch}),false);assert.equal(offerFit({...p,...patch},offer),undefined);}
  assert.equal(offerFitLabel(undefined),'Not enough profile data');
  const zero=offerFit({...p,sports:['Swimming'],region:'Portugal',values:['Inclusion'],lookingFor:['Product']},{sport:'Climbing',region:'Spain',values:['Adventure'],type:'Event Appearance'})!;assert.equal(zero.score,0);assert.match(offerFitLabel(zero),/0%/);
  const ranked=[{id:'unknown',match:undefined},{id:'zero',match:zero},{id:'best',match:fit}].sort((a,b)=>compareOfferFit(a.match,b.match));assert.deepEqual(ranked.map(r=>r.id),['best','zero','unknown']);
 }finally{db.close();}
});
