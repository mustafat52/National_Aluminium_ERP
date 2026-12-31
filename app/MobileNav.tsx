"use client";
import {useEffect,useState} from "react";
import {sb} from "./lib/supabase";
import {useSync} from "./lib/sync";
type G=[string,string,string,[string,string][]];
const IC:Record<string,JSX.Element>={
 dash:<svg viewBox="0 0 24 24"><path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>,
 enq:<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>,
 visit:<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>,
 work:<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/></svg>,
 col:<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9 8h6M9 11h6M9 8c4 0 4 5 0 5l4 4"/></svg>,
 more:<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/></svg>};
const MAIN:[string,string][]=[["dash","Home"],["enq","Quotes"],["col","Collect"],["work","Orders"]];
const SECTIONS:[string,[string,string,string][]][]=[
 ["Today",[["rem","Reminders","✆"],["visit","Site visits","◉"],["cus","Customers","☺"],["quo","Sales","❐"]]],
 ["Money",[["ven","Vendors","▣"],["exp","Expenses","₹"],["rep","Reports","₹"]]],
 ["Factory",[["pro","Production board","◈"],["bar","Bar cutting","◈"]]],
 ["Products & rates",[["prod","Products","◫"],["rates","Rate sheet","◫"],["recipes","Recipes","◫"],["cost","Costing","◫"]]],
 ["Admin",[["set","Settings","☰"],["act","Activity log","☰"]]]];
/** Phone navigation: top bar (screen title + save status), five bottom tabs and a "More" sheet for everything else. Hidden on desktop by CSS. */
export default function MobileNav({GR,tab,title,nav,firm,onSwitch}:{GR:G[];tab:string;title:string;nav:(t:string)=>void;firm?:any;onSwitch?:()=>void}){
 const[more,setMore]=useState(false),[canInstall,setCI]=useState(false),s=useSync();
 useEffect(()=>{setMore(false)},[tab]);
 /* printed documents (job card, quotation) keep their A4 layout and are scaled to fit the phone screen, like a PDF preview */
 useEffect(()=>{const fit=()=>{document.querySelectorAll<HTMLElement>(".doc").forEach(d=>{if(innerWidth>900){d.style.zoom="";d.style.width="";d.style.maxWidth="";return}d.style.width="794px";d.style.maxWidth="none";d.style.zoom=String(Math.min(1,(innerWidth-32)/794))})};fit();const mo=new MutationObserver(fit),m=document.querySelector(".main");if(m)mo.observe(m,{childList:true,subtree:true});addEventListener("resize",fit);return()=>{mo.disconnect();removeEventListener("resize",fit)}},[tab]);
 useEffect(()=>{const f=()=>setCI(!!(window as any).__pwa);f();window.addEventListener("pwa-ready",f);return()=>window.removeEventListener("pwa-ready",f)},[]);
 const g=GR.find(x=>x[0]===tab||x[3].some(y=>y[0]===tab));
 const active=g&&MAIN.some(m=>m[0]===g[0])?g[0]:"more";
 const go=(t:string)=>{setMore(false);nav(t)};
 const st=!sb?"local":s.failed?"bad":s.pending?"busy":"ok",lbl={local:"Local",bad:"Not saved",busy:"Saving…",ok:"Saved"}[st];
 const install=async()=>{const ev=(window as any).__pwa;if(!ev)return;ev.prompt();await ev.userChoice;(window as any).__pwa=null;setCI(false)};
 return<>
  <div className="mbar noprint"><div className="mlogo" style={firm?{background:firm.bg}:undefined}>{firm?firm.ini:"NG"}</div><b className="mt">{title}{firm&&<small style={{display:"block",fontSize:11,fontWeight:600,color:"#7a8b94",lineHeight:1.1}}>{firm.short}</small>}</b><span className={"mst "+st}><i/>{lbl}</span></div>
  {more&&<div className="msh-bg noprint" onClick={()=>setMore(false)}/>}
  {more&&<div className="msh noprint" role="dialog" aria-label="More">
   {SECTIONS.map(([t,items])=><div key={t}><div className="msh-t">{t}</div><div className="msh-g">{items.map(([id,label,glyph])=><button key={id} className={tab===id?"on":""} onClick={()=>go(id)}><span className="i">{glyph}</span>{label}</button>)}</div></div>)}
   {onSwitch&&<><div className="msh-t">Firm</div><div className="msh-g"><button onClick={()=>{setMore(false);onSwitch()}}><span className="i">⇄</span>Switch firm{firm?" ("+firm.short+")":""}</button></div></>}
   {canInstall&&<><div className="msh-t">This app</div><div className="msh-g"><button onClick={install}><span className="i">⬇</span>Install app</button></div></>}</div>}
  <nav className="mnav noprint" aria-label="Main">{MAIN.map(([id,label])=><button key={id} className={active===id?"on":""} onClick={()=>go(id==="work"?"ord":id)}>{IC[id]}{label}</button>)}
   <button className={active==="more"||more?"on":""} onClick={()=>setMore(!more)}>{IC.more}More</button></nav></>;
}