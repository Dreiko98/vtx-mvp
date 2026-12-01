import {one,run,transaction,type DB} from './db.ts';

// Curated, independent demonstration values. No aggregation or official Index formula.
const fixtures=[
 {slug:'lucia',score:84,training:90,competition:82,social:74,trainingNote:'Example: consistent triathlon and trail preparation.',competitionNote:'Example: category placing and a personal-best finish.',socialNote:'Example: an engaged endurance audience with a smaller reach.'},
 {slug:'marta',score:77,training:81,competition:88,social:60,trainingNote:'Example: structured swim and triathlon training.',competitionNote:'Example: strong competition record relative to training and audience.',socialNote:'Example: developing social presence; lower audience score.'},
 {slug:'iker',score:80,training:76,competition:72,social:93,trainingNote:'Example: regular trail preparation with room for consistency.',competitionNote:'Example: developing trail and ultra competition record.',socialNote:'Example: strong outdoor community and content presence.'}
];
export function seedDemoIndex(db:DB){
 if(!one(db,"SELECT name FROM sqlite_master WHERE type='table' AND name='demo_index_evaluations'"))return 0;
 let added=0;
 transaction(db,()=>{for(const f of fixtures){
  if(!one(db,"SELECT id FROM users WHERE id=? AND email=? AND role='athlete'",`athlete-${f.slug}`,`${f.slug}@vtx.test`))continue;
  added+=Number(run(db,'INSERT OR IGNORE INTO demo_index_evaluations(user_id,score,training_score,competition_score,social_score,training_note,competition_note,social_note,source) VALUES (?,?,?,?,?,?,?,?,?)',`athlete-${f.slug}`,f.score,f.training,f.competition,f.social,f.trainingNote,f.competitionNote,f.socialNote,'Synthetic example evaluation / curated fixture / not an official VTX formula').changes);
 }});return added;
}
export function demoIndex(db:DB,userId:string){
 const allowed=fixtures.find(f=>`athlete-${f.slug}`===userId);if(!allowed)return undefined;
 if(!one(db,"SELECT id FROM users WHERE id=? AND email=? AND role='athlete'",userId,`${allowed.slug}@vtx.test`))return undefined;
 const row=one(db,'SELECT * FROM demo_index_evaluations WHERE user_id=?',userId);if(!row)return undefined;
 return {kind:'synthetic-example' as const,score:row.score,dimensions:{TPI:{score:row.training_score,note:row.training_note},API:{score:row.competition_score,note:row.competition_note},SPI:{score:row.social_score,note:row.social_note}},source:row.source};
}

export function markSeededDemoReports(db:DB){
 if(!db.prepare('PRAGMA table_info(results)').all().some(c=>c.name==='is_demo'))return;
 run(db,"UPDATE results SET is_demo=1 WHERE source=?",'Synthetic demo report \u00b7 manually entered');
}
