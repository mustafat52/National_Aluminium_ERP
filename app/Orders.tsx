"use client";
import {useState} from "react";
/** Orders & payments: a plain list of orders, and one plain page per order. */
const inr=(n:number)=>"₹"+Math.round(n).toLocaleString("en-IN");
const IT=["Pending","Cutting","Fabrication","Glazing","QC","Ready","Dispatched","Installed"];
const paidOf=(o:any)=>(o.pay||[]).reduce((s:number,p:any)=>s+p.amt,0);
const CSS=`.pl td.r,.pl th.r{text-align:right}.pl.kv td{padding:6px 10px;border-bottom:1px solid #e3e9ec}.pl.kv{max-width:420px}.pl.kv td,.pl.kv tr:last-child td{font:14px/1.4 inherit!important;font-family:inherit!important;font-size:14px!important}`;

export default function Orders({O,setO,S,STAGES,qOf,sel,onSel,open,setOpen,onPay,go}:any){
 const[q,setQ]=useState(""),[showDone,setShowDone]=useState(false);
 const o=open?O.find((x:any)=>x.id===sel):null;
 if(o){
  const paid=paidOf(o),bal=o.total-paid,st=o.stage||0,L=o.lines||[],upd=(p:any)=>setO(O.map((x:any)=>x.id===o.id?{...x,...p}:x));
  return<><style>{CSS}</style>
   <div className="row"><button className="btn g" onClick={()=>setOpen(false)}>← All orders</button></div>
   <h1 style={{marginBottom:2}}>{o.no} · {o.name}</h1>
   <p className="spec" style={{marginTop:0}}>{[o.site,o.phone,qOf(o)&&"Quotation "+qOf(o)].filter(Boolean).join(" · ")}</p>
   <div className="card"><h3>Amount</h3><table className="pl kv"><tbody>
    <tr><td>Order total</td><td className="r">{inr(o.total)}</td></tr>
    <tr><td>Received</td><td className="r">{inr(paid)}</td></tr>
    <tr><td><b>Balance to receive</b></td><td className="r"><b>{inr(bal)}</b></td></tr></tbody></table></div>
   <div className="card"><h3>Order status</h3><div className="row" style={{margin:0}}>
    <select style={{maxWidth:260}} value={st} onChange={e=>upd({stage:+e.target.value})}>{STAGES.map((s:string,i:number)=><option key={s} value={i}>{i+1}. {s}</option>)}</select>
    {STAGES[st+1]&&<button className="btn s" onClick={()=>upd({stage:st+1})}>Move to {STAGES[st+1]}</button>}</div></div>
   {L.length>0&&<div className="card"><h3>Items</h3><div style={{overflowX:"auto"}}><table className="pl"><thead><tr><th>#</th><th>Item</th><th>Size</th><th>Qty</th><th>Stage</th></tr></thead><tbody>
    {L.map((l:any,i:number)=><tr key={i}><td>{i+1}</td><td>{l.name}{l.loc?<div className="spec">{l.loc}</div>:null}</td><td>{l.w} × {l.h} {o.dim||"in"}</td><td>{l.qty}</td><td>{IT[(o.ist||[])[i]||0]}</td></tr>)}</tbody></table></div>
    <p className="spec">Item stages are changed on the Production board.</p></div>}
   <div className="card"><div className="row" style={{marginTop:0}}><h3 style={{margin:0}}>Payments</h3><div className="sp"/>
    {bal>0.5&&o.phone&&<a className="btn s g" style={{textDecoration:"none"}} target="_blank" href={"https://wa.me/91"+o.phone.replace(/\D/g,"").slice(-10)+"?text="+encodeURIComponent("Dear "+o.name+", a gentle reminder: "+inr(bal)+" is pending on "+o.no+". – "+S.name)}>WhatsApp reminder</a>}
    <button className="btn s g" onClick={()=>go("col")}>Full ledger</button>
    <button className="btn s" onClick={()=>onPay(o.id)}>+ Record payment</button></div>
    <table className="pl"><thead><tr><th>Date</th><th>Receipt</th><th>Mode</th><th>Note</th><th className="r">Amount</th></tr></thead><tbody>
     {(o.pay||[]).map((p:any,i:number)=><tr key={i}><td>{p.date}</td><td>{p.rno||"–"}</td><td>{p.mode}</td><td>{p.note}</td><td className="r">{inr(p.amt)}</td></tr>)}
     <tr><td colSpan={4}><b>Balance</b></td><td className="r"><b>{inr(bal)}</b></td></tr></tbody></table>
    {!(o.pay||[]).length&&<p className="spec">No payments recorded yet.</p>}</div></>}

 const ql=q.trim().toLowerCase(),isDone=(x:any)=>(x.stage||0)>=10&&x.total-paidOf(x)<=0.5;
 const list=[...O].reverse().filter((x:any)=>(showDone||!isDone(x))&&(!ql||[x.no,qOf(x),x.name,x.phone,x.site].join(" ").toLowerCase().includes(ql)));
 return<><style>{CSS}</style><div className="row"><h1 style={{margin:0}}>Orders &amp; payments</h1><div className="sp"/><input style={{maxWidth:260}} placeholder="Search order, customer, phone…" value={q} onChange={e=>setQ(e.target.value)}/></div>
  {!O.length&&<div className="card">Accept a quotation, then use “Start work” to create the order.</div>}
  {O.length>0&&<div className="card"><label style={{display:"block",marginBottom:8}}><input type="checkbox" checked={showDone} onChange={e=>setShowDone(e.target.checked)}/> Show completed and fully paid orders</label>
   <div style={{overflowX:"auto"}}><table className="pl"><thead><tr><th>Order</th><th>Customer</th><th className="r">Total</th><th className="r">Received</th><th className="r">Balance</th><th>Status</th><th></th></tr></thead><tbody>
   {list.map((x:any)=>{const p=paidOf(x),b=x.total-p;return<tr key={x.id}><td><b>{x.no}</b></td><td>{x.name}<div className="spec">{[x.site,x.phone].filter(Boolean).join(" · ")}</div></td><td className="r">{inr(x.total)}</td><td className="r">{inr(p)}</td><td className="r"><b style={{color:b>0.5?"#c0392b":undefined}}>{inr(b)}</b></td><td>{STAGES[x.stage||0]}</td><td><button className="btn s" onClick={()=>{onSel(x.id);setOpen(true)}}>Open</button></td></tr>})}</tbody></table></div>
   {!list.length&&<p className="spec">No orders match.</p>}</div>}</>;
}
