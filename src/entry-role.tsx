import {Check} from 'lucide-react';
import {useSearchParams} from 'react-router-dom';

export type EntryRole='athlete'|'brand';

export function useEntryRole():EntryRole{
 const [params]=useSearchParams();
 return params.get('role')==='brand'?'brand':'athlete';
}

export function EntryRoleSwitch({role}:{role:EntryRole}){
 const [,setParams]=useSearchParams();
 return <div className="segmented entry-role-switch" data-role={role} role="group" aria-label="Account type">
  {(['athlete','brand'] as const).map(option=><button key={option} type="button" className={role===option?'selected':''}
   aria-pressed={role===option} onClick={()=>setParams(params=>{params.set('role',option);return params;})}>
   {role===option&&<Check size={16} aria-hidden="true"/>}{option==='athlete'?'Athlete':'Brand'}
  </button>)}
 </div>;
}
