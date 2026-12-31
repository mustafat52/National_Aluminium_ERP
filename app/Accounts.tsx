"use client";
import Backup from "./Backup";
import {useEffect,useRef,useState,Dispatch,SetStateAction} from "react";
import {useFirmList,firmMeta} from "./lib/firm";
import {paidAmt,balOf} from "./lib/vendorcalc";
import {sb} from "./lib/supabase";
const inr=(n:number)=>"₹"+Math.round(n).toLocaleString("en-IN");const uid=()=>Math.random().toString(36).slice(2,8);const today=()=>new Date().toISOString().slice(0,10);
const wa=(ph:string,t:string)=>"https://wa.me/91"+(ph||"").replace(/\D/g,"")+"?text="+encodeURIComponent(t);
const dl=(n:string,t:string)=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"text/csv"}));a.download=n;a.click()};
const sum=(a:any[],f:(x:any)=>number)=>a.reduce((s,x)=>s+f(x),0);const paidOf=(o:any)=>sum(o.pay,p=>p.amt);
export const DEF={name:"National Glass & Aluminium",tagline:"Complete Architectural & Interior Solutions",projects:"Glass trading · Aluminium UPVC, M.S & S.S Fabrications · Commercial Furniture · False Ceilings · Automated Rolling Shutters · Sliding Gates · Window Blinds",addr:"Factory : Plot No. 88, Fox Sagar Road, Phase 1, IDA Jeedimetla, Hyd - 500 055",phone:"+91 94907 55407, +91 89786 47252, +91 81436 60652, +91 96409 42352",email:"nationalglass52@gmail.com",gstin:"36ATSPS3503R1ZS",msme:"UDYAM-TS-02-0066746",role:"PROPRIETOR",closing:"WAITING FOR YOUR VALUED ORDER",margin:25,qstart:138,qprefix:"NGA",bank:"",terms:"TAXES : GST @ 18% EXTRA.\nTransport : EXTRA\nPayment : 50% Advance, Balance 50% On completion of work.",warranty:"",cover:"We are delighted that you are considering our range of Windows and Doors for your premises.\n\nIn drawing this proposal, it has been our endeavor to suggest designs which would enhance your comfort and aesthetics from inside and improve the facade of the building.\n\nOur offer comprises of the following in enclosure for your kind perusal:\n\na. Window design, specification and value\nb. Terms and Conditions\n\nWe now look forward to be of service to you.",prereq:"Walls should be plastered from inside and outside, with inside POP complete.\nAll jams, sills and soffits should be plastered.\nFlooring (where doors have to be installed) should be complete.\nAperture should be smooth.\nBase and top of window should be water levelled and sides should be in vertical plumb.\nSill width should be more than the window width.\nOpening should be accessible from inside for installation.\nGrills: adequate care should be taken if grills have to be installed.\nInstallation should happen before the last coat of paint. At least one coat of paint should be done before installation begins.\nScaffoldings / bracing should not interrupt the window openings where windows are supposed to be installed.\nScaffolding and any other height-related installation requirement should be in your scope during installation.",sign:"/letterhead/sign.png",headImg:"/letterhead/header.png",footImg:"/letterhead/footer.png"};
export const XS=[{id:"x1",date:"2026-10-05",cat:"Raw material",vendor:"Jindal Aluminium",desc:"uPVC profiles, 40 bars",amt:84000,paid:true},{id:"x2",date:"2026-10-12",cat:"Hardware",vendor:"Hettich Hardware",desc:"Locks, bearings, rubber",amt:18500,paid:false},{id:"x3",date:"2026-10-18",cat:"Glass",vendor:"Saint Glass Traders",desc:"5mm & 6mm toughened",amt:32000,paid:false},{id:"x4",date:"2026-10-22",cat:"Transport",vendor:"Local Transport",desc:"Delivery tempo",amt:3500,paid:true},{id:"x5",date:"2026-10-31",cat:"Wages",vendor:"Site installers",desc:"Installation labour",amt:24000,paid:true},{id:"x6",date:"2026-11-01",cat:"Rent",vendor:"Workshop landlord",desc:"November rent",amt:35000,paid:true}];
export const CATS=["Raw material","Hardware","Glass","Transport","Wages","Rent","Utilities","Other"];
function useLS<T>(k:string,d:T):[T,Dispatch<SetStateAction<T>>]{const[v,s]=useState<T>(d);const[ok,setOk]=useState(false);
 useEffect(()=>{try{const x=localStorage.getItem(k);if(x)s(JSON.parse(x))}catch{}setOk(true)},[k]);useEffect(()=>{if(ok)localStorage.setItem(k,JSON.stringify(v))},[v,ok,k]);return[v,s]}
