import {STAGES as ST} from "./stages";
import {sb} from "./supabase";
const inr=(n:number)=>"₹"+Math.round(n||0).toLocaleString("en-IN");
/** Records one action: who (signed-in owner) did what. Database when connected, browser storage in demo mode. */
const FIRM_NAME:Record<string,string>={national:"National Glass & Aluminium",johar:"Johar Traders",raj:"Raj Enterprise"};
export async function logEvent(action:string,label:string,tbl="app"):Promise<void>{
 try{const fn=FIRM_NAME[localStorage.getItem("ng_firm")||"national"];if(fn&&!label.includes(fn))label=(label?label+" · ":"")+fn;
  if(sb){await sb.rpc("log_event",{p_tbl:tbl,p_action:action,p_label:label});return}
  const who=sessionStorage.getItem("ng_me")||"Owner";let a:any[]=[];
  try{a=JSON.parse(localStorage.getItem("ng4_activity")||"[]")}catch{}
  a.unshift({id:Date.now()+Math.random(),at:new Date().toISOString(),who,tbl,action,label});
  localStorage.setItem("ng4_activity",JSON.stringify(a.slice(0,500)));window.dispatchEvent(new Event("ngact"));
 }catch{}
}
type D={n:string;name:(x:any)=>string;diff:(a:any,b:any)=>string};
const T:Record<string,D>={
 products:{n:"product",name:x=>x.name,diff:(a,b)=>a.rate!==b.rate?`rate ${inr(a.rate)} → ${inr(b.rate)}`:a.recipe!==b.recipe?"cutting recipe changed":a.name!==b.name?`renamed from ${a.name}`:"details edited"},
 enquiries:{n:"enquiry",name:x=>x.name,diff:(a,b)=>a.status!==b.status?`status ${a.status} → ${b.status}`:"details edited"},
 quotes:{n:"quotation",name:x=>`${x.no} (${x.name})`,diff:(a,b)=>a.status!==b.status?`status ${a.status} → ${b.status}`:a.ver!==b.ver?`saved as v${b.ver}`:"edited"},
 orders:{n:"order",name:x=>`${x.no} (${x.name})`,diff:(a,b)=>(b.pay||[]).length>(a.pay||[]).length?`payment of ${inr(b.pay[b.pay.length-1].amt)} recorded (${b.pay[b.pay.length-1].mode})`:a.stage!==b.stage?`stage moved to ${ST[b.stage]}`:JSON.stringify(a.ist)!==JSON.stringify(b.ist)?"production progress updated":"edited"},
 expenses:{n:"expense",name:x=>`${x.vendor} ${inr(x.amt)}`,diff:(a,b)=>a.paid!==b.paid?(b.paid?"marked paid":"marked unpaid"):"edited"},
 site_visits:{n:"site visit",name:x=>x.name||"unnamed",diff:()=>"updated"},
 offcuts:{n:"offcut",name:x=>`${x.p} ${x.len} mm`,diff:()=>"edited"},
 recipes:{n:"recipe",name:x=>x.name,diff:()=>"rules edited"},
};
export function logChanges(table:string,prev:any[],next:any[]){
 const d=T[table];if(!d)return;const pm=new Map(prev.map(x=>[x.id,x])),nm=new Map(next.map(x=>[x.id,x]));const ev:[string,string][]=[];
 next.forEach(x=>{const o=pm.get(x.id);if(!o)ev.push(["added",`${d.n} ${d.name(x)}`]);else if(JSON.stringify(o)!==JSON.stringify(x))ev.push(["updated",`${d.n} ${d.name(x)}: ${d.diff(o,x)}`])});
 prev.forEach(o=>{if(!nm.has(o.id))ev.push(["deleted",`${d.n} ${d.name(o)}`])});
 if(ev.length>4)logEvent("updated",`${ev.length} ${d.n} records`,table);else ev.forEach(([a,l])=>logEvent(a,l,table));
}