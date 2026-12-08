import {AppearanceButton} from './appearance';
import {useState} from 'react';
import {Link} from 'react-router-dom';
import {EntryRoleSwitch,type EntryRole} from './entry-role';
import {useEntrySession} from './entry-session';
import type {User} from './domain';
import {ActionForm,Field,Logo} from './ui';

export function Registration({role,onLogin}:{role:EntryRole;onLogin:(user:User)=>void}){
 return <div className="reference-login"><aside className={'registration-scene '+role}><div className="entry-caption"><span>{role==='athlete'?'Your next chapter':'Your athlete programme'}</span><h2>{role==='athlete'?'Make your profile.\nFind your fit.':'Find the people\nbehind the performance.'}</h2></div></aside><main className="entry-main"><header className="entry-header"><Link to="/"><Logo/></Link><div className="entry-actions"><Link to={`/login?role=${role}`}>Log in</Link><AppearanceButton/></div></header><div className="entry-form"><EntryRoleSwitch role={role}/><h1>Create your {role} account</h1><p>Your account is saved first. You can finish your profile later.</p><RegistrationFields key={role} role={role} onLogin={onLogin}/><p className="caption">Email verification is not connected yet. Use an email you control. No external accounts are connected by signing up.</p></div></main></div>;
}

function RegistrationFields({role,onLogin}:{role:EntryRole;onLogin:(user:User)=>void}){
 const [name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState('');
 const submit=useEntrySession('register',role,onLogin);
 return <ActionForm label={role==='brand'?'Create Brand account':'Create Athlete account'} busyLabel="Creating account…" focusError onSubmit={()=>submit({name,email,password})}>
  <Field label={role==='athlete'?'Full name':'Brand name'}><input autoComplete="name" required maxLength={300} value={name} onChange={event=>setName(event.target.value)}/></Field>
  <Field label="Email"><input type="email" autoComplete="email" required value={email} onChange={event=>setEmail(event.target.value)}/></Field>
  <Field label="Password" hint="At least 10 characters."><input type="password" autoComplete="new-password" required minLength={10} maxLength={128} value={password} onChange={event=>setPassword(event.target.value)}/></Field>
 </ActionForm>;
}