export function useDiffLog(n:string,arr:any[],lab:(x:any)=>string,log:(m:string)=>void){
 const prev=useRef<any[]|null>(null),t0=useRef(Date.now());
 useEffect(()=>{const old=prev.current;prev.current=arr;if(!old||Date.now()-t0.current<1500)return;
  const m=new Map(old.map(x=>[x.id,x]));arr.forEach(x=>{const o=m.get(x.id);if(!o)log(`${n} added: ${lab(x)}`);else if(JSON.stringify(o)!==JSON.stringify(x))log(`${n} updated: ${lab(x)}`);m.delete(x.id)});m.forEach(o=>log(`${n} deleted: ${lab(o)}`))},[arr]);
}
const Bars=({d}:{d:[string,number][]})=>{const mx=Math.max(1,...d.map(x=>x[1]));return<>{d.map(([a,b])=><div className="bar" key={a} style={{gridTemplateColumns:"130px 1fr 90px"}}><span>{a}</span><i><u style={{width:b*100/mx+"%"}}/></i><em>{inr(b)}</em></div>)}{!d.length&&<p className="spec">No data yet.</p>}</>};
export const Head=({S,title,sub}:any)=><div className="lh"><div className="brand"><div className="logo" style={{background:firmMeta(S.firm||"national").bg,fontSize:13,color:"#fff",display:"grid",placeItems:"center",fontWeight:700}}><span style={{position:"relative",zIndex:2}}>{firmMeta(S.firm||"national").ini}</span></div><div><h2>{S.name}</h2><small>{S.addr}</small></div></div><div className="qn"><b>{title}</b><br/>{sub}</div></div>;

