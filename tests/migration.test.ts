import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDatabase,all,one} from '../server/db.ts';
import {seed} from '../server/seed.ts';
import {enrich} from '../server/enrich.ts';

test('tracking migration preserves a populated legacy database and backfills agreement and task data',()=>{
 const dir=mkdtempSync(join(tmpdir(),'vtx-migration-')),path=join(dir,'legacy.sqlite');
 let db=new DatabaseSync(path);
 try{
  db.exec(readFileSync(new URL('../server/migrations/001_initial.sql',import.meta.url),'utf8'));
  db.exec("CREATE TABLE schema_migrations(name TEXT PRIMARY KEY,applied_at TEXT); INSERT INTO schema_migrations VALUES ('001_initial.sql','2026-11-01')");
  seed(db);enrich(db,new Date('2026-11-30T12:00:00Z'));
  const before=all(db,'SELECT s.id,p.value,p.terms,p.start_date,p.end_date FROM sponsorships s JOIN proposals p ON p.id=s.proposal_id');
  const users=all(db,'SELECT * FROM users ORDER BY id');
  db.close();db=openDatabase(path);
  assert.deepEqual(all(db,'SELECT id,email,password_hash,role,name,profile,created_at FROM users ORDER BY id'),users);
  assert.equal(one(db,'SELECT COUNT(*) n FROM sponsorships')!.n,before.length);
  for(const s of before){const after=one(db,'SELECT * FROM sponsorships WHERE id=?',s.id)!;assert.equal(after.amount,s.value);assert.equal(after.operational_terms,s.terms);assert.equal(after.start_date,s.start_date);assert.equal(after.end_date,s.end_date);}
  assert.equal(one(db,"SELECT COUNT(*) n FROM deliverables WHERE description='' ")!.n,0);
  assert.equal(one(db,'SELECT COUNT(*) n FROM contracts')!.n,30);
  assert.deepEqual(all(db,'PRAGMA foreign_key_check'),[]);
  db.close();db=openDatabase(path);
  assert.equal(one(db,'SELECT COUNT(*) n FROM funding_campaigns')!.n,3);
 }finally{db.close();rmSync(dir,{recursive:true,force:true});}
});
