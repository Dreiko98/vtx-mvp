import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDatabase,all,one,run} from '../server/db.ts';
import {seed} from '../server/seed.ts';
import {enrich} from '../server/enrich.ts';

test('five-step athlete drafts resume at the corresponding stage without changing published profiles',()=>{
 const db=openDatabase(':memory:');
 try{
  seed(db);
  for(const [index,name] of ['lucia','marta','iker','sofia','diego'].entries()){
   const uid='athlete-'+name;
   run(db,'UPDATE users SET onboarding_complete=0 WHERE id=?',uid);
   run(db,'INSERT INTO athlete_setup(user_id,step,preferences) VALUES (?,?,?)',uid,index+1,'{"age":31}');
  }
  run(db,"INSERT INTO athlete_setup(user_id,step) VALUES ('athlete-nerea',5)");
  db.exec(readFileSync(new URL('../server/migrations/010_athlete_setup_three_steps.sql',import.meta.url),'utf8'));
  const steps=['lucia','marta','iker','sofia','diego','nerea'].map(name=>one(db,'SELECT step FROM athlete_setup WHERE user_id=?','athlete-'+name)!.step);
  assert.deepEqual(steps,[1,1,2,3,3,5]);
  assert.equal(one(db,"SELECT preferences FROM athlete_setup WHERE user_id='athlete-lucia'")!.preferences,'{"age":31}');
  assert.equal(one(db,"SELECT onboarding_complete FROM users WHERE id='athlete-nerea'")!.onboarding_complete,1);
 }finally{db.close();}
});

test('tracking migration preserves a populated legacy database and backfills agreement and task data',()=>{
 const dir=mkdtempSync(join(tmpdir(),'vtx-migration-')),path=join(dir,'legacy.sqlite');
 let db=new DatabaseSync(path);
 try{
  db.exec(readFileSync(new URL('../server/migrations/001_initial.sql',import.meta.url),'utf8'));
  db.exec("CREATE TABLE schema_migrations(name TEXT PRIMARY KEY,applied_at TEXT); INSERT INTO schema_migrations VALUES ('001_initial.sql','2026-11-01')");
  db.exec("ALTER TABLE offers ADD COLUMN compensation_json TEXT NOT NULL DEFAULT '[]'");
  seed(db);enrich(db,new Date('2026-11-30T12:00:00Z'));
  db.exec("UPDATE offers SET type='Product', description='Product and expenses are included in the stated collaboration value.' WHERE id='offer-vertice-1'; UPDATE offers SET type='Event' WHERE id='demo-v2-offer-vertice-completed'; UPDATE offers SET type='Sponsorship' WHERE id='offer-aqualis-0'; ALTER TABLE offers DROP COLUMN compensation_json;");
  const offerIds=all(db,'SELECT id FROM offers ORDER BY id');
  const before=all(db,'SELECT s.id,p.value,p.terms,p.start_date,p.end_date FROM sponsorships s JOIN proposals p ON p.id=s.proposal_id');
  const users=all(db,'SELECT * FROM users ORDER BY id');
  db.close();db=openDatabase(path);
  assert.deepEqual(all(db,'SELECT id,email,password_hash,role,name,profile,created_at FROM users ORDER BY id'),users);
  assert.deepEqual(all(db,'SELECT id FROM offers ORDER BY id'),offerIds);
  const product=one(db,"SELECT type,compensation_json FROM offers WHERE id='offer-vertice-1'")!;
  assert.equal(product.type,'Content');
  assert.deepEqual(JSON.parse(product.compensation_json),['Product Included','Covered Expenses']);
  assert.equal(one(db,"SELECT type FROM offers WHERE id='demo-v2-offer-vertice-completed'")!.type,'Event Appearance');
  assert.equal(one(db,"SELECT type FROM offers WHERE id='offer-aqualis-0'")!.type,'Athlete Sponsorship');
  assert.equal(one(db,'SELECT COUNT(*) n FROM sponsorships')!.n,before.length);
  for(const s of before){const after=one(db,'SELECT * FROM sponsorships WHERE id=?',s.id)!;assert.equal(after.amount,s.value);assert.equal(after.operational_terms,s.terms);assert.equal(after.start_date,s.start_date);assert.equal(after.end_date,s.end_date);}
  assert.equal(one(db,"SELECT COUNT(*) n FROM deliverables WHERE description='' ")!.n,0);
  assert.equal(one(db,'SELECT COUNT(*) n FROM contracts')!.n,30);
  assert.deepEqual(all(db,'PRAGMA foreign_key_check'),[]);
  db.close();db=openDatabase(path);
  assert.equal(one(db,'SELECT COUNT(*) n FROM funding_campaigns')!.n,3);
 }finally{db.close();rmSync(dir,{recursive:true,force:true});}
});