export function Customers({Q,O,S,tot}:any){
 const[sel,setSel]=useState("");const[rc,setRc]=useState<any>(null);
 const names=Array.from(new Set([...Q,...O].map((x:any)=>x.name))).filter(Boolean) as string[];
 const inf=(n:string)=>{const qs=Q.filter((q:any)=>q.name===n),os=O.filter((o:any)=>o.name===n),paid=sum(os,paidOf),ord=sum(os,o=>o.total);return{qs,os,paid,ord,bal:ord-paid,ph:qs[0]?.phone||"",qv:sum(qs,q=>tot(q).total)}};
 if(rc){const after=rc.o.total-sum(rc.o.pay.slice(0,rc.i+1),(p:any)=>p.amt);return<><div className="row noprint"><button className="btn g" onClick={()=>setRc(null)}>← Back</button><button className="btn" onClick={()=>window.print()}>Print receipt</button></div>
 <div className="doc"><Head S={S} title="PAYMENT RECEIPT" sub={`R-${rc.o.no.slice(2)}-${rc.i+1} · ${rc.p.date}`}/>
 <div className="cust"><div><small>Received from</small><b>{rc.o.name}</b></div><div style={{textAlign:"right"}}><small>Against order</small><b>{rc.o.no}</b></div></div>
 <table><tbody><tr><td>Amount received</td><td style={{textAlign:"right"}}><b style={{fontSize:22}}>{inr(rc.p.amt)}</b></td></tr><tr><td>Mode</td><td style={{textAlign:"right"}}>{rc.p.mode}</td></tr><tr><td>Note</td><td style={{textAlign:"right"}}>{rc.p.note}</td></tr><tr><td>Order total</td><td style={{textAlign:"right"}}>{inr(rc.o.total)}</td></tr><tr><td><b>Balance after this payment</b></td><td style={{textAlign:"right"}}><b>{inr(after)}</b></td></tr></tbody></table>
 <p className="terms">Thank you for your payment. {S.bank}</p></div></>}
 if(sel){const c=inf(sel);return<><div className="row"><button className="btn g" onClick={()=>setSel("")}>← All customers</button><div className="sp"/>
 {c.bal>0&&<a className="btn g" style={{textDecoration:"none"}} target="_blank" href={wa(c.ph,`Dear ${sel}, a gentle reminder: ${inr(c.bal)} is pending against your order. Please arrange payment. – ${S.name}`)}>WhatsApp reminder</a>}
 <button className="btn" onClick={()=>dl(sel+"-ledger.csv","Type,Ref,Date,Amount,Mode\n"+c.os.map((o:any)=>`Order,${o.no},,${o.total},\n`+o.pay.map((p:any)=>`Payment,${o.no},${p.date},${p.amt},${p.mode}`).join("\n")).join("\n"))}>Export ledger (CSV)</button></div>
 <h1>{sel}</h1><div className="grid">{[["Phone",c.ph||"-"],["Quoted",inr(c.qv)],["Order value",inr(c.ord)],["Received",inr(c.paid)],["Outstanding",inr(c.bal)]].map(([a,b])=><div className="stat" key={a} style={{"--c":"#2b7bb9"} as any}><small>{a}</small><b style={{fontSize:20}}>{b}</b></div>)}</div>
 <div className="card"><h3>Quotations</h3><table><tbody>{c.qs.map((q:any)=><tr key={q.id}><td>{q.no} v{q.ver}</td><td>{q.date}</td><td>{inr(tot(q).total)}</td><td>{q.status}</td></tr>)}</tbody></table></div>
 <div className="card"><h3>Orders &amp; payments</h3>{c.os.map((o:any)=><div key={o.id}><b>{o.no}</b> · {inr(o.total)}<table><tbody>{o.pay.map((p:any,i:number)=><tr key={i}><td>{p.date}</td><td>{inr(p.amt)}</td><td>{p.mode}</td><td>{p.note}</td><td><button className="btn s g" onClick={()=>setRc({o,p,i})}>Receipt</button></td></tr>)}</tbody></table></div>)}{!c.os.length&&<p className="spec">No orders yet.</p>}</div></>}
 return<><h1>Customers</h1><div className="card"><table><thead><tr><th>Customer</th><th>Quotes</th><th>Order value</th><th>Received</th><th>Outstanding</th><th></th></tr></thead><tbody>{names.map(n=>{const c=inf(n);return<tr key={n}><td><b>{n}</b><div className="spec">{c.ph}</div></td><td>{c.qs.length}</td><td>{inr(c.ord)}</td><td>{inr(c.paid)}</td><td><b style={{color:c.bal>0?"#c0392b":"#1e7a38"}}>{inr(c.bal)}</b></td><td><button className="btn s" onClick={()=>setSel(n)}>Open profile</button></td></tr>})}</tbody></table></div></>;
}

