"use client";
import {useState} from "react";
import {evaluate,resolveModels,variantsOf,DEFAULT_MODELS,RESERVED,Model} from "./lib/costmodel";
const inr=(n:number)=>"₹"+Math.round(n).toLocaleString("en-IN");
const n2=(n:number)=>(Math.round(n*100)/100).toLocaleString("en-IN");
const th=(a:string[])=><thead><tr>{a.map((x,i)=><th key={x+i}>{x}</th>)}</tr></thead>;
const NAME=/^[A-Za-z_][A-Za-z0-9_]*$/;
const num=(s:string)=>s.trim()===""?undefined:+s;
const isCustom=(id:string)=>!DEFAULT_MODELS[id]&&id!=="upvc82";
const slug=(s:string)=>"c-"+(s.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,22)||"calc")+"-"+Date.now().toString(36).slice(-4);
const sizesText=(m:Model)=>m.sizes.map(([a,b])=>a+"x"+b).join(", ");
const parseSizes=(t:string):[number,number][]=>t.split(",").map(x=>x.trim().match(/^(\d*\.?\d+)\s*[x×*]\s*(\d*\.?\d+)$/)).filter(Boolean).map(r=>[+r![1],+r![2]] as [number,number]);
const LIM:[string,string][]=[["minH","Min height (ft)"],["maxH","Max height (ft)"],["minW","Min width (ft)"],["maxW","Max width (ft)"]];

