"use client";
import {useState} from "react";
import {IS,MAP,ITEM_LAST} from "./lib/stages";
import {CUT_MATCHES,cutCodeOf,cutRecipes} from "./lib/cutrecipes";
import {defLay,defMesh} from "./lib/winlayout";
import CuttingReport from "./CuttingReport";
import {useCloudDoc} from "./lib/useCloud";
import {D} from "./Costing";
import {toMm,toIn,fmtSize} from "./lib/dim";
import {unitKind,unitLabel,unitShort,fmtQty} from "./lib/uqc";

const CG=(a:number[])=><colgroup>{a.map((w,i)=><col key={i} style={{width:w+"%"}}/>)}</colgroup>;
export default function Production({O,setO,S,go,P,qOf,sel,onSel}:any){
 const[jc,setJc]=useState<any>(null),[js,setJs]=useState("all"),[fs,setFs]=useState("all"),[done,setDone]=useState(false),[cf,setCf]=useState<any>(null),[oc,setOc]=useState(true),[sh,setSh]=useState<any>(null);
 const[RC]=useCloudDoc<any>("recipe",D);
 const ist=(o:any)=>(o.lines||[]).map((_:any,j:number)=>(o.ist||[])[j]||0);
 const items=O.flatMap((o:any)=>(o.lines||[]).map((l:any,i:number)=>({o,l,i,s:ist(o)[i]})));
 const setStage=(o:any,i:number,v:number)=>setO(O.map((x:any)=>{if(x.id!==o.id)return x;const a=ist(x);a[i]=Math.max(0,Math.min(ITEM_LAST,v));return{...x,ist:a,stage:MAP[Math.min(...a)]}}));
 const rc=(l:any)=>cutCodeOf((P||[]).find((p:any)=>p.id===l.pid));
 const cut=(o:any,only?:number[])=>{if(o.dim==="kg"){alert("Items priced by weight have no cutting sizes.");return}const f=toMm[o.dim]||25.4,L=(o.lines||[]).filter((l:any,j:number)=>l.w>0&&l.h>0&&CUT_MATCHES.includes(rc(l))&&(!only||only.includes(j)));if(!L.length){alert("No items in this order have a cutting recipe yet.");return}
  const m=rc(L[0]),L2=L.filter((l:any)=>rc(l)===m);if(L2.length<L.length)alert("This order has items with different cutting recipes. Only the first group is opened; open Bar cutting again for the others.");
  localStorage.setItem("ng2_cutjob",JSON.stringify({recipe:m,job:{project:[o.name,o.site].filter(Boolean).join(" – "),code:o.no||""},rows:L2.map((l:any)=>({h:Math.round(l.h*f),w:Math.round(l.w*f),q:l.qty,n:l.loc||"",g:(()=>{const gg=l.gl||(P||[]).find((p:any)=>p.id===l.pid)?.glass||"";return gg&&gg!=="-"?gg:""})()}))}));go("bar")};
 if(sh){const o=O.find((x:any)=>x.id===sh.id)||sh,f=toMm[o.dim]||25.4,recs=cutRecipes(RC);
  const rows=(o.lines||[]).filter((l:any)=>o.dim!=="kg"&&l.w>0&&l.h>0).map((l:any)=>{const p=(P||[]).find((z:any)=>z.id===l.pid)||{},gg=l.gl||p.glass||"",g=gg&&gg!=="-"?gg:"",lay=(l.lay||defLay(l.name)) as any,code=cutCodeOf(p);
   return{h:Math.round(l.h*f),w:Math.round(l.w*f),q:l.qty,n:l.loc||"",g,rec:recs.find(r=>r.match===code),nm:l.name,rem:l.rem||"",add:l.add||[],prod:{series:p.series,finish:p.finish},
    spec:{lay,W:Math.round(l.w*f),H:Math.round(l.h*f),panels:2,mesh:lay==="slider"?(l.mesh??defMesh(l.name)):false,bf:l.bf||0,hinge:l.hinge==="R"?"R":"L",toughened:/tough/i.test(g)}}});
  return<><div className="row noprint"><button className="btn g" onClick={()=>setSh(null)}>← Back to the board</button><button className="btn" onClick={()=>window.print()}>Print / Save as PDF</button></div>
   <CuttingReport rows={rows} project={[o.name,o.site].filter(Boolean).join(" – ")} code={o.no||""} date={new Date().toISOString().slice(0,10)} S={S}/></>}
 if(jc){const o=O.find((x:any)=>x.id===jc.id)||jc,f=o.dim==="kg"?1:(toIn[o.dim]||1),kg=o.dim==="kg",box=<td>☐</td>;
  return<><div className="row noprint"><button className="btn g" onClick={()=>setJc(null)}>← Back</button><button className="btn" onClick={()=>window.print()}>Print job card</button></div>
  <div className="doc qd"><div className="top"><div className="co"><div className="logo"/><div><h2>Job card</h2><div className="spec">{S.name}</div></div></div><div className="meta"><div className="qt" style={{fontSize:26}}>{o.no}</div><table><tbody><tr><td>Customer</td><td><b>{o.name}</b></td></tr><tr><td>Site</td><td>{o.site||"-"}</td></tr><tr><td>Phone</td><td>{o.phone||"-"}</td></tr></tbody></table></div></div><div className="rule"/>
  <table className="it" style={{marginTop:20}}>{CG([4,34,11,11,6,9,8,8,9])}<thead><tr>{["#","Item & specification","Size (in)","Size (mm)","Qty","Cut / Fab","Glaze","QC","Ready"].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>
  {(o.lines||[]).map((l:any,i:number)=><tr key={i}><td>{i+1}</td><td><b>{l.name}</b><div className="spec">{l.spec}{l.add.length?" · + "+l.add.join(", "):""}</div></td><td>{l.cp&&unitKind(l.unit)==="measure"?fmtQty(l.unit,l.qty)+" "+unitShort(l.unit):kg&&!l.cp?(l.wt||0)+" kg":l.w>0?Math.round(l.w*f*10)/10+" × "+Math.round(l.h*f*10)/10:"–"}</td><td>{l.cp&&unitKind(l.unit)==="measure"?unitLabel(l.unit):kg&&!l.cp?"–":l.w>0?Math.round(l.w*f*25.4)+" × "+Math.round(l.h*f*25.4):"–"}</td><td>{l.cp&&unitKind(l.unit)==="measure"?fmtQty(l.unit,l.qty):l.qty}</td>{[1,2,3,4].map(n=>{const s=(o.ist||[])[i]||0;return<td key={n} style={{fontWeight:700,fontSize:15,color:s>n?"#1e7a38":s===n?"#b9793a":undefined}}>{s>n?"✓":s===n?"◔":"☐"}</td>})}</tr>)}</tbody></table>
  <p className="spec" style={{marginTop:10}}>☐ not started &nbsp; ◔ in progress &nbsp; ✓ done — these update automatically from the Production board.</p>
  <div className="tb"><div><small>Production notes</small><div style={{height:70,borderBottom:"1px solid #c3cfd4"}}/></div><div className="bank"><small>Delivery &amp; installation</small>Address: {o.addr||o.site||"-"}<br/>Target date: ____________</div></div>
  <div className="sig"><div><span/>Production supervisor</div><div><span/>Quality check</div></div></div></>}
 const ask=(o:any,i:number,to:number)=>{const from=ist(o)[i];if(to!==from){setOc(true);setCf({o,i,from,to})}};
 const jobs=O.filter((o:any)=>(js==="all"||o.id===js)&&(done||!(o.lines||[]).length||ist(o).some((v:number)=>v<ITEM_LAST)));
 const rows=(o:any)=>(o.lines||[]).map((l:any,i:number)=>({l,i,s:ist(o)[i]})).filter((x:any)=>fs==="all"||x.s===+fs);
 const shown=jobs.filter((o:any)=>fs==="all"||rows(o).length);
 const all=shown.flatMap((o:any)=>rows(o));
 const n=(a:number,b:number)=>all.filter((x:any)=>x.s>=a&&x.s<=b).length;
 return<><div className="row"><h1 style={{margin:0}}>Production board</h1></div>
  {!O.length&&<div className="card">Accept a quotation and convert it to an order. Its items appear here automatically.</div>}
  {O.length>0&&<div className="card">
   <div className="row" style={{marginTop:0}}>
    <div><label>Job</label><select value={js} onChange={e=>setJs(e.target.value)}><option value="all">All jobs</option>{O.map((o:any)=><option key={o.id} value={o.id}>{o.no} · {o.name}</option>)}</select></div>
    <div><label>Stage</label><select value={fs} onChange={e=>setFs(e.target.value)}><option value="all">All stages</option>{IS.map((x,i)=><option key={x} value={i}>{x}</option>)}</select></div>
    <div className="sp"/><label style={{alignSelf:"flex-end"}}><input type="checkbox" checked={done} onChange={e=>setDone(e.target.checked)}/> Show finished jobs</label></div>
   <p className="spec" style={{margin:"4px 0 12px"}}>{all.length} item{all.length===1?"":"s"}: {n(0,0)} waiting, {n(1,4)} in production, {n(5,5)} ready, {n(6,7)} dispatched or installed.</p>
   <div style={{overflowX:"auto"}}><table><thead><tr><th>#</th><th>Item</th><th>Size</th><th>Qty</th><th>Stage</th><th></th></tr></thead><tbody>
   {shown.map((o:any)=>{const ok=o.dim!=="kg"&&(o.lines||[]).some((l:any)=>l.w>0&&l.h>0&&CUT_MATCHES.includes(rc(l)));return[
    <tr key={o.id}><td colSpan={6} style={{background:"#eef3f5"}}><div className="row" style={{margin:0}}><b>{o.no} · {o.name}</b><span className="spec">{[o.site,qOf(o)&&"Quotation "+qOf(o)].filter(Boolean).join(" · ")}</span><div className="sp"/>
     {(o.lines||[]).length>0&&<><button className="btn s g" onClick={()=>setSh(o)}>Production sheet</button><button className="btn s g" onClick={()=>setJc(o)}>Job card</button><button className="btn s g" disabled={!ok} title={ok?"":"No cutting recipe for these items yet"} onClick={()=>cut(o)}>Bar cutting</button></>}</div></td></tr>,
    ...(!(o.lines||[]).length?[<tr key={o.id+"x"}><td colSpan={6} className="spec">Created before items were linked. Convert the quotation again.</td></tr>]:rows(o).map((x:any)=><tr key={o.id+x.i}>
     <td>{x.i+1}</td><td>{x.l.name}{x.l.loc?<div className="spec">{x.l.loc}</div>:null}{x.l.desc?<div className="spec">{x.l.desc}</div>:null}</td><td>{x.l.cp&&unitKind(x.l.unit)==="measure"?unitLabel(x.l.unit):o.dim==="kg"&&!x.l.cp?(x.l.wt||0)+" kg":x.l.w>0&&x.l.h>0?fmtSize(x.l.w,x.l.h,o.dim==="kg"?"in":o.dim):x.l.cp?unitLabel(x.l.unit):"–"}</td><td>{x.l.cp&&unitKind(x.l.unit)==="measure"?fmtQty(x.l.unit,x.l.qty):x.l.qty}</td>
     <td><select value={x.s} onChange={e=>ask(o,x.i,+e.target.value)}>{IS.map((t,si)=><option key={t} value={si}>{t}</option>)}</select></td>
     <td><button className="btn s" disabled={x.s>=ITEM_LAST} onClick={()=>ask(o,x.i,x.s+1)}>{x.s>=ITEM_LAST?"Done":"→ "+IS[x.s+1]}</button></td></tr>))]})}
   </tbody></table></div>
   {!shown.length&&<p className="spec">Nothing to show with these filters.</p>}</div>}
  {cf&&(()=>{const l=(cf.o.lines||[])[cf.i]||{},toCut=cf.to===1&&cf.from!==1,idxs:number[]=toCut&&cf.o.dim!=="kg"?(cf.o.lines||[]).map((_:any,j:number)=>j).filter((j:number)=>(j===cf.i||ist(cf.o)[j]===1)&&(cf.o.lines[j].w>0&&cf.o.lines[j].h>0)&&CUT_MATCHES.includes(rc((cf.o.lines||[])[j]))):[],bal=cf.o.total-(cf.o.pay||[]).reduce((a:number,p:any)=>a+p.amt,0),skip=cf.to-cf.from;
   return<div className="ov" onClick={()=>setCf(null)}><div className="modal" style={{width:470}} onClick={e=>e.stopPropagation()}>
    <h3>Move this item to {IS[cf.to]}?</h3>
    <p style={{margin:"4px 0"}}><b>{cf.o.no} · {cf.o.name}</b></p>
    <p className="spec" style={{margin:"0 0 12px"}}>Item {cf.i+1}: {l.name} · {l.cp&&unitKind(l.unit)==="measure"?fmtQty(l.unit,l.qty)+" "+unitShort(l.unit):cf.o.dim==="kg"&&!l.cp?(l.wt||0)+" kg":fmtSize(l.w,l.h,cf.o.dim==="kg"?"in":cf.o.dim)} · qty {l.cp&&unitKind(l.unit)==="measure"?fmtQty(l.unit,l.qty):l.qty}</p>
    <div style={{fontSize:17,padding:"10px 12px",background:"#f1f5f6",borderRadius:6}}>{IS[cf.from]} &nbsp;→&nbsp; <b>{IS[cf.to]}</b></div>
    {skip>1&&<div style={{marginTop:10,background:"#fff4e5",border:"1px solid #e8a33d",padding:"8px 10px",borderRadius:4}}><b>This skips {skip-1} stage{skip>2?"s":""}</b> ({IS.slice(cf.from+1,cf.to).join(", ")}). Only continue if that work is already done.</div>}
    {skip<0&&<div style={{marginTop:10,background:"#fff4e5",border:"1px solid #e8a33d",padding:"8px 10px",borderRadius:4}}><b>This moves the item back</b> to an earlier stage.</div>}
    {toCut&&idxs.length>0&&<label style={{display:"block",marginTop:12,background:"#eef6f7",border:"1px solid #bcd9dd",borderRadius:4,padding:"8px 10px"}}><input type="checkbox" checked={oc} onChange={e=>setOc(e.target.checked)}/> <b>Open Bar cutting</b> with the sizes of this order's {idxs.length} item{idxs.length>1?"s":""} in cutting</label>}
    {toCut&&idxs.length===0&&<div className="spec" style={{marginTop:10}}>These items have no cutting recipe yet, so Bar cutting cannot be filled in automatically.</div>}
    {cf.to>=5&&bal>0.5&&<div style={{marginTop:10,background:"#fdecea",border:"1px solid #e08a82",color:"#a32517",padding:"8px 10px",borderRadius:4}}><b>{"₹"+Math.round(bal).toLocaleString("en-IN")} is still unpaid</b> on this order.</div>}
    <div className="row" style={{marginTop:16}}><button className="btn" autoFocus onClick={()=>{setStage(cf.o,cf.i,cf.to);if(toCut&&oc&&idxs.length)cut(cf.o,idxs);setCf(null)}}>Yes, move to {IS[cf.to]}</button><button className="btn g" onClick={()=>setCf(null)}>Cancel</button></div></div></div>})()}</>;
}
