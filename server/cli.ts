import { openDatabase } from './db.ts';
import { seed, demoAccounts, DEMO_PASSWORD } from './seed.ts';
import {seedDemoIndex} from './demo-index.ts';
import { enrich } from './enrich.ts';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
try { process.loadEnvFile(); } catch {}
const db=openDatabase();
if(process.argv[2]==='seed'){console.log(seed(db)?'Created 10 synthetic athletes and 5 brands.':'Database already contains users; left unchanged.');console.table(demoAccounts(db));console.log('Demo password:',DEMO_PASSWORD);}
else if(['enrich','demo-index'].includes(process.argv[2])){
 const directory=resolve('data/backups');mkdirSync(directory,{recursive:true});
 const backup=resolve(directory,`before-enrichment-${new Date().toISOString().replace(/[:.]/g,'-')}.sqlite`);
 db.prepare('VACUUM INTO ?').run(backup);
 console.log('Database backup:',backup);
 if(process.argv[2]==='demo-index')console.log('Added synthetic Index evaluations:',seedDemoIndex(db));
 else {seed(db);console.log('Added synthetic demo scenarios:',enrich(db));}
}
else console.log('Migrations applied.');
db.close();