export function Expenses(){
 const[X,setX]=useFirmList<any>("expenses",XS);const[f,setF]=useState<any>({date:today(),cat:"Raw material",vendor:"",desc:"",amt:"",paid:true});
 const pay=X.filter(x=>balOf(x)>0.5),vp:Record<string,number>={};pay.forEach(x=>vp[x.vendor]=(vp[x.vendor]||0)+balOf(x));
 return<><h1>Vendors &amp; expenses</h1><div className="grid">{[["Total spent",inr(sum(X,x=>x.amt)),"#e8590c"],["Paid",inr(sum(X,paidAmt)),"#2f9e44"],["Payable to vendors",inr(sum(pay,balOf)),"#c0392b"]].map(([a,b,c])=><div className="stat" key={a} style={{"--c":c} as any}><small>{a}</small><b>{b}</b></div>)}</div>
 <div className="card"><h3>Record purchase / expense</h3><div className="f"><input type="date" value={f.date} onChange={e=>setF({...f,date:e.target.value})}/><select value={f.cat} onChange={e=>setF({...f,cat:e.target.value})}>{CATS.map(c=><option key={c}>{c}</option>)}</select><input list="vn" placeholder="Vendor" value={f.vendor} onChange={e=>setF({...f,vendor:e.target.value})}/><datalist id="vn">{Array.from(new Set(X.map(x=>x.vendor))).map(v=><option key={v} value={v}/>)}</datalist><input placeholder="Description" value={f.desc} onChange={e=>setF({...f,desc:e.target.value})}/><input type="number" placeholder="Amount ₹" value={f.amt} onChange={e=>setF({...f,amt:e.target.value})}/><label style={{paddingTop:10}}><input type="checkbox" checked={f.paid} onChange={e=>setF({...f,paid:e.target.checked})}/> Paid</label></div>
 <button className="btn" onClick={()=>{if(+f.amt>0&&f.vendor){setX([{...f,id:uid(),amt:+f.amt},...X]);setF({...f,vendor:"",desc:"",amt:""})}}}>Add</button></div>
 <div className="two"><div className="card"><h3>Expense log</h3><table><tbody>{X.map(x=><tr key={x.id}><td>{x.date}</td><td><b>{x.vendor}</b><div className="spec">{x.cat} · {x.desc}</div></td><td>{inr(x.amt)}</td><td>{x.pays&&x.pays.length?<span className="spec">Paid {inr(paidAmt(x))} · see Vendors</span>:<button className="btn s g" onClick={()=>setX(X.map(i=>i.id===x.id?{...i,paid:!i.paid}:i))}>{x.paid?"Paid ✓":"Mark paid"}</button>} <button className="btn s r" onClick={()=>setX(X.filter(i=>i.id!==x.id))}>✕</button></td></tr>)}</tbody></table></div>
 <div className="card"><h3>Vendor payables</h3><Bars d={Object.entries(vp)}/></div></div></>;
}

export function Reports({Q,O,E,tot}:any){
 const[X]=useFirmList<any>("expenses",XS);const rec=sum(O,paidOf),sp=sum(X,paidAmt),acc=Q.filter((q:any)=>q.status==="Accepted").length;
 const by=(a:any[],k:(x:any)=>string,v:(x:any)=>number)=>{const m:Record<string,number>={};a.forEach(x=>m[k(x)]=(m[k(x)]||0)+v(x));return Object.entries(m).sort((a,b)=>b[1]-a[1])};
 return<><h1>Reports</h1><div className="grid">{[["Cash received",inr(rec),"#2f9e44"],["Cash spent",inr(sp),"#e8590c"],["Net cash",inr(rec-sp),"#0b4f7a"],["Quote win rate",Q.length?Math.round(acc*100/Q.length)+"%":"-","#7c5cd6"],["Enquiries → quotes",E.length?Math.round(Q.length*100/E.length)+"%":"-","#2b7bb9"]].map(([a,b,c])=><div className="stat" key={a} style={{"--c":c} as any}><small>{a}</small><b>{b}</b></div>)}</div>
 <div className="two"><div className="card"><h3>Expenses by category</h3><Bars d={by(X,x=>x.cat,x=>x.amt)}/></div><div className="card"><h3>Top customers (order value)</h3><Bars d={by(O,o=>o.name,o=>o.total)}/></div>
 <div className="card"><h3>Quotation pipeline value</h3><Bars d={by(Q,q=>q.status,q=>tot(q).total)}/></div><div className="card"><h3>Receivables</h3><Bars d={O.map((o:any)=>[o.name+" "+o.no,o.total-paidOf(o)] as [string,number]).filter((x:any)=>x[1]>0)}/></div></div></>;
}

