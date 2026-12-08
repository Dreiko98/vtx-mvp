import {useLayoutEffect,useRef,useState,type ReactNode,type FormEvent} from 'react';
import {X,Check,ChevronDown,LoaderCircle} from 'lucide-react';
import {statusLabels,deliverableLabels,offerFitLabel,type Match} from './domain';
export const money=(n:number)=>new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n);
export const number=(n:number)=>new Intl.NumberFormat('en-GB').format(n);
export const day=(v:string)=>v?new Date(v.length===10?v+'T12:00:00':v).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—';
export function Logo(){return <span className="logo"><span>VT</span><img src="/assets/vtx-x.png" alt="X"/><span className="logo-label">ATHLETE</span></span>;}
export function Monogram({name,round=false}:{name:string;round?:boolean}){return <span aria-hidden="true" className={'monogram '+(round?'round':'')}>{name.split(' ').slice(0,2).map(n=>n[0]).join('')}</span>;}
export function Badge({status}:{status:string}){return <span className={'badge '+status}>{statusLabels[status]||status}</span>;}
export function Score({score}:{score:number}){return <span className={'score '+(score>=80?'high':score>=60?'mid':'low')}>{score}<small>%</small></span>;}
export function MatchBreakdown({match}:{match?:Match}){if(!match)return <section className="fit-explanation"><h4>Offer Fit</h4><p>Not enough profile data</p></section>;return <section className="fit-explanation"><div className="row"><h4>Offer fit for this opportunity</h4><Score score={match.score}/></div><ul>{match.factors.slice(0,2).map(f=><li key={f.label}>{f.reason}</li>)}</ul><Fold title="How offer fit is calculated"><MatchFactors match={match}/></Fold></section>;}
export function MatchFactors({match}:{match:Match}){return <div className="match-breakdown"><div className="row"><h3>Offer fit</h3><Score score={match.score}/></div>{match.factors.map(f=><div key={f.label} className="factor"><div className="row"><strong>{f.label}</strong><span>{f.points}/{f.maximum}</span></div><div className="bar"><i style={{width:`${100*f.points/f.maximum}%`}}/></div><p>{f.reason}</p></div>)}<p className="caption">{match.source}</p></div>;}
export function Header({title,description,action,summary=false}:{eyebrow?:string;title:ReactNode;description?:string;action?:ReactNode;summary?:boolean}){return <header className="page-header"><div><h1>{title}</h1>{summary&&description&&<p className="lede">{description}</p>}</div>{action&&<div className="header-action">{action}</div>}</header>;}
export function TextPreview({text,limit=180}:{text:string;limit?:number}){const [expanded,setExpanded]=useState(false);const lengthy=text.length>limit;return <div className="text-preview"><p className="pre-line">{lengthy&&!expanded?text.slice(0,limit).trimEnd()+'…':text}</p>{lengthy&&<button className="text-link" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)} type="button">{expanded?'Show less':'Read more'}</button>}</div>;}
export function Card({title,children,action,className=''}:{title?:ReactNode;children:ReactNode;action?:ReactNode;className?:string}){return <section className={'card '+className}>{title&&<div className="section-heading"><h2>{title}</h2>{action}</div>}{children}</section>;}
export function Empty({title,children}:{title:string;children?:ReactNode}){return <div className="empty"><span className="empty-mark">×</span><h3>{title}</h3>{children&&<p>{children}</p>}</div>;}
export function Loading(){return <div className="loading" role="status"><LoaderCircle className="spin"/> Loading your workspace…</div>;}
export function ErrorBox({error,focus=false}:{error:string;focus?:boolean}){
 const notice=useRef<HTMLParagraphElement>(null);
 useLayoutEffect(()=>{if(focus&&error)notice.current?.focus();},[error,focus]);
 return error?<p ref={notice} tabIndex={focus?-1:undefined} className="error" role="alert">{error}</p>:null;}
