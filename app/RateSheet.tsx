"use client";
const CATS=["Windows","Doors","Partitions","Interiors","Profiles","Glass"];
export default function RateSheet({P,setP,calc}:any){
 const up=(id:string,k:string,v:any)=>setP((a:any[])=>a.map(p=>p.id===id?{...p,[k]:v}:p));
 const todo=P.filter((p:any)=>!p.rate&&!calc?.(p)).length;
 return<><h1>Rate sheet</h1>
 <div className="grid">{([["Products",P.length,"#2b7bb9"],["Rates set",P.length-todo,"#2f9e44"],["Still missing",todo,todo?"#c0392b":"#2f9e44"]] as any[]).map(([a,b,c])=><div className="stat" key={a} style={{"--c":c} as any}><small>{a}</small><b>{b}</b></div>)}</div>
 <div className="card"><p className="spec" style={{marginTop:0}}>Type the selling rate for every product in one place. Each box saves when you move to the next one.</p>
 <table><thead><tr><th>Product</th><th>Category</th><th>Charged per</th><th>Rate ₹</th><th>Min area (sq ft)</th></tr></thead><tbody>
 {P.map((p:any)=><tr key={p.id} style={!p.rate&&!calc?.(p)?{background:"#fdf6f5"}:undefined}><td><b>{p.name}</b></td>
 <td><select value={p.cat} onChange={e=>up(p.id,"cat",e.target.value)}>{CATS.map(c=><option key={c}>{c}</option>)}</select></td>
 <td><select value={p.unit} onChange={e=>up(p.id,"unit",e.target.value)}><option value="sqft">sq ft</option><option value="rft">running ft</option><option value="pc">piece</option></select></td>
 {calc?.(p)?<td><span className="tag" style={{background:"#e1f2e6",color:"#1d6b35"}}>{calc(p)} · per sq ft · from cost calculator</span></td>:<td><input type="number" key={p.id+"r"+p.rate} defaultValue={p.rate||""} placeholder="not set" onBlur={e=>up(p.id,"rate",+e.target.value)}/></td>}
 <td><input type="number" key={p.id+"m"+p.minArea} defaultValue={p.minArea||""} placeholder="none" onBlur={e=>up(p.id,"minArea",+e.target.value)}/></td></tr>)}</tbody></table></div></>;
}