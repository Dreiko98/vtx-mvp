import {useId,useState} from 'react';
import {Link,Navigate,useNavigate,useSearchParams} from 'react-router-dom';
import {Bookmark,CalendarDays,Check,Plus,MapPin,Search,SlidersHorizontal,Handshake,FileText,Eye,MessageCircle,TrendingUp,ChevronDown,ExternalLink} from 'lucide-react';
import {useWorkspace} from './App';
import {api} from './api';
import {offerFit,compareOfferFit,searchText,offerSupport,offerSchema,offerTypes,offerTypeLabel,compensationOptions,isActiveOffer,matchingBrandIds,preferenceLabel,sports,values,tagCatalog,type Offer,type OfferInput,type Person} from './domain';
import {ActionForm,Badge,Card,Chips,Empty,ErrorBox,Field,FilterBar,Fold,Header,MatchBreakdown,Modal,Monogram,OfferFitBadge,Score,day,money,number} from './ui';
import {PublicProfile} from './profiles';
import {VtxIndex} from './vtx-index';
import {ProfilePanel} from './profile-panel';
import {filterAthleteMetrics} from './athlete-discovery';
import {MasterDetail,useDetailSelection} from './master-detail';
import {applicationPath} from './routes';
import {DiscoverTabs} from './discover-tabs';

export {Dashboard} from './dashboard';