export function Modal({title,children,onClose,wide=false}:{title:string;children:ReactNode;onClose:()=>void;wide?:boolean}){
 const dialog=useRef<HTMLElement>(null);
 useLayoutEffect(()=>{
  const previous=document.activeElement;
  dialog.current?.focus();
  return ()=>{if(previous instanceof HTMLElement&&previous.isConnected)previous.focus();};
 },[]);
 return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
  <section ref={dialog} className={'modal '+(wide?'wide':'')} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} onKeyDown={e=>{
   if(e.key==='Escape'){e.preventDefault();onClose();}
   if(e.key!=='Tab')return;
   const items=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled):not([type=hidden]),select:not(:disabled),textarea:not(:disabled),summary,[tabindex="0"]')).filter(node=>node.getClientRects().length);
   const target=e.target;
   if(e.shiftKey&&(target===items[0]||target===e.currentTarget)){e.preventDefault();items.at(-1)?.focus();}
   else if(!e.shiftKey&&target===items.at(-1)){e.preventDefault();items[0]?.focus();}
  }}>
   <div className="modal-title"><h2>{title}</h2><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X/></button></div>{children}
  </section>
 </div>;
}
export function Field({label,children,hint}:{label:string;children:ReactNode;hint?:string}){return <label className="field"><span>{label}</span>{children}{hint&&<small>{hint}</small>}</label>;}
export function Chips({options,selected,onChange,label=(value)=>value,maxSelected=Infinity}:{options:readonly string[];selected:readonly string[];onChange:(s:string[])=>void;label?:(value:string)=>string;maxSelected?:number}){
 return <div className="chips">{options.map(value=>{
  const active=selected.includes(value);
  return <button type="button" aria-pressed={active} disabled={!active&&selected.length>=maxSelected} key={value} className={'chip '+(active?'selected':'')}
   onClick={()=>onChange(active?selected.filter(item=>item!==value):[...selected,value])}>{active&&<Check size={14}/>} {label(value)}</button>;
 })}</div>;
}
export function ActionForm({onSubmit,children,label='Save changes',className='',secondary,disabled=false,busyLabel='Saving…',focusError=false,noValidate=false}:{onSubmit:()=>Promise<unknown>;children:ReactNode;label?:string;className?:string;secondary?:ReactNode;disabled?:boolean;busyLabel?:string;focusError?:boolean;noValidate?:boolean}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function submit(e:FormEvent){e.preventDefault();if(busy||disabled)return;setBusy(true);setError('');try{await onSubmit();}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 return <form className={'form '+className} noValidate={noValidate} onSubmit={submit} onInvalidCapture={e=>{let parent=(e.target as HTMLElement).parentElement;while(parent){if(parent instanceof HTMLDetailsElement)parent.open=true;parent=parent.parentElement;}}}><fieldset disabled={busy||disabled}>{children}<ErrorBox error={error} focus={focusError}/><div className="form-actions">{secondary}<button className="button primary" type="submit">{busy?<><LoaderCircle className="spin" size={16}/> {busyLabel}</>:label}</button></div></fieldset></form>;
}
export function Fold({title,children,open=false}:{title:ReactNode;children:ReactNode;open?:boolean}){return <details className="fold" open={open||undefined}><summary>{title}<ChevronDown size={18}/></summary><div className="fold-content">{children}</div></details>;}
export function FilterBar({search,children,count=0,onReset}:{search:ReactNode;children:ReactNode;count?:number;onReset:()=>void}){return <div className="simple-toolbar">{search}<details className="filter-drawer"><summary>Filters{count>0&&<span className="filter-count">{count}</span>}<ChevronDown size={16}/></summary><div className="filter-options">{children}{count>0&&<button className="text-link" onClick={onReset}>Clear filters</button>}</div></details></div>;}

export function DeliverableBadge({status,due}:{status:string;due?:string}){
 const today=new Date();
 const localDate=`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;
 const overdue=!!due&&due<localDate&&(status==="pending"||status==="changes_requested");
 return <span className={"badge deliverable-status "+(overdue?"overdue":status)}>{overdue?"Overdue":deliverableLabels[status]||status}</span>;
}

export function OfferFitBadge({match}:{match?:Match}){return <span className={'offer-fit-label '+(!match?'unavailable':match.score>=80?'strong':match.score>=60?'moderate':'limited')}><span>Offer Fit</span><strong>{offerFitLabel(match)}</strong></span>;}
