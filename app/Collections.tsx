"use client";
import {useState} from "react";
import {Head} from "./Accounts";
import {logEvent} from "./lib/activity";
import {useFirm} from "./lib/firm";
/** Payment collection: who owes how much against which bill, the full customer ledger, receipts and statements.
 *  A "bill" here is an order (its total is what the customer owes). Payments live on the order, as before, so every other screen stays in step. */
type Pay={amt:number;date:string;mode:string;note:string;ref?:string;rno?:string;rv?:boolean};
const inr=(n:number)=>(n<0?"−":"")+"₹"+Math.abs(Math.round(n)).toLocaleString("en-IN");
const r2=(n:number)=>Math.round(n*100)/100;
const today=()=>new Date().toISOString().slice(0,10);
const dmy=(d:string)=>d?d.split("-").reverse().join("-"):"–";
const days=(a:string,b:string)=>Math.round((new Date(b).getTime()-new Date(a).getTime())/86400000);
const sum=(a:any[],f:(x:any)=>number)=>a.reduce((s,x)=>s+f(x),0);
const dl=(n:string,t:string)=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/csv"}));a.download=n;a.click()};
const csv=(v:any)=>'"'+String(v??"").replace(/"/g,'""')+'"';
const ckey=(o:any)=>((o.phone||"").replace(/\D/g,"").slice(-10))||(o.name||"").trim().toLowerCase();
const MODES=["UPI","Cash","Bank transfer","Cheque"];
const nextRno=(O:any[],firm:string)=>(firm==="national"?"RC-":"RC-"+({johar:"JT",raj:"RE"} as any)[firm]+"-")+String(Math.max(0,...O.flatMap(o=>o.pay.map((p:Pay)=>+((p.rno||"").replace(/\D/g,""))||0)))+1).padStart(4,"0");

export default function Collections({O,setO,S,dateOf}:{O:any[];setO:(o:any[])=>void;S:any;dateOf:(o:any)=>string}){
 const[view,setView]=useState<"cust"|"bills"|"rec">("cust"),[sel,setSel]=useState(""),[q,setQ]=useState(""),[showPaid,setShowPaid]=useState(false);
 const[f,setF]=useState<any>(null),[err,setErr]=useState(""),[rc,setRc]=useState<any>(null),[st,setSt]=useState(false),[rv,setRv]=useState<any>(null);
 const td=today();const{firm}=useFirm();
 const bills=O.map(o=>{const paid=sum(o.pay,(p:Pay)=>p.amt),date=dateOf(o)||o.pay[0]?.date||"",due=o.due||"";
  const bal=r2(o.total-paid),over=bal>0.5&&due&&due<td?days(due,td):0,age=bal>0.5&&date?days(date,td):0;
  return{o,date,due,total:o.total,paid,bal,over,age,key:ckey(o)}}).sort((a,b)=>(a.date||"").localeCompare(b.date||""));
 const cm=new Map<string,{key:string;name:string;phone:string;site:string;bills:typeof bills}>();
 bills.forEach(b=>{const c=cm.get(b.key)||{key:b.key,name:b.o.name,phone:b.o.phone||"",site:b.o.site||"",bills:[] as typeof bills};c.bills.push(b);if(b.o.phone)c.phone=b.o.phone;cm.set(b.key,c)});
 const custs=Array.from(cm.values()).map(c=>({...c,total:sum(c.bills,b=>b.total),paid:sum(c.bills,b=>b.paid),bal:sum(c.bills,b=>b.bal),over:Math.max(0,...c.bills.map(b=>b.over)),oldest:c.bills.find(b=>b.bal>0.5)?.date||""}));
 const owing=custs.filter(c=>c.bal>0.5),totalDue=sum(owing,c=>c.bal),overdue=sum(bills.filter(b=>b.over>0),b=>b.bal);
 const month=td.slice(0,7),collected=sum(O.flatMap(o=>o.pay).filter((p:Pay)=>(p.date||"").startsWith(month)),(p:Pay)=>p.amt);
 const cur=custs.find(c=>c.key===sel);
 const ql=q.trim().toLowerCase(),match=(t:string)=>!ql||t.toLowerCase().includes(ql);
 const wa=(c:any)=>{const ob=c.bills.filter((b:any)=>b.bal>0.5);return"https://wa.me/91"+(c.phone||"").replace(/\D/g,"").slice(-10)+"?text="+encodeURIComponent("Dear "+c.name+",\n\nA gentle reminder of the pending payment:\n"+ob.map((b:any)=>"• "+b.o.no+": "+inr(b.bal)+(b.due?" (due "+dmy(b.due)+")":"")).join("\n")+"\n\nTotal pending: "+inr(sum(ob,(b:any)=>b.bal))+"\n\n– "+S.name)};
 const setDue=(id:string,d:string)=>setO(O.map(o=>o.id===id?{...o,due:d}:o));

 // ---- record a payment (against one bill, or oldest bills first)
 const openPay=(key?:string,bill?:string)=>{const c=custs.find(x=>x.key===key);const open=c?c.bills.filter(b=>b.bal>0.5):[];setErr("");
  setF({cust:key||"",bill:bill||"auto",amt:bill?String(bills.find(b=>b.o.id===bill)?.bal||""):c&&open.length?String(r2(sum(open,b=>b.bal))):"",date:td,mode:"UPI",ref:"",note:""})};
 const plan=()=>{if(!f)return[];const c=custs.find(x=>x.key===f.cust);if(!c)return[];const amt=+f.amt||0,open=c.bills.filter(b=>b.bal>0.5);
  if(f.bill!=="auto"){const b=open.find(x=>x.o.id===f.bill);return b&&amt>0?[{b,a:amt}]:[]}
  let r=amt;const o:any[]=[];for(const b of open){if(r<=0)break;const a=r2(Math.min(r,b.bal));o.push({b,a});r=r2(r-a)}return o};
 const savePay=()=>{if(!f)return;const c=custs.find(x=>x.key===f.cust),amt=r2(+f.amt||0);
  if(!c)return setErr("Choose the customer.");if(!(amt>0))return setErr("Enter the amount received.");if(!f.date)return setErr("Enter the date of receipt.");if(f.date>td)return setErr("The date can't be in the future.");
  const open=c.bills.filter(b=>b.bal>0.5),owed=r2(sum(open,b=>b.bal)),pl=plan();
  if(f.bill==="auto"&&amt>owed+0.5)return setErr("This is "+inr(amt-owed)+" more than "+c.name+" owes ("+inr(owed)+").");
  if(f.bill!=="auto"){const b=open.find(x=>x.o.id===f.bill);if(!b)return setErr("Choose the bill.");if(amt>b.bal+0.5)return setErr("This is more than the balance of "+b.o.no+" ("+inr(b.bal)+").")}
  const rno=nextRno(O,firm);
  setO(O.map(o=>{const x=pl.find(p=>p.b.o.id===o.id);return x?{...o,pay:[...o.pay,{amt:x.a,date:f.date,mode:f.mode,ref:f.ref,note:f.note||"Payment received",rno}]}:o}));
  logEvent("recorded","payment "+inr(amt)+" from "+c.name+" ("+pl.map(x=>x.b.o.no).join(", ")+") "+rno,"orders");
  setRc({rno,date:f.date,mode:f.mode,ref:f.ref,note:f.note,c,amt,parts:pl.map(x=>({no:x.b.o.no,total:x.b.total,a:x.a,after:r2(x.b.bal-x.a)})),after:r2(c.bal-amt)});setF(null)};
 // a wrong entry is reversed with an equal negative entry (so every total in the app stays right), never deleted
 const doReverse=()=>{if(!rv||!rv.reason.trim())return;const{o,i}=rv,p=o.pay[i];
  setO(O.map(x=>x.id===o.id?{...x,pay:[...x.pay.map((y:Pay,j:number)=>j===i?{...y,rv:true}:y),{amt:-p.amt,date:td,mode:p.mode,rv:true,note:"Reversal of "+(p.rno||inr(p.amt)+" on "+dmy(p.date))+": "+rv.reason.trim()}]}:x));
  logEvent("reversed","payment "+inr(p.amt)+" on "+o.no+" ("+rv.reason.trim()+")","orders");setRv(null)};

 const ledger=(c:any)=>{const rows:any[]=[];c.bills.forEach((b:any)=>{rows.push({d:b.date||"",k:0,t:"Bill "+b.o.no+(b.o.site?" – "+b.o.site:""),dr:b.total,cr:0});
   b.o.pay.forEach((p:Pay,i:number)=>rows.push({d:p.date,k:1,t:(p.amt<0?"Reversal":"Receipt "+(p.rno||""))+" ("+p.mode+(p.ref?" · "+p.ref:"")+") · "+b.o.no+(p.note&&p.amt<0?" · "+p.note:""),dr:0,cr:p.amt,o:b.o,i,rv:p.rv,rno:p.rno}))});
  rows.sort((a,b)=>a.d.localeCompare(b.d)||a.k-b.k);let run=0;return rows.map(r=>({...r,run:(run+=r.dr-r.cr)}))};
 const Tile=({a,b,c}:any)=><div className="stat" style={{"--c":c} as any}><small>{a}</small><b>{b}</b></div>;
 const Chip=({id,t}:any)=><button className={"chip"+(view===id?" on":"")} onClick={()=>{setView(id);setSel("")}}>{t}</button>;

 // ---------- receipt
 if(rc)return<><div className="row noprint"><button className="btn g" onClick={()=>setRc(null)}>← Back to collections</button><button className="btn" onClick={()=>{logEvent("printed","receipt "+rc.rno,"share");window.print()}}>Print receipt</button>
   {rc.c.phone&&<a className="btn g" style={{textDecoration:"none"}} target="_blank" href={"https://wa.me/91"+rc.c.phone.replace(/\D/g,"").slice(-10)+"?text="+encodeURIComponent("Dear "+rc.c.name+", we have received "+inr(rc.amt)+" ("+rc.rno+"). Balance pending: "+inr(rc.after)+". Thank you. – "+S.name)}>WhatsApp</a>}</div>
  <div className="doc"><Head S={S} title="PAYMENT RECEIPT" sub={rc.rno+" · "+dmy(rc.date)}/>
   <div className="cust"><div><small>Received from</small><b>{rc.c.name}</b></div><div style={{textAlign:"right"}}><small>Mode</small><b>{rc.mode}{rc.ref?" · "+rc.ref:""}</b></div></div>
   <table><tbody><tr><td>Amount received</td><td style={{textAlign:"right"}}><b style={{fontSize:22}}>{inr(rc.amt)}</b></td></tr></tbody></table>
   <table style={{marginTop:10}}><thead><tr><th>Against bill</th><th style={{textAlign:"right"}}>Bill total</th><th style={{textAlign:"right"}}>Received now</th><th style={{textAlign:"right"}}>Balance of bill</th></tr></thead><tbody>
    {rc.parts.map((p:any)=><tr key={p.no}><td>{p.no}</td><td style={{textAlign:"right"}}>{inr(p.total)}</td><td style={{textAlign:"right"}}>{inr(p.a)}</td><td style={{textAlign:"right"}}>{inr(p.after)}</td></tr>)}
    <tr><td colSpan={3}><b>Total balance still due from {rc.c.name}</b></td><td style={{textAlign:"right"}}><b>{inr(rc.after)}</b></td></tr></tbody></table>
   <p className="terms">Thank you for your payment. {S.bank}</p></div></>;

 // ---------- statement (print)
 if(cur&&st){const L=ledger(cur);return<><div className="row noprint"><button className="btn g" onClick={()=>setSt(false)}>← Back to ledger</button><button className="btn" onClick={()=>{logEvent("printed","statement of "+cur.name,"share");window.print()}}>Print statement</button></div>
  <div className="doc stm"><style>{".stm th,.stm td{padding:7px 6px!important;font-size:12.5px}.stm td:first-child{white-space:nowrap}.stm table{width:calc(100% - 68px)!important}"}</style><Head S={S} title="STATEMENT OF ACCOUNT" sub={"As on "+dmy(td)}/>
   <div className="cust"><div><small>Customer</small><b>{cur.name}</b>{cur.phone&&<div className="spec">{cur.phone}</div>}</div><div style={{textAlign:"right"}}><small>Balance due</small><b>{inr(cur.bal)}</b></div></div>
   <table><thead><tr><th>Date</th><th>Particulars</th><th style={{textAlign:"right"}}>Billed (Dr)</th><th style={{textAlign:"right"}}>Received (Cr)</th><th style={{textAlign:"right"}}>Balance</th></tr></thead><tbody>
    {L.map((r:any,i:number)=><tr key={i}><td>{dmy(r.d)}</td><td>{r.t}</td><td style={{textAlign:"right"}}>{r.dr?inr(r.dr):""}</td><td style={{textAlign:"right"}}>{r.cr?inr(r.cr):""}</td><td style={{textAlign:"right"}}>{inr(r.run)}</td></tr>)}
    <tr><td colSpan={2}><b>Total</b></td><td style={{textAlign:"right"}}><b>{inr(cur.total)}</b></td><td style={{textAlign:"right"}}><b>{inr(cur.paid)}</b></td><td style={{textAlign:"right"}}><b>{inr(cur.bal)}</b></td></tr></tbody></table>
   <h3 style={{margin:"16px 34px 6px"}}>Pending bills</h3><table><thead><tr><th>Bill</th><th>Date</th><th>Due</th><th style={{textAlign:"right"}}>Total</th><th style={{textAlign:"right"}}>Received</th><th style={{textAlign:"right"}}>Balance</th></tr></thead><tbody>
    {cur.bills.filter((b:any)=>b.bal>0.5).map((b:any)=><tr key={b.o.id}><td>{b.o.no}</td><td>{dmy(b.date)}</td><td>{dmy(b.due)}</td><td style={{textAlign:"right"}}>{inr(b.total)}</td><td style={{textAlign:"right"}}>{inr(b.paid)}</td><td style={{textAlign:"right"}}>{inr(b.bal)}</td></tr>)}</tbody></table>
   <p className="terms">{S.bank}</p></div></>}

 // ---------- one customer's ledger
 if(cur){const L=ledger(cur);return<><div className="row"><button className="btn g" onClick={()=>setSel("")}>← All customers</button><div className="sp"/>
   {cur.bal>0.5&&cur.phone&&<a className="btn g" style={{textDecoration:"none"}} target="_blank" href={wa(cur)}>WhatsApp reminder</a>}
   <button className="btn g" onClick={()=>setSt(true)}>Print statement</button>
   <button className="btn g" onClick={()=>dl(cur.name+"-ledger.csv","Date,Particulars,Billed,Received,Balance\n"+L.map((r:any)=>[r.d,r.t,r.dr||"",r.cr||"",r.run].map(csv).join(",")).join("\n"))}>Export CSV</button>
   {cur.bal>0.5&&<button className="btn" onClick={()=>openPay(cur.key)}>+ Receive payment</button>}</div>
  <h1 style={{marginTop:0}}>{cur.name}</h1><p className="spec" style={{marginTop:-8}}>{cur.phone}{cur.site?" · "+cur.site:""}</p>
  <div className="grid"><Tile a="Billed" b={inr(cur.total)} c="#1f7a85"/><Tile a="Received" b={inr(cur.paid)} c="#2f9e44"/><Tile a="Balance due" b={inr(cur.bal)} c={cur.bal>0.5?"#c0392b":"#2f9e44"}/></div>
  <div className="card"><h3>Against each bill</h3><div style={{overflowX:"auto"}}><table><thead><tr><th>Bill</th><th>Date</th><th>Due date</th><th style={{textAlign:"right"}}>Total</th><th style={{textAlign:"right"}}>Received</th><th style={{textAlign:"right"}}>Balance</th><th>Status</th><th></th></tr></thead><tbody>
   {cur.bills.map((b:any)=><tr key={b.o.id}><td><b>{b.o.no}</b><div className="spec">{b.o.site}</div></td><td>{dmy(b.date)}</td><td><input type="date" value={b.due} style={{width:140}} onChange={e=>setDue(b.o.id,e.target.value)}/></td><td style={{textAlign:"right"}}>{inr(b.total)}</td><td style={{textAlign:"right"}}>{inr(b.paid)}</td><td style={{textAlign:"right"}}><b style={{color:b.bal>0.5?"#c0392b":"#1e7a38"}}>{inr(b.bal)}</b></td>
    <td>{b.bal<=0.5?<span className="tag" style={{color:"#1e7a38"}}>Paid</span>:b.over>0?<span className="tag" style={{color:"#c0392b"}}>{b.over} days overdue</span>:<span className="tag">{b.paid>0?"Part paid":"Unpaid"}</span>}</td>
    <td>{b.bal>0.5&&<button className="btn s" onClick={()=>openPay(cur.key,b.o.id)}>Receive</button>}</td></tr>)}</tbody></table></div></div>
  <div className="card"><h3>Ledger</h3><div style={{overflowX:"auto"}}><table><thead><tr><th>Date</th><th>Particulars</th><th style={{textAlign:"right"}}>Billed (Dr)</th><th style={{textAlign:"right"}}>Received (Cr)</th><th style={{textAlign:"right"}}>Balance</th><th></th></tr></thead><tbody>
   {L.map((r:any,i:number)=><tr key={i} style={r.rv?{opacity:.55,textDecoration:r.cr>0?"line-through":"none"}:undefined}><td>{dmy(r.d)}</td><td>{r.t}</td><td style={{textAlign:"right"}}>{r.dr?inr(r.dr):""}</td><td style={{textAlign:"right"}}>{r.cr?inr(r.cr):""}</td><td style={{textAlign:"right"}}>{inr(r.run)}</td>
    <td style={{whiteSpace:"nowrap"}}>{r.k===1&&r.cr>0&&!r.rv&&<><button className="btn s g" onClick={()=>{const pp=r.o.pay[r.i];setRc({rno:pp.rno||"Payment",date:pp.date,mode:pp.mode,ref:pp.ref,c:cur,amt:pp.amt,parts:[{no:r.o.no,total:r.o.total,a:pp.amt,after:r2(r.o.total-sum(r.o.pay.slice(0,r.i+1),(z:Pay)=>z.amt))}],after:r2(r.o.total-sum(r.o.pay.slice(0,r.i+1),(z:Pay)=>z.amt))})}}>Receipt</button> <button className="btn s r" onClick={()=>setRv({o:r.o,i:r.i,reason:""})}>Reverse</button></>}</td></tr>)}</tbody></table></div>
   <p className="spec">A wrong payment is never deleted: “Reverse” adds an equal negative entry with the reason, so the history stays complete.</p></div>
  {modals()}</>}

 // ---------- main page
 function modals(){return<>
  {f&&(()=>{const c=custs.find(x=>x.key===f.cust),open=c?c.bills.filter(b=>b.bal>0.5):[],pl=plan();return<div className="ov" onClick={()=>setF(null)}><div className="modal" style={{width:520}} onClick={e=>e.stopPropagation()}><h3>Receive payment</h3>
   <div><label>Customer</label><select value={f.cust} onChange={e=>{const k=e.target.value,cc=custs.find(x=>x.key===k);setErr("");setF({...f,cust:k,bill:"auto",amt:cc?String(r2(cc.bal)):""})}}><option value="">Select…</option>{owing.map(x=><option key={x.key} value={x.key}>{x.name} — owes {inr(x.bal)}</option>)}</select></div>
   {c&&<div style={{marginTop:10}}><label>Apply to</label><select value={f.bill} onChange={e=>{const v=e.target.value;setErr("");setF({...f,bill:v,amt:v==="auto"?String(r2(sum(open,b=>b.bal))):String(open.find(b=>b.o.id===v)?.bal||"")})}}><option value="auto">Oldest bills first (all pending bills)</option>{open.map(b=><option key={b.o.id} value={b.o.id}>{b.o.no} — balance {inr(b.bal)}{b.over>0?" ("+b.over+" days overdue)":""}</option>)}</select></div>}
   <div className="f" style={{marginTop:10}}><div><label>Amount received (₹)</label><input type="number" autoFocus value={f.amt} onChange={e=>setF({...f,amt:e.target.value})}/></div><div><label>Date received</label><input type="date" max={td} value={f.date} onChange={e=>setF({...f,date:e.target.value})}/></div></div>
   <div className="f" style={{marginTop:10}}><div><label>Mode</label><select value={f.mode} onChange={e=>setF({...f,mode:e.target.value})}>{MODES.map(m=><option key={m}>{m}</option>)}</select></div><div><label>Reference (UTR / cheque no.)</label><input value={f.ref} onChange={e=>setF({...f,ref:e.target.value})}/></div></div>
   <div style={{marginTop:10}}><label>Note</label><input value={f.note} placeholder="Advance, part payment, final settlement…" onChange={e=>setF({...f,note:e.target.value})}/></div>
   {pl.length>0&&<div className="spec" style={{marginTop:10}}>This will be applied as: {pl.map((x:any)=><div key={x.b.o.id}><b>{x.b.o.no}</b>: {inr(x.a)} (balance after {inr(r2(x.b.bal-x.a))})</div>)}</div>}
   {err&&<div style={{background:"#fdecea",color:"#a32517",padding:"8px 10px",borderRadius:4,marginTop:10}}>{err}</div>}
   <div className="row" style={{marginTop:14}}><button className="btn" onClick={savePay}>Save &amp; make receipt</button><button className="btn g" onClick={()=>setF(null)}>Cancel</button></div></div></div>})()}
  {rv&&<div className="ov" onClick={()=>setRv(null)}><div className="modal" onClick={e=>e.stopPropagation()}><h3>Reverse this payment?</h3><p className="spec">{inr(rv.o.pay[rv.i].amt)} on {dmy(rv.o.pay[rv.i].date)} against {rv.o.no}. The bill's balance goes back up. The original stays in the ledger, struck through.</p>
   <label>Reason (required)</label><input autoFocus value={rv.reason} placeholder="Cheque bounced, wrong customer, duplicate entry…" onChange={e=>setRv({...rv,reason:e.target.value})}/><div className="row" style={{marginTop:14}}><button className="btn r" disabled={!rv.reason.trim()} onClick={doReverse}>Reverse payment</button><button className="btn g" onClick={()=>setRv(null)}>Cancel</button></div></div></div>}</>}

 const rec=O.flatMap(o=>o.pay.map((p:Pay,i:number)=>({o,p,i}))).filter(x=>match(x.o.name+x.o.no+(x.p.rno||"")+(x.p.ref||""))).sort((a,b)=>(b.p.date||"").localeCompare(a.p.date||""));
 const list=bills.filter(b=>(showPaid||b.bal>0.5)&&match(b.o.name+b.o.no+(b.o.site||"")));
 return<><div className="row"><h1 style={{margin:0}}>Collections</h1><div className="sp"/><button className="btn g" onClick={()=>dl("outstanding-"+td+".csv","Customer,Phone,Bill,Bill date,Due date,Total,Received,Balance,Days overdue\n"+bills.filter(b=>b.bal>0.5).map(b=>[b.o.name,b.o.phone,b.o.no,b.date,b.due,b.total,b.paid,b.bal,b.over].map(csv).join(",")).join("\n"))}>Export outstanding (CSV)</button><button className="btn" onClick={()=>openPay("")}>+ Receive payment</button></div>
  <p className="spec" style={{marginTop:-6}}>Every bill is an order. Record each payment against the bill it settles; the customer ledger and statement are built from these entries.</p>
  <div className="grid"><Tile a="Total to collect" b={inr(totalDue)} c="#c0392b"/><Tile a="Overdue (past due date)" b={inr(overdue)} c="#e8590c"/><Tile a="Customers owing" b={String(owing.length)} c="#1f7a85"/><Tile a="Collected this month" b={inr(collected)} c="#2f9e44"/></div>
  <div className="row" style={{marginTop:14}}><div className="chips" style={{margin:0}}><Chip id="cust" t="Who owes"/><Chip id="bills" t="All bills"/><Chip id="rec" t="Receipts"/></div><div className="sp"/><input style={{maxWidth:240}} placeholder="Search customer, bill, receipt…" value={q} onChange={e=>setQ(e.target.value)}/></div>
  {view==="cust"&&<div className="card"><div style={{overflowX:"auto"}}><table><thead><tr><th>Customer</th><th style={{textAlign:"right"}}>Billed</th><th style={{textAlign:"right"}}>Received</th><th style={{textAlign:"right"}}>Owes</th><th>Oldest bill</th><th>Status</th><th></th></tr></thead><tbody>
   {custs.filter(c=>match(c.name+c.phone+c.site)).sort((a,b)=>b.bal-a.bal).map(c=><tr key={c.key}><td><a style={{cursor:"pointer",fontWeight:600}} onClick={()=>setSel(c.key)}>{c.name}</a><div className="spec">{c.bills.length} bill{c.bills.length>1?"s":""}{c.phone?" · "+c.phone:""}</div></td><td style={{textAlign:"right"}}>{inr(c.total)}</td><td style={{textAlign:"right"}}>{inr(c.paid)}</td><td style={{textAlign:"right"}}><b style={{color:c.bal>0.5?"#c0392b":"#1e7a38"}}>{inr(c.bal)}</b></td><td>{c.bal>0.5?dmy(c.oldest):"–"}</td>
    <td>{c.bal<=0.5?<span className="tag" style={{color:"#1e7a38"}}>Settled</span>:c.over>0?<span className="tag" style={{color:"#c0392b"}}>{c.over} days overdue</span>:<span className="tag">Pending</span>}</td>
    <td style={{whiteSpace:"nowrap"}}><button className="btn s g" onClick={()=>setSel(c.key)}>Ledger</button> {c.bal>0.5&&<button className="btn s" onClick={()=>openPay(c.key)}>Receive</button>} {c.bal>0.5&&c.phone&&<a className="btn s g" style={{textDecoration:"none"}} target="_blank" href={wa(c)}>Remind</a>}</td></tr>)}</tbody></table></div>{!custs.length&&<p className="spec">No bills yet. Bills appear here when a quotation is converted to an order.</p>}</div>}
  {view==="bills"&&<div className="card"><label><input type="checkbox" checked={showPaid} onChange={e=>setShowPaid(e.target.checked)}/> Show fully paid bills</label><div style={{overflowX:"auto"}}><table><thead><tr><th>Bill</th><th>Customer</th><th>Date</th><th>Due</th><th style={{textAlign:"right"}}>Total</th><th style={{textAlign:"right"}}>Received</th><th style={{textAlign:"right"}}>Balance</th><th>Status</th><th></th></tr></thead><tbody>
   {list.map(b=><tr key={b.o.id}><td><b>{b.o.no}</b></td><td><a style={{cursor:"pointer"}} onClick={()=>{setView("cust");setSel(b.key)}}>{b.o.name}</a><div className="spec">{b.o.site}</div></td><td>{dmy(b.date)}</td><td>{dmy(b.due)}</td><td style={{textAlign:"right"}}>{inr(b.total)}</td><td style={{textAlign:"right"}}>{inr(b.paid)}</td><td style={{textAlign:"right"}}><b style={{color:b.bal>0.5?"#c0392b":"#1e7a38"}}>{inr(b.bal)}</b></td>
    <td>{b.bal<=0.5?<span className="tag" style={{color:"#1e7a38"}}>Paid</span>:b.over>0?<span className="tag" style={{color:"#c0392b"}}>{b.over}d overdue</span>:<span className="tag">{b.paid>0?"Part paid":"Unpaid"}</span>}</td><td>{b.bal>0.5&&<button className="btn s" onClick={()=>openPay(b.key,b.o.id)}>Receive</button>}</td></tr>)}</tbody></table></div>{!list.length&&<p className="spec">Nothing pending.</p>}</div>}
  {view==="rec"&&<div className="card"><div style={{overflowX:"auto"}}><table><thead><tr><th>Date</th><th>Receipt</th><th>Customer</th><th>Bill</th><th>Mode</th><th>Reference</th><th style={{textAlign:"right"}}>Amount</th><th>Note</th></tr></thead><tbody>
   {rec.map((x,j)=><tr key={j} style={x.p.rv&&x.p.amt>0?{opacity:.55,textDecoration:"line-through"}:undefined}><td>{dmy(x.p.date)}</td><td>{x.p.rno||"–"}</td><td>{x.o.name}</td><td>{x.o.no}</td><td>{x.p.mode}</td><td>{x.p.ref||""}</td><td style={{textAlign:"right"}}><b style={{color:x.p.amt<0?"#c0392b":undefined}}>{inr(x.p.amt)}</b></td><td className="spec">{x.p.note}</td></tr>)}</tbody></table></div>{!rec.length&&<p className="spec">No receipts yet.</p>}</div>}
  {modals()}</>;
}
