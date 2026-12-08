import type {OfferInput} from '../src/domain.ts';

type DemoOffer = Pick<OfferInput,'title'|'description'|'sport'|'region'|'values'|'type'|'compensation'|'budget'|'deadline'|'deliverables'|'status'>;

export const demoOffers = {
 vertice:[
  {title:'Vértice Running · 2027 ambassador team',description:'Represent Vértice at three Spanish trail races and share how you prepare for them. The team will agree the support package with shortlisted athletes.',sport:'Trail running',region:'Spain',values:['Sustainability','Adventure'],type:'Ambassador',compensation:[],budget:8000,deadline:'2027-06-01',deliverables:'Three race recaps and one quarterly training story.',status:'published'},
  {title:'Vértice Running product field test',description:'Test two pairs of trail shoes on wet rock and dry routes. Pair a practical wear report with a short clip filmed on your local trails.',sport:'Trail running',region:'Spain',values:['Performance','Adventure'],type:'Content',compensation:['Product Included','Covered Expenses'],budget:450,deadline:'2027-03-19',deliverables:'One short review video and one wear report.',status:'published'}
 ],
 aqualis:[
  {title:'Aqualis Swim · open-water team',description:'Join a season-long open-water programme in Portugal with suit fittings and support for two race entries.',sport:'Swimming',region:'Portugal',values:['Performance','Inclusion'],type:'Athlete Sponsorship',compensation:['Product Included','Covered Expenses'],budget:2700,deadline:'2027-04-30',deliverables:'Two race check-ins and a season feedback call.',status:'published'},
  {title:'Aqualis Swim · pool technique clinic',description:'Co-lead a beginner swim clinic in Barcelona. Work with the coaching team on simple drills that participants can repeat at their own pools.',sport:'Swimming',region:'Spain',values:['Inclusion','Grassroots sport'],type:'Event Appearance',compensation:['Fixed Pay','Covered Expenses'],budget:1200,deadline:'2027-03-12',deliverables:'Attend one clinic and prepare a one-page drill guide.',status:'published'}
 ],
 nordpeak:[
  {title:'Nordpeak Outdoor · ultra race season',description:'Document a season on the mountain circuit. Nordpeak will provide a pack, race gear and travel support.',sport:'Ultra trail',region:'Andorra',values:['Adventure','Sustainability'],type:'Ambassador',compensation:['Product Included','Covered Expenses'],budget:4200,deadline:'2027-04-16',deliverables:'Two mountain race stories and a gear debrief.',status:'published'},
  {title:'Nordpeak Outdoor · climbing gear referrals',description:'Share the climbing gear you actually use with your community through a tracked referral link. The brief records an estimated value across support categories.',sport:'Climbing',region:'Anywhere',values:['Community','Adventure'],type:'Affiliate Program',compensation:['Commission','Discount'],budget:750,deadline:'2027-06-10',deliverables:'Two gear recommendations with the tracked link.',status:'published'}
 ],
 fuelix:[
  {title:'Fuelix Nutrition · race-day sampling',description:'Help host a nutrition station at a local endurance event and explain the products you use during long training days.',sport:'Any endurance',region:'Anywhere',values:['Community','Performance'],type:'Event Appearance',compensation:['Fixed Pay','Product Included'],budget:950,deadline:'2027-03-26',deliverables:'Run one sampling session and submit a short event recap.',status:'published'},
  {title:'Fuelix Nutrition product field test',description:'Compare two fuelling plans on long runs. Record what you used, when you used it and which approach was easier to repeat.',sport:'Any endurance',region:'Anywhere',values:['Performance','Community'],type:'Content',compensation:['Product Included'],budget:320,deadline:'2027-05-07',deliverables:'Two training logs and one field-test review.',status:'published'}
 ],
 strata:[
  {title:'Strata Bikes · gravel season support',description:'Ride a regional gravel series with Strata equipment and mechanical support. Share practical setup notes after the first two events.',sport:'Cycling',region:'Spain',values:['Performance','Sustainability'],type:'Athlete Sponsorship',compensation:['Fixed Pay','Product Included','Covered Expenses'],budget:6300,deadline:'2027-05-21',deliverables:'Two setup notes and an end-of-series review.',status:'published'},
  {title:'Strata Bikes · winter workshop',description:'A completed call for a workshop on bike setup and maintenance. The listing is retained as a closed example.',sport:'Cycling',region:'Spain',values:['Community','Grassroots sport'],type:'Event Appearance',compensation:['Discount','Product Included'],budget:180,deadline:'2027-02-05',deliverables:'One workshop and a maintenance checklist.',status:'closed'}
 ]
} satisfies Record<string,DemoOffer[]>;