export function Discover(){
 const {user,people,offers,refresh,notify}=useWorkspace(),brand=user.role==='brand';
 const [params,setParams]=useSearchParams(),[error,setError]=useState('');
 const query=params.get('q')||'',sport=params.get('sport')||'all',region=params.get('region')||'all',saved=params.get('saved')==='true',offerId=params.get('fit')||'',offer=offers.find(o=>o.id===offerId);
 const tags=params.getAll('tag'),minSpi=params.get('spi')||'',minApi=params.get('api')||'',competition=params.get('competition')||'',profileSort=params.get('order')||'fit';
 const collaborationTypes=params.getAll('collaborationType'),compensations=params.getAll('compensation');
 const clearFilters=()=>setParams(p=>{
  for(const key of ['sport','region','person','tag','spi','api','competition','order','collaborationType','compensation'])p.delete(key);
  if(brand){p.delete('q');p.delete('saved');}
  return p;
 },{replace:true});
 const changeOffer=(id:string)=>setParams(p=>{
  if(id)p.set('fit',id);else p.delete('fit');
  return p;
 },{replace:true});
 const sortLabel=profileSort==='spi'?'SPI (Social)':profileSort==='api'?'API (Athletic Performance)':offer?'Offer fit':'Directory order';
 const updateGroup=(key:string,selected:string[])=>setParams(p=>{p.delete(key);selected.forEach(value=>p.append(key,value));p.delete('person');return p;},{replace:true});
 const update=(key:string,value:string)=>setParams(p=>{if(!value||value==='all')p.delete(key);else p.set(key,value);p.delete('person');return p;},{replace:true});
 let list=people.filter(p=>(!saved||p.saved)&&(sport==='all'||p.profile.sports.includes(sport))&&(region==='all'||p.profile.region===region)&&searchText(`${p.name} ${p.profile.headline} ${p.profile.sector}`).includes(searchText(query)));
 if(!brand&&(collaborationTypes.length||compensations.length)){
  const matching=matchingBrandIds(offers,collaborationTypes,compensations);
  list=list.filter(person=>matching.has(person.id));
 }
 if(brand)list=filterAthleteMetrics(list,{tags,spi:minSpi,api:minApi,competition,sort:profileSort});
 const fitByPerson=new Map(brand&&offer?list.map(person=>[person.id,offerFit(person.profile,offer)] as const):[]);
 if(brand&&offer&&profileSort==='fit')list.sort((a,b)=>compareOfferFit(fitByPerson.get(a.id),fitByPerson.get(b.id)));
 const selection=useDetailSelection(list,'person'),selected=selection.selected;
 async function save(p:Person){try{await api(`/people/${p.id}/save`,'POST',{saved:!p.saved});await refresh();notify(p.saved?'Removed from saved profiles.':'Profile saved.');}catch(e){setError((e as Error).message);}}
 function view(p:Person){selection.select(p.id);void api(`/people/${p.id}/view`,'POST',{}).catch(e=>setError(e.message));}
 return <div className={'page split-page '+(selection.detailOpen?'mobile-detail-page':'')}><div className="split-page-heading"><Header title={brand?'Athletes':'Discover'}/>{!brand&&<DiscoverTabs active="brands"/>}
  {brand&&<div className="matching-context">
   <div aria-live="polite"><strong>{offer?'Matching for '+offer.title:'Select an offer to compare fit'}</strong><p className="caption">Sorted by {sortLabel}</p></div>
   <label className="inline-select">Reference offer<select aria-label="Reference offer" value={offer?.id??''} onChange={event=>changeOffer(event.target.value)}>
    <option value="">No offer selected</option>{offers.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}
   </select></label>
  </div>}
 </div><div className="split-toolbar"><FilterBar count={Number(sport!=='all')+Number(region!=='all')+tags.length+Number(!!minSpi)+Number(!!minApi)+Number(!!competition)+Number(profileSort!=='fit')+(!brand?collaborationTypes.length+compensations.length:0)} onReset={clearFilters} search={<div className="search-input"><Search size={18}/><input aria-label="Search profiles" placeholder={brand?'Search athletes':'Search brands'} value={query} onChange={e=>update('q',e.target.value)}/></div>}><Field label="Sport"><select aria-label="Sport" value={sport} onChange={e=>update('sport',e.target.value)}><option value="all">All sports</option>{sports.map(s=><option key={s}>{s}</option>)}</select></Field><Field label="Country / region"><select value={region} onChange={e=>update('region',e.target.value)}><option value="all">All countries / regions</option>{[...new Set(people.map(p=>p.profile.region))].map(s=><option key={s}>{s}</option>)}</select></Field>{brand&&<><div className="field"><span>Tags</span><Chips options={[...tagCatalog]} selected={tags} onChange={selected=>setParams(p=>{p.delete('tag');selected.forEach(t=>p.append('tag',t));p.delete('person');return p;},{replace:true})}/></div><Field label="Minimum SPI (Social)"><input aria-label="Minimum SPI" type="number" min="0" max="100" value={minSpi} onChange={e=>update('spi',e.target.value)}/></Field><Field label="Minimum API (Competition)"><input aria-label="Minimum API" type="number" min="0" max="100" value={minApi} onChange={e=>update('api',e.target.value)}/></Field><Field label="Competition sport"><select aria-label="Competition sport" value={competition} onChange={e=>update('competition',e.target.value)}><option value="">All declared disciplines</option>{[...new Set(people.flatMap(p=>p.profile.competitions.map(c=>c.sport)).filter((v):v is string=>!!v))].map(s=><option key={s}>{s}</option>)}</select></Field><Field label="Sort athletes"><select aria-label="Sort athletes" value={profileSort} onChange={e=>update('order',e.target.value)}><option value="fit">{offer?"Offer fit":"Directory order"}</option><option value="spi">SPI · Social</option><option value="api">API · Athletic Performance</option></select></Field><p className="caption">Score filters include evaluated profiles only. Pending evaluations sort last. Competition filters use explicitly declared disciplines.</p></>}{!brand&&<><div className="field" role="group" aria-label="Collaboration type"><span>Collaboration type</span><Chips options={offerTypes} selected={collaborationTypes} label={offerTypeLabel} onChange={selected=>updateGroup('collaborationType',selected)}/></div><div className="field" role="group" aria-label="Compensation"><span>Compensation</span><Chips options={compensationOptions} selected={compensations} onChange={selected=>updateGroup('compensation',selected)}/></div></>}</FilterBar><button className={'button saved-toggle '+(saved?'selected':'')} aria-pressed={saved} onClick={()=>update('saved',saved?'':'true')}><Bookmark size={17}/> Saved</button></div><ErrorBox error={error}/><MasterDetail label={brand?'Athletes':'Brands'} memoryKey={`vtx-brands-${user.id}-${query}-${sport}-${region}-${saved}-${offerId}-${tags.join()}-${minSpi}-${minApi}-${competition}-${profileSort}-${collaborationTypes.join()}-${compensations.join()}`} selectedId={selected?.id} detailOpen={selection.detailOpen} onBack={selection.back} list={<><div className="master-count">{list.length} {brand?'athletes':'brands'}</div>{list.map(p=><button data-item-id={p.id} key={p.id} className={(brand?'master-item ':'master-item brand-discovery-card ')+(selected?.id===p.id?'is-selected':'')} aria-current={selected?.id===p.id?'true':undefined} onClick={()=>view(p)}><span className="row left"><>{p.profile.photoUrl?<img className="directory-avatar" src={p.profile.photoUrl} alt="" referrerPolicy="no-referrer"/>:<Monogram name={p.name} round={brand}/>}</><strong>{p.name}</strong>{p.saved&&<Bookmark aria-label="Saved" size={16}/>}</span><span>{brand?p.profile.sports.join(' / '):p.profile.sector}</span><small>{[p.profile.location,p.profile.region].filter(Boolean).join(', ')}</small>{!brand&&<><span className="master-summary">{p.profile.bio||'Open this brand profile to learn more.'}</span><span className="tags">{(p.profile.tags?.length?p.profile.tags:p.profile.values.slice(0,3)).map(t=><span key={t}>{t}</span>)}</span><span>{offers.filter(o=>o.brandId===p.id&&isActiveOffer(o)).length} open opportunities</span></>}{brand&&<>{offer&&<OfferFitBadge match={fitByPerson.get(p.id)}/>}<VtxIndex profile={p.profile} evaluation={p.index} compact/></>}</button>)}{!list.length&&<Empty title="No matching profiles">{brand?<button className="button" type="button" onClick={clearFilters}>Clear filters</button>:"Try another search or filter."}</Empty>}</>} detail={selected?<><div className="detail-title-row"><span className="eyebrow">{brand?'Athlete profile':'Brand profile'}</span><button className={'button '+(selected.saved?'selected':'primary')} aria-pressed={!!selected.saved} onClick={()=>void save(selected)}><Bookmark size={17} fill={selected.saved?'currentColor':'none'}/>{selected.saved?'Saved':'Save'}</button></div>{brand?<ProfilePanel person={selected} offer={offer} match={fitByPerson.get(selected.id)}/>:<BrandProfile person={selected} offers={offers.filter(o=>o.brandId===selected.id&&isActiveOffer(o))}/>}</>:list.length>0?<Empty title="Choose a profile">Select one from the list.</Empty>:null}/></div>;
}
function OfferTags({offer}:{offer:Pick<OfferInput,'type'|'compensation'>}){
 return <div className="tags"><span>{offerTypeLabel(offer.type)}</span>{offer.compensation.map(value=><span key={value}>{value}</span>)}</div>;
}
function BrandProfile({person,offers}:{person:Person;offers:Offer[]}){
 const p=person.profile;
 return <article className="brand-profile-detail"><div className="brand-cover" aria-hidden="true"/><div className="profile-identity">{p.photoUrl?<img className="profile-avatar" src={p.photoUrl} alt={person.name+' logo'} referrerPolicy="no-referrer"/>:<Monogram name={person.name}/>}<div><h2>{person.name}</h2><p>{p.sector}</p><p>{p.location}, {p.region}</p></div></div><section className="detail-section"><h3>About {person.name}</h3><p className="pre-line">{p.bio}</p><div className="tags">{p.sports.map(v=><span key={v}>{v}</span>)}</div></section><section className="detail-section"><h3>Open opportunities</h3>{offers.map(o=><div className="public-offer" key={o.id}><h4>{o.title}</h4><p>{o.sport}</p><OfferTags offer={o}/><Link className="button" to={`/offers?offer=${o.id}`}>View opportunity</Link></div>)}{!offers.length&&<p>No open opportunities available.</p>}</section>{p.experience.length>0&&<section className="detail-section"><h3>Previous collaborations</h3><p className="caption">Declared on this public brand profile.</p>{p.experience.map((e,i)=><div className="public-offer" key={i}><h4>{e.name}</h4><p>{e.role} / {e.period}</p><p>{e.description}</p></div>)}</section>}<section className="detail-section"><h3>Values & preferences</h3><div className="tags">{p.values.map(v=><span key={v}>{v}</span>)}</div><p>{p.lookingFor.map(preferenceLabel).join(' / ')}</p>{p.website&&<a className="text-link" href={p.website} target="_blank" rel="noreferrer">Website <ExternalLink size={15}/></a>}</section></article>;
}

