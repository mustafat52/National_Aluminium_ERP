"use client";
import {useState} from "react";
import {IS as IT} from "./lib/stages";
import {fmtSize} from "./lib/dim";
import {unitKind,unitLabel,fmtQty} from "./lib/uqc";
/** Orders & payments: a plain list of orders, and one plain page per order. */
const inr=(n:number)=>"₹"+Math.round(n).toLocaleString("en-IN");
const paidOf=(o:any)=>(o.pay||[]).reduce((s:number,p:any)=>s+p.amt,0);
const CSS=`.pl td.r,.pl th.r{text-align:right}.pl.kv td{padding:6px 10px;border-bottom:1px solid #e3e9ec}.pl.kv{max-width:420px}.kvr{max-width:420px}.kvr div{display:flex;justify-content:space-between;padding:7px 4px;border-bottom:1px solid #e3e9ec;font-size:14px}.kvr b{font-weight:600}.kvr .bal{border-bottom:0;font-size:16px}.kvr .bal b{font-weight:700;color:#13222a}`;

export default function Orders({O,setO,S,STAGES,qOf,sel,onSel,open,setOpen,onPay,go}:any){
 const[q,setQ]=useState(""),[showDone,setShowDone]=useState(false),[cf,setCf]=useState<number|null>(null);
 const o=open?O.find((x:any)=>x.id===sel):null;
 if(o){
  const paid=paidOf(o),bal=o.total-paid,st=o.stage||0,L=o.lines||[],upd=(p:any)=>setO(O.map((x:any)=>x.id===o.id?{...x,...p}:x));
  return<><style>{CSS}</style>
   <div className="row"><button className="btn g" onClick={()=>setOpen(false)}>← All orders</button></div>
   <h1 style={{marginBottom:2}}>{o.no} · {o.name}</h1>
   <p className="spec" style={{marginTop:0}}>{[o.site,o.phone,qOf(o)&&"Quotation "+qOf(o)].filter(Boolean).join(" · ")}</p>
   <div className="card"><h3>Amount</h3><div className="kvr"><div><span>Order total</span><b>{inr(o.total)}</b></div><div><span>Received</span><b>{inr(paid)}</b></div><div className="bal"><span>Balance to receive</span><b>{inr(bal)}</b></div></div></div>
   <div className="card"><h3>Order status</h3><div className="row" style={{margin:0}}>
    <select style={{maxWidth:260}} value={st} onChange={e=>{const v=+e.target.value;if(v!==st)setCf(v)}}>{STAGES.map((s:string,i:number)=><option key={s} value={i}>{i+1}. {s}</option>)}</select>
    {STAGES[st+1]&&<button className="btn s" onClick={()=>setCf(st+1)}>Move to {STAGES[st+1]}</button>}</div></div>
   {L.length>0&&<div className="card"><h3>Items</h3><div style={{overflowX:"auto"}}><table className="pl"><thead><tr><th>#</th><th>Item</th><th>Size</th><th>Qty</th><th>Stage</th></tr></thead><tbody>
    {L.map((l:any,i:number)=><tr key={i}><td>{i+1}</td><td>{l.name}{l.loc?<div className="spec">{l.loc}</div>:null}{l.desc?<div className="spec">{l.desc}</div>:null}</td><td>{l.cp&&unitKind(l.unit)==="measure"?unitLabel(l.unit):o.dim==="kg"&&!l.cp?(l.wt||0)+" kg":l.w>0&&l.h>0?fmtSize(l.w,l.h,o.dim==="kg"?"in":o.dim):l.cp?unitLabel(l.unit):"–"}</td><td>{l.cp&&unitKind(l.unit)==="measure"?fmtQty(l.unit,l.qty):l.qty}</td><td>{IT[(o.ist||[])[i]||0]}</td></tr>)}</tbody></table></div>
    <p className="spec">Item stages are changed on the Production board.</p></div>}
   <div className="card"><div className="row" style={{marginTop:0}}><h3 style={{margin:0}}>Payments</h3><div className="sp"/>
    {bal>0.5&&o.phone&&<a className="btn s g" style={{textDecoration:"none"}} target="_blank" href={"https://wa.me/91"+o.phone.replace(/\D/g,"").slice(-10)+"?text="+encodeURIComponent("Dear "+o.name+", a gentle reminder: "+inr(bal)+" is pending on "+o.no+". – "+S.name)}>WhatsApp reminder</a>}
    <button className="btn s g" onClick={()=>go("col")}>Full ledger</button>
    <button className="btn s" onClick={()=>onPay(o.id)}>+ Record payment</button></div>
    <table className="pl"><thead><tr><th>Date</th><th>Receipt</th><th>Mode</th><th>Note</th><th className="r">Amount</th></tr></thead><tbody>
     {(o.pay||[]).map((p:any,i:number)=><tr key={i}><td>{p.date}</td><td>{p.rno||"–"}</td><td>{p.mode}</td><td>{p.note}</td><td className="r">{inr(p.amt)}</td></tr>)}
     <tr><td colSpan={4}><b>Balance</b></td><td className="r"><b>{inr(bal)}</b></td></tr></tbody></table>
    {!(o.pay||[]).length&&<p className="spec">No payments recorded yet.</p>}</div>
   {cf!==null&&(()=>{const skip=cf-st;return<div className="ov" onClick={()=>setCf(null)}><div className="modal" style={{width:470}} onClick={e=>e.stopPropagation()}>
    <h3>Move this order to {STAGES[cf]}?</h3><p style={{margin:"4px 0 12px"}}><b>{o.no} · {o.name}</b></p>
    <div style={{fontSize:17,padding:"10px 12px",background:"#f1f5f6",borderRadius:6}}>{STAGES[st]} &nbsp;→&nbsp; <b>{STAGES[cf]}</b></div>
    {skip>1&&<div style={{marginTop:10,background:"#fff4e5",border:"1px solid #e8a33d",padding:"8px 10px",borderRadius:4}}><b>This skips {skip-1} stage{skip>2?"s":""}</b> ({STAGES.slice(st+1,cf).join(", ")}). Only continue if that work is already done.</div>}
    {skip<0&&<div style={{marginTop:10,background:"#fff4e5",border:"1px solid #e8a33d",padding:"8px 10px",borderRadius:4}}><b>This moves the order back</b> to an earlier stage.</div>}
    {cf>=6&&bal>0.5&&<div style={{marginTop:10,background:"#fdecea",border:"1px solid #e08a82",color:"#a32517",padding:"8px 10px",borderRadius:4}}><b>{inr(bal)} is still unpaid</b> on this order.</div>}
    <div className="row" style={{marginTop:16}}><button className="btn" autoFocus onClick={()=>{upd({stage:cf});setCf(null)}}>Yes, move to {STAGES[cf]}</button><button className="btn g" onClick={()=>setCf(null)}>Cancel</button></div></div></div>})()}</>}

 const ql=q.trim().toLowerCase(),isDone=(x:any)=>(x.stage||0)>=9&&x.total-paidOf(x)<=0.5;
 const list=[...O].reverse().filter((x:any)=>(showDone||!isDone(x))&&(!ql||[x.no,qOf(x),x.name,x.phone,x.site].join(" ").toLowerCase().includes(ql)));
 return<><style>{CSS}</style><div className="row"><h1 style={{margin:0}}>Orders &amp; payments</h1><div className="sp"/><input style={{maxWidth:260}} placeholder="Search order, customer, phone…" value={q} onChange={e=>setQ(e.target.value)}/></div>
  {!O.length&&<div className="card">Accept a quotation, then use “Start work” to create the order.</div>}
  {O.length>0&&<div className="card"><label style={{display:"block",marginBottom:8}}><input type="checkbox" checked={showDone} onChange={e=>setShowDone(e.target.checked)}/> Show completed and fully paid orders</label>
   <div style={{overflowX:"auto"}}><table className="pl"><thead><tr><th>Order</th><th>Customer</th><th className="r">Total</th><th className="r">Received</th><th className="r">Balance</th><th>Status</th><th></th></tr></thead><tbody>
   {list.map((x:any)=>{const p=paidOf(x),b=x.total-p;return<tr key={x.id}><td><b>{x.no}</b></td><td>{x.name}<div className="spec">{[x.site,x.phone].filter(Boolean).join(" · ")}</div></td><td className="r">{inr(x.total)}</td><td className="r">{inr(p)}</td><td className="r"><b style={{color:b>0.5?"#c0392b":undefined}}>{inr(b)}</b></td><td>{STAGES[x.stage||0]}</td><td><button className="btn s" onClick={()=>{onSel(x.id);setOpen(true)}}>Open</button></td></tr>})}</tbody></table></div>
   {!list.length&&<p className="spec">No orders match.</p>}</div>}</>;
}
