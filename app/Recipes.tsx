"use client";
import {useState} from "react";
import {RECIPES,cutList,Recipe} from "./lib/recipe";
import {useCloud} from "./lib/useCloud";
const uid=()=>Math.random().toString(36).slice(2,8);
const PRO=["frame","shutter","interlock","bead","mesh","ychannel","grill","other"];
const rule=(p:any)=>(p.d==="H"?"Frame height":"Frame width")+(p.add?(p.add>0?" + ":" − ")+Math.abs(p.add)+" in":"")+(p.div>1?"  ÷ "+p.div:"");
const N=({k,v,on,w}:any)=><input type="number" step="any" style={{width:w||80}} key={k+":"+v} defaultValue={v} onBlur={e=>on(+e.target.value)}/>;
export default function Recipes({P,setP}:any){
 const[saved,setSaved]=useCloud<any>("recipes",[]);const[sel,setSel]=useState("");const[w,setW]=useState(48),[h,setH]=useState(48),[q,setQ]=useState(1),[u,setU]=useState("in");
 const all:Recipe[]=[...RECIPES.map(r=>saved.find((s:any)=>s.id===r.id)||r),...saved.filter((s:any)=>!RECIPES.some(r=>r.id===s.id))];
 const r:any=all.find(x=>x.id===sel);
 const edit=(fn:(n:any)=>void)=>{if(!r)return;const n=JSON.parse(JSON.stringify(r));fn(n);setSaved([...saved.filter((s:any)=>s.id!==sel),n])};
 const copy=(p:any,from:string)=>{const src:any=all.find(x=>x.id===from);if(!src)return;const id="r-"+uid();setSaved([...saved,{...JSON.parse(JSON.stringify(src)),id,name:p.name}]);setP((a:any[])=>a.map(x=>x.id===p.id?{...x,recipe:id}:x));setSel(id)};
 const c=r?cutList(r,u==="in"?w:w/25.4,u==="in"?h:h/25.4,q):null;
 const tot:Record<string,number>={};c?.parts.forEach((p:any)=>tot[p.pr]=(tot[p.pr]||0)+p.len*p.qty);
 return<><h1>Recipes</h1>
 <div className="card noprint"><h3>Products and their cutting rules</h3><p className="spec" style={{marginTop:-6}}>A recipe lists the pieces of a product and how each length is worked out from the frame size. Pick a product to see and edit its rules, or start a new one from a similar product.</p>
 <table><thead><tr><th>Product</th><th>Cutting rules</th><th></th></tr></thead><tbody>{P.map((p:any)=>{const rec=all.find(x=>x.id===p.recipe);return<tr key={p.id}><td><b>{p.name}</b></td>
 <td>{rec?<span className="tag" style={{background:"#e1f2e6",color:"#1d6b35"}}>Ready · {rec.parts.length+1} parts</span>:<span className="tag">Rules needed</span>}</td>
 <td>{rec?<button className="btn s" onClick={()=>setSel(rec.id)}>Open</button>:<select style={{width:200}} defaultValue="" onChange={e=>e.target.value&&copy(p,e.target.value)}><option value="">Start from a similar one…</option>{all.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select>}</td></tr>})}</tbody></table></div>
 {r&&<><div className="card noprint"><div className="row"><h3 style={{margin:0}}>{r.name}</h3><div className="sp"/>{RECIPES.some(x=>x.id===r.id)&&<button className="btn s g" onClick={()=>setSaved(saved.filter((s:any)=>s.id!==sel))}>Reset to the client's sheet</button>}</div>
 <div className="f" style={{marginTop:12}}><div><label>Frame allowance (inches added to the size)</label><N k="fa" v={r.frameAdd} on={(v:number)=>edit(n=>{n.frameAdd=v})} w={120}/></div></div>
 <table><thead><tr><th>Piece</th><th>Profile</th><th>Measured from</th><th>± inches</th><th>÷</th><th>Qty</th><th>Rule</th><th></th></tr></thead><tbody>
 {r.parts.map((p:any,i:number)=><tr key={i}><td><input key={i+p.n} defaultValue={p.n} onBlur={e=>edit(n=>{n.parts[i].n=e.target.value})}/></td>
 <td><select value={p.pr} onChange={e=>edit(n=>{n.parts[i].pr=e.target.value})}>{PRO.map(x=><option key={x}>{x}</option>)}</select></td>
 <td><select value={p.d} onChange={e=>edit(n=>{n.parts[i].d=e.target.value})}><option value="H">Frame height</option><option value="W">Frame width</option></select></td>
 <td><N k={"a"+i} v={p.add||0} on={(v:number)=>edit(n=>{n.parts[i].add=v})}/></td><td><N k={"d"+i} v={p.div||1} on={(v:number)=>edit(n=>{n.parts[i].div=v||1})} w={60}/></td><td><N k={"q"+i} v={p.q} on={(v:number)=>edit(n=>{n.parts[i].q=v})} w={60}/></td>
 <td className="spec">{rule(p)}{p.note?" · "+p.note:""}</td><td><button className="btn s r" onClick={()=>edit(n=>{n.parts.splice(i,1)})}>✕</button></td></tr>)}</tbody></table>
 <p><button className="btn g" onClick={()=>edit(n=>{n.parts.push({n:"New piece",pr:"frame",d:"H",add:0,q:1})})}>+ Add piece</button></p>
 <h3>Glass</h3><div className="f"><div><label>Height ± inches</label><N k="gh" v={r.glass.ah} on={(v:number)=>edit(n=>{n.glass.ah=v})}/></div><div><label>Width ± inches</label><N k="gw" v={r.glass.aw} on={(v:number)=>edit(n=>{n.glass.aw=v})}/></div><div><label>Width ÷</label><N k="gd" v={r.glass.div||1} on={(v:number)=>edit(n=>{n.glass.div=v||1})}/></div><div><label>Panes per window</label><N k="gq" v={r.glass.q} on={(v:number)=>edit(n=>{n.glass.q=v})}/></div></div></div>
 <div className="card"><div className="row"><h3 style={{margin:0}}>Try it: cutting list</h3><div className="sp"/><button className="btn s noprint" onClick={()=>window.print()}>Print</button></div>
 <div className="f noprint" style={{marginTop:12}}><div><label>Width</label><input type="number" value={w} onChange={e=>setW(+e.target.value)}/></div><div><label>Height</label><input type="number" value={h} onChange={e=>setH(+e.target.value)}/></div><div><label>Quantity</label><input type="number" min={1} value={q} onChange={e=>setQ(Math.max(1,+e.target.value))}/></div><div><label>Unit</label><select value={u} onChange={e=>setU(e.target.value)}><option value="in">Inches</option><option value="mm">mm</option></select></div></div>
 {c&&<><table><thead><tr><th>Piece</th><th>Profile</th><th>Length (mm)</th><th>Length (in)</th><th>Qty</th></tr></thead><tbody>
 {c.parts.map((p:any,i:number)=><tr key={i}><td>{p.n}</td><td>{p.pr}</td><td>{p.len.toFixed(1)}</td><td>{(p.len/25.4).toFixed(2)}</td><td>{p.qty}</td></tr>)}
 <tr><td><b>Glass</b></td><td>—</td><td>{c.glass.h.toFixed(1)} × {c.glass.w.toFixed(1)}</td><td>{(c.glass.h/25.4).toFixed(2)} × {(c.glass.w/25.4).toFixed(2)}</td><td>{c.glass.qty}</td></tr></tbody></table>
 <h3 style={{marginTop:18}}>Profile needed (before wastage)</h3><table><thead><tr><th>Profile</th><th>Total length</th><th>5.8 m bars (rounded up)</th></tr></thead><tbody>{Object.entries(tot).map(([k,v])=><tr key={k}><td>{k}</td><td>{(v/1000).toFixed(2)} m</td><td>{Math.ceil(v/5800)}</td></tr>)}</tbody></table></>}</div></>}</>;
}