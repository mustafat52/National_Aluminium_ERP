"use client";
import {useEffect,useState} from "react";
import {D} from "./Costing";
import {useCloud,useCloudDoc} from "./lib/useCloud";
import {cutRecipes,cutPieces,CUT_MATCHES,Pc} from "./lib/cutrecipes";
import CuttingReport from "./CuttingReport";
type Row={h:number;w:number;q:number;n?:string;g?:string};
type Bin={len:number;cap:number;src:string;sid?:string;pcs:Pc[];rem:number};
const OFF0:any[]=[];   // offcut stock starts empty: it is filled by "Confirm cut" after real cuts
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
const fresh=(b:Bin[])=>b.filter(x=>x.src==="New").length;
export default function BarCutting({P,S}:{P?:any[];S?:any}){
 const[rows,setRows]=useState<Row[]>([{h:0,w:0,q:1}]);const[rep,setRep]=useState(false),[proj,setProj]=useState(""),[pcode,setPcode]=useState("");
 const[k,setK]=useState(4),[mo,setMo]=useState(500),[al,setAl]=useState(0),[use,setUse]=useState(true);
 const[off,setOff]=useCloud<any>("offcuts",OFF0),[r]=useCloudDoc<any>("recipe",D),[res,setRes]=useState<any>(null),[msg,setMsg]=useState(""),[rid,setRid]=useState("");
 const recs=cutRecipes(r),rec=recs.find(x=>x.id===rid)||recs[0],names:Record<string,string>={};recs.forEach(rc=>rc.profiles.forEach(p=>{names[p.key]=p.name}));
 useEffect(()=>{try{const j=localStorage.getItem("ng2_cutjob");if(j){const d=JSON.parse(j);if(Array.isArray(d))setRows(d);else{setRows(d.rows||[]);if(d.job){setProj(d.job.project||"");setPcode(d.job.code||"")}const rr=cutRecipes(D).find(x=>x.match===d.recipe);if(rr)setRid(rr.id)}localStorage.removeItem("ng2_cutjob")}}catch{}},[]);
 const upR=(i:number,p:Partial<Row>)=>setRows(rows.map((x,j)=>j===i?{...x,...p}:x));
 const go=()=>{setMsg("");if(!rows.some(x=>x.h>0&&x.w>0&&x.q>0)){setRes(null);setMsg("Enter at least one window with a height, width and quantity.");return}let o:Record<string,Pc[]>;try{o=cutPieces(rec,rows,al)}catch(e:any){setMsg("A cutting rule could not be read: "+e.message);return}const L=rec.barLen;
  setRes(rec.profiles.map(pf=>{const pc=o[pf.key],offs=use?off.filter((x:any)=>x.p===pf.key):[];
   return{key:pf.key,name:pf.name,wt:pf.kg,rate:pf.rate,pc,over:pc.filter(p=>p.len>L).length,ex:Math.ceil(pc.reduce((s,p)=>s+p.len,0)/L-1e-9),nv:pack(pc,[],L,k,"first"),opt:optimize(pc.filter(p=>p.len<=L),offs,L,k,mo),n:pc.length}}))};
 const sumF=(f:(x:any)=>number)=>res.reduce((s:number,x:any)=>s+f(x),0);
 const rem=(b:Bin[],keep:boolean)=>b.reduce((s,x)=>s+((x.rem<mo)===!keep?x.rem:0),0);
 const wasteP=(b:Bin[])=>{const t=b.reduce((s,x)=>s+x.len,0);return t?rem(b,false)*100/t:0};
 const cost=(f:(x:any)=>number)=>sumF(x=>f(x)*x.wt*x.rate);
 const confirm=()=>{const used=new Set<string>(),add:any[]=[];res.forEach((x:any)=>x.opt.forEach((b:Bin)=>{if(b.sid)used.add(b.sid);if(b.rem>=mo)add.push({id:Math.random().toString(36).slice(2,8),p:x.key,len:Math.round(b.rem)})}));
  setOff([...off.filter(o=>!used.has(o.id)),...add]);setMsg(`Stock updated: ${used.size} offcut(s) used, ${add.length} new reusable offcut(s) added.`);setRes(null)};
 const th=(a:string[])=><thead><tr>{a.map(x=><th key={x}>{x}</th>)}</tr></thead>;
 if(rep)return<><div className="row noprint"><button className="btn g" onClick={()=>setRep(false)}>← Back to bar cutting</button><button className="btn" onClick={()=>window.print()}>Print / Save as PDF</button></div>
  <CuttingReport rec={rec} rows={rows} project={proj} code={pcode} date={new Date().toISOString().slice(0,10)} S={S} prod={(P||[]).find(p=>p.recipe===rec.match)}/></>;
 return<><h1>Bar cutting optimizer <span className="tag">{rec.name} · {(rec.barLen/1000).toFixed(1)} m bars</span></h1>
 {msg&&<div className="card noprint" style={{background:/^(Enter at least|A cutting rule)/.test(msg)?"#fdecea":"#e3f6e8"}}>{msg}</div>}
 <div className="card noprint"><h3>1 · Product and windows to cut (mm)</h3>
 <div className="f" style={{marginBottom:6}}><div><label>Product</label><select value={rec.id} onChange={e=>{setRid(e.target.value);setRes(null)}}>
  <optgroup label="Ready to cut">{recs.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</optgroup>
  {(P||[]).some(p=>!CUT_MATCHES.includes(p.recipe||""))&&<optgroup label="No cutting recipe yet">{(P||[]).filter(p=>!CUT_MATCHES.includes(p.recipe||"")).map(p=><option key={p.id} disabled>{p.name}</option>)}</optgroup>}</select></div></div>
 <p className="spec" style={{marginTop:0}}>Only products with a cutting recipe can be planned. The others appear here once their piece lengths are set up.</p><table>{th(["#","Height","Width","Qty",""])}<tbody>{rows.map((x,i)=><tr key={i}><td>W{i+1}</td><td><input type="number" value={x.h||""} onChange={e=>upR(i,{h:+e.target.value})}/></td><td><input type="number" value={x.w||""} onChange={e=>upR(i,{w:+e.target.value})}/></td><td><input type="number" value={x.q||""} onChange={e=>upR(i,{q:+e.target.value})}/></td><td><button className="btn s r" onClick={()=>setRows(rows.filter((_,j)=>j!==i))}>✕</button></td></tr>)}</tbody></table>
 <p><button className="btn g" onClick={()=>setRows([...rows,{h:0,w:0,q:1}])}>+ Add window</button></p>
 <div className="f"><div><label>Saw blade (kerf) mm</label><input type="number" value={k} onChange={e=>setK(+e.target.value)}/></div><div><label>Keep offcuts ≥ (mm)</label><input type="number" value={mo} onChange={e=>setMo(+e.target.value)}/></div><div><label>Extra per piece (weld) mm</label><input type="number" value={al} onChange={e=>setAl(+e.target.value)}/></div><div><label>&nbsp;</label><label><input type="checkbox" checked={use} onChange={e=>setUse(e.target.checked)}/> Use offcut stock first</label><div className="spec" style={{maxWidth:300}}>Offcuts are leftover bar pieces from earlier jobs (listed under Offcut stock below). When ticked, pieces are cut from them first, so fewer new bars are used.</div></div></div>
 {rows.some(r=>(r.w>0&&r.w<300)||(r.h>0&&r.h<300))&&<div style={{background:"#fff4e5",border:"1px solid #e8a33d",padding:"8px 12px",borderRadius:4,margin:"0 0 10px"}}><b>Check the sizes.</b> They are entered in millimetres, and a window under 300 mm is very unlikely. Did you enter inches? (60 inches = 1524 mm)</div>}
 <div className="f" style={{marginBottom:10}}><div><label>Project name (for the cutting report)</label><input value={proj} onChange={e=>setProj(e.target.value)}/></div><div><label>Project code</label><input value={pcode} onChange={e=>setPcode(e.target.value)}/></div></div>
 <div className="row"><button className="btn" onClick={go}>Optimize cutting</button><button className="btn g" onClick={()=>setRep(true)}>Cutting report (per window)</button></div></div>
 {res&&(()=>{
 const R2=res.map((x:any)=>{const bars=fresh(x.opt),kg=bars*x.wt;return{...x,bars,kg,amt:kg*x.rate,offs:x.opt.filter((b:Bin)=>b.src==="Offcut")}});
 const tb=R2.reduce((s:number,x:any)=>s+x.bars,0),tk=R2.reduce((s:number,x:any)=>s+x.kg,0),savedBars=sumF(x=>fresh(x.nv)-fresh(x.opt)),saved=cost(x=>fresh(x.nv)-fresh(x.opt));
 const sheet=(bins:Bin[])=>{const m=new Map<string,{b:Bin;n:number}>();bins.forEach(b=>{const key=b.src+"|"+Math.round(b.len)+"|"+b.pcs.map(p=>Math.round(p.len)).sort((x,y)=>y-x).join(",")+"|"+(b.rem>=mo?Math.round(b.rem):"-");const g=m.get(key);if(g)g.n++;else m.set(key,{b,n:1})});return Array.from(m.values())};
 const fmt=(b:Bin)=>{const c=new Map<number,number>();b.pcs.forEach(p=>{const l=Math.round(p.len);c.set(l,(c.get(l)||0)+1)});return Array.from(c.entries()).sort((x,y)=>y[0]-x[0]).map(([l,n])=>n>1?l+" × "+n:""+l).join(" + ")};
 const grp=(pc:Pc[])=>{const m=new Map<number,{n:number;w:Set<string>}>();pc.forEach(p=>{const k=Math.round(p.len),g=m.get(k)||{n:0,w:new Set<string>()};g.n++;g.w.add(p.lab);m.set(k,g)});return Array.from(m.entries()).sort((a,b)=>b[0]-a[0])};
 return<>
 <div className="card"><h3>Material required</h3><div style={{overflowX:"auto"}}><table>{th(["Profile","Bar length (mm)","Bars to take","Offcuts to use","Weight (kg)","Amount (₹)"])}<tbody>
  {R2.map((x:any)=><tr key={x.key}><td>{x.name}{x.over>0&&<div className="spec" style={{color:"#c0392b"}}>{x.over} piece(s) longer than a bar!</div>}</td><td>{rec.barLen}</td><td><b>{x.bars}</b></td><td>{x.offs.length?x.offs.length+" ("+x.offs.map((b:Bin)=>Math.round(b.len)).join(", ")+" mm)":"–"}</td><td>{x.kg.toFixed(1)}</td><td>{inr(x.amt)}</td></tr>)}
  <tr><td><b>Total</b></td><td/><td><b>{tb}</b></td><td/><td><b>{tk.toFixed(1)}</b></td><td><b>{inr(R2.reduce((s:number,x:any)=>s+x.amt,0))}</b></td></tr></tbody></table></div>
  <p className="spec">Amount = weight × {Array.from(new Set(rec.profiles.map(p=>p.rate))).length===1?inr(rec.profiles[0].rate)+" per kg":"each profile’s rate per kg"}.{savedBars>0?` Planning saves ${savedBars} bar(s), about ${inr(saved)}, compared with cutting in window order.`:""}</p></div>
 <div className="card"><h3>Cut list: sizes and quantities</h3><div style={{overflowX:"auto"}}><table>{th(["Profile","Cut size (mm)","Quantity","Total length (mm)","For windows"])}<tbody>
  {R2.flatMap((x:any)=>grp(x.pc).map(([len,g]:any,i:number)=><tr key={x.key+len}><td>{i===0?<b>{x.name}</b>:""}</td><td><b>{len}</b></td><td>{g.n}</td><td>{len*g.n}</td><td>{Array.from(g.w).join(", ")}</td></tr>))}</tbody></table></div></div>
 <div className="card"><h3>Cutting sheet: what to cut from each bar</h3><div style={{overflowX:"auto"}}><table>{th(["Profile","Bars","Take","Cut into (mm)","Keep (mm)"])}<tbody>
  {R2.flatMap((x:any)=>sheet(x.opt).map((g:any,i:number)=><tr key={x.key+i}><td>{i===0?<b>{x.name}</b>:""}</td><td><b>{g.n}</b></td><td>{g.b.src==="New"?"New bar":"Offcut "+Math.round(g.b.len)}</td><td>{fmt(g.b)}</td><td>{g.b.rem>=mo?<b>{Math.round(g.b.rem)}</b>:"–"}</td></tr>))}</tbody></table></div>
  <p className="spec">“Bars” = how many bars are cut this way. “Keep” = leftover long enough to reuse (at least {mo} mm); it goes into offcut stock when you confirm. “–” = waste.</p></div>
 <div className="row noprint"><button className="btn" onClick={()=>window.print()}>Print cutting plan</button><button className="btn g" onClick={confirm}>Confirm cut &amp; update offcut stock</button></div></>})()}
 <div className="card noprint"><h3>Offcut stock ({off.length})</h3><table>{th(["Profile","Length (mm)",""])}<tbody>{off.map(o=><tr key={o.id}><td>{names[o.p]||o.p}</td><td>{o.len}</td><td><button className="btn s r" onClick={()=>setOff(off.filter(x=>x.id!==o.id))}>✕</button></td></tr>)}</tbody></table>{!off.length&&<p className="spec">No offcuts in stock.</p>}</div></>;
}