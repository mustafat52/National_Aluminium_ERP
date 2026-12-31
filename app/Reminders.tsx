"use client";
import {useState} from "react";
import {useCloudDoc} from "./lib/useCloud";
import {useFirmList,useFirm} from "./lib/firm";
import {XS} from "./Accounts";
import {balOf} from "./lib/vendorcalc";
import {logEvent} from "./lib/activity";
/** Reminders: everyone who should hear from us today, with one tap to WhatsApp or call. Built for the phone, works on the PC too.
 *  The date of the last reminder is remembered (shared between owners) so nobody is nagged twice by mistake. */
const inr=(n:number)=>"₹"+Math.round(n).toLocaleString("en-IN");
const today=()=>new Date().toISOString().slice(0,10);
const days=(a:string,b:string)=>Math.round((new Date(b).getTime()-new Date(a).getTime())/86400000);
const dmy=(d:string)=>d?d.split("-").reverse().join("-"):"";
const sum=(a:any[],f:(x:any)=>number)=>a.reduce((s,x)=>s+f(x),0);
const norm=(s:string)=>(s||"").trim().toLowerCase();
const d10=(p:string)=>(p||"").replace(/\D/g,"").slice(-10);
const ck=(o:any)=>d10(o.phone)||norm(o.name);
const wa=(p:string,t:string)=>"https://wa.me/91"+d10(p)+"?text="+encodeURIComponent(t);
const ago=(d?:string)=>{if(!d)return"Never reminded";const n=days(d,today());return n<=0?"Reminded today":n===1?"Reminded yesterday":"Reminded "+n+" days ago"};

