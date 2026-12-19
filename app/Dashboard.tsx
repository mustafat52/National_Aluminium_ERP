"use client";
import {useCloud} from "./lib/useCloud";
import {XS,RecentActivity} from "./Accounts";
import {paidAmt,balOf} from "./lib/vendorcalc";
/** Owner's dashboard: one screen that answers "where do we stand today?"
 *  Money first (to collect, to pay, this month), then what needs attention, then who owes whom, then the factory in one compact block. */
const inr=(n:number)=>(n<0?"−":"")+"₹"+Math.abs(Math.round(n)).toLocaleString("en-IN");
const lk=(n:number)=>Math.abs(n)>=1e5?"₹"+(n/1e5).toFixed(n>=1e6?1:2).replace(/\.?0+$/,"")+" L":inr(n);
const today=()=>new Date().toISOString().slice(0,10);
const days=(a:string,b:string)=>Math.round((new Date(b).getTime()-new Date(a).getTime())/86400000);
const sum=(a:any[],f:(x:any)=>number)=>a.reduce((s,x)=>s+f(x),0);
const norm=(s:string)=>(s||"").trim().toLowerCase();
const paid=(o:any)=>sum(o.pay||[],(p:any)=>p.amt);
const ck=(o:any)=>((o.phone||"").replace(/\D/g,"").slice(-10))||norm(o.name);
const IS=["Waiting","Cutting","Fabrication","Glazing","QC","Ready","Dispatched","Installed"];
const ISC=["#b8c2c7","#5b8fb9","#3f7cac","#2a9d8f","#e9a23b","#6aa84f","#2f7d32","#1b5e20"];
const ist=(o:any):number[]=>(o.lines||[]).map((_:any,i:number)=>(o.ist||[])[i]||0);
const MN=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

