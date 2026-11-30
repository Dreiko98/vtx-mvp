import {test} from 'node:test';
import assert from 'node:assert/strict';
import {openDatabase,all,one,run} from '../server/db.ts';
import {seed} from '../server/seed.ts';
import {enrich} from '../server/enrich.ts';

test('synthetic scenarios cover every account and preserve existing and edited data',()=>{
 const db=openDatabase(':memory:');
 try{
  seed(db);
  const original=all(db,'SELECT * FROM users ORDER BY id');
  const existing=all(db,'SELECT * FROM applications ORDER BY id');
  const result=enrich(db,new Date('2026-11-30T12:00:00Z'));
  assert.deepEqual(result,{offers:15,applications:60,sponsorships:30,messages:240,documents:30});
  assert.deepEqual(all(db,'SELECT * FROM users ORDER BY id'),original);
  for(const a of existing)assert.deepEqual(one(db,'SELECT * FROM applications WHERE id=?',a.id),a);
  for(const user of original){
   const deals=all(db,`SELECT s.id,s.status FROM sponsorships s JOIN applications a ON a.id=s.application_id JOIN offers o ON o.id=a.offer_id WHERE a.athlete_id=? OR o.brand_id=?`,user.id,user.id);
   assert.ok(deals.filter(s=>s.status==='active').length>=2,user.id+' needs active deals');
   assert.ok(deals.some(s=>s.status==='completed'),user.id+' needs history');
   assert.ok(one(db,`SELECT p.id FROM proposals p JOIN applications a ON a.id=p.application_id JOIN offers o ON o.id=a.offer_id WHERE p.status='pending' AND (a.athlete_id=? OR o.brand_id=?)`,user.id,user.id),user.id+' needs a proposal');
   for(const s of deals.filter(s=>s.id.startsWith('demo-v2'))){
    assert.equal(one(db,'SELECT count(*) n FROM results WHERE sponsorship_id=?',s.id)!.n,2);
    const c=one(db,'SELECT * FROM contracts WHERE sponsorship_id=?',s.id)!;
    assert.ok(Buffer.from(c.document).subarray(0,5).toString()==='%PDF-');
    assert.match(c.note,/Synthetic/);
    if(s.status==='completed')assert.equal(one(db,"SELECT count(*) n FROM deliverables WHERE sponsorship_id=? AND status<>'approved'",s.id)!.n,0);
   }
  }
  run(db,"UPDATE applications SET status='withdrawn' WHERE id='demo-v2-application-lucia-review'");
  run(db,"DELETE FROM saved_profiles WHERE user_id='athlete-lucia' AND target_id='brand-vertice'");
  const before=all(db,'SELECT * FROM applications ORDER BY id');
  assert.deepEqual(enrich(db,new Date('2026-12-10T12:00:00Z')),{offers:0,applications:0,sponsorships:0,messages:0,documents:0});
  assert.deepEqual(all(db,'SELECT * FROM applications ORDER BY id'),before);
  assert.equal(one(db,"SELECT * FROM saved_profiles WHERE user_id='athlete-lucia' AND target_id='brand-vertice'"),undefined);
  assert.deepEqual(all(db,'PRAGMA foreign_key_check'),[]);
 }finally{db.close();}
});
