import {markSeededDemoReports} from './demo-index.ts';
import {readFileSync} from 'node:fs';
import {one,run,transaction,type DB} from './db.ts';

const athletes=['lucia','marta','iker','sofia','diego','nerea','carla','alex','elena','javi'];
const brands=['vertice','aqualis','nordpeak','fuelix','strata'];
const stamp=(day:string)=>day+'T12:00:00.000Z';

/** Additive versioned demo pack. Never updates records or resets user changes. */
export function enrich(db:DB,referenceDate=new Date()){
 const day=(offset:number)=>new Date(Date.UTC(referenceDate.getUTCFullYear(),referenceDate.getUTCMonth(),referenceDate.getUTCDate()+offset)).toISOString().slice(0,10);
 const pdf=readFileSync(new URL('./fixtures/demo-agreement.pdf',import.meta.url));
 const added={offers:0,applications:0,sponsorships:0,messages:0,documents:0};
 transaction(db,()=>{
  for(const [b,slug] of brands.entries()){
   const brand=one(db,"SELECT * FROM users WHERE id=? AND role='brand'",`brand-${slug}`);if(!brand)continue;
   const p=JSON.parse(brand.profile);
   for(const kind of ['active','completed','recruiting']){
    const completed=kind==='completed';
    const r=run(db,`INSERT OR IGNORE INTO offers(id,brand_id,title,description,sport,region,values_json,type,compensation_json,budget,deadline,start_date,end_date,deliverables,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
     `demo-v2-offer-${slug}-${kind}`,brand.id,`${brand.name} · ${completed?'Autumn race series':kind==='active'?'Season partners':'Next season team'}`,
     `Synthetic demo brief. ${brand.name} is looking for athletes to document training, test equipment and take part in a community session. Support includes expenses and a content fee; final terms are agreed in the proposal.`,p.sports[0]||'Any endurance','Anywhere',JSON.stringify(p.values.slice(0,2)),completed?'Event Appearance':'Ambassador',JSON.stringify(['Covered Expenses']),3000+b*1500,day(completed?-160:21),day(completed?-150:kind==='active'?-60:30),day(completed?-45:180),'Training diary\nCommunity session recap\nFinal report',completed?'closed':'published',stamp(day(completed?-180:-25)));
    added.offers+=Number(r.changes);
   }
  }
  for(const [i,slug] of athletes.entries()){
   const athlete=one(db,"SELECT * FROM users WHERE id=? AND role='athlete'",`athlete-${slug}`);if(!athlete)continue;
   let athleteAdded=false;
   const scenarios=[['active-a',0,'active','accepted'],['active-b',1,'active','accepted'],['completed',2,'completed','accepted'],['proposal',3,'recruiting','proposed'],['review',4,'recruiting','reviewing'],['submitted',0,'recruiting','submitted']] as const;
   for(const [kind,shift,offerKind,status] of scenarios){
    const b=(i+shift)%brands.length,brandId=`brand-${brands[b]}`,oid=`demo-v2-offer-${brands[b]}-${offerKind}`;
    if(!one(db,'SELECT id FROM offers WHERE id=?',oid))continue;
    const aid=`demo-v2-application-${slug}-${kind}`,completed=kind==='completed',accepted=status==='accepted';
    const r=run(db,'INSERT OR IGNORE INTO applications(id,offer_id,athlete_id,motivation,status,created_at) VALUES (?,?,?,?,?,?)',aid,oid,athlete.id,`I can include this partnership in my ${JSON.parse(athlete.profile).sports[0].toLowerCase()} calendar, share a preparation diary and lead a community session. Synthetic demonstration application.`,status,stamp(day(completed?-165:-19)));
    if(!r.changes)continue;
    athleteAdded=true;
    added.applications++;
    const event=(suffix:string,actor:string,state:string,note:string,offset:number)=>run(db,'INSERT INTO application_events(id,application_id,actor_id,status,note,created_at) VALUES (?,?,?,?,?,?)',`${aid}-event-${suffix}`,aid,actor,state,note,stamp(day(offset)));
    event('submitted',athlete.id,'submitted','Synthetic demo application submitted.',completed?-165:-19);
    if(status!=='submitted')event('review',brandId,'reviewing','We are reviewing your race calendar.',completed?-160:-17);
    if(accepted||status==='proposed'){
     event('negotiation',brandId,'negotiating','Equipment support and content fees were discussed.',completed?-158:-15);
     event('proposal',brandId,'proposed','Synthetic proposal sent for review.',completed?-155:-12);
    }
    if(accepted)event('accepted',athlete.id,'accepted','Synthetic proposal accepted; not an electronic signature.',completed?-152:-10);
    const thread=[
     [athlete.id,'Thanks for the brief. I can share a training diary and lead a community session. [Synthetic demo conversation]'],
     [brandId,'Could you confirm your race dates and when you can test the equipment?'],
     [athlete.id,'I have two races planned and can send a practical feedback report after testing.'],
     [brandId,accepted?'The agreed deliverables are ready in the sponsorship. Please attach evidence when each item is ready.':status==='proposed'?'Your proposal is ready to review. We can discuss adjustments here.':'We will review your calendar and get back to you.']
    ];
    thread.forEach(([sender,text],m)=>{
     const offset=completed?-151+m:-8+m;
     run(db,'INSERT INTO messages(id,application_id,sender_id,text,read_at,created_at) VALUES (?,?,?,?,?,?)',`${aid}-message-${m}`,aid,sender,text,m===3&&!completed?null:stamp(day(offset+1)),stamp(day(offset)));added.messages++;
    });
    if(!accepted&&status!=='proposed')continue;
    const pid=`${aid}-proposal`,sid=`${aid}-sponsorship`,value=1800+b*900+(kind==='active-b'?600:0);
    const start=day(completed?-150:accepted?-30:30),end=day(completed?-45:120);
    const items=[{title:i%2?'Equipment field test':'Race preparation diary',due:day(completed?-130:-3)},{title:'Community session recap',due:day(completed?-90:14)},{title:'Final partnership report',due:day(completed?-48:90)}];
    if(!accepted)items.forEach((d,k)=>d.due=day(45+k*25));
    run(db,'INSERT INTO proposals(id,application_id,value,start_date,end_date,terms,deliverables,status,created_at) VALUES (?,?,?,?,?,?,?,?,?)',pid,aid,value,start,end,'Synthetic demo terms. Value covers equipment and a content fee. Three deliverables require evidence and brand review. Expenses require prior agreement. No payment or electronic signature is processed.',JSON.stringify(items),accepted?'accepted':'pending',stamp(day(completed?-155:-12)));
    if(!accepted)continue;
    run(db,'INSERT INTO sponsorships(id,application_id,proposal_id,status,paid,payment_note,created_at) VALUES (?,?,?,?,?,?,?)',sid,aid,pid,completed?'completed':'active',completed?value:Math.round(value*.4),'Synthetic payment record; no money moved.',stamp(day(completed?-152:-10)));added.sponsorships++;
    items.forEach((d,k)=>{
     const state=completed?'approved':k===0?'approved':k===1?(kind==='active-a'?'submitted':'changes_requested'):'pending';
     run(db,'INSERT INTO deliverables(id,sponsorship_id,title,due,status,evidence_url,note,review_note,updated_at) VALUES (?,?,?,?,?,?,?,?,?)',`${sid}-deliverable-${k}`,sid,d.title,d.due,state,state==='pending'?'':`https://example.com/vtx-demo/${slug}/${kind}/${k}`,state==='pending'?'':'Synthetic evidence placeholder.',state==='changes_requested'?'Please add the equipment disclosure and session date.':state==='approved'?'Demo review: approved.':'',stamp(day(completed?-46:-2)));
    });
    for(let j=0;j<2;j++)run(db,'INSERT INTO results(id,sponsorship_id,author_id,date,reach,engagements,sales,cost,source,note,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',`${sid}-report-${j}`,sid,brandId,day(completed?-100+j*28:-7+j*4),6400+i*1100+b*400+j*800,320+i*43+j*75,650+i*110+b*160+j*250,280+b*90+j*60,'Synthetic demo report · manually entered',`Illustrative non-overlapping reporting period ${j+1}. No real audience, sales or automatic attribution.`,stamp(day(completed?-100+j*28:-7+j*4)));
    run(db,'INSERT INTO contracts(id,sponsorship_id,uploaded_by,filename,document,note,created_at) VALUES (?,?,?,?,?,?,?)',`${sid}-document`,sid,brandId,`DEMO-${slug}-${brands[b]}-${kind}.pdf`,pdf,'Synthetic sample agreement. No legal effect; not signed or signature-verified.',stamp(day(completed?-151:-9)));added.documents++;
   }
   if(!athleteAdded)continue;
   for(const shift of [0,1]){
    const brandId=`brand-${brands[(i+shift)%brands.length]}`;if(!one(db,'SELECT id FROM users WHERE id=?',brandId))continue;
    run(db,'INSERT OR IGNORE INTO saved_profiles(user_id,target_id) VALUES (?,?)',athlete.id,brandId);
    run(db,'INSERT OR IGNORE INTO saved_profiles(user_id,target_id) VALUES (?,?)',brandId,athlete.id);
    run(db,'INSERT OR IGNORE INTO profile_views(viewer_id,target_id,date) VALUES (?,?,?)',brandId,athlete.id,day(-3-shift));
   }
  }
 });
 markSeededDemoReports(db);
 return added;
}
