"use client";
import {useEffect,useState} from "react";
import {D} from "./Costing";
import {useCloud,useCloudDoc} from "./lib/useCloud";
type Row={h:number;w:number;q:number};type Pc={len:number;lab:string;w:number};
type Bin={len:number;cap:number;src:string;sid?:string;pcs:Pc[];rem:number};
const PR:[string,string,string][]=[["frame","Outer frame","wFrame"],["shut","Glass shutter","wShut"],["bead","Glass bead","wBead"],["mesh","Mesh shutter","wMesh"],["inter","Interlock","wInter"]];
const COL=["#1fa2d6","#7c5cd6","#0f9d8a","#e8590c","#d6336c","#5c940d","#1c7ed6","#f08c00"];
const OFF0=[{id:"o1",p:"frame",len:2150},{id:"o2",p:"shut",len:1870},{id:"o3",p:"shut",len:960},{id:"o4",p:"bead",len:2400},{id:"o5",p:"mesh",len:1320},{id:"o6",p:"bead",len:640}];
const inr=(n:number)=>"₹"+Math.round(n).toLocaleString("en-IN");
const rng=(s:number)=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function pack(pcs:Pc[],offs:{id:string;len:number}[],L:number,k:number,fit:"best"|"first"){
 const b:Bin[]=offs.map(o=>({len:o.len,cap:o.len+k,src:"Offcut",sid:o.id,pcs:[],rem:o.len+k}));
 for(const p of pcs){const need=p.len+k;let j=-1;
  for(let i=0;i<b.length;i++)if(b[i].rem>=need-1e-9){if(fit==="first"){j=i;break}if(j<0||b[i].rem<b[j].rem)j=i}
  if(j<0){b.push({len:L,cap:L+k,src:"New",pcs:[],rem:L+k});j=b.length-1}
  b[j].pcs.push(p);b[j].rem-=need}
 return b.filter(x=>x.pcs.length);
}
function optimize(pcs:Pc[],offs:any[],L:number,k:number,mo:number){
 const sc=(b:Bin[])=>b.filter(x=>x.src==="New").length*1e6+b.reduce((s,x)=>s+(x.rem<mo?x.rem:0),0);
 const srt=[...pcs].sort((a,b)=>b.len-a.len);let best=pack(srt,offs,L,k,"best"),bs=sc(best);
 const f=pack(srt,offs,L,k,"first");if(sc(f)<bs){best=f;bs=sc(f)}
 const r=rng(7);for(let it=0;it<300;it++){const a=pcs.map(p=>({p,v:p.len*(0.85+r()*0.3)})).sort((x,y)=>y.v-x.v).map(x=>x.p);const c=pack(a,offs,L,k,"best"),s=sc(c);if(s<bs){best=c;bs=s}}
 return best;
}
function pieces(rows:Row[],r:any,al:number){
 const o:Record<string,Pc[]>={frame:[],shut:[],bead:[],mesh:[],inter:[]};
 rows.forEach((x,i)=>{if(!(x.h>0&&x.w>0&&x.q>0))return;const fh=x.h+r.frameAdd,fw=x.w+r.frameAdd,sh=fh-r.shDrop,sw=(fw-r.wDed)/2,bh=fh-r.beadH,bw=(fw-r.beadW)/2;
  const add=(k:string,len:number,n:number)=>{for(let j=0;j<n*x.q;j++)o[k].push({len:len+al,lab:"W"+(i+1),w:i})};
  add("frame",fh,2);add("frame",fw,2);add("shut",sh,4);add("shut",sw,4);add("bead",bh,4);add("bead",bw,4);add("mesh",sh,2);add("mesh",sw,2);add("inter",sh,2)});
 return o;
}
const fresh=(b:Bin[])=>b.filter(x=>x.src==="New").length;
export default function BarCutting(){
 const[rows,setRows]=useState<Row[]>([{h:1193,w:1790,q:1},{h:863,w:1174,q:2},{h:1937,w:2397,q:1}]);
 const[k,setK]=useState(4),[mo,setMo]=useState(500),[al,setAl]=useState(0),[use,setUse]=useState(true);
 const[off,setOff]=useCloud<any>("offcuts",OFF0),[r]=useCloudDoc<any>("recipe",D),[res,setRes]=useState<any>(null),[msg,setMsg]=useState("");
 useEffect(()=>{try{const j=localStorage.getItem("ng2_cutjob");if(j){setRows(JSON.parse(j));localStorage.removeItem("ng2_cutjob")}}catch{}},[]);
 const upR=(i:number,p:Partial<Row>)=>setRows(rows.map((x,j)=>j===i?{...x,...p}:x));
 const go=()=>{const o=pieces(rows,r,al),L=r.barLen;setMsg("");
  setRes(PR.map(([key,name,wk])=>{const pc=o[key],offs=use?off.filter(x=>x.p===key):[];
   return{key,name,wt:r[wk],over:pc.filter(p=>p.len>L).length,ex:Math.ceil(pc.reduce((s,p)=>s+p.len,0)/L-1e-9),nv:pack(pc,[],L,k,"first"),opt:optimize(pc.filter(p=>p.len<=L),offs,L,k,mo),n:pc.length}}))};
 const sumF=(f:(x:any)=>number)=>res.reduce((s:number,x:any)=>s+f(x),0);
 const rem=(b:Bin[],keep:boolean)=>b.reduce((s,x)=>s+((x.rem<mo)===!keep?x.rem:0),0);
 const wasteP=(b:Bin[])=>{const t=b.reduce((s,x)=>s+x.len,0);return t?rem(b,false)*100/t:0};
 const cost=(f:(x:any)=>number)=>sumF(x=>f(x)*x.wt)*r.pKg;
 const confirm=()=>{const used=new Set<string>(),add:any[]=[];res.forEach((x:any)=>x.opt.forEach((b:Bin)=>{if(b.sid)used.add(b.sid);if(b.rem>=mo)add.push({id:Math.random().toString(36).slice(2,8),p:x.key,len:Math.round(b.rem)})}));
  setOff([...off.filter(o=>!used.has(o.id)),...add]);setMsg(`Stock updated: ${used.size} offcut(s) used, ${add.length} new reusable offcut(s) added.`);setRes(null)};
 const th=(a:string[])=><thead><tr>{a.map(x=><th key={x}>{x}</th>)}</tr></thead>;
 return<><h1>Bar cutting optimizer <span className="tag">uPVC 82 Series · 5.8 m bars</span></h1>
 {msg&&<div className="card noprint" style={{background:"#e3f6e8"}}>{msg}</div>}
 <div className="card noprint"><h3>1 · Windows to cut (mm)</h3><table>{th(["#","Height","Width","Qty",""])}<tbody>{rows.map((x,i)=><tr key={i}><td>W{i+1}</td><td><input type="number" value={x.h||""} onChange={e=>upR(i,{h:+e.target.value})}/></td><td><input type="number" value={x.w||""} onChange={e=>upR(i,{w:+e.target.value})}/></td><td><input type="number" value={x.q||""} onChange={e=>upR(i,{q:+e.target.value})}/></td><td><button className="btn s r" onClick={()=>setRows(rows.filter((_,j)=>j!==i))}>✕</button></td></tr>)}</tbody></table>
 <p><button className="btn g" onClick={()=>setRows([...rows,{h:0,w:0,q:1}])}>+ Add window</button></p>
 <div className="f"><div><label>Saw blade (kerf) mm</label><input type="number" value={k} onChange={e=>setK(+e.target.value)}/></div><div><label>Keep offcuts ≥ (mm)</label><input type="number" value={mo} onChange={e=>setMo(+e.target.value)}/></div><div><label>Extra per piece (weld) mm</label><input type="number" value={al} onChange={e=>setAl(+e.target.value)}/></div><div><label>&nbsp;</label><label><input type="checkbox" checked={use} onChange={e=>setUse(e.target.checked)}/> Use offcut stock first</label></div></div>
 <button className="btn" onClick={go}>Optimize cutting</button></div>
 {res&&<><div className="grid">{([["Bars to buy (optimized)",sumF(x=>fresh(x.opt)),"#2f9e44"],["Excel estimate",sumF(x=>x.ex),"#7c5cd6"],["Without planning",sumF(x=>fresh(x.nv)),"#e8590c"],["Scrap waste",wasteP(res.flatMap((x:any)=>x.opt)).toFixed(1)+"%","#c0392b"]] as any[]).map(([a,b,c])=><div className="stat" key={a} style={{"--c":c} as any}><small>{a}</small><b>{b}</b></div>)}</div>
 <div className="card"><h3>Comparison</h3><table>{th(["Profile","Pieces","Excel estimate (÷5800)","Without planning","Optimized","Offcuts used","Reusable offcuts","Scrap mm"])}<tbody>{res.map((x:any)=><tr key={x.key}><td>{x.name}{x.over>0&&<div className="spec" style={{color:"#c0392b"}}>{x.over} piece(s) longer than a bar!</div>}</td><td>{x.n}</td><td>{x.ex}</td><td>{fresh(x.nv)}</td><td><b>{fresh(x.opt)}</b></td><td>{x.opt.filter((b:Bin)=>b.src==="Offcut").length}</td><td>{x.opt.filter((b:Bin)=>b.rem>=mo).length}</td><td>{Math.round(rem(x.opt,false))}</td></tr>)}</tbody></table>
 <p className="spec">“Excel estimate” assumes pieces fit perfectly. “Without planning” cuts in window order. “Optimized” tries hundreds of layouts, uses offcuts first and allows for blade width.</p>
 <div className="f"><div className="card" style={{margin:0}}>Profile cost, optimized<br/><b style={{fontSize:20}}>{inr(cost(x=>fresh(x.opt)))}</b></div><div className="card" style={{margin:0}}>Profile cost, without planning<br/><b style={{fontSize:20}}>{inr(cost(x=>fresh(x.nv)))}</b></div><div className="card" style={{margin:0}}>Saved by planning<br/><b style={{fontSize:20,color:"#1e7a38"}}>{inr(cost(x=>fresh(x.nv)-fresh(x.opt)))}</b></div></div></div>
 <div className="row noprint"><button className="btn" onClick={()=>window.print()}>Print cutting plan</button><button className="btn g" onClick={confirm}>Confirm cut &amp; update offcut stock</button></div>
 {res.map((x:any)=><div className="card" key={x.key}><h3>{x.name} — {fresh(x.opt)} new bar(s)</h3>
 {x.opt.map((b:Bin,i:number)=><div key={i} style={{margin:"10px 0"}}><div className="spec">{b.src==="New"?"New bar":"Offcut"} · {Math.round(b.len)} mm · {b.pcs.length} pieces</div>
 <div style={{display:"flex",height:30,background:"#eef2f6",borderRadius:6,overflow:"hidden"}}>{b.pcs.map((p,j)=><span key={j} title={p.lab} style={{width:p.len*100/b.len+"%",background:COL[p.w%8],color:"#fff",fontSize:10,display:"grid",placeItems:"center",borderRight:"2px solid #fff",overflow:"hidden",whiteSpace:"nowrap"}}>{Math.round(p.len)} {p.lab}</span>)}
 <span style={{flex:1,fontSize:10,display:"grid",placeItems:"center",background:b.rem>=mo?"#e3f6e8":"#fdecea",color:b.rem>=mo?"#1e7a38":"#c0392b"}}>{b.rem>=mo?"↻ "+Math.round(b.rem):""}</span></div></div>)}</div>)}</>}
 <div className="card noprint"><h3>Offcut stock ({off.length})</h3><table>{th(["Profile","Length (mm)",""])}<tbody>{off.map(o=><tr key={o.id}><td>{PR.find(p=>p[0]===o.p)?.[1]}</td><td>{o.len}</td><td><button className="btn s r" onClick={()=>setOff(off.filter(x=>x.id!==o.id))}>✕</button></td></tr>)}</tbody></table>{!off.length&&<p className="spec">No offcuts in stock.</p>}</div></>;
}
