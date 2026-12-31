"use client";
import {useState} from "react";
import {useCloudDoc} from "./lib/useCloud";
import {useFirmList,useFirm} from "./lib/firm";
import {Head,XS,CATS} from "./Accounts";
import {logEvent} from "./lib/activity";
import {paidAmt,balOf,r2} from "./lib/vendorcalc";
/** Vendors: a profile for each supplier, every bill they sent (what we got, bill by bill), what we still owe, payments, and a way to clear the balance.
 *  Bills live in the expense log (so Reports and the Expenses page stay right); profiles live in one shared document, so no database change is needed. */
type V={id:string;name:string;phone:string;gst:string;addr:string;supplies:string;days:number;notes:string};
const inr=(n:number)=>(n<0?"−":"")+"₹"+Math.abs(Math.round(n)).toLocaleString("en-IN");
const today=()=>new Date().toISOString().slice(0,10);
const dmy=(d:string)=>d?d.split("-").reverse().join("-"):"–";
const days=(a:string,b:string)=>Math.round((new Date(b).getTime()-new Date(a).getTime())/86400000);
const addDays=(d:string,n:number)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};
const sum=(a:any[],f:(x:any)=>number)=>a.reduce((s,x)=>s+f(x),0);
const uid=()=>Math.random().toString(36).slice(2,9);
const norm=(s:string)=>(s||"").trim().toLowerCase();
const csv=(v:any)=>'"'+String(v??"").replace(/"/g,'""')+'"';
const dl=(n:string,t:string)=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/csv"}));a.download=n;a.click()};
const MODES=["Bank transfer","UPI","Cash","Cheque"];
const itemsText=(x:any)=>x.items&&x.items.length?x.items.map((i:any)=>i.d+(i.q?" × "+i.q+(i.u?" "+i.u:""):"")).join(", "):(x.desc||"");
const nextVno=(X:any[],firm:string)=>(firm==="national"?"PV-":"PV-"+({johar:"JT",raj:"RE"} as any)[firm]+"-")+String(Math.max(0,...X.flatMap(x=>(x.pays||[]).map((p:any)=>+((p.vno||"").replace(/\D/g,""))||0)))+1).padStart(4,"0");
const EMPTY:V={id:"",name:"",phone:"",gst:"",addr:"",supplies:"",days:30,notes:""};

export default function Vendors({S}:{S:any}){
 const[doc,setDoc]=useCloudDoc<{list:V[]}>("vendors",{list:[]});const V=doc.list||[];
 const[X,setX]=useFirmList<any>("expenses",XS);const{firm}=useFirm();
 const[sel,setSel]=useState(""),[q,setQ]=useState(""),[vf,setVf]=useState<any>(null),[bf,setBf]=useState<any>(null),[pf,setPf]=useState<any>(null),[err,setErr]=useState("");
 const[open,setOpen]=useState<string>(""),[rv,setRv]=useState<any>(null),[vc,setVc]=useState<any>(null),[st,setSt]=useState(false);
 const td=today();
 const billsOf=(v:V)=>X.filter((x:any)=>x.vid===v.id||(!x.vid&&norm(x.vendor)===norm(v.name))).map((x:any)=>{const bal=balOf(x),due=x.due||"";return{x,date:x.date,due,amt:x.amt,paid:paidAmt(x),bal,over:bal>0.5&&due&&due<td?days(due,td):0}}).sort((a:any,b:any)=>a.date.localeCompare(b.date));
 const rows=V.map(v=>{const b=billsOf(v);return{v,bills:b,amt:sum(b,z=>z.amt),paid:sum(b,z=>z.paid),bal:sum(b,z=>z.bal),over:Math.max(0,...b.map((z:any)=>z.over)),oldest:b.find((z:any)=>z.bal>0.5)?.date||""}});
 const known=new Set(V.map(v=>norm(v.name)));
 const unlinked=Array.from(new Set(X.filter((x:any)=>!x.vid&&x.vendor&&!known.has(norm(x.vendor))).map((x:any)=>(x.vendor||"").trim()))).filter(Boolean) as string[];
 const cur=rows.find(r=>r.v.id===sel);
 const owed=sum(rows,r=>Math.max(0,r.bal)),overdue=sum(rows.flatMap(r=>r.bills.filter((b:any)=>b.over>0)),(b:any)=>b.bal),owingN=rows.filter(r=>r.bal>0.5).length;
 const monthPaid=sum(X.flatMap((x:any)=>x.pays||[]).filter((p:any)=>(p.date||"").startsWith(td.slice(0,7))),(p:any)=>p.amt);
 const ql=norm(q);

 // ---- vendor profile
 const saveVendor=()=>{const n=(vf.name||"").trim();if(!n)return setErr("Enter the vendor's name.");
  if(V.some(v=>v.id!==vf.id&&norm(v.name)===norm(n)))return setErr("A vendor with this name already exists.");
  const rec:V={...vf,name:n,days:+vf.days||0,id:vf.id||uid()};
  if(vf.id){const old=V.find(v=>v.id===vf.id)!;setDoc({list:V.map(v=>v.id===vf.id?rec:v)});
   if(old.name!==n)setX(X.map((x:any)=>x.vid===vf.id||norm(x.vendor)===norm(old.name)?{...x,vendor:n,vid:vf.id}:x))}
  else setDoc({list:[...V,rec]});
  logEvent(vf.id?"changed":"created","vendor "+n,"settings");setVf(null);setErr("");if(!vf.id)setSel(rec.id)};
 const importNames=()=>{const add=unlinked.map(n=>({...EMPTY,id:uid(),name:n}));setDoc({list:[...V,...add]});logEvent("created",add.length+" vendor profiles from the expense log","settings")};

 // ---- a bill (what we got from the vendor)
 const openBill=(v:V,b?:any)=>{setErr("");setBf(b?{id:b.x.id,vid:v.id,date:b.x.date,bill:b.x.bill||"",cat:b.x.cat||CATS[0],due:b.x.due||"",items:(b.x.items&&b.x.items.length?b.x.items:[{d:b.x.desc||"",q:"",u:"",r:""}]).map((i:any)=>({...i})),extra:"",tot:b.x.items&&b.x.items.length?"":String(b.x.amt),note:b.x.note||"",paidNow:false,mode:"Cash"}
  :{vid:v.id,date:td,bill:"",cat:CATS[0],due:"",items:[{d:"",q:"",u:"",r:""}],extra:"",tot:"",note:"",paidNow:false,mode:"Cash"})};
 const billTotal=(f:any)=>{const it=r2(sum(f.items,(i:any)=>(+i.q||0)*(+i.r||0)))+(+f.extra||0);return +f.tot>0?+f.tot:r2(it)};
 const saveBill=()=>{const v=V.find(z=>z.id===bf.vid);if(!v)return;const amt=billTotal(bf),items=bf.items.filter((i:any)=>(i.d||"").trim()).map((i:any)=>({d:i.d.trim(),q:+i.q||0,u:i.u||"",r:+i.r||0}));
  if(!(amt>0))return setErr("Enter the items with quantity and rate, or type the total amount of the bill.");if(!bf.date)return setErr("Enter the bill date.");
  const due=bf.due||(v.days>0?addDays(bf.date,v.days):"");
  const row:any={cat:bf.cat,date:bf.date,vendor:v.name,vid:v.id,bill:bf.bill,due,items,desc:items.map((i:any)=>i.d).join(", ")||"Purchase",amt,note:bf.note};
  if(bf.id){setX(X.map((x:any)=>x.id===bf.id?{...x,...row,paid:balOf({...x,...row})<=0.5}:x))}
  else{const id=uid();const pays=bf.paidNow?[{id:uid(),amt,date:bf.date,mode:bf.mode,ref:"",vno:nextVno(X,firm),note:"Paid at purchase"}]:[];setX([{id,...row,paid:!!bf.paidNow,pays},...X])}
  logEvent(bf.id?"changed":"recorded","bill "+(bf.bill||"")+" "+inr(amt)+" from "+v.name,"expenses");setBf(null);setErr("")};
 const delBill=(b:any)=>{if(b.x.pays&&b.x.pays.length)return;if(!confirm("Delete this bill?"))return;setX(X.filter((x:any)=>x.id!==b.x.id));logEvent("deleted","bill "+(b.x.bill||"")+" of "+b.x.vendor,"expenses")};

 // ---- pay the vendor (one bill, oldest first, or clear the whole balance)
 const openPay=(r:any,bill?:string,clear?:boolean)=>{setErr("");const o=r.bills.filter((b:any)=>b.bal>0.5);
  setPf({vid:r.v.id,bill:bill||"auto",clear:!!clear,amt:String(bill?(r.bills.find((b:any)=>b.x.id===bill)?.bal||""):r2(sum(o,(b:any)=>b.bal))),date:td,mode:"Bank transfer",ref:"",note:clear?"Balance cleared":""})};
 const plan=()=>{if(!pf)return[];const r=rows.find(z=>z.v.id===pf.vid);if(!r)return[];const amt=+pf.amt||0,o=r.bills.filter((b:any)=>b.bal>0.5);
  if(pf.bill!=="auto"){const b=o.find((z:any)=>z.x.id===pf.bill);return b&&amt>0?[{b,a:amt}]:[]}
  let left=amt;const out:any[]=[];for(const b of o){if(left<=0)break;const a=r2(Math.min(left,b.bal));out.push({b,a});left=r2(left-a)}return out};
 const savePay=()=>{const r=rows.find(z=>z.v.id===pf.vid);if(!r)return;const amt=r2(+pf.amt||0),o=r.bills.filter((b:any)=>b.bal>0.5),owedNow=r2(sum(o,(b:any)=>b.bal));
  if(!(amt>0))return setErr("Enter the amount paid.");if(!pf.date)return setErr("Enter the payment date.");if(pf.date>td)return setErr("The date can't be in the future.");
  if(pf.bill==="auto"&&amt>owedNow+0.5)return setErr("This is "+inr(amt-owedNow)+" more than you owe "+r.v.name+" ("+inr(owedNow)+").");
  if(pf.bill!=="auto"){const b=o.find((z:any)=>z.x.id===pf.bill);if(!b)return setErr("Choose the bill.");if(amt>b.bal+0.5)return setErr("This is more than the balance of that bill ("+inr(b.bal)+").")}
  const pl=plan(),vno=nextVno(X,firm);
  setX(X.map((x:any)=>{const z=pl.find(p=>p.b.x.id===x.id);if(!z)return x;const n={...x,pays:[...(x.pays&&x.pays.length?x.pays:(x.paid?[{id:uid(),amt:x.amt,date:x.date,mode:"Earlier",ref:"",vno:"",note:"Marked paid earlier"}]:[])),{id:uid(),amt:z.a,date:pf.date,mode:pf.mode,ref:pf.ref,vno,note:pf.note||"Payment"}]};return{...n,paid:balOf(n)<=0.5}}));
  logEvent("recorded","payment "+inr(amt)+" to "+r.v.name+" "+vno,"expenses");
  setVc({vno,date:pf.date,mode:pf.mode,ref:pf.ref,note:pf.note,v:r.v,amt,parts:pl.map(z=>({no:z.b.x.bill||dmy(z.b.date),total:z.b.amt,a:z.a,after:r2(z.b.bal-z.a)})),after:r2(r.bal-amt)});setPf(null);setErr("")};
 const doReverse=()=>{if(!rv||!rv.reason.trim())return;const{x,pid}=rv,p=x.pays.find((z:any)=>z.id===pid);
  setX(X.map((y:any)=>{if(y.id!==x.id)return y;const n={...y,pays:[...y.pays.map((z:any)=>z.id===pid?{...z,rv:true}:z),{id:uid(),amt:-p.amt,date:td,mode:p.mode,ref:"",vno:"",rv:true,note:"Reversal of "+(p.vno||inr(p.amt))+": "+rv.reason.trim()}]};return{...n,paid:balOf(n)<=0.5}}));
  logEvent("reversed","payment "+inr(p.amt)+" to "+x.vendor+" ("+rv.reason.trim()+")","expenses");setRv(null)};
 const ledger=(r:any)=>{const L:any[]=[];r.bills.forEach((b:any)=>{L.push({d:b.date,k:0,t:"Bill "+(b.x.bill||"")+" – "+itemsText(b.x),dr:b.amt,cr:0});
   (b.x.pays&&b.x.pays.length?b.x.pays:(b.x.paid?[{amt:b.x.amt,date:b.x.date,mode:"Earlier",vno:"",note:"Marked paid earlier"}]:[])).forEach((p:any)=>L.push({d:p.date,k:1,t:(p.amt<0?"Reversal":"Paid "+(p.vno||""))+" ("+p.mode+(p.ref?" · "+p.ref:"")+") · bill "+(b.x.bill||dmy(b.date))+(p.amt<0?" · "+p.note:""),dr:0,cr:p.amt,rv:p.rv}))});
  L.sort((a,b)=>a.d.localeCompare(b.d)||a.k-b.k);let run=0;return L.map(z=>({...z,run:(run+=z.dr-z.cr)}))};
 const Tile=({a,b,c}:any)=><div className="stat" style={{"--c":c} as any}><small>{a}</small><b>{b}</b></div>;
 const R={textAlign:"right"} as any;
 const status=(b:any)=>b.bal<=0.5?<span className="tag" style={{color:"#1e7a38"}}>Paid</span>:b.over>0?<span className="tag" style={{color:"#c0392b"}}>{b.over} days overdue</span>:<span className="tag">{b.paid>0?"Part paid":"Unpaid"}</span>;

 // ---------- payment voucher
 if(vc)return<><div className="row noprint"><button className="btn g" onClick={()=>setVc(null)}>← Back to vendor</button><button className="btn" onClick={()=>window.print()}>Print voucher</button></div>
  <div className="doc"><Head S={S} title="PAYMENT VOUCHER" sub={vc.vno+" · "+dmy(vc.date)}/>
   <div className="cust"><div><small>Paid to</small><b>{vc.v.name}</b></div><div style={R}><small>Mode</small><b>{vc.mode}{vc.ref?" · "+vc.ref:""}</b></div></div>
   <table><tbody><tr><td>Amount paid</td><td style={R}><b style={{fontSize:22}}>{inr(vc.amt)}</b></td></tr></tbody></table>
   <table style={{marginTop:10}}><thead><tr><th>Against bill</th><th style={R}>Bill amount</th><th style={R}>Paid now</th><th style={R}>Balance of bill</th></tr></thead><tbody>
    {vc.parts.map((p:any,i:number)=><tr key={i}><td>{p.no}</td><td style={R}>{inr(p.total)}</td><td style={R}>{inr(p.a)}</td><td style={R}>{inr(p.after)}</td></tr>)}
    <tr><td colSpan={3}><b>Total still owed to {vc.v.name}</b></td><td style={R}><b>{inr(vc.after)}</b></td></tr></tbody></table>
   {vc.note&&<p className="terms">{vc.note}</p>}</div></>;

 // ---------- statement
 if(cur&&st){const L=ledger(cur);return<><div className="row noprint"><button className="btn g" onClick={()=>setSt(false)}>← Back to vendor</button><button className="btn" onClick={()=>window.print()}>Print statement</button></div>
  <div className="doc stm"><style>{".stm th,.stm td{padding:7px 6px!important;font-size:12.5px}.stm td:first-child{white-space:nowrap}.stm table{width:calc(100% - 68px)!important}"}</style><Head S={S} title="VENDOR STATEMENT" sub={"As on "+dmy(td)}/>
   <div className="cust"><div><small>Vendor</small><b>{cur.v.name}</b>{cur.v.phone&&<div className="spec">{cur.v.phone}</div>}</div><div style={R}><small>Balance owed</small><b>{inr(cur.bal)}</b></div></div>
   <table><thead><tr><th>Date</th><th>Particulars</th><th style={R}>Billed</th><th style={R}>Paid</th><th style={R}>Balance owed</th></tr></thead><tbody>
    {L.map((z:any,i:number)=><tr key={i}><td>{dmy(z.d)}</td><td>{z.t}</td><td style={R}>{z.dr?inr(z.dr):""}</td><td style={R}>{z.cr?inr(z.cr):""}</td><td style={R}>{inr(z.run)}</td></tr>)}
    <tr><td colSpan={2}><b>Total</b></td><td style={R}><b>{inr(cur.amt)}</b></td><td style={R}><b>{inr(cur.paid)}</b></td><td style={R}><b>{inr(cur.bal)}</b></td></tr></tbody></table></div></>}

 // ---------- one vendor
 if(cur){const r=cur,L=ledger(r);return<><div className="row"><button className="btn g" onClick={()=>{setSel("");setOpen("")}}>← All vendors</button><div className="sp"/>
   <button className="btn g" onClick={()=>setSt(true)}>Print statement</button>
   <button className="btn g" onClick={()=>dl(r.v.name+"-statement.csv","Date,Particulars,Billed,Paid,Balance owed\n"+L.map((z:any)=>[z.d,z.t,z.dr||"",z.cr||"",z.run].map(csv).join(",")).join("\n"))}>Export CSV</button>
   <button className="btn g" onClick={()=>{setVf({...r.v});setErr("")}}>Edit details</button>
   <button className="btn g" onClick={()=>openBill(r.v)}>+ Add bill</button>
   {r.bal>0.5&&<button className="btn r" onClick={()=>openPay(r,undefined,true)}>Clear balance ({inr(r.bal)})</button>}</div>
  <h1 style={{marginTop:0}}>{r.v.name}</h1><p className="spec" style={{marginTop:-8}}>{[r.v.phone,r.v.gst&&"GSTIN "+r.v.gst,r.v.addr].filter(Boolean).join(" · ")}</p>
  <div className="grid"><Tile a="Total purchased" b={inr(r.amt)} c="#1f7a85"/><Tile a="Paid so far" b={inr(r.paid)} c="#2f9e44"/><Tile a="We owe them" b={inr(r.bal)} c={r.bal>0.5?"#c0392b":"#2f9e44"}/></div>
  {(r.v.supplies||r.v.notes||r.v.days>0)&&<div className="card"><div className="spec">{r.v.supplies&&<div><b>Supplies:</b> {r.v.supplies}</div>}{r.v.days>0&&<div><b>Credit period:</b> {r.v.days} days</div>}{r.v.notes&&<div><b>Notes:</b> {r.v.notes}</div>}</div></div>}
  <div className="card"><h3>What we got from {r.v.name}: bill by bill</h3><div style={{overflowX:"auto"}}><table><thead><tr><th>Date</th><th>Bill no.</th><th>Items received</th><th style={R}>Amount</th><th style={R}>Paid</th><th style={R}>We owe</th><th>Due</th><th>Status</th><th></th></tr></thead><tbody>
   {r.bills.map((b:any)=>[<tr key={b.x.id}><td>{dmy(b.date)}</td><td><a style={{cursor:"pointer",fontWeight:600}} onClick={()=>setOpen(open===b.x.id?"":b.x.id)}>{b.x.bill||"(no no.)"}</a></td><td style={{maxWidth:280}}>{itemsText(b.x)}<div className="spec">{b.x.cat}</div></td><td style={R}>{inr(b.amt)}</td><td style={R}>{inr(b.paid)}</td><td style={R}><b style={{color:b.bal>0.5?"#c0392b":"#1e7a38"}}>{inr(b.bal)}</b></td><td>{dmy(b.due)}</td><td>{status(b)}</td>
    <td style={{whiteSpace:"nowrap"}}>{b.bal>0.5&&<button className="btn s" onClick={()=>openPay(r,b.x.id)}>Pay</button>} <button className="btn s g" onClick={()=>setOpen(open===b.x.id?"":b.x.id)}>{open===b.x.id?"Hide":"Details"}</button></td></tr>,
    open===b.x.id&&<tr key={b.x.id+"d"}><td colSpan={9} style={{background:"#f4f8f9"}}>
     {b.x.items&&b.x.items.length>0?<table><thead><tr><th>Item</th><th style={R}>Qty</th><th>Unit</th><th style={R}>Rate</th><th style={R}>Amount</th></tr></thead><tbody>{b.x.items.map((i:any,k:number)=><tr key={k}><td>{i.d}</td><td style={R}>{i.q||""}</td><td>{i.u}</td><td style={R}>{i.r?inr(i.r):""}</td><td style={R}>{i.q&&i.r?inr(i.q*i.r):""}</td></tr>)}</tbody></table>:<div className="spec">{b.x.desc}</div>}
     {b.x.note&&<div className="spec">Note: {b.x.note}</div>}
     <div style={{marginTop:8}}><b>Payments on this bill</b>{(b.x.pays&&b.x.pays.length)?<table><tbody>{b.x.pays.map((p:any)=><tr key={p.id} style={p.rv?{opacity:.55,textDecoration:p.amt>0?"line-through":"none"}:undefined}><td>{dmy(p.date)}</td><td>{p.vno||"–"}</td><td>{p.mode}{p.ref?" · "+p.ref:""}</td><td className="spec">{p.note}</td><td style={R}>{inr(p.amt)}</td><td>{p.amt>0&&!p.rv&&<button className="btn s r" onClick={()=>setRv({x:b.x,pid:p.id,reason:""})}>Reverse</button>}</td></tr>)}</tbody></table>:<div className="spec">{b.x.paid?"Marked as paid earlier (no payment details).":"Nothing paid yet."}</div>}</div>
     {!(b.x.pays&&b.x.pays.length)&&<div className="row" style={{marginTop:8}}><button className="btn s g" onClick={()=>openBill(r.v,b)}>Edit bill</button><button className="btn s r" onClick={()=>delBill(b)}>Delete bill</button></div>}</td></tr>])}</tbody></table></div>
   {!r.bills.length&&<p className="spec">No bills yet. Use “+ Add bill” when this vendor sends goods or an invoice.</p>}</div>
  <div className="card"><h3>Ledger</h3><div style={{overflowX:"auto"}}><table><thead><tr><th>Date</th><th>Particulars</th><th style={R}>Billed</th><th style={R}>Paid</th><th style={R}>We owe</th></tr></thead><tbody>
   {L.map((z:any,i:number)=><tr key={i} style={z.rv&&z.cr>0?{opacity:.55,textDecoration:"line-through"}:undefined}><td>{dmy(z.d)}</td><td>{z.t}</td><td style={R}>{z.dr?inr(z.dr):""}</td><td style={R}>{z.cr?inr(z.cr):""}</td><td style={R}>{inr(z.run)}</td></tr>)}</tbody></table></div>
   <p className="spec">A wrong payment is never deleted: “Reverse” adds an equal negative entry with the reason.</p></div>{modals()}</>}

 function modals(){return<>
  {vf&&<div className="ov" onClick={()=>setVf(null)}><div className="modal" style={{width:520}} onClick={e=>e.stopPropagation()}><h3>{vf.id?"Edit vendor":"New vendor"}</h3>
   <div><label>Vendor name</label><input autoFocus value={vf.name} onChange={e=>setVf({...vf,name:e.target.value})}/></div>
   <div className="f" style={{marginTop:10}}><div><label>Phone</label><input value={vf.phone} onChange={e=>setVf({...vf,phone:e.target.value})}/></div><div><label>GSTIN</label><input value={vf.gst} onChange={e=>setVf({...vf,gst:e.target.value})}/></div></div>
   <div style={{marginTop:10}}><label>Address</label><input value={vf.addr} onChange={e=>setVf({...vf,addr:e.target.value})}/></div>
   <div className="f" style={{marginTop:10}}><div><label>What they supply</label><input placeholder="uPVC profiles, hardware, glass…" value={vf.supplies} onChange={e=>setVf({...vf,supplies:e.target.value})}/></div><div><label>Credit period (days)</label><input type="number" value={vf.days} onChange={e=>setVf({...vf,days:e.target.value})}/></div></div>
   <div style={{marginTop:10}}><label>Notes</label><input value={vf.notes} onChange={e=>setVf({...vf,notes:e.target.value})}/></div>
   {err&&<div style={{background:"#fdecea",color:"#a32517",padding:"8px 10px",borderRadius:4,marginTop:10}}>{err}</div>}
   <div className="row" style={{marginTop:14}}><button className="btn" onClick={saveVendor}>Save vendor</button><button className="btn g" onClick={()=>setVf(null)}>Cancel</button></div></div></div>}
  {bf&&(()=>{const upd=(i:number,p:any)=>setBf({...bf,items:bf.items.map((z:any,j:number)=>j===i?{...z,...p}:z)});return<div className="ov" onClick={()=>setBf(null)}><div className="modal" style={{width:720,maxHeight:"90vh",overflowY:"auto"}} onClick={e=>e.stopPropagation()}><h3>{bf.id?"Edit bill":"Add bill"} · {V.find(v=>v.id===bf.vid)?.name}</h3>
   <div className="f"><div><label>Bill date</label><input type="date" max={td} value={bf.date} onChange={e=>setBf({...bf,date:e.target.value})}/></div><div><label>Vendor's bill no.</label><input value={bf.bill} onChange={e=>setBf({...bf,bill:e.target.value})}/></div><div><label>Type</label><select value={bf.cat} onChange={e=>setBf({...bf,cat:e.target.value})}>{CATS.map(c=><option key={c}>{c}</option>)}</select></div><div><label>Due date (blank = credit period)</label><input type="date" value={bf.due} onChange={e=>setBf({...bf,due:e.target.value})}/></div></div>
   <label style={{marginTop:10,display:"block"}}>What we received</label>
   {bf.items.map((i:any,k:number)=><div key={k} className="row" style={{margin:"0 0 6px"}}><input style={{flex:3}} placeholder="Item (e.g. 80 series frame profile)" value={i.d} onChange={e=>upd(k,{d:e.target.value})}/><input style={{width:80}} type="number" placeholder="Qty" value={i.q} onChange={e=>upd(k,{q:e.target.value})}/><input style={{width:80}} placeholder="Unit" value={i.u} onChange={e=>upd(k,{u:e.target.value})}/><input style={{width:110}} type="number" placeholder="Rate ₹" value={i.r} onChange={e=>upd(k,{r:e.target.value})}/><div style={{width:90,textAlign:"right",paddingTop:10}}>{(+i.q||0)*(+i.r||0)?inr((+i.q||0)*(+i.r||0)):""}</div><button className="btn s r" onClick={()=>setBf({...bf,items:bf.items.length>1?bf.items.filter((_:any,j:number)=>j!==k):bf.items})}>✕</button></div>)}
   <button className="btn s g" onClick={()=>setBf({...bf,items:[...bf.items,{d:"",q:"",u:"",r:""}]})}>+ Add item</button>
   <div className="f" style={{marginTop:10}}><div><label>GST / freight / other charges (₹)</label><input type="number" value={bf.extra} onChange={e=>setBf({...bf,extra:e.target.value})}/></div><div><label>Or type the bill total directly (₹)</label><input type="number" value={bf.tot} onChange={e=>setBf({...bf,tot:e.target.value})}/></div></div>
   <div style={{margin:"10px 0",fontSize:18}}><b>Bill total: {inr(billTotal(bf))}</b></div>
   <div><label>Note</label><input value={bf.note} onChange={e=>setBf({...bf,note:e.target.value})}/></div>
   {!bf.id&&<div style={{marginTop:10}}><label><input type="checkbox" checked={bf.paidNow} onChange={e=>setBf({...bf,paidNow:e.target.checked})}/> Already paid in full at the time of purchase</label>{bf.paidNow&&<select style={{marginLeft:8,width:160}} value={bf.mode} onChange={e=>setBf({...bf,mode:e.target.value})}>{MODES.map(m=><option key={m}>{m}</option>)}</select>}</div>}
   {err&&<div style={{background:"#fdecea",color:"#a32517",padding:"8px 10px",borderRadius:4,marginTop:10}}>{err}</div>}
   <div className="row" style={{marginTop:14}}><button className="btn" onClick={saveBill}>Save bill</button><button className="btn g" onClick={()=>setBf(null)}>Cancel</button></div></div></div>})()}
  {pf&&(()=>{const r=rows.find(z=>z.v.id===pf.vid),o=r?r.bills.filter((b:any)=>b.bal>0.5):[],pl=plan();return<div className="ov" onClick={()=>setPf(null)}><div className="modal" style={{width:520}} onClick={e=>e.stopPropagation()}><h3>{pf.clear?"Clear balance of "+r?.v.name:"Pay "+r?.v.name}</h3>
   {pf.clear&&<p className="spec">This pays every pending bill in full, oldest first. You owe {inr(r?.bal||0)}.</p>}
   {!pf.clear&&<div><label>Apply to</label><select value={pf.bill} onChange={e=>{const v=e.target.value;setErr("");setPf({...pf,bill:v,amt:v==="auto"?String(r2(sum(o,(b:any)=>b.bal))):String(o.find((b:any)=>b.x.id===v)?.bal||"")})}}><option value="auto">Oldest bills first (all pending bills)</option>{o.map((b:any)=><option key={b.x.id} value={b.x.id}>{b.x.bill||dmy(b.date)} — owe {inr(b.bal)}{b.over>0?" ("+b.over+" days overdue)":""}</option>)}</select></div>}
   <div className="f" style={{marginTop:10}}><div><label>Amount paid (₹)</label><input type="number" autoFocus value={pf.amt} readOnly={pf.clear} onChange={e=>setPf({...pf,amt:e.target.value})}/></div><div><label>Date paid</label><input type="date" max={td} value={pf.date} onChange={e=>setPf({...pf,date:e.target.value})}/></div></div>
   <div className="f" style={{marginTop:10}}><div><label>Mode</label><select value={pf.mode} onChange={e=>setPf({...pf,mode:e.target.value})}>{MODES.map(m=><option key={m}>{m}</option>)}</select></div><div><label>Reference (UTR / cheque no.)</label><input value={pf.ref} onChange={e=>setPf({...pf,ref:e.target.value})}/></div></div>
   <div style={{marginTop:10}}><label>Note</label><input value={pf.note} onChange={e=>setPf({...pf,note:e.target.value})}/></div>
   {pl.length>0&&<div className="spec" style={{marginTop:10}}>This will be applied as: {pl.map((z:any)=><div key={z.b.x.id}><b>{z.b.x.bill||dmy(z.b.date)}</b>: {inr(z.a)} (owe {inr(r2(z.b.bal-z.a))} after)</div>)}</div>}
   {err&&<div style={{background:"#fdecea",color:"#a32517",padding:"8px 10px",borderRadius:4,marginTop:10}}>{err}</div>}
   <div className="row" style={{marginTop:14}}><button className="btn" onClick={savePay}>{pf.clear?"Pay in full & make voucher":"Save & make voucher"}</button><button className="btn g" onClick={()=>setPf(null)}>Cancel</button></div></div></div>})()}
  {rv&&<div className="ov" onClick={()=>setRv(null)}><div className="modal" onClick={e=>e.stopPropagation()}><h3>Reverse this payment?</h3><p className="spec">The balance owed goes back up. The original stays in the ledger, struck through.</p><label>Reason (required)</label><input autoFocus value={rv.reason} placeholder="Wrong vendor, cheque bounced, duplicate entry…" onChange={e=>setRv({...rv,reason:e.target.value})}/><div className="row" style={{marginTop:14}}><button className="btn r" disabled={!rv.reason.trim()} onClick={doReverse}>Reverse payment</button><button className="btn g" onClick={()=>setRv(null)}>Cancel</button></div></div></div>}</>}

 // ---------- all vendors
 const list=rows.filter(r=>!ql||norm(r.v.name+r.v.phone+r.v.supplies).includes(ql)).sort((a,b)=>b.bal-a.bal);
 return<><div className="row"><h1 style={{margin:0}}>Vendors</h1><div className="sp"/>
   <button className="btn g" onClick={()=>dl("payables-"+td+".csv","Vendor,Phone,Bill no.,Bill date,Due date,Amount,Paid,Owed\n"+rows.flatMap(r=>r.bills.filter((b:any)=>b.bal>0.5).map((b:any)=>[r.v.name,r.v.phone,b.x.bill,b.date,b.due,b.amt,b.paid,b.bal].map(csv).join(","))).join("\n"))}>Export what we owe (CSV)</button>
   <button className="btn" onClick={()=>{setVf({...EMPTY});setErr("")}}>+ New vendor</button></div>
  <p className="spec" style={{marginTop:-6}}>Each vendor has a profile with every bill they sent, what we got, what we still owe bill by bill, and their payments.</p>
  <div className="grid"><Tile a="Total we owe vendors" b={inr(owed)} c="#c0392b"/><Tile a="Overdue (past due date)" b={inr(overdue)} c="#e8590c"/><Tile a="Vendors we owe" b={String(owingN)} c="#1f7a85"/><Tile a="Paid this month" b={inr(monthPaid)} c="#2f9e44"/></div>
  {unlinked.length>0&&<div className="card" style={{borderLeft:"4px solid #e8a33d"}}><b>{unlinked.length} supplier{unlinked.length>1?"s":""} in your expense log {unlinked.length>1?"have":"has"} no profile yet:</b> {unlinked.join(", ")}.<div className="row" style={{marginTop:8}}><button className="btn s" onClick={importNames}>Create {unlinked.length>1?"their profiles":"the profile"}</button></div></div>}
  <div className="row" style={{marginTop:10}}><div className="sp"/><input style={{maxWidth:260}} placeholder="Search vendor, phone, items…" value={q} onChange={e=>setQ(e.target.value)}/></div>
  <div className="card"><div style={{overflowX:"auto"}}><table><thead><tr><th>Vendor</th><th>Bills</th><th style={R}>Purchased</th><th style={R}>Paid</th><th style={R}>We owe</th><th>Oldest unpaid</th><th>Status</th><th></th></tr></thead><tbody>
   {list.map(r=><tr key={r.v.id}><td><a style={{cursor:"pointer",fontWeight:600}} onClick={()=>setSel(r.v.id)}>{r.v.name}</a><div className="spec">{[r.v.supplies,r.v.phone].filter(Boolean).join(" · ")}</div></td><td>{r.bills.length}</td><td style={R}>{inr(r.amt)}</td><td style={R}>{inr(r.paid)}</td><td style={R}><b style={{color:r.bal>0.5?"#c0392b":"#1e7a38"}}>{inr(r.bal)}</b></td><td>{r.bal>0.5?dmy(r.oldest):"–"}</td>
    <td>{r.bal<=0.5?<span className="tag" style={{color:"#1e7a38"}}>Settled</span>:r.over>0?<span className="tag" style={{color:"#c0392b"}}>{r.over} days overdue</span>:<span className="tag">Pending</span>}</td>
    <td style={{whiteSpace:"nowrap"}}><button className="btn s g" onClick={()=>setSel(r.v.id)}>Profile</button> <button className="btn s g" onClick={()=>{setSel(r.v.id);openBill(r.v)}}>+ Bill</button> {r.bal>0.5&&<button className="btn s" onClick={()=>openPay(r)}>Pay</button>}</td></tr>)}</tbody></table></div>
   {!list.length&&<p className="spec">No vendors yet. Add one with “+ New vendor”.</p>}</div>{modals()}</>;
}
