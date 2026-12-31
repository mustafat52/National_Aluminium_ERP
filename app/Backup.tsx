"use client";
import {useState} from "react";
import {sb} from "./lib/supabase";
const TABLES=["products","enquiries","quotes","orders","expenses","site_visits","offcuts","recipes"];
const DOCS=["company","company_johar","company_raj","recipe","costmodels","vendors","reminders"];
async function readAll(){
 const tables:Record<string,any[]>={},docs:Record<string,any>={};
 for(const t of TABLES){
  if(!sb){try{tables[t]=JSON.parse(localStorage.getItem("ng4_"+t)||"[]")}catch{tables[t]=[]}continue}
  let all:any[]=[],from=0;
  for(;;){const{data,error}=await sb.from(t).select("id,data").order("created_at").range(from,from+999);if(error)throw new Error(t+": "+error.message);all=all.concat((data||[]).map((d:any)=>({...d.data,id:d.id})));if(!data||data.length<1000)break;from+=1000}
  tables[t]=all}
 for(const k of DOCS){
  if(!sb){try{const x=localStorage.getItem("ng3_doc_"+k);if(x)docs[k]=JSON.parse(x)}catch{}continue}
  const{data}=await sb.from("settings").select("data").eq("id",k).maybeSingle();if(data)docs[k]=(data as any).data}
 return{tables,docs};
}
/** Download a full backup (all records and settings) and restore one. Restore ADDS and UPDATES by id; it never deletes anything. */
export default function Backup(){
 const[msg,setMsg]=useState(""),[busy,setBusy]=useState(false);
 const last=typeof window!=="undefined"?localStorage.getItem("ng_last_backup"):null;
 const days=last?Math.floor((Date.now()-new Date(last).getTime())/864e5):null;
 const download=async()=>{setBusy(true);setMsg("");try{const d=await readAll();const out={app:"ng-erp",version:1,at:new Date().toISOString(),...d};
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(out)],{type:"application/json"}));a.download="national-glass-backup-"+new Date().toISOString().slice(0,10)+".json";a.click();
  localStorage.setItem("ng_last_backup",new Date().toISOString());const n=Object.values(d.tables).reduce((s,x)=>s+x.length,0);setMsg("Backup downloaded: "+n+" records and "+Object.keys(d.docs).length+" settings.")}catch(e:any){setMsg("Backup failed: "+e.message)}setBusy(false)};
 const restore=async(f:File)=>{setMsg("");let j:any;try{j=JSON.parse(await f.text())}catch{setMsg("That file is not a valid backup.");return}
  if(j.app!=="ng-erp"||!j.tables){setMsg("That file is not a National Glass backup.");return}
  const n=Object.values<any[]>(j.tables).reduce((s,x)=>s+x.length,0);
  if(!confirm("Restore "+n+" records from this backup ("+(j.at||"").slice(0,10)+")?\n\nRecords with the same id are overwritten. Nothing is deleted."))return;
  setBusy(true);try{
   for(const t of TABLES){const rows:any[]=j.tables[t]||[];if(!rows.length)continue;
    if(!sb){const cur:any[]=JSON.parse(localStorage.getItem("ng4_"+t)||"[]"),m=new Map(cur.map(r=>[r.id,r]));rows.forEach(r=>m.set(r.id,r));localStorage.setItem("ng4_"+t,JSON.stringify(Array.from(m.values())))}
    else for(let i=0;i<rows.length;i+=200){const{error}=await sb.from(t).upsert(rows.slice(i,i+200).map(r=>({id:r.id,data:r})));if(error)throw new Error(t+": "+error.message)}}
   for(const k of DOCS){if(!j.docs?.[k])continue;if(!sb)localStorage.setItem("ng3_doc_"+k,JSON.stringify(j.docs[k]));else{const{error}=await sb.from("settings").upsert({id:k,data:j.docs[k]});if(error)throw new Error(k+": "+error.message)}}
   setMsg("Restored "+n+" records. Reloading…");setTimeout(()=>location.reload(),900)}catch(e:any){setMsg("Restore stopped: "+e.message+". Nothing was deleted; you can try again.")}setBusy(false)};
 return<div className="card"><h3>Backup &amp; restore</h3>
  <p className="spec">A backup is one file with every product, enquiry, quotation, order, payment, expense, site visit and setting for all three firms (National, Johar Traders and Raj Enterprise), including vendor profiles and reminder history. Keep a copy somewhere safe (email it to yourself or save it to Drive). {sb?"Your data is stored online in Supabase; a backup is your extra safety copy.":"Your data is stored in this browser only, so a backup is the only protection if the browser data is cleared."}</p>
  <p style={{color:days===null||days>7?"#b3382c":"#1d6b35",fontWeight:600}}>{days===null?"No backup downloaded yet.":days===0?"Last backup: today.":"Last backup: "+days+" day"+(days===1?"":"s")+" ago."}</p>
  <div className="row"><button className="btn" disabled={busy} onClick={download}>Download backup</button>
   <label className="btn g" style={{cursor:"pointer",opacity:busy?.5:1}}>Restore from a backup file…<input type="file" accept="application/json,.json" style={{display:"none"}} disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)restore(f)}}/></label></div>
  {msg&&<p className="spec" style={{marginTop:10}}>{msg}</p>}</div>;
}
