import type {Profile,DemoIndexEvaluation} from './domain';
import {Card,Fold} from './ui';

export const indexDimensions=[
 {code:'TPI' as const,label:'Training',source:(p:Profile)=>p.training?'Training summary declared':'No training summary'},
 {code:'API' as const,label:'Athletic Performance (Competition)',source:(p:Profile)=>`${p.competitions.length} competition results declared`},
 {code:'SPI' as const,label:'Social',source:(p:Profile)=>`${p.socials.length} social profiles declared`}
];

export function VtxIndex({profile,evaluation,compact=false}:{profile:Profile;evaluation?:DemoIndexEvaluation;compact?:boolean}){
 const example=evaluation?.kind==='synthetic-example'?evaluation:undefined;
 if(compact)return <div className="index-preview"><strong>VTX Index {example&&<b>{example.score}/100</b>}</strong><span>{example?'Example evaluation':'Pending evaluation'}</span><small>{example?indexDimensions.map(d=>`${d.code}: ${example.dimensions[d.code].score}/100`).join(' / '):'TPI / API / SPI awaiting evaluation'}</small></div>;
 return <Card title="VTX Index" className="index-card"><p className="index-state">{example?`${example.score}/100`:'Pending evaluation'}</p>{example&&<p className="badge draft">Synthetic example evaluation</p>}<div className="index-dimensions">{indexDimensions.map(d=><div key={d.code}><strong>{d.code} {example&&`${example.dimensions[d.code].score}/100`}</strong><span>{d.label}</span><small>{example?example.dimensions[d.code].note:d.source(profile)}</small></div>)}</div><Fold title="How the VTX Index works"><p>TPI = Training. API = Athletic Performance (Competition). SPI = Social.</p><p>Example scores are curated demo fixtures, including an independently assigned overall score. They are not calculated from these profile fields or combined using an official VTX formula. No verified scoring source is connected.</p>{!example&&<p>Pending evaluation: no sufficient verified evaluation is available for this profile.</p>}{example&&<p className="caption">{example.source}</p>}<p>Offer fit is calculated separately from the visible sport, region, values and collaboration type in each brief.</p></Fold></Card>;
}