type OfferEditorView='edit'|'preview'|'publish'|'close';
const offerStateLabels={all:'All',draft:'Drafts',published:'Published',closed:'Closed'} as const;

function OfferEditor({offer,initialView='edit',onClose,onSaved}:{offer?:Offer;initialView?:OfferEditorView;onClose:()=>void;onSaved:(id:string)=>void}){
 const {refresh,notify}=useWorkspace();
 const [view,setView]=useState<OfferEditorView>(initialView);
 const [d,setD]=useState<OfferInput>(offer??{title:'',description:'',sport:'Trail running',region:'',values:[],type:'Ambassador',compensation:[],budget:0,deadline:'',startDate:'',endDate:'',deliverables:'',status:'draft'});
 const [showErrors,setShowErrors]=useState(false),[saving,setSaving]=useState(false);
 const prefix=useId(),state=offer?.status??'draft';
 const dirty=!offer||Object.keys(d).some(key=>d[key as keyof OfferInput]!==offer[key as keyof OfferInput]);
 const set=<K extends keyof OfferInput>(key:K,value:OfferInput[K])=>setD(current=>({...current,[key]:value}));
 const parsed=offerSchema.safeParse(d);
 const errors:Partial<Record<keyof OfferInput,string>>={};
 if(!parsed.success)for(const issue of parsed.error.issues){const key=issue.path[0] as keyof OfferInput;errors[key]??=issue.message;}
 if(!d.title.trim())errors.title='Enter an opportunity title.';
 if(!d.description.trim())errors.description='Describe the opportunity.';
 if(!d.region.trim())errors.region='Enter a region or use Anywhere.';
 if(!d.values.length)errors.values='Choose at least one value.';
 if(!d.deadline)errors.deadline='Choose an application deadline.';
 if(!d.startDate)errors.startDate='Choose a start date.';
 if(!d.endDate)errors.endDate='Choose an end date.';
 if(!d.deliverables.trim())errors.deliverables='Add at least one deliverable.';
 if(!Number.isFinite(d.budget))errors.budget='Enter a declared support value. Use 0 if no amount has been declared.';
 const errorId=(key:keyof OfferInput)=>prefix+'-'+key;
 const invalid=(key:keyof OfferInput)=>showErrors&&!!errors[key];
 const errorText=(key:keyof OfferInput)=>invalid(key)?<small id={errorId(key)} className="offer-field-error">{errors[key]}</small>:null;
 const attributes=(key:keyof OfferInput,label:string)=>({'aria-invalid':invalid(key)||undefined,'aria-describedby':invalid(key)?errorId(key):undefined,'aria-label':label});
 const publishable=!!offer&&!dirty&&parsed.success&&isActiveOffer({...d,status:'published'});
 const close=()=>{if(!saving){if(view==='edit'||(view==='preview'&&initialView==='preview'))onClose();else setView(view==='preview'||view==='close'?'edit':'preview');}};
 async function save(status:OfferInput['status']){
  if(!parsed.success){setShowErrors(true);throw new Error('Complete the highlighted fields before saving.');}
  setSaving(true);
  try{
   const result=await api(offer?'/offers/'+encodeURIComponent(offer.id):'/offers',offer?'PUT':'POST',{...parsed.data,status});
   await refresh();
   notify(status==='draft'?'Private draft saved.':status==='closed'?'Opportunity closed.':state==='published'?'Opportunity saved.':'Opportunity published.');
   onSaved(offer?.id??result.id);
  }finally{setSaving(false);}
 }
 if(view==='publish'||view==='close')return <Modal key={view} title={view==='publish'?'Publish this opportunity?':'Close this opportunity?'} onClose={close}>
  <ActionForm label={view==='publish'?'Confirm publication':'Confirm close'} onSubmit={()=>save(view==='publish'?'published':'closed')}
   secondary={<button type="button" className="button" onClick={close}>Cancel</button>}>
   <p>{view==='publish'?'Athletes will be able to find this opportunity and apply.':'The opportunity will stay visible, and athletes will no longer be able to apply.'}</p>
   <strong>{d.title}</strong>
  </ActionForm>
 </Modal>;
 if(view==='preview')return <Modal key={view} title="Preview as an athlete" wide onClose={close}>
  <article className="opportunity-detail">
   <Badge status={state}/><h3>{d.title.trim()||'Untitled opportunity'}</h3>
   <p>{d.sport} · {d.region.trim()||'Region pending'}</p><OfferTags offer={d}/>
   <section className="detail-section"><h3>Support offered</h3><SupportValue offer={d}/>
    {d.deadline&&<p>Apply by {day(d.deadline)}</p>}
    {d.startDate&&d.endDate&&<p>{day(d.startDate)} to {day(d.endDate)}</p>}
   </section>
   <section className="detail-section"><h3>What you’ll deliver</h3><p className="pre-line">{d.deliverables.trim()||'Deliverables pending'}</p></section>
   <section className="detail-section"><h3>The opportunity</h3><p className="pre-line">{d.description.trim()||'Brief pending'}</p></section>
   {d.values.length>0&&<section className="detail-section"><h3>Values</h3><div className="tags">{d.values.map(value=><span key={value}>{value}</span>)}</div></section>}
  </article>
  {state!=='published'&&!publishable&&<p className="caption">{dirty?'Save the draft before publishing.':'Set an application deadline today or later and save before publishing.'}</p>}
  <div className="actions">
   <button type="button" className="button" onClick={()=>setView('edit')}>Back to editor</button>
   {state!=='published'&&<button type="button" className="button primary" disabled={!publishable} onClick={()=>setView('publish')}>Publish opportunity</button>}
  </div>
 </Modal>;
 return <Modal key={view} title={offer?'Edit opportunity':'Create a draft'} wide onClose={close}>
  <p>{state==='draft'?<><strong>Private draft.</strong> Only your brand can see it.</>:<Badge status={state}/>}</p>
  <p className="caption">Required to save: title, brief, sport, type, region, at least one value, dates, support value and at least one deliverable. Publication requires an application deadline today or later.</p>
  <ActionForm label={state==='draft'?'Save draft':'Save changes'} noValidate focusError onSubmit={()=>save(state)}
   secondary={<>
    <button className="button" type="button" onClick={()=>setView('preview')}>Preview as an athlete</button>
    {state==='published'&&<button className="button" type="button" disabled={dirty} onClick={()=>setView('close')}>Close opportunity</button>}
   </>}>
   <Field label="Opportunity title"><input required maxLength={300} value={d.title} onChange={event=>set('title',event.target.value)} {...attributes('title','Opportunity title')}/>{errorText('title')}</Field>
   <Field label="The brief"><textarea required maxLength={6000} rows={4} value={d.description} onChange={event=>set('description',event.target.value)} {...attributes('description','The brief')}/>{errorText('description')}</Field>
   <h3>Eligibility and dates</h3>
   <div className="form-grid">
    <Field label="Collaboration type"><select value={d.type} onChange={event=>set('type',event.target.value as OfferInput['type'])}>{offerTypes.map(value=><option key={value} value={value}>{offerTypeLabel(value)}</option>)}</select></Field>
    <Field label="Sport"><select value={d.sport} onChange={event=>set('sport',event.target.value as OfferInput['sport'])}>{[...sports,'Any endurance'].map(value=><option key={value}>{value}</option>)}</select></Field>
    <Field label="Region" hint="Use Anywhere for any region."><input required maxLength={300} value={d.region} onChange={event=>set('region',event.target.value)} {...attributes('region','Region')}/>{errorText('region')}</Field>
   </div>
   <div className="field" role="group" aria-label="Values you’re looking for" aria-describedby={invalid('values')?errorId('values'):undefined}>
    <span>Values you’re looking for</span><Chips options={[...new Set([...values,...d.values])]} selected={d.values} onChange={value=>set('values',value)}/>{errorText('values')}
   </div>
   <div className="form-grid three">
    <Field label="Apply by"><input type="date" required value={d.deadline} onChange={event=>set('deadline',event.target.value)} {...attributes('deadline','Apply by')}/>{errorText('deadline')}</Field>
    <Field label="Starts"><input type="date" required value={d.startDate} onChange={event=>set('startDate',event.target.value)} {...attributes('startDate','Starts')}/>{errorText('startDate')}</Field>
    <Field label="Ends"><input type="date" required value={d.endDate} onChange={event=>set('endDate',event.target.value)} {...attributes('endDate','Ends')}/>{errorText('endDate')}</Field>
   </div>
   <h3>Support and deliverables</h3>
   <Field label="Declared support value (EUR)" hint="Not confirmed cash. Use 0 when no amount has been declared."><input type="number" min="0" max="100000000" step="0.01" value={Number.isFinite(d.budget)?d.budget:''} onChange={event=>set('budget',event.target.valueAsNumber)} {...attributes('budget','Declared support value (EUR)')}/>{errorText('budget')}</Field>
   <div className="field" role="group" aria-label="Support types"><span>Support types (optional)</span><Chips options={compensationOptions} selected={d.compensation} onChange={selected=>set('compensation',compensationOptions.filter(value=>selected.includes(value)))}/></div>
   <Field label="Expected deliverables" hint="Add at least one. Use one line per deliverable."><textarea required rows={3} maxLength={6000} value={d.deliverables} onChange={event=>set('deliverables',event.target.value)} {...attributes('deliverables','Expected deliverables')}/>{errorText('deliverables')}</Field>
  </ActionForm>
 </Modal>;
}
export function Offers(){
 const {user,offers,refresh,notify}=useWorkspace(),brand=user.role==='brand',navigate=useNavigate();
 const [params,setParams]=useSearchParams(),[editing,setEditing]=useState<{offer?:Offer;view?:OfferEditorView}|null>(null),[applying,setApplying]=useState<Offer|null>(null),[motivation,setMotivation]=useState('');
 const newOpportunity=brand&&params.get("new")==="1";
 const closeEditor=()=>{setEditing(null);if(newOpportunity)setParams(p=>{p.delete("new");return p;},{replace:true});};
 const sport=params.get('sport')||'all',support=brand?'all':params.get('support')||'all';
 const query=params.get('q')||'',type=params.get('type')||'all',filter=params.get('status')||'all',sort=params.get('sort')||(brand?'budget':'fit');
 const update=(key:string,value:string)=>setParams(p=>{if(!value||value==='all')p.delete(key);else p.set(key,value);p.delete('offer');return p;},{replace:true});
 let list=offers.filter(o=>(sport==="all"||o.sport===sport)&&(type==='all'||o.type===type)&&(filter==='all'||o.status===filter)&&(support==='all'||(support==='unspecified'?o.compensation.length===0:o.compensation.some(kind=>kind===support)))&&searchText(`${o.title} ${o.brandName} ${o.sport}`).includes(searchText(query)));
 list=[...list].sort((a,b)=>sort==='budget'?b.budget-a.budget:sort==='deadline'?a.deadline.localeCompare(b.deadline):compareOfferFit(a.match,b.match));
 const selection=useDetailSelection(list,'offer');
 const o=selection.selected??(brand?offers.find(offer=>offer.id===params.get('offer')):undefined);
 const savedOffer=(id:string)=>{setEditing(null);setParams(previous=>{previous.delete('new');previous.set('offer',id);return previous;},{replace:true});};
 const clearFilters=()=>setParams(p=>{
  for(const key of ['q','type','status','sort','offer','sport','support'])p.delete(key);
  return p;
 },{replace:true});
 const emptyTitle=!offers.length?(brand?'No opportunities yet':'No open opportunities yet')
  :brand&&!query&&filter==='draft'?'No drafts yet'
  :brand&&!query&&filter==='published'?'No published opportunities'
  :brand&&!query&&filter==='closed'?'No closed opportunities':'No opportunities match your filters';
 const actions=o&&<div className="offer-primary-action">{brand&&<strong>Apply by {day(o.deadline)}</strong>}<div className="detail-actions">{brand?<><button className="button" onClick={()=>setEditing({offer:o})}>{o.status==='draft'?'Edit draft':'Edit opportunity'}</button><button className="button" onClick={()=>setEditing({offer:o,view:'preview'})}>Preview as an athlete</button>{o.status!=='draft'&&<Link className="button primary" to={'/applications?offer='+encodeURIComponent(o.id)}>Review applications</Link>}</>:o.myApplicationId?<Link className="button primary" to={applicationPath(o.myApplicationId)}>View application</Link>:<button className="button primary" disabled={!isActiveOffer(o)} onClick={()=>{setApplying(o);setMotivation('');}}>Apply</button>}</div></div>;
 return <div className={'page split-page '+(brand?'':'athlete-opportunities ')+(selection.detailOpen?'mobile-detail-page':'')}>
  <div className="split-page-heading">
   <Header title={brand?'Open Calls':'Discover'} action={brand&&<button className="button primary" onClick={()=>setEditing({})}><Plus size={17}/> New opportunity</button>}/>
   {!brand&&<DiscoverTabs active="opportunities"/>}
   {brand&&<div className="open-call-states" role="group" aria-label="Opportunity visibility">{Object.entries(offerStateLabels).map(([state,label])=><button type="button" className={'button '+(filter===state?'selected':'')} key={state} aria-pressed={filter===state} onClick={()=>update('status',state)}>{filter===state&&<Check size={16} aria-hidden="true"/>}{label}</button>)}</div>}
  </div>
  <div className="split-toolbar">
   <FilterBar count={Number(type!=='all')+Number(!brand&&filter!=='all')+Number(sport!=='all')+Number(support!=='all')} onReset={clearFilters}
    search={<div className="search-input"><Search size={18}/><input aria-label="Search opportunities" value={query} onChange={event=>update('q',event.target.value)} placeholder="Search opportunities"/></div>}>
    <Field label="Sport"><select aria-label="Sport" value={sport} onChange={event=>update('sport',event.target.value)}><option value="all">All sports</option>{[...new Set(offers.map(item=>item.sport))].sort().map(value=><option key={value}>{value}</option>)}</select></Field>
    <Field label="Collaboration type"><select aria-label="Collaboration type" value={type} onChange={event=>update('type',event.target.value)}><option value="all">All types</option>{offerTypes.map(value=><option key={value} value={value}>{offerTypeLabel(value)}</option>)}</select></Field>
    {!brand&&<Field label="Support type"><select aria-label="Support type" value={support} onChange={event=>update('support',event.target.value)}>
     <option value="all">All support types</option>
     {compensationOptions.map(value=><option key={value} value={value}>{value}</option>)}
     <option value="unspecified">Support not specified</option>
    </select></Field>}
    {!brand&&<Field label="Status"><select aria-label="Status" value={filter} onChange={event=>update('status',event.target.value)}><option value="all">All statuses</option>{['published','closed'].map(value=><option key={value} value={value}>{offerStateLabels[value as 'published'|'closed']}</option>)}</select></Field>}
    {brand&&<label className="inline-select">Sort <select aria-label="Sort opportunities" value={sort} onChange={event=>update('sort',event.target.value)}>{!brand&&<option value="fit">Best match</option>}<option value="budget">Highest support value</option><option value="deadline">Application deadline</option></select></label>}
   </FilterBar>
   {!brand&&<label className="inline-select">Sort <select aria-label="Sort opportunities" value={sort} onChange={event=>update('sort',event.target.value)}>{!brand&&<option value="fit">Best match</option>}<option value="budget">Highest support value</option><option value="deadline">Application deadline</option></select></label>}
  </div>
  <MasterDetail label="Opportunities" memoryKey={JSON.stringify(['vtx-offers',user.id,query,sport,type,filter,support,sort])} selectedId={o?.id} detailOpen={selection.detailOpen} onBack={selection.back}
   list={<>
    <div className="master-count">{list.length} {list.length===1?'opportunity':'opportunities'}</div>
    {list.map(item=>brand?<button key={item.id} data-item-id={item.id} className={'master-item '+(o?.id===item.id?'is-selected':'')} aria-current={o?.id===item.id?'true':undefined} onClick={()=>selection.select(item.id)}>
     <span className="eyebrow">{item.brandName}</span><strong>{item.title}</strong><span className="master-summary">{item.description}</span><small>{item.sport} / {item.region}</small>{item.status==='draft'?<span className="badge draft">Private draft</span>:<Badge status={item.status}/>}<small>Apply by {day(item.deadline)}{item.compensation.length?' · '+item.compensation.join(' · '):''}</small>
    </button>:<OpportunityCard key={item.id} offer={item} selected={o?.id===item.id} onSelect={()=>selection.select(item.id)}/>)}
    {!list.length&&<Empty title={emptyTitle}>{offers.length>0?<button className="button" type="button" onClick={clearFilters}>Clear filters</button>:brand?<button className="button primary" type="button" onClick={()=>setEditing({})}>Create your first draft</button>:null}</Empty>}
   </>}
   detail={o?<article className="opportunity-detail">
    <div className="row left"><Monogram name={o.brandName}/><span className="eyebrow">{o.brandName}</span>{brand?(o.status==='draft'?<span className="badge draft">Private draft</span>:<Badge status={o.status}/>):o.myStatus&&<Badge status={o.myStatus}/>}</div>
    <h2>{o.title}</h2><p>{o.sport} / {o.region}</p><OfferTags offer={o}/>
    {brand&&actions}
    {brand&&<section className="detail-section"><h3>The opportunity</h3><p className="pre-line">{o.description}</p></section>}
    <section className="detail-section">
     <h3>{brand?'What the brand offers':'Support offered'}</h3>
     {!brand&&<p><strong>{isActiveOffer(o)?'Apply by '+day(o.deadline):'Applications closed'}</strong></p>}
     {brand?<p className="detail-amount">{money(o.budget)} <small>{offerSupport(o).label}</small></p>:<SupportValue offer={o}/>}<p className="caption">{offerSupport(o).note}</p><p>{day(o.startDate)} to {day(o.endDate)}</p>
    </section>
    {!brand&&<><section className="detail-section"><h3>What you’ll deliver</h3><p className="pre-line">{o.deliverables}</p></section>
    <section className="detail-section opportunity-brief">{o.description.length>280?<Fold title="The opportunity"><p className="pre-line">{o.description}</p></Fold>:<><h3>The opportunity</h3><p className="pre-line">{o.description}</p></>}</section></>}
    <section className="detail-section"><h3>Requirements</h3><dl className="simple-definition"><div><dt>Sport</dt><dd>{o.sport}</dd></div><div><dt>Country / region</dt><dd>{o.region}</dd></div></dl><div className="tags">{o.values.map(value=><span key={value}>{value}</span>)}</div>{brand&&<><h4>Expected deliverables</h4><p className="pre-line">{o.deliverables}</p></>}</section>
    {!brand&&<><MatchBreakdown match={o.match}/>{!o.match&&<Link className="button" to="/profile">Complete your profile</Link>}</>}
    {!brand&&actions}

   </article>:list.length>0?<Empty title="Choose an opportunity">Select one from the list to see the full brief.</Empty>:null}/>
  {brand&&(editing||newOpportunity)&&<OfferEditor offer={editing?.offer} initialView={editing?.view} onClose={closeEditor} onSaved={savedOffer}/>} {applying&&<Modal title="Apply to this opportunity" onClose={()=>setApplying(null)}><p className="eyebrow">{applying.brandName}</p><h3>{applying.title}</h3><ActionForm label="Send application" onSubmit={async()=>{const a=await api(`/offers/${applying.id}/apply`,'POST',{motivation});await refresh();notify('Application sent.');setApplying(null);navigate(`/applications/${a.id}`);}}><Field label="Why is this partnership right for you?"><textarea required rows={4} maxLength={6000} value={motivation} onChange={e=>setMotivation(e.target.value)}/></Field></ActionForm></Modal>}</div>;
}

