import type {Profile} from './domain';
import {Card,Fold} from './ui';

export const indexDimensions=[
 {code:'TPI',label:'Training',source:(p:Profile)=>p.training?'Training summary declared':'No training summary'},
 {code:'API',label:'Athletic Performance (Competition)',source:(p:Profile)=>`${p.competitions.length} competition results declared`},
 {code:'SPI',label:'Social',source:(p:Profile)=>`${p.socials.length} social profiles declared`}
];

export function VtxIndex({profile,compact=false}:{profile:Profile;compact?:boolean}){
 if(compact)return <div className="index-preview"><strong>VTX Index</strong><span>Pending evaluation</span><small>TPI · Training / API · Competition / SPI · Social</small></div>;
 return <Card title="VTX Index" className="index-card"><p className="index-state">Pending evaluation</p><div className="index-dimensions">{indexDimensions.map(d=><div key={d.code}><strong>{d.code}</strong><span>{d.label}</span><small>{d.source(profile)}</small></div>)}</div><Fold title="How the VTX Index works"><p>TPI = Training. API = Athletic Performance (Competition). SPI = Social.</p><p>No numeric VTX Index calculation or verified source is connected in this MVP. Declared synthetic profile data is shown for evaluation; it is not a verified score.</p><p>Offer fit is calculated separately from the visible sport, region, values and collaboration type in each brief.</p></Fold></Card>;
}
