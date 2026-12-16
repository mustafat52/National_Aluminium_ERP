"use client";
import {useEffect,useState} from "react";
import {useCloudDoc} from "./lib/useCloud";
export const D={frameAdd:6.35,shDrop:76.2,wDed:12.7,beadH:153.35,beadW:176.35,glH:152,glW:6,barLen:5800,wFrame:6.38,wShut:5.0866,wBead:1.334,wMesh:2.9,wInter:0.986,pKg:130,rubKg:120,rubM:3.25,glass:60,mesh:10,lock:50,bear:20,bearN:6,iron:40,ironN:8,screw:10,screwN:8,sil:45,fab:50,fit:20,cShH:84.35,cShW:11.35,cBd:106,cGl:116,cInt:6,cRail:100};
type R=typeof D;
const LBL:[keyof R,string][]=[["frameAdd","Frame = size + (mm)"],["shDrop","Shutter height = frame − (mm)"],["wDed","Shutter width = (frame − x)/2"],["beadH","Bead height = frame − (mm)"],["beadW","Bead width = (frame − x)/2"],["glH","Glass height = H − (mm)"],["glW","Glass width = (W − x)/2"],["barLen","Bar length (mm)"],
["cShH","CUTTING: sash height = frame − (mm)"],["cShW","CUTTING: sash width = (frame − x)/2"],["cBd","CUTTING: bead = sash − (mm)"],["cGl","CUTTING: glass = sash − (mm)"],["cInt","CUTTING: interlock = sash height − (mm)"],["cRail","CUTTING: guide rail = W − (mm)"],["wFrame","Frame bar kg"],["wShut","Shutter bar kg"],["wBead","Bead bar kg"],["wMesh","Mesh bar kg"],["wInter","Interlock bar kg"],["pKg","Profile ₹/kg"],["rubKg","Rubber ₹/kg"],["rubM","Rubber m per kg"],["glass","Glass ₹/sqft"],["mesh","Mesh ₹/sqft (half area)"],["lock","Touch lock ₹/window"],["bear","Bearing ₹ each"],["bearN","Bearings/window"],["iron","Reinforcement ₹ each"],["ironN","Reinf. pcs/window"],["screw","Screw ₹ each"],["screwN","Screws/window"],["sil","Silicone ₹/window"],["fab","Fabrication ₹/sqft"],["fit","Fitting ₹/sqft"]];
type Row={h:number;w:number;q:number};
const inr=(n:number)=>"₹"+Math.round(n).toLocaleString("en-IN");const r1=(n:number)=>Math.round(n*10)/10;
export function run(rows:Row[],r:R,up:boolean){
 const cuts=rows.filter(x=>x.h>0&&x.w>0&&x.q>0).map(x=>{const fh=x.h+r.frameAdd,fw=x.w+r.frameAdd;return{...x,fh,fw,sh:fh-r.shDrop,sw:(fw-r.wDed)/2,bh:fh-r.beadH,bw:(fw-r.beadW)/2,gh:x.h-r.glH,gw:(x.w-r.glW)/2,sq:x.h*x.w*x.q/92903.04}});
 const S=(f:(c:any)=>number)=>cuts.reduce((s,c)=>s+f(c)*c.q,0);
 const L:any={frame:S(c=>2*c.fh+2*c.fw),shut:S(c=>4*c.sh+4*c.sw),bead:S(c=>4*c.bh+4*c.bw),mesh:S(c=>2*c.sh+2*c.sw),inter:S(c=>2*c.sh)};
 const W:any={frame:r.wFrame,shut:r.wShut,bead:r.wBead,mesh:r.wMesh,inter:r.wInter},N:any={frame:"Outer frame",shut:"Glass shutter",bead:"Glass bead",mesh:"Mesh shutter",inter:"Interlock"};
 const bars=Object.keys(L).map(k=>{const raw=L[k]/r.barLen,n=up?Math.ceil(raw-1e-9):raw;return{name:N[k],len:L[k],n,kg:n*W[k]}});
 const kg=bars.reduce((s,b)=>s+b.kg,0),sq=cuts.reduce((s,c)=>s+c.sq,0),qty=cuts.reduce((s,c)=>s+c.q,0);
 const lines:[string,number][]=[[`Profiles (${kg.toFixed(1)} kg)`,kg*r.pKg],["Mesh rubber",L.mesh/1000/r.rubM*r.rubKg],["Glass",sq*r.glass],["Mesh",sq/2*r.mesh],["Touch lock",qty*r.lock],["Bearings",qty*r.bearN*r.bear],["Iron reinforcement",qty*r.ironN*r.iron],["Screws",qty*r.screwN*r.screw],["Silicone",qty*r.sil],["Fabrication",sq*r.fab],["Fitting",sq*r.fit]];
 const cost=lines.reduce((s,l)=>s+l[1],0);return{cuts,bars,lines,cost,sq,qty,perSq:sq?cost/sq:0};
}
export default function Costing({onSave}:{onSave:(p:any)=>void}){
 const[rows,setRows]=useState<Row[]>([{h:1193,w:1790,q:1},{h:863,w:1174,q:2},{h:1937,w:2397,q:1}]);
 const[r,setR]=useCloudDoc<R>("recipe",D);const[m,setM]=useState(25);const[up,setUp]=useState(true);
 const o=run(rows,r,up),sell=o.perSq*(1+m/100),upR=(i:number,p:Partial<Row>)=>setRows(rows.map((x,j)=>j===i?{...x,...p}:x));
 const th=(a:string[])=><thead><tr>{a.map(x=><th key={x}>{x}</th>)}</tr></thead>;
 return<><h1>Costing calculator <span className="tag">uPVC 82 Series · 2.5 Track Sliding</span></h1>
 <div className="grid">{([["Total area",o.sq.toFixed(1)+" sq ft","#2b7bb9"],["Total cost",inr(o.cost),"#e8590c"],["Cost / sq ft",inr(o.perSq),"#7c5cd6"],["Selling / sq ft",inr(sell),"#2f9e44"]] as string[][]).map(([a,b,c])=><div className="stat" key={a} style={{"--c":c} as any}><small>{a}</small><b>{b}</b></div>)}</div>
 <div className="card"><h3>1 · Enter window sizes (mm)</h3><table>{th(["#","Height","Width","Qty","Area sq ft",""])}<tbody>
 {rows.map((x,i)=><tr key={i}><td>{i+1}</td><td><input type="number" value={x.h||""} onChange={e=>upR(i,{h:+e.target.value})}/></td><td><input type="number" value={x.w||""} onChange={e=>upR(i,{w:+e.target.value})}/></td><td><input type="number" value={x.q||""} onChange={e=>upR(i,{q:+e.target.value})}/></td><td>{(x.h*x.w*x.q/92903.04).toFixed(2)}</td><td><button className="btn s r" onClick={()=>setRows(rows.filter((_,j)=>j!==i))}>✕</button></td></tr>)}</tbody></table>
 <p><button className="btn g" onClick={()=>setRows([...rows,{h:0,w:0,q:1}])}>+ Add window</button></p></div>
 <div className="two"><div className="card"><h3>2 · Material needed</h3><table>{th(["Profile","Length (m)","Bars (5.8 m)","Weight kg"])}<tbody>{o.bars.map(b=><tr key={b.name}><td>{b.name}</td><td>{(b.len/1000).toFixed(2)}</td><td>{up?b.n:b.n.toFixed(2)}</td><td>{b.kg.toFixed(1)}</td></tr>)}</tbody></table>
 <label style={{marginTop:10}}><input type="checkbox" checked={up} onChange={e=>setUp(e.target.checked)}/> Round bars up (bars are bought whole)</label></div>
 <div className="card"><h3>3 · Cost breakdown</h3><table><tbody>{o.lines.map(([a,b])=><tr key={a}><td>{a}</td><td style={{textAlign:"right"}}>{inr(b)}</td></tr>)}<tr><td><b>Total cost</b></td><td style={{textAlign:"right"}}><b>{inr(o.cost)}</b></td></tr></tbody></table>
 <div className="f" style={{marginTop:12}}><div><label>Profit margin %</label><input type="number" value={m} onChange={e=>setM(+e.target.value)}/></div><div><label>Selling price</label><b style={{fontSize:20,color:"#0b4f7a"}}>{inr(o.cost*(1+m/100))}</b></div></div>
 <p className="spec">The Products page and quotations already use this calculator for “2.5 track UPVC 80 series sliding windows”, with the profit margin from Settings. Change a rate or rule below and they update automatically.</p></div></div>
 <div className="card"><h3>4 · Cutting list (mm) — for the shop floor</h3><div style={{overflowX:"auto"}}><table>{th(["#","Size H×W","Qty","Frame H","Frame W","Shutter H","Shutter W","Bead H","Bead W","Glass H","Glass W"])}<tbody>
 {o.cuts.map((c,i)=><tr key={i}><td>{i+1}</td><td>{c.h}×{c.w}</td><td>{c.q}</td><td>{r1(c.fh)}</td><td>{r1(c.fw)}</td><td>{r1(c.sh)}</td><td>{r1(c.sw)}</td><td>{r1(c.bh)}</td><td>{r1(c.bw)}</td><td>{r1(c.gh)}</td><td>{r1(c.gw)}</td></tr>)}</tbody></table></div></div>
 <details className="card"><summary><b>Recipe: cutting rules, bar weights &amp; rates (editable)</b></summary><div className="f" style={{marginTop:14}}>{LBL.map(([k,l])=><div key={k}><label>{l}</label><input type="number" value={r[k]} onChange={e=>setR({...r,[k]:+e.target.value})}/></div>)}</div><button className="btn g" onClick={()=>setR(D)}>Reset to defaults</button></details></>;
}
