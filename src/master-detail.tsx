import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {useSearchParams} from 'react-router-dom';
import {ArrowLeft} from 'lucide-react';

export function useNarrow(){
 const [mobile,setMobile]=useState(()=>typeof window!=='undefined'&&window.matchMedia('(max-width: 760px)').matches);
 useEffect(()=>{const media=window.matchMedia('(max-width: 760px)'),update=()=>setMobile(media.matches);update();media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[]);
 return mobile;
}
export function useDetailSelection<T extends {id:string}>(items:T[],key:string){
 const [params,setParams]=useSearchParams(),mobile=useNarrow();
 const explicit=params.get(key)||'',selected=items.find(i=>i.id===explicit)||(!mobile&&!explicit?items[0]:undefined);
 return {selected,mobile,detailOpen:mobile&&!!explicit,select:(id:string)=>setParams(p=>{p.set(key,id);p.delete('section');if(key==='deal')p.delete('deliverable');return p;}),back:()=>setParams(p=>{p.delete(key);p.delete('section');if(key==='deal')p.delete('deliverable');return p;},{replace:true})};
}
export function MasterDetail({list,detail,selectedId,detailOpen,onBack,label,memoryKey,section,deliverableId}:{list:ReactNode;detail:ReactNode;selectedId?:string;detailOpen:boolean;onBack:()=>void;label:string;memoryKey:string;section?:string|null;deliverableId?:string}){
 const listRef=useRef<HTMLDivElement>(null),detailRef=useRef<HTMLDivElement>(null),previous=useRef(''),mobile=useNarrow();
 useLayoutEffect(()=>{try{if(listRef.current&&(!mobile||!detailOpen))listRef.current.scrollTop=Number(sessionStorage.getItem(memoryKey)||0);}catch{}},[memoryKey,mobile,detailOpen]);
 useLayoutEffect(()=>{
  if(detailRef.current){detailRef.current.scrollTop=0;if(mobile&&detailOpen)detailRef.current.focus({preventScroll:true});
   if(deliverableId){
    const target=Array.from(detailRef.current.querySelectorAll<HTMLElement>('[data-deliverable-id]'))
     .find(node=>node.dataset.deliverableId===deliverableId);
    if(target){
     target.scrollIntoView?.({block:'start'});
     target.focus({preventScroll:true});
    }
   }else if(section==='documents'){const node=detailRef.current.querySelector<HTMLElement>('[data-documents]');if(node){node.scrollIntoView?.({block:'start'});node.focus({preventScroll:true});}}
  }
  if(!detailOpen&&previous.current){const node=Array.from(listRef.current?.querySelectorAll<HTMLElement>('[data-item-id]')||[]).find(n=>n.dataset.itemId===previous.current);if(mobile)node?.focus({preventScroll:true});}
  if(selectedId)previous.current=selectedId;
 },[selectedId,detailOpen,mobile,section,deliverableId]);
 return <div className={'master-detail '+(detailOpen?'detail-is-open':'')}>
  <div className="master-pane" ref={listRef} role="region" aria-label={`${label} list`} onScroll={e=>{if(mobile&&detailOpen)return;try{sessionStorage.setItem(memoryKey,String(e.currentTarget.scrollTop));}catch{}}}>{list}</div>
  <div className="detail-pane" ref={detailRef} role="region" aria-label={`${label} detail`} tabIndex={0}>
   <button className="button detail-back" onClick={onBack}><ArrowLeft size={17}/> Back to {label.toLowerCase()}</button>{detail}
  </div>
 </div>;
}
