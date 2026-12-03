import {test} from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {createElement as h,act,StrictMode} from 'react';
import {IndexGauge} from '../src/index-gauge.tsx';
import {setAnimationSession} from '../src/api.ts';

test('Index gauge runs zero-to-score once per login session, survives StrictMode and respects reduced motion',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'http://localhost'}),w=dom.window;
 let reduced=false,sequence=0;const frames=new Map<number,FrameRequestCallback>();
 Object.defineProperty(w,'matchMedia',{value:()=>({matches:reduced})});w.requestAnimationFrame=fn=>{frames.set(++sequence,fn);return sequence;};w.cancelAnimationFrame=id=>{frames.delete(id);};
 for(const [key,value] of Object.entries({window:w,document:w.document,sessionStorage:w.sessionStorage,IS_REACT_ACT_ENVIRONMENT:true}))Object.defineProperty(globalThis,key,{value,writable:true,configurable:true});
 const {createRoot}=await import('react-dom/client');let root=createRoot(document.getElementById('root')!);
 const evaluation={kind:'synthetic-example' as const,score:84,dimensions:{TPI:{score:90,note:''},API:{score:82,note:''},SPI:{score:74,note:''}},source:'Example'};
 async function render(){await act(async()=>root.render(h(StrictMode,null,h(IndexGauge,{userId:'lucia',evaluation}))));}
 async function tick(time:number){await act(async()=>{const pending=[...frames.values()];frames.clear();pending.forEach(fn=>fn(time));});}
 try{
  setAnimationSession('session-one');await render();assert.equal(document.querySelector('svg text')!.textContent,'0');await tick(0);await tick(550);const midway=Number(document.querySelector('svg text')!.textContent);assert.ok(midway>0&&midway<84);await tick(1100);assert.equal(document.querySelector('svg text')!.textContent,'84');assert.equal(document.querySelector('.gauge-final')!.textContent,'84/100');
  await act(async()=>root.unmount());root=createRoot(document.getElementById('root')!);await render();assert.equal(document.querySelector('svg text')!.textContent,'84');assert.equal(frames.size,0);
  await act(async()=>root.unmount());root=createRoot(document.getElementById('root')!);setAnimationSession('session-two');reduced=true;await render();assert.equal(document.querySelector('svg text')!.textContent,'84');assert.equal(frames.size,0);
  await act(async()=>root.render(h(IndexGauge,{userId:'new-account'})));assert.match(document.querySelector('.banner-index')!.textContent!,/Pending evaluation/);assert.equal(document.querySelector('svg'),null);
 }finally{await act(async()=>root.unmount());dom.window.close();setAnimationSession('');}
});