export function Alerts({O,Q,S}:any){
 const due=O.filter((o:any)=>o.total-paidOf(o)>0),fu=Q.filter((q:any)=>q.status==="Sent");
 return<div className="card"><h3>Needs attention</h3>{due.map((o:any)=>{const ph=Q.find((q:any)=>q.name===o.name)?.phone;return<div className="li" key={o.id}><div><b>{o.name}</b><small>{o.no} · balance {inr(o.total-paidOf(o))}</small></div><a className="btn s g" style={{textDecoration:"none"}} target="_blank" href={wa(ph,`Dear ${o.name}, a gentle reminder: ${inr(o.total-paidOf(o))} is pending on ${o.no}. – ${S.name}`)}>Remind on WhatsApp</a></div>})}
 {fu.map((q:any)=><div className="li" key={q.id}><div><b>{q.name}</b><small>{q.no} sent · follow up</small></div><a className="btn s g" style={{textDecoration:"none"}} target="_blank" href={wa(q.phone,`Hello ${q.name}, following up on quotation ${q.no}. Happy to answer any questions. – ${S.name}`)}>Follow up</a></div>)}
 {!due.length&&!fu.length&&<p className="spec">All clear.</p>}</div>;
}

const CAT:Record<string,string>={products:"Products",enquiries:"Enquiries",quotes:"Quotations",orders:"Orders & payments",expenses:"Expenses",site_visits:"Site visits",offcuts:"Bar cutting",recipes:"Recipes",settings:"Settings",session:"Sign in / out",share:"Printing & sharing"};
export function useActivity(){
 const[R,setR]=useState<any[]>([]);
 useEffect(()=>{const f=async()=>{if(sb){const{data}=await sb.from("activity").select("id,at,who,tbl,action,label").order("at",{ascending:false}).limit(500);setR(data||[])}else{try{setR(JSON.parse(localStorage.getItem("ng4_activity")||"[]"))}catch{}}};
  f();const i=setInterval(f,15000);window.addEventListener("ngact",f);return()=>{clearInterval(i);window.removeEventListener("ngact",f)}},[]);
 return R;
}
const dayLabel=(d:Date)=>{const t=new Date();t.setHours(0,0,0,0);const x=new Date(d);x.setHours(0,0,0,0);const n=Math.round((+t-+x)/864e5);return n===0?"Today":n===1?"Yesterday":x.toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"short"})};
const dot=(a:string)=>a==="added"?"#2f9e44":a==="deleted"?"#c0392b":a==="updated"?"#2b7bb9":"#94a3ab";
const Ev=({x}:any)=><div className="ev"><i style={{background:dot(x.action)}}/><div className="et"><b>{x.who}</b> {x.action} {x.label}<small>{CAT[x.tbl]||x.tbl}</small></div><span>{new Date(x.at).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"})}</span></div>;
export function ActivityLog(){
 const R=useActivity();const[who,setWho]=useState("All"),[cat,setCat]=useState("All"),[q,setQ]=useState("");
 const people=Array.from(new Set(R.map((x:any)=>x.who))).filter(Boolean) as string[];
 const L=R.filter((x:any)=>(who==="All"||x.who===who)&&(cat==="All"||x.tbl===cat)&&(!q||(x.who+" "+x.action+" "+x.label+" "+(CAT[x.tbl]||"")).toLowerCase().includes(q.toLowerCase())));
 const tod=R.filter((x:any)=>dayLabel(new Date(x.at))==="Today"),groups:[string,any[]][]=[];
 L.forEach((x:any)=>{const d=dayLabel(new Date(x.at)),g=groups[groups.length-1];if(g&&g[0]===d)g[1].push(x);else groups.push([d,[x]])});
 return<><h1>Activity log</h1><div className="grid">{([["Actions today",tod.length,"#2b7bb9"],["People active today",new Set(tod.map((x:any)=>x.who)).size,"#1f7a85"],["Total recorded",R.length,"#94a3ab"]] as any[]).map(([a,b,c])=><div className="stat" key={a} style={{"--c":c} as any}><small>{a}</small><b>{b}</b></div>)}</div>
 <div className="card"><div className="f"><div><label>Person</label><select value={who} onChange={e=>setWho(e.target.value)}><option>All</option>{people.map(p=><option key={p}>{p}</option>)}</select></div>
 <div><label>Area</label><select value={cat} onChange={e=>setCat(e.target.value)}><option value="All">All</option>{Object.entries(CAT).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>
 <div><label>Search</label><input value={q} placeholder="Name, quotation number…" onChange={e=>setQ(e.target.value)}/></div></div>
 {groups.map(([d,items])=><div key={d}><div className="dh">{d}</div>{items.map((x:any,i:number)=><Ev key={x.id||i} x={x}/>)}</div>)}
 {!L.length&&<p className="spec">Nothing recorded yet. Every action in the system, with the person's name, will appear here.</p>}</div></>;
}
export function RecentActivity({go}:any){const R=useActivity().slice(0,6);return<div className="card"><div className="row"><h3 style={{margin:0}}>Recent activity</h3><div className="sp"/><button className="btn s g" onClick={go}>See all</button></div>{R.map((x:any,i:number)=><Ev key={x.id||i} x={x}/>)}{!R.length&&<p className="spec">Actions by your team appear here.</p>}</div>}

export function Settings({S,setS,firmName,def}:any){
 const F=[["name","Business name"],["tagline","Tagline"],["addr","Factory / address line"],["phone","Phone numbers"],["email","Email"],["gstin","GSTIN"],["msme","MSME / Udyam"],["role","Signatory title"],["closing","Closing line"],["margin","Target profit margin %"],["qstart","Next quotation number"],["qprefix","Quotation number prefix"],["bank","Bank details (optional)"]];
 const up=(k:string)=>(e:any)=>{const f=e.target.files?.[0];if(!f)return;if(f.size>400000){alert("Please use an image under 400 KB");return}const r=new FileReader();r.onload=()=>setS({...S,[k]:r.result});r.readAsDataURL(f)};
 const Img=({k,l}:any)=><div><label>{l}</label>{S[k]&&<img src={S[k]} alt="" style={{maxHeight:70,maxWidth:"100%",display:"block",marginBottom:6,border:"1px solid #c3cfd4"}}/>}<input type="file" accept="image/*" onChange={up(k)}/>{S[k]&&<button className="btn s r" style={{marginTop:6}} onClick={()=>setS({...S,[k]:""})}>Remove</button>}</div>;
 return<><h1>Settings</h1><div className="card"><p className="spec">You are editing <b>{firmName||S.name}</b> only — its name, letterhead and quotation numbering. Products, rates and the target profit margin are shared by all three firms. These details appear on every printed quotation and receipt of this firm.</p><div className="f">{F.map(([k,l])=><div key={k}><label>{l}</label><input value={S[k]??""} onChange={e=>setS({...S,[k]:e.target.value})}/></div>)}</div>
 <label>Projects undertaken (quotation header text)</label><textarea rows={2} value={S.projects||""} onChange={e=>setS({...S,projects:e.target.value})}/><br/><br/>
 <label>Default terms (one per line)</label><textarea rows={4} value={S.terms||""} onChange={e=>setS({...S,terms:e.target.value})}/><br/><br/>
 <label>Warranty line (printed above the terms; leave empty to skip)</label><input value={S.warranty||""} onChange={e=>setS({...S,warranty:e.target.value})}/><br/><br/>
 <label>Cover letter text (blank line between paragraphs)</label><textarea rows={8} value={S.cover||""} onChange={e=>setS({...S,cover:e.target.value})}/><br/><br/>
 <label>Installation pre-requisites (one per line)</label><textarea rows={6} value={S.prereq||""} onChange={e=>setS({...S,prereq:e.target.value})}/>
 <h3 style={{marginTop:20}}>Letterhead images (optional)</h3><p className="spec">Upload your own header, footer and signature to use your exact artwork on quotations. Each under 400 KB.</p><div className="f"><Img k="headImg" l="Header image"/><Img k="footImg" l="Footer image"/><Img k="sign" l="Signature"/></div>
 <p><button className="btn g" onClick={()=>setS(def||DEF)}>Reset to defaults</button></p></div><Backup/></>;
}