export default function Reminders({O,Q,S,tot,go,viewQuote}:{O:any[];Q:any[];S:any;tot:(q:any)=>any;go:(t:string)=>void;viewQuote:(q:any)=>void}){
 const[X]=useFirmList<any>("expenses",XS);const{firm}=useFirm();
 const[vd]=useCloudDoc<{list:any[]}>("vendors",{list:[]});
 const[log,setLog]=useCloudDoc<{log:Record<string,string>}>("reminders",{log:{}});
 const[tabv,setTabv]=useState<"pay"|"quo"|"ven">("pay"),[only,setOnly]=useState(false);
 const td=today(),L=log.log||{};
 const mark=(k:string,what:string)=>{setLog({log:{...L,[k]:td}});logEvent("reminded",what,"app")};

 // customers who owe us
 const cm=new Map<string,any>();
 O.forEach(o=>{const p=sum(o.pay||[],(z:any)=>z.amt),bal=Math.round((o.total-p)*100)/100;if(bal<=0.5)return;const k=ck(o),c=cm.get(k)||{key:k,name:o.name,phone:o.phone||"",bills:[],bal:0,over:0};
  const over=o.due&&o.due<td?days(o.due,td):0;c.bills.push({no:o.no,bal,due:o.due||"",over});c.bal+=bal;c.over=Math.max(c.over,over);if(o.phone)c.phone=o.phone;cm.set(k,c)});
 const custs=Array.from(cm.values()).filter(c=>!only||c.over>0).sort((a,b)=>b.over-a.over||b.bal-a.bal);
 // quotations waiting for an answer
 const quotes=Q.filter(q=>q.status==="Sent").map(q=>({q,age:q.date?days(q.date,td):0})).sort((a,b)=>b.age-a.age);
 // vendors we owe
 const vm=new Map<string,any>();
 X.forEach((x:any)=>{const b=balOf(x);if(b<=0.5||!x.vendor)return;const k=norm(x.vendor),v=vm.get(k)||{key:k,name:x.vendor,bal:0,over:0,due:""};const over=x.due&&x.due<td?days(x.due,td):0;v.bal+=b;v.over=Math.max(v.over,over);if(x.due&&(!v.due||x.due<v.due))v.due=x.due;vm.set(k,v)});
 const phoneOf=(name:string)=>(vd.list||[]).find((v:any)=>norm(v.name)===norm(name))?.phone||"";
 const vens=Array.from(vm.values()).sort((a,b)=>b.over-a.over||b.bal-a.bal);

 const Btns=({phone,msg,k,what}:any)=>phone?<div className="rb"><a className="btn" target="_blank" href={wa(phone,msg)} onClick={()=>mark(k,what)}>WhatsApp</a><a className="btn g" href={"tel:+91"+d10(phone)}>Call</a></div>:<div className="spec">No phone number saved.</div>;
 const Chip=({id,t,n}:any)=><button className={"chip"+(tabv===id?" on":"")} onClick={()=>setTabv(id)}>{t} ({n})</button>;

 return<div className="rem"><style>{`.rem .rc{background:#fff;border-radius:12px;padding:14px 16px;margin-bottom:12px;box-shadow:0 1px 3px rgba(17,24,28,.08)}
 .rem .rt{display:flex;justify-content:space-between;gap:10px;align-items:baseline}.rem .rt b{font-size:17px}.rem .rt .am{font-size:19px;font-weight:700}
 .rem .rl{font-size:13.5px;color:#4a5a61;margin:6px 0}.rem .lt{color:#c0392b;font-weight:600}.rem .rd{font-size:12.5px;color:#7a8b94;margin:2px 0 10px}
 .rem .rb{display:flex;gap:8px;flex-wrap:wrap}.rem .rb .btn{flex:1;min-width:110px;text-align:center;text-decoration:none;padding:11px 14px}
 @media(min-width:900px){.rem .gr{display:grid;grid-template-columns:repeat(2,1fr);gap:0 14px;align-items:start}}`}</style>
  <h1 style={{marginBottom:4}}>Reminders</h1>
  <p className="spec" style={{marginTop:0}}>Tap WhatsApp to send a ready-made message (you can edit it before sending), or Call. We note when you last reminded each person.</p>
  <div className="chips" style={{margin:"10px 0 14px"}}><Chip id="pay" t="Payments due" n={custs.length}/><Chip id="quo" t="Quotes to follow up" n={quotes.length}/><Chip id="ven" t="Vendors to pay" n={vens.length}/></div>

  {tabv==="pay"&&<><label style={{display:"block",marginBottom:10}}><input type="checkbox" checked={only} onChange={e=>setOnly(e.target.checked)}/> Show only overdue</label>
   <div className="gr">{custs.map(c=>{const k=(firm==="national"?"":firm+":")+"c:"+c.key,ob=c.bills.sort((a:any,b:any)=>b.over-a.over);
    const msg="Dear "+c.name+",\n\nA gentle reminder of the pending payment:\n"+ob.map((b:any)=>"• "+b.no+": "+inr(b.bal)+(b.due?" (due "+dmy(b.due)+")":"")).join("\n")+"\n\nTotal pending: "+inr(c.bal)+"\nKindly arrange the payment at the earliest.\n\n– "+S.name;
    return<div className="rc" key={c.key}><div className="rt"><b>{c.name}</b><span className="am">{inr(c.bal)}</span></div>
     <div className="rl">{ob.map((b:any)=><div key={b.no}>{b.no}: {inr(b.bal)}{b.over>0?<span className="lt"> · {b.over} days late</span>:b.due?" · due "+dmy(b.due):""}</div>)}</div>
     <div className="rd">{ago(L[k])}</div><Btns phone={c.phone} msg={msg} k={k} what={"payment reminder to "+c.name}/>
     <div className="rb" style={{marginTop:8}}><button className="btn g s" onClick={()=>go("col")}>Receive payment →</button></div></div>})}</div>
   {!custs.length&&<div className="rc" style={{color:"#2f7d32",fontWeight:600}}>✓ {only?"Nothing is overdue.":"No customer owes anything."}</div>}</>}

  {tabv==="quo"&&<div className="gr">{quotes.map(({q,age})=>{const k="q:"+q.id,msg="Dear "+q.name+",\n\nA gentle follow-up on our quotation "+q.no+" for "+inr(tot(q).total)+(q.site?" ("+q.site+")":"")+". Please let us know if you would like to go ahead or if you need any changes.\n\n– "+S.name;
    return<div className="rc" key={q.id}><div className="rt"><b>{q.name}</b><span className="am">{inr(tot(q).total)}</span></div>
     <div className="rl">{q.no}{q.site?" · "+q.site:""} · sent {age<=0?"today":age+" day"+(age>1?"s":"")+" ago"}{age>=3&&<span className="lt"> · no reply yet</span>}</div>
     <div className="rd">{ago(L[k])}</div><Btns phone={q.phone} msg={msg} k={k} what={"quotation follow-up to "+q.name+" ("+q.no+")"}/>
     <div className="rb" style={{marginTop:8}}><button className="btn g s" onClick={()=>viewQuote(q)}>View quotation →</button></div></div>})}</div>}
  {tabv==="quo"&&!quotes.length&&<div className="rc" style={{color:"#2f7d32",fontWeight:600}}>✓ No quotation is waiting for an answer. (Only quotations marked “Sent” appear here.)</div>}

  {tabv==="ven"&&<div className="gr">{vens.map(v=>{const ph=phoneOf(v.name);return<div className="rc" key={v.key}><div className="rt"><b>{v.name}</b><span className="am">{inr(v.bal)}</span></div>
     <div className="rl">{v.over>0?<span className="lt">{v.over} days overdue</span>:v.due?"Next due "+dmy(v.due):"No due date set"}</div>
     <div className="rb">{ph&&<a className="btn g" href={"tel:+91"+d10(ph)}>Call</a>}<button className="btn" onClick={()=>go("ven")}>Open vendor & pay →</button></div></div>})}</div>}
  {tabv==="ven"&&!vens.length&&<div className="rc" style={{color:"#2f7d32",fontWeight:600}}>✓ No vendor bills are pending.</div>}
 </div>;
}
