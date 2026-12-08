import {matchingBrandIds} from '../src/domain.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filterAthleteMetrics,scoreOrder} from '../src/athlete-discovery.ts';
import {openDatabase,all} from '../server/db.ts';
import {seed} from '../server/seed.ts';
import {demoIndex} from '../server/demo-index.ts';

test('tags combine with explicit competition discipline and real available SPI/API values; missing scores sort last',()=>{
 const db=openDatabase(':memory:');
 try{
  seed(db);const people=all(db,"SELECT * FROM users WHERE role='athlete'").map(p=>({...p,profile:JSON.parse(p.profile),index:demoIndex(db,p.id)})) as any[];
  const lucia=people.find(p=>p.id==='athlete-lucia');lucia.profile.tags=['Vegan','Trail running'];lucia.profile.competitions[0].sport='Triathlon';
  const filters={tags:['Vegan'],spi:'70',api:'80',competition:'Triathlon',sort:'spi'};
  assert.deepEqual(filterAthleteMetrics(people,filters).map(p=>p.id),['athlete-lucia']);assert.equal(filterAthleteMetrics(people,{...filters,spi:'90'}).length,0);
  assert.equal(filterAthleteMetrics(people,{...filters,competition:'Cycling'}).length,0);
  const sorted=filterAthleteMetrics(people,{tags:[],spi:'',api:'',competition:'',sort:'spi'});assert.equal(sorted[0].id,'athlete-iker');assert.ok(sorted.slice(3).every(p=>!p.index));
  assert.ok(scoreOrder(0,undefined)<0);assert.ok(scoreOrder(undefined,0)>0);
 }finally{db.close();}
});

test('brand filters require an active offer matching both selected groups',()=>{
 const first={brandId:'split',type:'Ambassador',compensation:['Product Included'],status:'published',deadline:'2027-06-01'} as const;
 const offers:Parameters<typeof matchingBrandIds>[0]=[
  {...first,compensation:[...first.compensation]},
  {...first,type:'Content',compensation:['Fixed Pay']},
  {...first,brandId:'both',compensation:['Fixed Pay','Commission']},
  {...first,brandId:'past',compensation:['Fixed Pay'],deadline:'2027-05-31'},
  {...first,brandId:'closed',compensation:['Fixed Pay'],status:'closed'},
  {...first,brandId:'draft',compensation:['Fixed Pay'],status:'draft'}
 ];
 const match=(types:string[],compensation:string[])=>[...matchingBrandIds(offers,types,compensation,'2027-06-01')];
 assert.deepEqual(match(['Ambassador'],[]),['split','both']);
 assert.deepEqual(match([],['Fixed Pay']),['split','both']);
 assert.deepEqual(match(['Ambassador'],['Fixed Pay']),['both']);
 assert.deepEqual(match(['Ambassador','Content'],['Discount','Fixed Pay']),['split','both']);
});
