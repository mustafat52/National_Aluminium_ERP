"use client";
import {useEffect,useState} from "react";
import {run,D} from "./Costing";
import {useCloud,useCloudDoc} from "./lib/useCloud";
const inr=(n:number)=>"₹"+Math.round(n).toLocaleString("en-IN");const uid=()=>Math.random().toString(36).slice(2,8);const today=()=>new Date().toISOString().slice(0,10);
const F:any={in:1,ft:12,mm:1/25.4},R3=(v:number)=>Math.ceil(v/3)*3;
const blank=()=>({id:uid(),date:today(),name:"",phone:"",site:"",unit:"in",margin:25,range:500,inst:false,trans:false,transAmt:2000,rows:[{loc:"",pid:"",w:0,h:0,q:1,photo:""}]});
const SEEDV=[{id:"v1",date:"2026-11-10",name:"Imran Khan",phone:"98765 11122",site:"2BHK, Tolichowki",unit:"ft",margin:25,range:500,inst:true,trans:true,transAmt:2000,rows:[{loc:"Hall",pid:"p-02",w:5,h:4,q:2,photo:""},{loc:"Bedroom 1",pid:"p-04",w:6,h:4,q:1,photo:""},{loc:"Bedroom 2",pid:"p-05",w:3,h:4,q:1,photo:""}]}];
function est(v:any,P:any[],S:any,RC:any){
 const m0=+(S.margin??25),f=F[v.unit];
 const lines=v.rows.map((r:any)=>{const p=P.find(x=>x.id===r.pid);if(!p||!(r.w>0&&r.h>0))return{base:0,bill:0};
  const w=r.w*f,h=r.h*f,bill=Math.max(R3(w)*R3(h)/144,p.minArea||0)*r.q;let b;
  if(p.recipe==="upvc80-25t")b=run([{h:h*25.4,w:w*25.4,q:r.q}],RC,false).cost;
  else{const a=p.unit==="sqft"?p.rate*bill:p.unit==="rft"?R3(w)/12*p.rate*r.q:p.rate*r.q;b=a/(1+m0/100)}
  return{base:b,bill}});
 const base=lines.reduce((s:number,l:any)=>s+l.base,0),area=lines.reduce((s:number,l:any)=>s+l.bill,0),sell=base*(1+v.margin/100),ins=v.inst?area*40:0,tr=v.trans?+v.transAmt||0:0,exact=Math.round(sell+ins+tr);
 return{lines,base,area,sell,ins,tr,exact,lo:exact-v.range,hi:exact+v.range};
}
const Fl=({l,children}:any)=><div><label>{l}</label>{children}</div>;
export default function SiteVisit({P,S,onQuote}:any){
 const[V,setV]=useCloud<any>("site_visits",SEEDV);const[cur,setCur]=useState<any>(null);const[cl,setCl]=useState(false);const[RC]=useCloudDoc<any>("recipe",D);
 const save=(v:any)=>setV(V.some(x=>x.id===v.id)?V.map(x=>x.id===v.id?v:x):[v,...V]);
 if(!cur)return<div className="sv"><h1>Site visits</h1><div className="row"><button className="btn" onClick={()=>{setCl(false);setCur(blank())}}>+ New site visit</button></div>
 <div className="card">{V.map(v=>{const e=est(v,P,S,RC);return<div className="vc" key={v.id}><div><b>{v.name||"Unnamed"}</b><div className="spec">{v.site} · {v.date} · {v.rows.length} window(s)</div></div><div style={{textAlign:"right"}}><div className="rg">{inr(e.lo)} – {inr(e.hi)}</div><button className="btn s g" onClick={()=>{setCl(false);setCur(v)}}>Open</button> <button className="btn s r" onClick={()=>setV(V.filter(x=>x.id!==v.id))}>✕</button></div></div>})}{!V.length&&<p className="spec">No site visits yet.</p>}</div></div>;
 const v=cur,set=(k:string,x:any)=>setCur({...v,[k]:x}),up=(i:number,p:any)=>set("rows",v.rows.map((r:any,j:number)=>j===i?{...r,...p}:r)),e=est(v,P,S,RC),pn=(id:string)=>P.find((x:any)=>x.id===id)?.name||"—";
 const addRow=()=>set("rows",[...v.rows,{loc:"",pid:"",w:0,h:0,q:1,photo:""}]),same=()=>{const a=v.rows[v.rows.length-1];set("rows",[...v.rows,{...a,loc:""}])};
 return<div className="sv"><div className="row"><button className="btn g" onClick={()=>setCur(null)}>← Visits</button><div className="sp"/><button className="btn g" onClick={()=>setCl(!cl)}>{cl?"Owner view":"Client view"}</button></div>
 {cl?<div className="card"><b style={{fontSize:17}}>{v.name}</b><div className="spec">{v.site} · {v.date}</div>{v.rows.map((r:any,i:number)=><div className="vc" key={i}><div><b>{r.loc||"Window "+(i+1)}</b><div className="spec">{pn(r.pid)}</div></div><div>{r.w} × {r.h} {v.unit} · ×{r.q}</div></div>)}<p className="spec">Estimate only, subject to final quotation. {v.inst?"Includes installation. ":""}{v.trans?"Includes transport.":""}</p></div>
 :<><div className="card"><div className="f"><Fl l="Customer name"><input value={v.name} onChange={x=>set("name",x.target.value)}/></Fl><Fl l="Phone"><input type="tel" value={v.phone} onChange={x=>set("phone",x.target.value)}/></Fl></div><Fl l="Site / area"><input value={v.site} onChange={x=>set("site",x.target.value)}/></Fl></div>
 <div className="row" style={{marginBottom:8}}><h3 style={{margin:0}}>Windows</h3><div className="sp"/><div className="chp" style={{margin:0}}>{["in","ft","mm"].map(u=><button key={u} className={v.unit===u?"on":""} onClick={()=>set("unit",u)}>{u}</button>)}</div></div>
 {v.rows.map((r:any,i:number)=>{const l=e.lines[i];return<div className="wc" key={i}><div className="row" style={{marginBottom:8,flexWrap:"nowrap"}}><input style={{flex:1}} placeholder="Where? (Hall, Bedroom 1…)" value={r.loc} onChange={x=>up(i,{loc:x.target.value})}/><button className="btn s r" onClick={()=>set("rows",v.rows.filter((_:any,j:number)=>j!==i))}>✕</button></div>
 <select value={r.pid} onChange={x=>up(i,{pid:x.target.value})} style={{marginBottom:8}}><option value="">Select product…</option>{P.map((p:any)=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
 <div className="g3"><Fl l={`Width (${v.unit})`}><input type="number" step="any" inputMode="decimal" value={r.w||""} onChange={x=>up(i,{w:+x.target.value})}/></Fl><Fl l={`Height (${v.unit})`}><input type="number" step="any" inputMode="decimal" value={r.h||""} onChange={x=>up(i,{h:+x.target.value})}/></Fl><Fl l="Qty"><input type="number" min={1} value={r.q} onChange={x=>up(i,{q:Math.max(1,+x.target.value)})}/></Fl></div>
 {l&&l.base>0&&<div className="spec" style={{textAlign:"right",marginTop:6}}>≈ <b>{inr(l.base*(1+v.margin/100))}</b></div>}</div>})}
 <div className="row"><button className="btn" onClick={addRow}>+ Add window</button>{v.rows.length>0&&<button className="btn g" onClick={same}>Same as previous</button>}</div>
 <details className="card od"><summary>Estimate options <span className="spec">Margin {v.margin}% · ±{inr(v.range)}{v.inst?" · Installation":""}{v.trans?" · Transport":""}</span></summary>
 <div className="f" style={{marginTop:14}}><Fl l="Your margin %"><div className="chp">{[15,20,25,30].map(m=><button key={m} className={v.margin===m?"on":""} onClick={()=>set("margin",m)}>{m}%</button>)}<input type="number" style={{width:80}} value={v.margin} onChange={x=>set("margin",+x.target.value)}/></div></Fl><Fl l="Range ± ₹"><input type="number" value={v.range} onChange={x=>set("range",+x.target.value)}/></Fl></div>
 <label className="ck"><input type="checkbox" checked={v.inst} onChange={x=>set("inst",x.target.checked)}/> Include installation (₹40 / sq ft){v.inst&&" · "+inr(e.ins)}</label>
 <div className="row" style={{margin:"8px 0 0"}}><label className="ck" style={{margin:0}}><input type="checkbox" checked={v.trans} onChange={x=>set("trans",x.target.checked)}/> Include transport ₹</label>{v.trans&&<input type="number" style={{width:110}} value={v.transAmt} onChange={x=>set("transAmt",+x.target.value)}/>}</div>
 <p className="spec">Cost to make {inr(e.base)} · margin {inr(e.sell-e.base)} · extras {inr(e.ins+e.tr)}</p></details></>}
 <div className="est"><small>ESTIMATED RANGE</small><div className="rg">{inr(e.lo)} – {inr(e.hi)}</div><div style={{opacity:.85,fontSize:13}}>(exact {inr(e.exact)}) · {e.area.toFixed(1)} sq ft</div>
 {!cl&&<div className="row" style={{margin:"10px 0 0"}}><button className="btn" onClick={()=>{save(v);setCur(null)}}>Save</button><button className="btn w" onClick={()=>{save(v);onQuote(v)}}>Make quotation →</button></div>}</div></div>;
}