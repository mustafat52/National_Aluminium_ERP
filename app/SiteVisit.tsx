"use client";
import {useEffect,useState} from "react";
import {run,D} from "./Costing";
import {variantsOf,rateFor,limitMsg} from "./lib/costmodel";
import {useCloudDoc} from "./lib/useCloud";
import {useFirmList} from "./lib/firm";
const inr=(n:number)=>"₹"+Math.round(n).toLocaleString("en-IN");const uid=()=>Math.random().toString(36).slice(2,8);const today=()=>new Date().toISOString().slice(0,10);
const F:any={in:1,ft:12,mm:1/25.4},R3=(v:number)=>Math.ceil(v/3)*3;
const blank=()=>({id:uid(),date:today(),name:"",phone:"",site:"",unit:"in",margin:25,range:500,inst:false,trans:false,transAmt:2000,rows:[{loc:"",pid:"",w:0,h:0,q:1,photo:""}]});
const SEEDV=[{id:"v1",date:"2026-11-10",name:"Imran Khan",phone:"98765 11122",site:"2BHK, Tolichowki",unit:"ft",margin:25,range:500,inst:true,trans:true,transAmt:2000,rows:[{loc:"Hall",pid:"p-02",w:5,h:4,q:2,photo:""},{loc:"Bedroom 1",pid:"p-04",w:6,h:4,q:1,photo:""},{loc:"Bedroom 2",pid:"p-05",w:3,h:4,q:1,photo:""}]}];
function est(v:any,P:any[],S:any,RC:any,MOD:any={}){
 const m0=+(S.margin??25),f=F[v.unit];
 const lines=v.rows.map((r:any)=>{const p=P.find(x=>x.id===r.pid);if(!p||!(r.w>0&&r.h>0))return{base:0,bill:0};
  const w=r.w*f,h=r.h*f,bill=Math.max(R3(w)*R3(h)/144,p.minArea||0)*r.q;let b;
  if(p.recipe==="upvc80-25t")b=run([{h:h*25.4,w:w*25.4,q:r.q}],RC,false).cost;
  else{const vs=variantsOf(p.id,MOD),pr=vs.length?rateFor(vs[0],R3(h)/12,R3(w)/12):p.rate;const a=p.unit==="sqft"?pr*bill:p.unit==="rft"?R3(w)/12*pr*r.q:pr*r.q;b=a/(1+m0/100)}
  return{base:b,bill}});
 const base=lines.reduce((s:number,l:any)=>s+l.base,0),area=lines.reduce((s:number,l:any)=>s+l.bill,0),sell=base*(1+v.margin/100),ins=v.inst?area*40:0,tr=v.trans?+v.transAmt||0:0,exact=Math.round(sell+ins+tr);
 return{lines,base,area,sell,ins,tr,exact,lo:exact-v.range,hi:exact+v.range};
}
const Fl=({l,children}:any)=><div><label>{l}</label>{children}</div>;
const Seg=({v,o,on}:{v:string;o:string[];on:(x:string)=>void})=><div className="seg">{o.map(x=><button key={x} className={v===x?"on":""} onClick={()=>on(x)}>{x}</button>)}</div>;
export default function SiteVisit({P,S,onQuote,MOD}:any){
 const[V,setV]=useFirmList<any>("site_visits",SEEDV);const[cur,setCur]=useState<any>(null);const[cl,setCl]=useState(false);const[RC]=useCloudDoc<any>("recipe",D);
 const save=(v:any)=>setV(V.some(x=>x.id===v.id)?V.map(x=>x.id===v.id?v:x):[v,...V]);
 if(!cur)return<div className="sv sv2"><div className="vt"><h1>Site visits</h1><div className="sp"/><button className="btn" onClick={()=>{setCl(false);setCur(blank())}}>+ New site visit</button></div>
 <div className="card vlist">{V.map(v=>{const e=est(v,P,S,RC,MOD);return<div className="vi" key={v.id} onClick={()=>{setCl(false);setCur(v)}}><div className="vi-m"><b>{v.name||"Unnamed"}</b><span className="spec">{v.site||"–"} · {v.date} · {v.rows.length} window{v.rows.length===1?"":"s"}</span></div><div className="vi-r"><span className="vi-p">{inr(e.lo)} – {inr(e.hi)}</span><button className="x" title="Delete visit" onClick={x=>{x.stopPropagation();setV(V.filter(y=>y.id!==v.id))}}>✕</button></div></div>})}{!V.length&&<p className="spec" style={{padding:18,margin:0}}>No site visits yet.</p>}</div></div>;
 const v=cur,set=(k:string,x:any)=>setCur({...v,[k]:x}),up=(i:number,p:any)=>set("rows",v.rows.map((r:any,j:number)=>j===i?{...r,...p}:r)),e=est(v,P,S,RC,MOD),pn=(id:string)=>P.find((x:any)=>x.id===id)?.name||"—";
 const addRow=()=>set("rows",[...v.rows,{loc:"",pid:"",w:0,h:0,q:1,photo:""}]),same=()=>{const a=v.rows[v.rows.length-1];set("rows",[...v.rows,{...a,loc:""}])};
 return<div className="sv sv2"><div className="vt"><button className="btn g" onClick={()=>setCur(null)}>← Visits</button><div className="sp"/><Seg v={cl?"Client":"Owner"} o={["Owner","Client"]} on={x=>setCl(x==="Client")}/></div>
 {cl?<div className="card"><b style={{fontSize:17}}>{v.name}</b><div className="spec" style={{marginBottom:6}}>{v.site} · {v.date}</div>{v.rows.map((r:any,i:number)=><div className="vi nh" key={i}><div className="vi-m"><b>{r.loc||"Window "+(i+1)}</b><span className="spec">{pn(r.pid)}</span></div><div>{r.w} × {r.h} {v.unit} · ×{r.q}</div></div>)}<p className="spec" style={{marginTop:12}}>Estimate only, subject to final quotation. {v.inst?"Includes installation. ":""}{v.trans?"Includes transport.":""}</p></div>
 :<><div className="card"><div className="g3c"><Fl l="Customer"><input value={v.name} onChange={x=>set("name",x.target.value)}/></Fl><Fl l="Phone"><input type="tel" value={v.phone} onChange={x=>set("phone",x.target.value)}/></Fl><Fl l="Site / area"><input value={v.site} onChange={x=>set("site",x.target.value)}/></Fl></div></div>
 <div className="vh"><h3>Windows</h3><div className="sp"/><span className="spec">Sizes in</span><Seg v={v.unit} o={["in","ft","mm"]} on={x=>set("unit",x)}/></div>
 <div className="card vwin"><div className="wh"><span>Where</span><span>Product</span><span>Width ({v.unit})</span><span>Height ({v.unit})</span><span>Qty</span><span style={{textAlign:"right"}}>Estimate</span><span/></div>
 {v.rows.map((r:any,i:number)=>{const l=e.lines[i];return<div className="wr" key={i}>
  <div className="c c-loc" data-l="Where"><input placeholder="Hall, Bedroom 1…" value={r.loc} onChange={x=>up(i,{loc:x.target.value})}/></div>
  <div className="c c-prod" data-l="Product"><select value={r.pid} onChange={x=>up(i,{pid:x.target.value})}><option value="">Select product…</option>{P.map((p:any)=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
  <div className="c" data-l={`Width (${v.unit})`}><input type="number" step="any" inputMode="decimal" value={r.w||""} onChange={x=>up(i,{w:+x.target.value})}/></div>
  <div className="c" data-l={`Height (${v.unit})`}><input type="number" step="any" inputMode="decimal" value={r.h||""} onChange={x=>up(i,{h:+x.target.value})}/></div>
  <div className="c" data-l="Qty"><input type="number" min={1} value={r.q} onChange={x=>up(i,{q:Math.max(1,+x.target.value)})}/></div>
  <div className="c-amt">{l&&l.base>0?<>≈ <b>{inr(l.base*(1+v.margin/100))}</b></>:<span className="spec">–</span>}</div>
  <button className="x" title="Remove window" onClick={()=>set("rows",v.rows.filter((_:any,j:number)=>j!==i))}>✕</button>{(()=>{const m0=variantsOf(r.pid,MOD)[0],lm=m0?limitMsg(m0,r.h,r.w,v.unit):"";return lm?<div className="wlim">⚠ {lm}</div>:null})()}</div>})}</div>
 <div className="row"><button className="btn g" onClick={addRow}>+ Add window</button>{v.rows.length>0&&<button className="btn g" onClick={same}>Same as previous</button>}</div>
 <details className="card od2"><summary><span>Estimate options</span><span className="spec" style={{flex:1}}>Margin {v.margin}% · ±{inr(v.range)}{v.inst?" · Installation":""}{v.trans?" · Transport":""}</span></summary>
 <div className="f" style={{marginTop:14}}><Fl l="Your margin %"><div className="chp">{[15,20,25,30].map(m=><button key={m} className={v.margin===m?"on":""} onClick={()=>set("margin",m)}>{m}%</button>)}<input type="number" style={{width:80}} value={v.margin} onChange={x=>set("margin",+x.target.value)}/></div></Fl><Fl l="Range ± ₹"><input type="number" value={v.range} onChange={x=>set("range",+x.target.value)}/></Fl></div>
 <label className="ck"><input type="checkbox" checked={v.inst} onChange={x=>set("inst",x.target.checked)}/> Include installation (₹40 / sq ft){v.inst&&" · "+inr(e.ins)}</label>
 <div className="row" style={{margin:"8px 0 0"}}><label className="ck" style={{margin:0}}><input type="checkbox" checked={v.trans} onChange={x=>set("trans",x.target.checked)}/> Include transport ₹</label>{v.trans&&<input type="number" style={{width:110}} value={v.transAmt} onChange={x=>set("transAmt",+x.target.value)}/>}</div>
 <p className="spec">Cost to make {inr(e.base)} · margin {inr(e.sell-e.base)} · extras {inr(e.ins+e.tr)}</p></details></>}
 <div className="estbar"><div><small>Estimated range</small><div className="eb-r">{inr(e.lo)} – {inr(e.hi)}</div><span className="spec">exact {inr(e.exact)} · {e.area.toFixed(1)} sq ft</span>{(()=>{const miss=v.rows.filter((r:any,i:number)=>r.pid&&r.w>0&&r.h>0&&!(e.lines[i]&&e.lines[i].base>0)).length;return miss>0?<div className="spec" style={{color:"#b3382c",fontWeight:600}}>⚠ {miss} window{miss>1?"s have":" has"} no rate yet and {miss>1?"are":"is"} NOT in this price. Set the rate in Products &amp; Costing → Rate sheet.</div>:null})()}</div>
 {!cl&&<div className="eb-b"><button className="btn g" onClick={()=>{save(v);setCur(null)}}>Save</button><button className="btn" onClick={()=>{save(v);onQuote(v)}}>Make estimate →</button></div>}</div></div>;
}