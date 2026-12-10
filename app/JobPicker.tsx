"use client";
import {useEffect,useRef,useState} from "react";
/** Search box + prev/next for choosing ONE job (order) at a time. Matches order no., quotation no., customer, phone, site. */
export default function JobPicker({O,sel,onSel,qOf}:{O:any[];sel:string;onSel:(id:string)=>void;qOf:(o:any)=>string}){
 const[q,setQ]=useState(""),[open,setOpen]=useState(false),ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{const h=(e:MouseEvent)=>{if(ref.current&&!ref.current.contains(e.target as Node))setOpen(false)};document.addEventListener("mousedown",h);return()=>document.removeEventListener("mousedown",h)},[]);
 const cur=O.find(o=>o.id===sel),idx=O.findIndex(o=>o.id===sel);
 const hay=(o:any)=>[o.no,qOf(o),o.name,o.phone,o.site].join(" ").toLowerCase();
 const t=q.toLowerCase().split(/\s+/).filter(Boolean),list=O.filter(o=>t.every(x=>hay(o).includes(x)));
 const pick=(o:any)=>{onSel(o.id);setQ("");setOpen(false)};
 return<div className="jp noprint" ref={ref}>
  <button className="btn s g" title="Previous job" disabled={idx<=0} onClick={()=>onSel(O[idx-1].id)}>‹</button>
  <div className="jps"><input type="search" aria-label="Search by order number, quotation number or customer" placeholder={cur?cur.no+" · "+cur.name:"Search job…"} value={q}
   onFocus={()=>setOpen(true)} onChange={x=>{setQ(x.target.value);setOpen(true)}} onKeyDown={e=>{if(e.key==="Enter"&&list[0])pick(list[0]);if(e.key==="Escape")setOpen(false)}}/>
   {open&&<div className="jpl"><div className="jph">Search by order no., quotation no. or customer</div>
    {list.slice(0,8).map(o=><button key={o.id} className={o.id===sel?"on":""} onClick={()=>pick(o)}><b>{o.no}</b><span>{o.name}</span>{qOf(o)&&<small>{qOf(o)}</small>}</button>)}
    {!list.length&&<div className="jph">No job found</div>}{list.length>8&&<div className="jph">+{list.length-8} more: keep typing</div>}</div>}</div>
  <button className="btn s g" title="Next job" disabled={idx<0||idx>=O.length-1} onClick={()=>onSel(O[idx+1].id)}>›</button></div>;
}