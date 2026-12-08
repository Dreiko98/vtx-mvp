let sessionKey='';
export const setAnimationSession=(value:string)=>{sessionKey=value;};
export const getAnimationSession=()=>sessionKey;
let csrf='';
export function setCsrf(value:string){csrf=value;}
export async function api<T=any>(path:string,method='GET',body?:unknown,signal?:AbortSignal):Promise<T>{
 const form=body instanceof FormData;
 const res=await fetch('/api'+path,{method,credentials:'same-origin',signal,headers:{...(form?{}:{'Content-Type':'application/json'}),...(method!=='GET'?{'X-CSRF-Token':csrf}:{})},body:body===undefined?undefined:form?body:JSON.stringify(body)});
 const data=await res.json().catch(()=>{throw new ServiceResponseError();});if(!res.ok)throw new Error(data.error||'Request failed.');return data;
}

export class ServiceResponseError extends Error {
 constructor(){super('The service returned an unexpected response. Try again in a moment.');}
}