/** Cost calculator screen for formula-based products. Rates and formulas can be changed; "Edit structure" adds or removes cost lines, named values, links and limits. */
export default function CostModels({CM,setCM,sel,P,onGone}:{CM:any;setCM:(v:any)=>void;sel:string;P:any[];onGone:()=>void}){
 const M=resolveModels(CM),m:Model=M[sel]||M["alu-2t"];
 const[h,setH]=useState(4),[w,setW]=useState(5),[qty,setQty]=useState(1),[on,setOn]=useState<Record<string,boolean>>({}),[adv,setAdv]=useState(false);
 const e=evaluate(m,h,w,on),custom=isCustom(m.id),edited=!!CM?.ov?.[m.id],par=m.parent?M[m.parent]:null;
 const edit=(fn:(n:Model)=>void)=>{const n:Model=JSON.parse(JSON.stringify(m));fn(n);setCM({...CM,ov:{...(CM?.ov||{}),[m.id]:n}})};
 const reset=()=>{const o={...(CM?.ov||{})};delete o[m.id];setCM({...CM,ov:o})};
 const del=()=>{if(!confirm("Delete the calculator “"+m.name+"”? Products linked to it go back to a manually typed rate."))return;const o={...(CM?.ov||{})};delete o[m.id];setCM({...CM,ov:o});onGone()};
 const bad=(k:string,cur?:string)=>!NAME.test(k)?"Use letters, numbers and _ only, and do not start with a number.":RESERVED.includes(k)?"“"+k+"” is reserved.":(k!==cur&&(Object.prototype.hasOwnProperty.call(m.weights,k)||(m.vars||[]).some(([x])=>x===k)))?"That name is already used.":"";
 const linked=(m.products||[]).map(id=>P.find(p=>p.id===id)).filter(Boolean),free=P.filter(p=>!(m.products||[]).includes(p.id));
 const L:any=m.limits||{};
 return<>
 <div className="card"><div className="row"><div><h3 style={{margin:0}}>{m.name}</h3>{par&&<div className="spec">Variant of {par.name}</div>}
  <div className="spec">{linked.length?"Used for: "+linked.map((p:any)=>p.name).join(", "):"Not linked to a product yet. Open “Edit structure” to link one."}</div></div><div className="sp"/>
  <button className={"tg"+(adv?" on":"")} onClick={()=>setAdv(!adv)}>{adv?"Done editing structure":"Edit structure"}</button>
  {custom?<button className="btn s r" onClick={del}>Delete calculator</button>:edited&&<button className="btn s g" onClick={reset}>Reset to the client's file</button>}</div>
  <p className="spec">Sizes are in <b>feet</b>. The selling rate is what the Products page and quotations use; it changes with the window size. Try a size below.</p>
  <div className="f"><div><label>Height (ft)</label><input type="number" step="any" value={h||""} onChange={x=>setH(+x.target.value)}/></div>
  <div><label>Width (ft)</label><input type="number" step="any" value={w||""} onChange={x=>setW(+x.target.value)}/></div>
  <div><label>Windows</label><input type="number" min={1} value={qty} onChange={x=>setQty(Math.max(1,+x.target.value))}/></div></div></div>

 {adv&&<div className="card"><h3>Details</h3>
  <div className="f"><div><label>Name</label><input key={m.id+"n"+m.name} defaultValue={m.name} onBlur={x=>x.target.value.trim()&&x.target.value!==m.name&&edit(n=>{n.name=x.target.value.trim()})}/></div>
  <div><label>Short label (button text)</label><input key={m.id+"l"+m.label} defaultValue={m.label} onBlur={x=>x.target.value.trim()&&x.target.value!==m.label&&edit(n=>{n.label=x.target.value.trim()})}/></div>
  <div><label>Card rate is shown at (height × width, ft)</label><div className="row" style={{margin:0}}>
   {[0,1].map(k=><input key={m.id+"r"+k+(m.ref||[])[k]} type="number" step="any" style={{width:90}} defaultValue={(m.ref||m.sizes[0]||[4,4])[k]} onBlur={x=>{const v=+x.target.value;if(v>0)edit(n=>{const r:[number,number]=[...(n.ref||n.sizes[0]||[4,4])] as [number,number];r[k]=v;n.ref=r})}}/>)}</div></div></div>
  <div style={{marginTop:10}}><label>Used for these products</label>
   <div className="row" style={{margin:"4px 0 8px"}}>{linked.map((p:any)=><button key={p.id} className="tg on" title="Remove this link" onClick={()=>edit(n=>{n.products=(n.products||[]).filter(x=>x!==p.id)})}>{p.name} ✕</button>)}{!linked.length&&<span className="spec">None yet</span>}</div>
   <select value="" onChange={x=>x.target.value&&edit(n=>{n.products=[...(n.products||[]),x.target.value]})}><option value="">+ Link a product…</option>
    {free.map((p:any)=><option key={p.id} value={p.id}>{p.name}{variantsOf(p.id,M).length?"  (already has a calculator: this becomes a variant)":""}</option>)}</select></div>
  <div className="f" style={{marginTop:10}}><div><label>Profit margin</label><select value={m.settingsMargin?"co":"fx"} onChange={x=>edit(n=>{if(x.target.value==="co")n.settingsMargin=true;else{n.settingsMargin=false;n.margin=n.margin||25}})}><option value="co">Company margin (from Settings)</option><option value="fx">Fixed % for this product</option></select></div>
   {!m.settingsMargin&&<div><label>Margin %</label><input type="number" step="any" key={m.id+"mg"+m.margin} defaultValue={m.margin||0} onBlur={x=>+x.target.value!==(m.margin||0)&&edit(n=>{n.margin=+x.target.value})}/></div>}
   <div><label>GST % added (0 = none)</label><input type="number" step="any" key={m.id+"g"+m.gstPct} defaultValue={m.gstPct} onBlur={x=>+x.target.value!==m.gstPct&&edit(n=>{n.gstPct=+x.target.value||0})}/></div></div>
  <div className="f" style={{marginTop:10}}>{LIM.map(([k,lb])=><div key={k}><label>{lb}</label><input type="number" step="any" placeholder="no limit" key={m.id+k+L[k]} defaultValue={L[k]??""} onBlur={x=>{const v=num(x.target.value);if(v!==L[k])edit(n=>{const l:any={...(n.limits||{})};if(v===undefined||!(v>0))delete l[k];else l[k]=v;n.limits=l})}}/></div>)}</div>
  <p className="spec">Size limits only warn in estimates and site visits when a size is outside what you can make; they never block.</p>
  <div style={{marginTop:6}}><label>Standard sizes for the rate chart (height x width in feet, separated by commas)</label><input key={m.id+"sz"+sizesText(m)} defaultValue={sizesText(m)} placeholder="2x2, 3x3, 4x5" onBlur={x=>{const s=parseSizes(x.target.value);if(s.length&&JSON.stringify(s)!==JSON.stringify(m.sizes))edit(n=>{n.sizes=s;delete n.chart})}}/></div>
  <div style={{marginTop:10}}><label>Notes (one per line)</label><textarea key={m.id+"nt"+m.notes.join("|")} defaultValue={m.notes.join("\n")} onBlur={x=>{const v=x.target.value.split("\n").map(s=>s.trim()).filter(Boolean);if(JSON.stringify(v)!==JSON.stringify(m.notes))edit(n=>{n.notes=v})}}/></div></div>}

 <div className="grid">{([["Area",n2(e.area*qty)+" sq ft","#2b7bb9"],["Cost per window",inr(e.cost),"#e8590c"],["Selling rate / sq ft",inr(e.perSqEx),"#2f9e44"],["Selling total"+(m.gstPct>0?" (no GST)":""),inr(e.sellEx*qty),"#7c5cd6"]] as string[][]).map(([a,b,c])=><div className="stat" key={a} style={{"--c":c} as any}><small>{a}</small><b>{b}</b></div>)}</div>

 <div className="card"><h3>Cost lines (per window)</h3>
  <div style={{overflowX:"auto"}}><table>{th(["Cost line","Quantity formula (H, W, A = H×W)","Qty","Unit","Rate ₹","Amount",adv?"Options":""])}<tbody>
  {m.lines.map((l,i)=>{const r=e.lines.find(x=>x.id===l.id);const optOn=!l.opt||on[l.id];
   return<tr key={l.id} style={!optOn?{opacity:.55}:undefined}>
   <td>{adv?<><input key={l.id+"nm"+l.name} defaultValue={l.name} onBlur={x=>x.target.value!==l.name&&edit(n=>{n.lines[i].name=x.target.value.trim()||"Cost line"})}/><input style={{marginTop:6}} placeholder="Note (optional)" key={l.id+"nt"+l.note} defaultValue={l.note||""} onBlur={x=>x.target.value!==(l.note||"")&&edit(n=>{n.lines[i].note=x.target.value.trim()||undefined})}/></>
     :<><b>{l.name}</b>{l.note&&<div className="spec" style={{maxWidth:260}}>⚠ {l.note}</div>}</>}</td>
   <td><input key={l.id+l.qty} defaultValue={l.qty} style={{minWidth:260,borderColor:r?.err?"#c0392b":undefined}} onBlur={x=>x.target.value!==l.qty&&edit(n=>{n.lines[i].qty=x.target.value})}/>{r?.err&&<div className="spec" style={{color:"#c0392b"}}>{r.err}</div>}</td>
   <td>{r?n2(r.q):"–"}</td>
   <td>{adv?<input style={{width:78}} key={l.id+"u"+l.unit} defaultValue={l.unit} onBlur={x=>x.target.value!==l.unit&&edit(n=>{n.lines[i].unit=x.target.value.trim()||"pcs"})}/>:l.unit}</td>
   <td><input type="number" step="any" style={{width:90}} key={l.id+l.rate} defaultValue={l.rate} onBlur={x=>+x.target.value!==l.rate&&edit(n=>{n.lines[i].rate=+x.target.value})}/></td>
   <td style={{textAlign:"right"}}>{r?inr(r.amt):"–"}</td>
   <td>{adv?<div style={{display:"flex",flexDirection:"column",gap:4}}>
     <label style={{display:"flex",gap:6,alignItems:"center",fontSize:13}}><input type="checkbox" style={{width:"auto"}} checked={!!l.opt} onChange={x=>edit(n=>{n.lines[i].opt=x.target.checked||undefined})}/> Optional extra</label>
     {m.gstPct>0&&<label style={{display:"flex",gap:6,alignItems:"center",fontSize:13}}><input type="checkbox" style={{width:"auto"}} checked={l.gst} onChange={x=>edit(n=>{n.lines[i].gst=x.target.checked})}/> GST applies</label>}
     <button className="btn s r" onClick={()=>edit(n=>{n.lines.splice(i,1);n.addAgain=n.addAgain.filter(a=>a!==l.id)})}>Remove line</button></div>
     :l.opt&&<button className={"tg"+(on[l.id]?" on":"")} onClick={()=>setOn({...on,[l.id]:!on[l.id]})}>{on[l.id]?"Included":"Add"}</button>}</td></tr>})}
  <tr><td colSpan={5}><b>Cost price</b></td><td style={{textAlign:"right"}}><b>{inr(e.cost)}</b></td><td/></tr>
  {m.margin&&m.margin>0?<tr><td colSpan={5}>+ Profit margin {m.margin}%{m.settingsMargin?" (from Settings)":""}</td><td style={{textAlign:"right"}}>{inr(e.cost*m.margin/100)}</td><td/></tr>:null}
  {e.again>0&&<tr><td colSpan={5}>+ Fabrication added again (as in the client's sheet)</td><td style={{textAlign:"right"}}>{inr(e.again)}</td><td/></tr>}
  <tr><td colSpan={5}><b>{m.gstPct>0?"Selling price without GST (company rate)":"Selling price (company rate)"}</b></td><td style={{textAlign:"right"}}><b>{inr(e.sellEx)}</b></td><td/></tr>
  {m.gstPct>0&&<><tr><td colSpan={5}>GST {m.gstPct}%{m.lines.some(l=>!l.gst)?" (not on lines marked no-GST)":""}</td><td style={{textAlign:"right"}}>{inr(e.gst)}</td><td/></tr>
  <tr><td colSpan={5}><b>Selling price with GST (customer rate)</b></td><td style={{textAlign:"right"}}><b>{inr(e.sellInc)}</b></td><td/></tr></>}</tbody></table></div>
  {adv&&<p><button className="btn s g" onClick={()=>edit(n=>{n.lines.push({id:"l"+Date.now().toString(36),name:"New cost line",qty:"A",unit:"sqft",rate:0,gst:n.gstPct>0})})}>+ Add cost line</button></p>}
  <p className="spec">Change a rate or a formula and it saves for everyone; the Products page and new quotations pick it up straight away. Formulas can use <b>H</b>, <b>W</b>, <b>A</b> (area), named values and weights below, + − × ÷ ( ), and <b>ceil( )</b> <b>floor( )</b> <b>round( )</b> <b>min( , )</b> <b>max( , )</b> <b>if(condition, then, else)</b>. Example: <b>ceil(W/3)*2</b> or <b>max(A,12)</b>.</p>
  {e.verr&&<p className="spec" style={{color:"#c0392b"}}>A named value has a problem: {e.verr}</p>}</div>

 {(adv||(m.vars||[]).length>0)&&<div className="card"><h3>Named values</h3><p className="spec">Work something out once and use its name in any formula. Example: name <b>panels</b>, formula <b>ceil(W/3)</b>, then use <b>panels*H</b> in a cost line. Values are worked out top to bottom.</p>
  <table>{th(["Name","Formula","Value now",""])}<tbody>
  {(m.vars||[]).map(([k,x],i)=><tr key={k+i}>
   <td>{adv?<input style={{width:130}} key={k+"k"+i} defaultValue={k} onBlur={t=>{const v=t.target.value.trim();if(v===k)return;const msg=bad(v,k);if(msg){alert(msg);t.target.value=k;return}edit(n=>{n.vars![i][0]=v})}}/>:<b>{k}</b>}</td>
   <td>{adv?<input style={{minWidth:240}} key={k+"f"+x} defaultValue={x} onBlur={t=>t.target.value!==x&&edit(n=>{n.vars![i][1]=t.target.value})}/>:x}</td>
   <td>{n2(e.vals[k]??0)}</td><td>{adv&&<button className="btn s r" onClick={()=>edit(n=>{n.vars=(n.vars||[]).filter((_,j)=>j!==i)})}>✕</button>}</td></tr>)}</tbody></table>
  {adv&&<p><button className="btn s g" onClick={()=>edit(n=>{let c=1;const used=new Set((n.vars||[]).map(v=>v[0]));while(used.has("v"+c)||Object.prototype.hasOwnProperty.call(n.weights,"v"+c))c++;n.vars=[...(n.vars||[]),["v"+c,"H"]]})}>+ Add named value</button></p>}</div>}

 {(adv||Object.keys(m.weights).length>0)&&<div className="card"><h3>Aluminium section weights</h3><p className="spec">Weight of one 12 ft bar (kg), as kg per foot in formulas. Use the short name in a formula, e.g. <b>t2top</b>.</p>
  <div className="f">{Object.entries(m.weights).map(([k,x])=><div key={k}><label>{x.n} · {k}</label><div className="row" style={{margin:0}}><input type="number" step="any" key={k+x.kg12} defaultValue={x.kg12} onBlur={v=>+v.target.value!==x.kg12&&edit(n=>{n.weights[k].kg12=+v.target.value})}/>{adv&&<button className="btn s r" title="Remove" onClick={()=>edit(n=>{delete n.weights[k]})}>✕</button>}</div>
   {adv&&<input style={{marginTop:6}} placeholder="Label" key={k+"lb"+x.n} defaultValue={x.n} onBlur={v=>v.target.value!==x.n&&edit(n=>{n.weights[k].n=v.target.value.trim()||k})}/>}</div>)}</div>
  {adv&&<p><button className="btn s g" onClick={()=>edit(n=>{let c=1;while(Object.prototype.hasOwnProperty.call(n.weights,"w"+c)||(n.vars||[]).some(v=>v[0]==="w"+c))c++;n.weights["w"+c]={n:"New section",kg12:0}})}>+ Add a section weight</button></p>}</div>}

 <div className="card"><h3>Rate chart (selling rate per sq ft{m.gstPct>0?", no GST":""})</h3>
  <table>{th(["Size (ft)","Cost / sq ft","Selling / sq ft","Selling / window","Client's chart","Check"])}<tbody>
  {m.sizes.map(([a,b],i)=>{const x=evaluate(m,a,b,{}),c=m.chart?.[i];const okc=c!==undefined&&Math.abs(Math.round(x.perSqEx)-c)<=1;
   return<tr key={i}><td>{a} × {b}</td><td>{inr(x.perSqCost)}</td><td><b>{inr(x.perSqEx)}</b></td><td>{inr(x.sellEx)}</td><td>{c!==undefined?inr(c):"–"}</td><td>{c===undefined?"–":okc?<span style={{color:"#1d6b35"}}>✓ matches</span>:<span style={{color:"#c0392b"}}>differs</span>}</td></tr>})}</tbody></table>
  {m.chart&&<p className="spec">"Client's chart" is the rate table at the bottom of his Excel file. A ✓ means this calculator gives the same rate (within ₹1).</p>}</div>

 {!adv&&m.notes.length>0&&<div className="card"><h3>Open points with the client</h3><ul style={{margin:0,paddingLeft:18}}>{m.notes.map(x=><li key={x} className="spec">{x}</li>)}</ul>
  <p className="spec">Lines marked ⚠ above are where his sheet is unclear or inconsistent. This calculator copies his sheet so the numbers match his; correct the rate or formula here once he confirms.</p></div>}</>;
}

/** Form to create a new calculator: start blank or copy an existing one, and link it to a product. */
export function NewCalc({CM,setCM,P,MOD,onCreated}:{CM:any;setCM:(v:any)=>void;P:any[];MOD:Record<string,Model>;onCreated:(id:string)=>void}){
 const[name,setName]=useState(""),[pid,setPid]=useState(""),[from,setFrom]=useState("");
 const create=()=>{if(!name.trim())return;const id=slug(name),base:Model|null=from&&MOD[from]?JSON.parse(JSON.stringify(MOD[from])):null;
  const nm:Model=base?{...base,id,name:name.trim(),label:name.trim(),parent:undefined,chart:undefined,src:undefined,products:pid?[pid]:[],notes:[]}
   :{id,name:name.trim(),label:name.trim(),gstPct:0,addAgain:[],margin:25,settingsMargin:true,sizes:[[3,3],[4,4],[5,5]],ref:[4,4],weights:{},products:pid?[pid]:[],notes:[],
     lines:[{id:"l1",name:"Glass",qty:"A",unit:"sqft",rate:0,gst:false},{id:"l2",name:"Fabrication",qty:"A",unit:"sqft",rate:0,gst:false}]};
  setCM({...CM,ov:{...(CM?.ov||{}),[id]:nm}});onCreated(id)};
 return<div className="card"><h3>New calculator</h3>
  <p className="spec">A calculator turns a product's cost lines (material, glass, hardware, labour…) into a selling rate that changes with the window size. Start from a copy of a similar calculator, then change its lines.</p>
  <div className="f"><div><label>Name</label><input value={name} placeholder="e.g. German 25 series 2 track window" onChange={x=>setName(x.target.value)}/></div>
  <div><label>Product it is for</label><select value={pid} onChange={x=>setPid(x.target.value)}><option value="">Choose later</option>{P.map(p=><option key={p.id} value={p.id}>{p.name}{variantsOf(p.id,MOD).length?"  (already has a calculator)":""}</option>)}</select></div>
  <div><label>Start from</label><select value={from} onChange={x=>setFrom(x.target.value)}><option value="">A blank calculator (glass + fabrication)</option>{Object.values(MOD).map(m=><option key={m.id} value={m.id}>A copy of: {m.name}</option>)}</select></div></div>
  <p><button className="btn" disabled={!name.trim()} style={{opacity:name.trim()?1:.5}} onClick={create}>Create calculator</button></p>
  <p className="spec">After creating, use “Edit structure” to add cost lines, set size limits and link more products. Until its rates are filled in, quotations for the product are blocked from being converted, so no ₹0 price goes out.</p></div>;
}
export const defaultModelIds=Object.keys(DEFAULT_MODELS);