export {Results} from './results';

// Keep old bookmarks working without duplicating document management.
export function Contracts(){const {deals}=useWorkspace();const [params]=useSearchParams();const id=params.get('deal')||deals[0]?.id;return <Navigate replace to={id?`/sponsorships?deal=${encodeURIComponent(id)}&section=documents`:'/sponsorships'}/>;}

function SupportValue({offer}:{offer:Pick<OfferInput,'type'|'budget'|'compensation'>}){
 const {label}=offerSupport(offer);
 return <span className="opportunity-support">
  <span>{label}</span> <strong>{Number.isFinite(offer.budget)?money(offer.budget):'Not specified'}</strong>
  <small>Not confirmed cash</small>
 </span>;
}

function OpportunityCard({offer,selected,onSelect}:{offer:Offer;selected:boolean;onSelect:()=>void}){
 const open=isActiveOffer(offer);
 return <article data-state={open?offer.myStatus||'open':'closed'} className={'opportunity-card '+(selected?'is-selected':'')}>
  <button type="button" data-item-id={offer.id} className="master-item opportunity-card-summary" aria-current={selected?'true':undefined} onClick={onSelect}>
   <span className="eyebrow">{offer.brandName}</span><strong>{offer.title}</strong>
   <span className="opportunity-card-meta"><span>{offer.sport} · {offerTypeLabel(offer.type)}</span><span>{open?'Apply by '+day(offer.deadline):'Applications closed'}</span></span>
   <SupportValue offer={offer}/>
   {offer.compensation.length>0&&<small>{offer.compensation.join(' · ')}</small>}
   <OfferFitBadge match={offer.match}/>
   {offer.myStatus&&<Badge status={offer.myStatus}/>}
   <span className="text-link">View opportunity</span>
  </button>
 </article>;
}
