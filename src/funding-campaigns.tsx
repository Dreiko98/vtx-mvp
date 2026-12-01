import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {api} from './api';
import {useWorkspace} from './App';
import {ActionForm,Card,Empty,ErrorBox,Field,Header,Loading,day,money} from './ui';

export function FundingCampaigns(){
 const {user,notify}=useWorkspace();const [rows,setRows]=useState<any[]|null>(null),[error,setError]=useState(''),[segment,setSegment]=useState('all');
 async function load(){try{setRows(await api('/funding-campaigns'));setError('');}catch(e){setError((e as Error).message);}}
 useEffect(()=>{if(user.role==='brand')void load();},[user.role]);
 if(user.role!=='brand')return <div className="page"><Header title="Funding campaigns"/><p>Campaign discovery is currently available to brands.</p></div>;
 return <div className="page"><Header title="Funding campaigns" action={<Link className="button" to="/offers">Your Open Calls</Link>}/><p className="lede">Funding initiatives from athletes, clubs and teams.</p><p className="caption">Example data · No connection to VTX. Recording interest here does not provide financial support or contact the organizer. Connecting real campaigns requires an authorized VTX campaigns API and the support URL for each campaign.</p><Field label="Segment"><select value={segment} onChange={e=>setSegment(e.target.value)}><option value="all">All segments</option><option value="athlete">Athletes</option><option value="club">Clubs</option><option value="team">Teams</option></select></Field><ErrorBox error={error}/>{rows===null&&!error?<Loading/>:<div className="stack">{rows?.filter(c=>segment==='all'||c.segment===segment).map(c=><Card key={c.id} title={c.title}><div className="row"><strong>{c.organizer}</strong><span className="badge draft">{c.segment} · Example</span></div><p>{c.description}</p><p>{money(c.raised)} of {money(c.goal)} · Ends {day(c.deadline)}</p><ActionForm label={c.interested?'Remove demo interest':'Record demo interest'} onSubmit={async()=>{await api(`/funding-campaigns/${c.id}/interest`,'POST',{interested:!c.interested});await load();notify('Interest saved in this MVP only.');}}><small>{c.source}</small></ActionForm></Card>)}{rows&&!rows.some(c=>segment==='all'||c.segment===segment)&&<Empty title="No active campaigns"/>}</div>}</div>;
}
