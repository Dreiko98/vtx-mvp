import {useLayoutEffect,useRef} from 'react';
import {useNavigate} from 'react-router-dom';
import {api,ServiceResponseError,setCsrf,setAnimationSession} from './api';
import type {User} from './domain';
import type {EntryRole} from './entry-role';

export function useEntrySession(kind:'login'|'register',role:EntryRole,onLogin:(user:User)=>void){
 const request=useRef<AbortController|null>(null);
 const navigate=useNavigate();
 useLayoutEffect(()=>()=>request.current?.abort(),[]);
 return async function submit(credentials:{email:string;password:string;name?:string}){
  if(request.current)return;
  const controller=new AbortController();
  request.current=controller;
  try{
   const session=await api('/auth/'+kind,'POST',{...credentials,role},controller.signal);
   if(controller.signal.aborted)return;
   if(!session?.user?.id||!session.csrf)throw new ServiceResponseError();
   if(session.user.role!==role)throw new Error('This account belongs to a different role. Choose its account type and try again.');
   setCsrf(session.csrf);
   setAnimationSession(session.animationKey||'');
   onLogin(session.user);
   navigate(session.user.onboarding?.complete===false?'/onboarding':'/home');
  }catch(error){
   if(controller.signal.aborted)return;
   if(error instanceof ServiceResponseError||error instanceof TypeError){
    throw new Error(kind==='register'
     ?'We couldn’t confirm your account was created. Try again in a moment. If you already have an account, log in.'
     :'We couldn’t log you in right now. Try again in a moment.');
   }
   throw error;
  }finally{request.current=null;}
 };
}