export default function Dashboard({O,Q,Qc,E,S,tot,go,newEstimate,dateOf}:any){
 const[X]=useCloud<any>("expenses",XS);
 const td=today(),month=td.slice(0,7),hr=new Date().getHours();
 // ---------- money in
 const bills=O.map((o:any)=>{const p=paid(o),bal=Math.round((o.total-p)*100)/100,due=o.due||"";return{o,p,bal,due,over:bal>0.5&&due&&due<td?days(due,td):0}});
 const toCollect=sum(bills,(b:any)=>Math.max(0,b.bal)),overdueIn=sum(bills.filter((b:any)=>b.over>0),(b:any)=>b.bal);
 const owingCust=new Map<string,{name:string;bal:number;over:number}>();
 bills.filter((b:any)=>b.bal>0.5).forEach((b:any)=>{const k=ck(b.o),c=owingCust.get(k)||{name:b.o.name,bal:0,over:0};c.bal+=b.bal;c.over=Math.max(c.over,b.over);owingCust.set(k,c)});
 const custList=Array.from(owingCust.values()).sort((a,b)=>b.bal-a.bal);
 // ---------- money out
 const vb=X.map((x:any)=>({x,bal:balOf(x),over:balOf(x)>0.5&&x.due&&x.due<td?days(x.due,td):0})).filter((b:any)=>b.bal>0.5);
 const toPay=sum(vb,(b:any)=>b.bal),overdueOut=sum(vb.filter((b:any)=>b.over>0),(b:any)=>b.bal);
 const owedV=new Map<string,{name:string;bal:number;over:number}>();
 vb.forEach((b:any)=>{const k=norm(b.x.vendor),c=owedV.get(k)||{name:b.x.vendor,bal:0,over:0};c.bal+=b.bal;c.over=Math.max(c.over,b.over);owedV.set(k,c)});
 const vendList=Array.from(owedV.values()).sort((a,b)=>b.bal-a.bal);
 // ---------- cash by month (last 6)
 const months:string[]=[];for(let i=5;i>=0;i--){const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-i);months.push(d.toISOString().slice(0,7))}
 const inM:Record<string,number>={},outM:Record<string,number>={};
 O.forEach((o:any)=>(o.pay||[]).forEach((p:any)=>{const m=(p.date||"").slice(0,7);inM[m]=(inM[m]||0)+p.amt}));
 X.forEach((x:any)=>{const ps=x.pays&&x.pays.length?x.pays:(x.paid?[{date:x.date,amt:x.amt}]:[]);ps.forEach((p:any)=>{const m=(p.date||"").slice(0,7);outM[m]=(outM[m]||0)+p.amt})});
 const recvM=inM[month]||0,paidM=outM[month]||0,mx=Math.max(1,...months.map(m=>Math.max(inM[m]||0,outM[m]||0)));
 // ---------- sales
 const openEnq=E.filter((e:any)=>e.status!=="Converted"&&e.status!=="Lost"),newEnq=E.filter((e:any)=>e.status==="New");
 const sent=Q.filter((q:any)=>q.status==="Sent"),sentVal=sum(sent,(q:any)=>tot(q).total);
 const wonM=O.filter((o:any)=>(dateOf(o)||"").startsWith(month));
 // ---------- factory
 const jobs=O.map((o:any)=>({o,s:ist(o)})).filter((j:any)=>j.s.length===0||j.s.some((v:number)=>v<7));
 const items=jobs.flatMap((j:any)=>j.s),cnt=IS.map((_,i)=>items.filter((v:number)=>v===i).length),totItems=Math.max(1,sum(cnt,(n:number)=>n));
 const waiting=cnt[0],ready=cnt[5];
 // ---------- needs attention (most serious first)
 const A:{t:"r"|"a"|"i";h:string;d:string;go:string;b:string}[]=[];
 const od=bills.filter((b:any)=>b.over>0);if(od.length)A.push({t:"r",h:inr(overdueIn)+" overdue from "+new Set(od.map((b:any)=>ck(b.o))).size+" customer"+(new Set(od.map((b:any)=>ck(b.o))).size>1?"s":""),d:"Oldest: "+od.sort((a:any,b:any)=>b.over-a.over)[0].o.name+", "+od[0].over+" days late",go:"rem",b:"Remind"});
 const ov=vb.filter((b:any)=>b.over>0);if(ov.length)A.push({t:"r",h:inr(overdueOut)+" overdue to "+new Set(ov.map((b:any)=>norm(b.x.vendor))).size+" vendor"+(new Set(ov.map((b:any)=>norm(b.x.vendor))).size>1?"s":""),d:"Pay to keep credit with suppliers",go:"ven",b:"Pay"});
 const rdy=O.filter((o:any)=>{const s=ist(o);return s.length&&s.every((v:number)=>v>=5)&&s.some((v:number)=>v<7)});
 const rdyBal=rdy.filter((o:any)=>o.total-paid(o)>0.5);
 if(rdyBal.length)A.push({t:"r",h:rdyBal.length+" ready job"+(rdyBal.length>1?"s":"")+" with balance unpaid",d:"Collect "+inr(sum(rdyBal,(o:any)=>o.total-paid(o)))+" before delivery",go:"col",b:"Collect"});
 if(rdy.length)A.push({t:"a",h:rdy.length+" job"+(rdy.length>1?"s":"")+" ready for dispatch",d:rdy.slice(0,3).map((o:any)=>o.name).join(", "),go:"ord",b:"Open"});
 const stale=sent.filter((q:any)=>q.date&&days(q.date,td)>=3);
 if(stale.length)A.push({t:"a",h:stale.length+" quotation"+(stale.length>1?"s":"")+" sent 3+ days ago, no reply",d:"Worth ₹"+Math.round(sum(stale,(q:any)=>tot(q).total)).toLocaleString("en-IN")+". Follow up",go:"rem",b:"Follow up"});
 const oldNew=newEnq.filter((e:any)=>e.date&&days(e.date,td)>=1);
 if(oldNew.length)A.push({t:"a",h:oldNew.length+" new enquir"+(oldNew.length>1?"ies":"y")+" not yet answered",d:oldNew.slice(0,3).map((e:any)=>e.name).join(", "),go:"enq",b:"Reply"});
 if(waiting>0)A.push({t:"i",h:waiting+" item"+(waiting>1?"s":"")+" waiting to start cutting",d:"Open the bar cutting sheet and start production",go:"ord",b:"Production"});
 const dueSoon=vb.filter((b:any)=>b.x.due&&b.over===0&&days(td,b.x.due)<=7);
 if(dueSoon.length)A.push({t:"i",h:inr(sum(dueSoon,(b:any)=>b.bal))+" vendor bills due within 7 days",d:dueSoon.length+" bill"+(dueSoon.length>1?"s":""),go:"ven",b:"View"});
 const col={r:"#c0392b",a:"#d98200",i:"#2b7bb9"} as any;
 // ---------- chart
 const CW=460,CH=170,bw=22,gap=(CW-60)/6;

 return<div className="dsh"><style>{CSS}</style>
  <div className="dh"><div><div className="dd">{new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</div><h1>{hr<12?"Good morning":hr<17?"Good afternoon":"Good evening"}. Here is where the business stands.</h1></div>
   <div className="da"><button className="btn" onClick={()=>go("rem")}>Send reminders</button><button className="btn g" onClick={()=>go("col")}>Receive payment</button><button className="btn g" onClick={newEstimate}>+ New estimate</button><button className="btn g" onClick={()=>go("ven")}>Vendor bill</button></div></div>

  <div className="k4">
   <div className="k" style={{"--c":overdueIn>0?"#c0392b":toCollect>0?"#d98200":"#2f9e44"} as any} onClick={()=>go("col")}><small>Money to collect</small><b>{inr(toCollect)}</b><span>{overdueIn>0?<em className="rd">{inr(overdueIn)} overdue</em>:toCollect>0?"Nothing overdue":"All collected"} · {custList.length} customer{custList.length===1?"":"s"}</span></div>
   <div className="k" style={{"--c":overdueOut>0?"#c0392b":toPay>0?"#d98200":"#2f9e44"} as any} onClick={()=>go("ven")}><small>Money to pay vendors</small><b>{inr(toPay)}</b><span>{overdueOut>0?<em className="rd">{inr(overdueOut)} overdue</em>:toPay>0?"Nothing overdue":"All paid"} · {vendList.length} vendor{vendList.length===1?"":"s"}</span></div>
   <div className="k" style={{"--c":recvM-paidM>=0?"#2f9e44":"#c0392b"} as any} onClick={()=>go("rep")}><small>This month: cash in − cash out</small><b>{inr(recvM-paidM)}</b><span>In {inr(recvM)} · Out {inr(paidM)}</span></div>
   <div className="k" style={{"--c":"#2b7bb9"} as any} onClick={()=>go("enq")}><small>New business</small><b>{lk(sentVal)}</b><span>{sent.length} quotation{sent.length===1?"":"s"} awaiting reply · {openEnq.length} open enquir{openEnq.length===1?"y":"ies"}</span></div>
  </div>

  <div className="r2">
   <div className="p"><div className="ph"><h3>Needs your attention</h3><span>{A.length?A.length+" item"+(A.length>1?"s":""):""}</span></div>
    {A.length===0&&<div className="ok">✓ Nothing urgent. Payments, vendors and jobs are on track.</div>}
    {A.slice(0,7).map((a,i)=><div className="at" key={i}><i style={{background:col[a.t]}}/><div><b>{a.h}</b><small>{a.d}</small></div><button className="btn s g" onClick={()=>go(a.go)}>{a.b} →</button></div>)}</div>
   <div className="p"><div className="ph"><h3>Cash in and out, last 6 months</h3><span><u style={{background:"#2a9d8f"}}/>In <u style={{background:"#e08a3c"}}/>Out</span></div>
    <svg viewBox={"0 0 "+CW+" "+(CH+28)} style={{width:"100%",height:"auto"}} fontFamily="inherit">{[0,.5,1].map(f=><g key={f}><line x1="48" x2={CW} y1={CH-f*(CH-14)} y2={CH-f*(CH-14)} stroke="#e6ecef"/><text x="44" y={CH-f*(CH-14)+3} fontSize="9" textAnchor="end" fill="#8a9aa1">{f?lk(mx*f):"0"}</text></g>)}
     {months.map((m,i)=>{const x=56+i*gap,hi=((inM[m]||0)/mx)*(CH-14),ho=((outM[m]||0)/mx)*(CH-14);return<g key={m}><rect x={x} y={CH-hi} width={bw} height={hi} rx="2" fill="#2a9d8f"/><rect x={x+bw+3} y={CH-ho} width={bw} height={ho} rx="2" fill="#e08a3c"/><text x={x+bw+1} y={CH+16} fontSize="10" textAnchor="middle" fill="#5b6b72" fontWeight={m===month?700:400}>{MN[+m.slice(5)-1]}</text></g>})}</svg></div>
  </div>

  <div className="r3">
   <div className="p"><div className="ph"><h3>Who owes us</h3><a onClick={()=>go("col")}>Collections →</a></div>
    {custList.slice(0,6).map(c=><div className="rw" key={c.name}><span>{c.name}{c.over>0&&<em className="rd"> · {c.over}d late</em>}</span><b>{inr(c.bal)}</b></div>)}{!custList.length&&<div className="ok">✓ No customer owes anything.</div>}</div>
   <div className="p"><div className="ph"><h3>Whom we owe</h3><a onClick={()=>go("ven")}>Vendors →</a></div>
    {vendList.slice(0,6).map(c=><div className="rw" key={c.name}><span>{c.name}{c.over>0&&<em className="rd"> · {c.over}d late</em>}</span><b>{inr(c.bal)}</b></div>)}{!vendList.length&&<div className="ok">✓ No vendor bills pending.</div>}</div>
   <div className="p"><div className="ph"><h3>Sales this month</h3><a onClick={()=>go("enq")}>Enquiries →</a></div>
    <div className="rw"><span>Open enquiries</span><b>{openEnq.length}</b></div><div className="rw"><span>Quotations awaiting reply</span><b>{sent.length} · {lk(sentVal)}</b></div>
    <div className="rw"><span>Orders won this month</span><b>{wonM.length} · {lk(sum(wonM,(o:any)=>o.total))}</b></div><div className="rw"><span>Total order book (all orders)</span><b>{lk(sum(O,(o:any)=>o.total))}</b></div></div>
  </div>

  <div className="p"><div className="ph"><h3>Factory status</h3><a onClick={()=>go("ord")}>Production board →</a></div>
   {items.length===0?<div className="ok">No jobs in production.</div>:<>
   <div className="fb">{cnt.map((n,i)=>n>0&&<div key={i} style={{width:n*100/totItems+"%",background:ISC[i]}} title={IS[i]+": "+n}>{n}</div>)}</div>
   <div className="fl">{IS.map((s,i)=><span key={s}><u style={{background:ISC[i]}}/>{s} <b>{cnt[i]}</b></span>)}</div>
   <table className="ft"><thead><tr><th>Job</th><th>Customer</th><th>Items</th><th>Progress</th><th style={{textAlign:"right"}}>Balance</th></tr></thead><tbody>
    {jobs.slice(0,8).map((j:any)=>{const m=j.s.length?Math.min(...j.s):0,pc=j.s.length?Math.round(sum(j.s,(v:number)=>v)*100/(7*j.s.length)):0,bal=j.o.total-paid(j.o);return<tr key={j.o.id}><td><b>{j.o.no}</b></td><td>{j.o.name}</td><td>{j.s.length}</td><td><span className="pr"><i style={{width:pc+"%"}}/></span> {pc}% · {IS[m]}</td><td style={{textAlign:"right",color:bal>0.5?"#c0392b":undefined}}>{inr(bal)}</td></tr>})}</tbody></table>
   {jobs.length>8&&<div className="spec" style={{marginTop:6}}>+ {jobs.length-8} more jobs on the production board</div>}</>}</div>

  <div className="r2b">
   <div className="p"><div className="ph"><h3>Recent quotations</h3><a onClick={()=>go("enq")}>All →</a></div>
    {[...Qc].reverse().slice(0,6).map((q:any)=><div className="rw" key={q.id}><span><b>{q.name}</b><small> {q.no} · {q.date}</small></span><b>{inr(tot(q).total)} <small>{q.status}</small></b></div>)}</div>
   <RecentActivity go={()=>go("act")}/></div>
 </div>;
}
const CSS=`
.dsh{max-width:1480px;margin:0 auto}
.dsh .dh{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:18px}
.dsh .dd{font-size:12.5px;color:#6b7b82;text-transform:uppercase;letter-spacing:.08em}
.dsh h1{margin:2px 0 0;font-size:24px}
.dsh .da{display:flex;gap:8px}
.dsh .k4{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:16px}
.dsh .k{background:#fff;border-radius:10px;padding:16px 18px;border-left:6px solid var(--c);box-shadow:0 1px 3px rgba(17,24,28,.08);cursor:pointer;display:flex;flex-direction:column;gap:4px;transition:box-shadow .15s}
.dsh .k:hover{box-shadow:0 4px 14px rgba(17,24,28,.14)}
.dsh .k small{font-size:12px;color:#5b6b72;text-transform:uppercase;letter-spacing:.06em}
.dsh .k b{font-size:34px;line-height:1.1;color:#13222a}
.dsh .k span{font-size:13px;color:#5b6b72}
.dsh .rd{color:#c0392b;font-style:normal;font-weight:600}
.dsh .r2{display:grid;grid-template-columns:1.25fr 1fr;gap:16px;margin-bottom:16px}
.dsh .r3{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:16px}
.dsh .r2b{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:16px}
.dsh .p{background:#fff;border-radius:10px;padding:16px 18px;box-shadow:0 1px 3px rgba(17,24,28,.08)}
.dsh .ph{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px}
.dsh .ph h3{margin:0;font-size:16px}.dsh .ph span,.dsh .ph a{font-size:12.5px;color:#6b7b82}.dsh .ph a{cursor:pointer;color:#1f7a85;font-weight:600}
.dsh .ph u{display:inline-block;width:10px;height:10px;border-radius:2px;margin:0 4px 0 10px;vertical-align:-1px}
.dsh .at{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid #edf1f3}
.dsh .at:first-of-type{border-top:0}
.dsh .at i{width:8px;height:34px;border-radius:4px;flex:none}
.dsh .at div{flex:1;min-width:0}.dsh .at b{display:block;font-size:14.5px}.dsh .at small{color:#6b7b82;font-size:12.5px}
.dsh .ok{padding:14px 0;color:#2f7d32;font-weight:600}
.dsh .rw{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid #edf1f3;font-size:14px}
.dsh .rw:first-of-type{border-top:0}.dsh .rw small{color:#6b7b82;font-weight:400}
.dsh .fb{display:flex;height:30px;border-radius:6px;overflow:hidden;margin:2px 0 8px}
.dsh .fb div{color:#fff;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;min-width:0}
.dsh .fl{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:12.5px;color:#4a5a61;margin-bottom:12px}
.dsh .fl u{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px}
.dsh .ft{width:100%;border-collapse:collapse}.dsh .ft th{text-align:left;font-size:11.5px;color:#6b7b82;text-transform:uppercase;letter-spacing:.06em;padding:6px 8px;border-bottom:1px solid #dfe6e9}
.dsh .ft td{padding:7px 8px;border-bottom:1px solid #edf1f3;font-size:13.5px}
.dsh .pr{display:inline-block;width:90px;height:7px;background:#e3e9ec;border-radius:4px;vertical-align:middle;overflow:hidden}.dsh .pr i{display:block;height:100%;background:#2a9d8f}
@media(max-width:700px){.dsh .dh{margin-bottom:12px}.dsh h1{font-size:18px;line-height:1.25}.dsh .da{display:grid;grid-template-columns:1fr 1fr;width:100%}.dsh .da .btn{padding:12px 8px;font-size:14px}
 .dsh .k4{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.dsh .k{padding:11px 12px;border-left-width:5px;min-width:0}.dsh .k small{font-size:10.5px;letter-spacing:.03em}.dsh .k b{font-size:22px}.dsh .k span{font-size:11.5px}
 .dsh .p{padding:13px 14px}.dsh .at{flex-wrap:wrap}.dsh .at>div{flex:1 1 60%}.dsh .at .btn{width:100%;padding:10px}.dsh .ft th:nth-child(3),.dsh .ft td:nth-child(3),.dsh .ft th:nth-child(5),.dsh .ft td:nth-child(5){display:none}.dsh .pr{width:50px}}
@media(max-width:1100px){.dsh .k4{grid-template-columns:1fr 1fr}.dsh .r2,.dsh .r3,.dsh .r2b{grid-template-columns:1fr}.dsh .dh{flex-direction:column;align-items:flex-start}}
`;
