import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {VtxIndex,indexDimensions} from '../src/vtx-index.tsx';
import {openDatabase,one} from '../server/db.ts';
import {seed} from '../server/seed.ts';
import {compatibility} from '../src/domain.ts';
import {demoIndex,seedDemoIndex} from '../server/demo-index.ts';

test('shared VTX Index labels use the correct metric and keep offer fit separate',()=>{
 const db=openDatabase(':memory:');
 try{
  seed(db);const p=JSON.parse(one(db,"SELECT profile FROM users WHERE id='athlete-lucia'")!.profile);
  assert.deepEqual(indexDimensions.map(({code,label})=>[code,label]),[['TPI','Training'],['API','Athletic Performance (Competition)'],['SPI','Social']]);
  assert.match(indexDimensions[0].source(p),/Training/);
  assert.equal(indexDimensions[1].source(p),`${p.competitions.length} competition results declared`);
  assert.equal(indexDimensions[2].source(p),`${p.socials.length} social profiles declared`);
  const html=renderToStaticMarkup(createElement(VtxIndex,{profile:p}));
  assert.match(html,/How the VTX Index works/);assert.match(html,/Pending evaluation/);
  assert.match(html,/API = Athletic Performance \(Competition\)/);
  assert.match(html,/Offer fit is calculated separately/);
  assert.equal(compatibility(p,{sport:p.sports[0],region:p.region,values:p.values,type:p.lookingFor[0]}).score,100);
 }finally{db.close();}
});

test('all seeded athletes receive varied example scores; other identities stay pending',()=>{
 const db=openDatabase(':memory:');
 try{
  seed(db);assert.equal(seedDemoIndex(db),0);
  const evaluations=['lucia','marta','iker'].map(slug=>demoIndex(db,`athlete-${slug}`)!);
  assert.deepEqual(evaluations.map(e=>e.score),[84,77,80]);assert.equal(new Set(evaluations.map(e=>JSON.stringify(e.dimensions))).size,3);
  const remaining=['sofia','diego','nerea','carla','alex','elena','javi'];
  for(const slug of remaining)assert.ok(demoIndex(db,'athlete-'+slug));
  assert.equal(demoIndex(db,'athlete-unlisted'),undefined);
  const profile=JSON.parse(one(db,"SELECT profile FROM users WHERE id='athlete-lucia'")!.profile);
  const html=renderToStaticMarkup(createElement(VtxIndex,{profile,evaluation:evaluations[0]}));
  assert.match(html,/84\/100/);assert.match(html,/TPI.*90\/100/);assert.match(html,/API.*82\/100/);assert.match(html,/SPI.*74\/100/);assert.match(html,/Synthetic example/);assert.match(html,/not.*official VTX formula/);
  db.prepare("UPDATE users SET email='lucia@example.com' WHERE id='athlete-lucia'").run();
  assert.equal(demoIndex(db,'athlete-lucia'),undefined,'A non-demo account must not inherit fixture scores');
 }finally{db.close();}
});
