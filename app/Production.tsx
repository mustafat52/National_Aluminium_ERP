"use client";
import {useState} from "react";
const IS=["Pending","Cutting","Fabrication","Glazing","QC","Ready","Dispatched","Installed"],MAP=[1,2,3,4,5,6,7,9];
const CG=(a:number[])=><colgroup>{a.map((w,i)=><col key={i} style={{width:w+"%"}}/>)}</colgroup>;
export default function Production({O,setO,S,go,P}:any){
 const[jc,setJc]=useState<any>(null);
 const ist=(o:any)=>(o.lines||[]).map((_:any,j:number)=>(o.ist||[])[j]||0);
 const items=O.flatMap((o:any)=>(o.lines||[]).map((l:any,i:number)=>({o,l,i,s:ist(o)[i]})));
 const move=(o:any,i:number,d:number)=>setO(O.map((x:any)=>{if(x.id!==o.id)return x;const a=ist(x);a[i]=Math.max(0,Math.min(7,a[i]+d));return{...x,ist:a,stage:MAP[Math.min(...a)]}}));
 const cut=(o:any)=>{const f=o.dim==="mm"?1:25.4,L=(o.lines||[]).filter((l:any)=>(P||[]).find((p:any)=>p.id===l.pid)?.recipe==="upvc80-25t");if(!L.length){alert("No items in this order have a cutting recipe yet. Only the 2.5 track UPVC 80 series sliding window has one so far.");return}
  localStorage.setItem("ng2_cutjob",JSON.stringify(L.map((l:any)=>({h:Math.round(l.h*f),w:Math.round(l.w*f),q:l.qty}))));go("bar")};
 if(jc){const o=O.find((x:any)=>x.id===jc.id)||jc,f=o.dim==="mm"?1/25.4:1,box=<td>☐</td>;
  return<><div className="row noprint"><button className="btn g" onClick={()=>setJc(null)}>← Back</button><button className="btn" onClick={()=>window.print()}>Print job card</button></div>
  <div className="doc qd"><div className="top"><div className="co"><div className="logo"/><div><h2>Job card</h2><div className="spec">{S.name}</div></div></div><div className="meta"><div className="qt" style={{fontSize:26}}>{o.no}</div><table><tbody><tr><td>Customer</td><td><b>{o.name}</b></td></tr><tr><td>Site</td><td>{o.site||"-"}</td></tr><tr><td>Phone</td><td>{o.phone||"-"}</td></tr></tbody></table></div></div><div className="rule"/>
  <table className="it" style={{marginTop:20}}>{CG([4,30,11,11,6,7,7,7,7,10])}<thead><tr>{["#","Item & specification","Size (in)","Size (mm)","Qty","Cut","Fab","Glaze","QC","Pack"].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>
  {(o.lines||[]).map((l:any,i:number)=><tr key={i}><td>{i+1}</td><td><b>{l.name}</b><div className="spec">{l.spec}{l.add.length?" · + "+l.add.join(", "):""}</div></td><td>{Math.round(l.w*f*10)/10} × {Math.round(l.h*f*10)/10}</td><td>{Math.round(l.w*f*25.4)} × {Math.round(l.h*f*25.4)}</td><td>{l.qty}</td>{[1,2,3,4,5].map(n=>{const s=(o.ist||[])[i]||0;return<td key={n} style={{fontWeight:700,fontSize:15,color:s>n?"#1e7a38":s===n?"#b9793a":undefined}}>{s>n?"✓":s===n?"◔":"☐"}</td>})}</tr>)}</tbody></table>
  <p className="spec" style={{marginTop:10}}>☐ not started &nbsp; ◔ in progress &nbsp; ✓ done — these update automatically from the Production board.</p>
  <div className="tb"><div><small>Production notes</small><div style={{height:70,borderBottom:"1px solid #c3cfd4"}}/></div><div className="bank"><small>Delivery &amp; installation</small>Address: {o.addr||o.site||"-"}<br/>Target date: ____________</div></div>
  <div className="sig"><div><span/>Production supervisor</div><div><span/>Quality check</div></div></div></>}
 const cnt=(a:number,b:number)=>items.filter((x:any)=>x.s>=a&&x.s<=b).length;
 return<><h1>Production board</h1>
 <div className="grid">{([["Waiting to start",cnt(0,0),"#94a3ab"],["In production",cnt(1,4),"#e8833a"],["Ready to dispatch",cnt(5,5),"#2f9e44"],["Dispatched / installed",cnt(6,7),"#2b7bb9"]] as any[]).map(([a,b,c])=><div className="stat" key={a} style={{"--c":c} as any}><small>{a}</small><b>{b}</b></div>)}</div>
 <div className="card"><h3>Where every order stands</h3><p className="spec" style={{marginTop:-6}}>Each numbered dot is one window. It moves to the right as the work progresses.</p>
 {O.map((o:any)=>{const a=ist(o),L=o.lines||[],mn=a.length?Math.min(...a):0,mx=a.length?Math.max(...a):0,p=a.length?a.reduce((s:number,v:number)=>s+v,0)*100/(a.length*7):0;
 return<div className="op" key={o.id}><div className="opl"><b>{o.no}</b><div>{o.name}</div><small>{a.length} window item(s)</small></div>
 <div className="opt">{IS.map((n,si)=>{const here=a.map((v:number,i:number)=>({v,i})).filter((x:any)=>x.v===si);return<div key={n} className={"opn s"+si+(si<=mx?" rch":"")+(here.length?" has":"")+(si<mn?" past":"")}><div className="opd">{here.map((x:any)=><i key={x.i} title={L[x.i]?.name} className="dot">{x.i+1}</i>)}</div><span>{n}</span></div>})}</div>
 <div className="opr"><div className="pct">{Math.round(p)}%<small> done</small></div>{a.length?<><button className="btn s" onClick={()=>setJc(o)}>Job card</button><button className="btn s g" onClick={()=>cut(o)}>Cutting plan →</button></>:<span className="spec">Created before items were linked. Convert a quote again.</span>}</div>
 {a.length>0&&<div className="opk">{L.map((l:any,i:number)=><span key={i}><b>{i+1}</b>{l.name} · {l.w}×{l.h} {o.dim||"in"} ×{l.qty}</span>)}</div>}</div>})}
 {!O.length&&<p className="spec">Accept a quotation and convert it to an order. Its items appear here automatically.</p>}</div>
 <h3 style={{margin:"6px 0 12px"}}>Work board</h3>
 <div className="kan">{IS.map((n,si)=>{const col=items.filter((x:any)=>x.s===si);return<div className={"kc s"+si} key={n}><div className="kh">{n}<span>{col.length}</span></div>
 {col.map((x:any)=><div className="kcard" key={x.o.id+x.i}><b>{x.l.name}</b><div className="spec">{x.o.no} · {x.o.name}</div><div className="ksz">{x.l.w}×{x.l.h} {x.o.dim||"in"} · ×{x.l.qty}</div>
 <div className="row" style={{margin:"8px 0 0"}}><button className="btn s g" disabled={si===0} onClick={()=>move(x.o,x.i,-1)}>◀</button><div className="sp"/><button className="btn s" disabled={si===7} onClick={()=>move(x.o,x.i,1)}>{IS[si+1]||"Done"} ▶</button></div></div>)}
 {!col.length&&<div className="kempty">Nothing here</div>}</div>})}</div></>;
}