"use client";
import {useState} from "react";
import {evaluate,resolveModels,DEFAULT_MODELS,Model} from "./lib/costmodel";
const inr=(n:number)=>"₹"+Math.round(n).toLocaleString("en-IN");
const n2=(n:number)=>(Math.round(n*100)/100).toLocaleString("en-IN");
const th=(a:string[])=><thead><tr>{a.map(x=><th key={x}>{x}</th>)}</tr></thead>;

/** Cost calculator for formula-based products (aluminium sliding windows). Rates and formulas are editable and saved. */
export default function CostModels({CM,setCM,sel}:{CM:any;setCM:(v:any)=>void;sel:string}){
 const M=resolveModels(CM),m:Model=M[sel]||M["alu-2t"];
 const[h,setH]=useState(4),[w,setW]=useState(5),[qty,setQty]=useState(1),[on,setOn]=useState<Record<string,boolean>>({});
 const e=evaluate(m,h,w,on),edited=!!CM?.ov?.[m.id];
 const edit=(fn:(n:Model)=>void)=>{const n:Model=JSON.parse(JSON.stringify(m));fn(n);setCM({...CM,ov:{...(CM?.ov||{}),[m.id]:n}})};
 const reset=()=>{const o={...(CM?.ov||{})};delete o[m.id];setCM({...CM,ov:o})};
 const par=m.parent?M[m.parent]:null;
 return<>
 <div className="card"><div className="row"><div><h3 style={{margin:0}}>{m.name}</h3>{par&&<div className="spec">Variant of {par.name}</div>}</div><div className="sp"/>
  {edited&&<button className="btn s g" onClick={reset}>Reset to the client's file</button>}</div>
  <p className="spec">Worked out from the client's estimate-maker sheet. Sizes are in <b>feet</b>. The selling rate is what the Products page and quotations use; it changes with the window size.</p>
  <div className="f"><div><label>Height (ft)</label><input type="number" step="any" value={h||""} onChange={x=>setH(+x.target.value)}/></div>
  <div><label>Width (ft)</label><input type="number" step="any" value={w||""} onChange={x=>setW(+x.target.value)}/></div>
  <div><label>Windows</label><input type="number" min={1} value={qty} onChange={x=>setQty(Math.max(1,+x.target.value))}/></div></div></div>

 <div className="grid">{([["Area",n2(e.area*qty)+" sq ft","#2b7bb9"],["Cost per window",inr(e.cost),"#e8590c"],["Selling rate / sq ft",inr(e.perSqEx),"#2f9e44"],["Selling total (no GST)",inr(e.sellEx*qty),"#7c5cd6"]] as string[][]).map(([a,b,c])=><div className="stat" key={a} style={{"--c":c} as any}><small>{a}</small><b>{b}</b></div>)}</div>

 <div className="card"><h3>Cost lines (per window)</h3>
  <div style={{overflowX:"auto"}}><table>{th(["Cost line","Quantity formula (H, W, A = H×W)","Qty","Unit","Rate ₹","Amount",""])}<tbody>
  {m.lines.map((l,i)=>{const r=e.lines.find(x=>x.id===l.id);const optOn=!l.opt||on[l.id];
   return<tr key={l.id} style={!optOn?{opacity:.55}:undefined}>
   <td><b>{l.name}</b>{l.note&&<div className="spec" style={{maxWidth:260}}>⚠ {l.note}</div>}</td>
   <td><input key={l.id+l.qty} defaultValue={l.qty} style={{minWidth:260,borderColor:r?.err?"#c0392b":undefined}} onBlur={x=>x.target.value!==l.qty&&edit(n=>{n.lines[i].qty=x.target.value})}/>{r?.err&&<div className="spec" style={{color:"#c0392b"}}>{r.err}</div>}</td>
   <td>{r?n2(r.q):"–"}</td><td>{l.unit}</td>
   <td><input type="number" step="any" style={{width:90}} key={l.id+l.rate} defaultValue={l.rate} onBlur={x=>+x.target.value!==l.rate&&edit(n=>{n.lines[i].rate=+x.target.value})}/></td>
   <td style={{textAlign:"right"}}>{r?inr(r.amt):"–"}</td>
   <td>{l.opt&&<button className={"tg"+(on[l.id]?" on":"")} onClick={()=>setOn({...on,[l.id]:!on[l.id]})}>{on[l.id]?"Included":"Add"}</button>}</td></tr>})}
  <tr><td colSpan={5}><b>Cost price</b></td><td style={{textAlign:"right"}}><b>{inr(e.cost)}</b></td><td/></tr>
  {m.margin&&m.margin>0?<tr><td colSpan={5}>+ Profit margin {m.margin}% (from Settings)</td><td style={{textAlign:"right"}}>{inr(e.cost*m.margin/100)}</td><td/></tr>:null}
  {e.again>0&&<tr><td colSpan={5}>+ Fabrication added again (as in the client's sheet)</td><td style={{textAlign:"right"}}>{inr(e.again)}</td><td/></tr>}
  <tr><td colSpan={5}><b>{m.gstPct>0?"Selling price without GST (company rate)":"Selling price (company rate)"}</b></td><td style={{textAlign:"right"}}><b>{inr(e.sellEx)}</b></td><td/></tr>
  {m.gstPct>0&&<><tr><td colSpan={5}>GST {m.gstPct}% (everything except fabrication)</td><td style={{textAlign:"right"}}>{inr(e.gst)}</td><td/></tr>
  <tr><td colSpan={5}><b>Selling price with GST (customer rate)</b></td><td style={{textAlign:"right"}}><b>{inr(e.sellInc)}</b></td><td/></tr></>}</tbody></table></div>
  <p className="spec">Change a rate or a formula and it saves for everyone; the Products page and new quotations pick it up straight away.</p></div>

 <div className="card"><h3>Rate chart (selling rate per sq ft, no GST)</h3>
  <table>{th(["Size (ft)","Cost / sq ft","Selling / sq ft","Selling / window","Client's chart","Check"])}<tbody>
  {m.sizes.map(([a,b],i)=>{const x=evaluate(m,a,b,{}),c=m.chart?.[i];const okc=c!==undefined&&Math.abs(Math.round(x.perSqEx)-c)<=1;
   return<tr key={i}><td>{a} × {b}</td><td>{inr(x.perSqCost)}</td><td><b>{inr(x.perSqEx)}</b></td><td>{inr(x.sellEx)}</td><td>{c!==undefined?inr(c):"–"}</td><td>{c===undefined?"–":okc?<span style={{color:"#1d6b35"}}>✓ matches</span>:<span style={{color:"#c0392b"}}>differs</span>}</td></tr>})}</tbody></table>
  {m.chart&&<p className="spec">"Client's chart" is the rate table at the bottom of his Excel file. A ✓ means this calculator gives the same rate (within ₹1).</p>}</div>

 {Object.keys(m.weights).length>0&&<div className="card"><h3>Aluminium section weights</h3><p className="spec">Weight of one 12 ft bar (kg). Use the short name in a formula, e.g. <b>t2top</b>.</p>
  <div className="f">{Object.entries(m.weights).map(([k,x])=><div key={k}><label>{x.n} · {k}</label><input type="number" step="any" key={k+x.kg12} defaultValue={x.kg12} onBlur={v=>+v.target.value!==x.kg12&&edit(n=>{n.weights[k].kg12=+v.target.value})}/></div>)}</div></div>}

 <div className="card"><h3>Open points with the client</h3><ul style={{margin:0,paddingLeft:18}}>{m.notes.map(x=><li key={x} className="spec">{x}</li>)}</ul>
  <p className="spec">Lines marked ⚠ above are where his sheet is unclear or inconsistent. This calculator copies his sheet so the numbers match his; correct the rate or formula here once he confirms.</p></div></>;
}
export const defaultModelIds=Object.keys(DEFAULT_MODELS);