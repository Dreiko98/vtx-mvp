import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {VtxIndex,indexDimensions} from '../src/vtx-index.tsx';
import {openDatabase,one} from '../server/db.ts';
import {seed} from '../server/seed.ts';
import {compatibility} from '../src/domain.ts';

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
