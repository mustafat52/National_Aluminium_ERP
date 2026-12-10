"use client";
import {useEffect,useState} from "react";
/** Tracks every write to Supabase so the app can say "Saving…", "All changes saved" or "Not saved yet", and retry failed writes.
 *  `make` is called again on every retry and must rebuild the write from the LATEST local state (so an old retry never overwrites newer edits). */
type St={pending:number;failed:number};
let st:St={pending:0,failed:0};const subs=new Set<()=>void>();const act=new Map<string,number>();let queue:{label:string;make:()=>PromiseLike<any>}[]=[];
const emit=()=>subs.forEach(f=>f());
const inc=(l:string)=>act.set(l,(act.get(l)||0)+1),dec=(l:string)=>{const n=(act.get(l)||0)-1;if(n>0)act.set(l,n);else act.delete(l)};
/** True while this table/document has writes in flight or waiting to retry (the app then does not overwrite its local copy from the database). */
export const isBusy=(label:string)=>(act.get(label)||0)>0;
export function track(label:string,make:()=>PromiseLike<any>,retrying=false){
 if(!retrying)inc(label);st={...st,pending:st.pending+1};emit();
 Promise.resolve().then(make).then((r:any)=>{if(r&&r.error)throw r.error;dec(label)})
  .catch((e:any)=>{console.error(label,e?.message||e);queue.push({label,make})})
  .finally(()=>{st={pending:st.pending-1,failed:queue.length};emit()});
}
if(typeof window!=="undefined")setInterval(()=>{if(!queue.length)return;const b=queue;queue=[];st={...st,failed:0};emit();b.forEach(x=>track(x.label,x.make,true))},6000);
export function useSync(){const[s,setS]=useState<St>(st);useEffect(()=>{const f=()=>setS(st);f();subs.add(f);return()=>{subs.delete(f)}},[]);return s}
