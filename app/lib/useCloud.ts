"use client";
import {useCallback,useEffect,useRef,useState,Dispatch,SetStateAction} from "react";
import {sb} from "./supabase";
import {logChanges,logEvent} from "./activity";
import {track,isBusy} from "./sync";
const same=(a:any,b:any)=>JSON.stringify(a)===JSON.stringify(b);
const SEED=process.env.NEXT_PUBLIC_SEED_DEMO==="1";
/** Same shape as useState for a list. Saves to the Supabase table, or to browser storage when Supabase is not configured. */
export function useCloud<T extends {id:string}>(table:string,seed:T[]=[]):[T[],Dispatch<SetStateAction<T[]>>]{
 const[rows,setRows]=useState<T[]>(!sb||SEED?seed:[]);const ref=useRef<T[]>(rows),[ok,setOk]=useState(false);
 const load=useCallback(async()=>{
  if(!sb){try{const x=localStorage.getItem("ng4_"+table);if(x){ref.current=JSON.parse(x);setRows(ref.current)}}catch{}setOk(true);return}
  const{data,error}=await sb.from(table).select("id,data").order("created_at");
  if(error||!data){console.error(table,error?.message);return}
  if(isBusy(table))return;   // our own writes are still saving or retrying: keep the local copy
  if(!data.length&&SEED&&seed.length){await sb.from(table).upsert(seed.map(s=>({id:s.id,data:s})));ref.current=seed}
  else ref.current=data.map((d:any)=>({...d.data,id:d.id}));
  setRows(ref.current);setOk(true)},[table]);
 useEffect(()=>{load();if(!sb)return;const ch=sb.channel("rt-"+table).on("postgres_changes",{event:"*",schema:"public",table},()=>load()).subscribe();return()=>{sb!.removeChannel(ch)}},[load,table]);
 useEffect(()=>{if(!sb&&ok)localStorage.setItem("ng4_"+table,JSON.stringify(rows))},[rows,ok,table]);
 const set:Dispatch<SetStateAction<T[]>>=useCallback(v=>{
  const prev=ref.current,next:T[]=typeof v==="function"?(v as any)(prev):v;ref.current=next;setRows(next);logChanges(table,prev,next);
  if(!sb)return;const pm=new Map(prev.map(r=>[r.id,r]));
  const up=next.filter(r=>!same(pm.get(r.id),r)).map(r=>({id:r.id,data:r}));
  const del=prev.filter(r=>!next.some(n=>n.id===r.id)).map(r=>r.id);
  if(up.length){const ids=up.map(u=>u.id);track(table,()=>{const cur=ref.current.filter(r=>ids.includes(r.id)).map(r=>({id:r.id,data:r}));return cur.length?sb!.from(table).upsert(cur):Promise.resolve({error:null})})}
  if(del.length)track(table,()=>{const gone=del.filter(id=>!ref.current.some(r=>r.id===id));return gone.length?sb!.from(table).delete().in("id",gone):Promise.resolve({error:null})})},[table]);
 return[rows,set];
}
/** One-off document (business details, costing recipe) in the `settings` table. Shared live between screens and owners. */
export function useCloudDoc<T>(key:string,def:T):[T,(v:T)=>void]{
 const[v,setV]=useState<T>(def),tm=useRef<any>(null),last=useRef<T>(def);
 useEffect(()=>{
  const merge=(x:any)=>setV({...(def as any),...x});
  const pull=async()=>{if(tm.current||isBusy("settings:"+key))return;if(!sb){try{const x=localStorage.getItem("ng3_doc_"+key);if(x)merge(JSON.parse(x))}catch{}return}
   const{data}=await sb.from("settings").select("data").eq("id",key).maybeSingle();if(data)merge((data as any).data)};
  pull();const ev=(e:any)=>{if(e.detail.key===key)setV(e.detail.val)};window.addEventListener("ngdoc",ev);
  const ch=sb?sb.channel("doc-"+key).on("postgres_changes",{event:"*",schema:"public",table:"settings",filter:"id=eq."+key},pull).subscribe():null;
  return()=>{window.removeEventListener("ngdoc",ev);if(ch)sb!.removeChannel(ch)}},[key]);
 const set=useCallback((n:T)=>{setV(n);last.current=n;window.dispatchEvent(new CustomEvent("ngdoc",{detail:{key,val:n}}));
  if(!sb)localStorage.setItem("ng3_doc_"+key,JSON.stringify(n));
  clearTimeout(tm.current);tm.current=setTimeout(()=>{tm.current=null;logEvent("changed",key==="recipe"?"the costing rates and rules":"the business settings","settings");if(sb)track("settings:"+key,()=>sb!.from("settings").upsert({id:key,data:last.current}))},600)},[key]);
 return[v,set];
}