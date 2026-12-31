"use client";
import WinDraw from "./WindowDrawing";
import {defLay,defMesh,Lay,WinSpec} from "./lib/winlayout";
import {toMm,fmtFt,fmtSize} from "./lib/dim";
import {unitKind,unitLabel,unitShort,fmtQty,kgFactor,isUqc} from "./lib/uqc";
const f2=(n:number)=>(n||0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
const f3=(n:number)=>(n||0).toLocaleString("en-IN",{minimumFractionDigits:3,maximumFractionDigits:3});
const TL=(t:string)=>(t||"").split("\n").map(x=>x.trim()).filter(Boolean);
const dmy=(d:string)=>(d||"").split("-").reverse().join("-");
const chunk=<T,>(a:T[],n:number)=>{const o:T[][]=[];for(let i=0;i<a.length;i+=n)o.push(a.slice(i,i+n));return o};
type It={img:string;pc:boolean;rt:number;desc:string;code:number;name:string;sys:string;glass:string;loc:string;W:number;H:number;sizeStr:string;qty:number;area:number;psf:number;unit:number;val:number;prof:string[];acc:string[];rem:string;spec:WinSpec};
type Tk={k:"h"|"p"|"u";t:string;w:number};
const wt=(s:string)=>Math.max(1,Math.ceil(s.length/112));

/** The quotation as a multi-page A4 document: cover letter, one sheet per window (drawing + price), totals, terms. */
export default function QuotationDoc({q,t,S,P,calc}:{q:any;t:any;S:any;P:any[];calc:(l:any,dim:any)=>any}){
 const f=toMm[q.dim]||25.4,kg=q.dim==="kg";
 const items:It[]=[];const extras:any[]=[];
 let cpAreaSqft=0,cpWtKg=0;
 q.lines.forEach((l:any)=>{
  if(l.custom){if(l.name){extras.push({d:l.name,desc:"",qty:isUqc(l.uom)?fmtQty(l.uom,l.qty):l.qty,u:isUqc(l.uom)?unitLabel(l.uom):(l.uom||"nos"),r:l.rate,a:l.qty*l.rate});cpWtKg+=(l.qty||0)*kgFactor(l.uom)}return}
  if(kg&&!l.cp){if(l.name&&(l.wt||0)>0){const c=calc(l,q.dim),qty=l.qty||1;extras.push({d:l.name,desc:[l.desc,l.loc].filter(Boolean).join(" · "),qty:Math.round((l.wt||0)*qty*100)/100,u:"kg",r:l.rateKg||0,a:c.amt,kgNote:qty>1?(l.wt||0)+" kg × "+qty+" pcs":""})}return}
  // Custom products: own Rate-per unit governs. Legacy sqft with sizes keeps the window sheet;
  // every other unit prints as a measured line (no fake area).
  if(l.cp&&!(l.unit==="sqft"&&l.w>0&&l.h>0)){if(l.name){const c=calc(l,q.dim),kind=unitKind(l.unit),qty=l.qty||0;
    if(kind==="area"){if(!(l.w>0&&l.h>0))return;cpAreaSqft+=c.bill*qty;
      extras.push({d:l.name,desc:[l.desc,l.loc,fmtSize(l.w,l.h,kg?"in":q.dim),qty!==1?fmtQty(l.unit,c.measure)+" "+unitShort(l.unit)+" × "+qty:""].filter(Boolean).join(" · "),qty:fmtQty(l.unit,c.measure*qty),u:unitLabel(l.unit),r:l.rate,a:c.amt})}
    else if(kind==="length"){if(!(l.w>0))return;
      extras.push({d:l.name,desc:[l.desc,l.loc,l.h>0?fmtSize(l.w,l.h,kg?"in":q.dim):"",qty!==1?fmtQty(l.unit,c.measure)+" "+unitShort(l.unit)+" × "+qty:""].filter(Boolean).join(" · "),qty:fmtQty(l.unit,c.measure*qty),u:unitLabel(l.unit),r:l.rate,a:c.amt})}
    else{cpWtKg+=kind==="measure"?qty*kgFactor(l.unit):0;
      extras.push({d:l.name,desc:[l.desc,l.loc,l.w>0&&l.h>0?fmtSize(l.w,l.h,kg?"in":q.dim):""].filter(Boolean).join(" · "),qty:isUqc(l.unit)?fmtQty(l.unit,qty):qty,u:unitLabel(l.unit),r:l.rate,a:c.amt})}}return}
  if(!l.pid||!(l.w>0&&l.h>0))return;
  const p=P.find((x:any)=>x.id===l.pid)||{},c=calc(l,q.dim),qty=l.qty||1,area=c.bill,unit=c.amt/qty;
  const lay=(l.lay as Lay)||defLay(l.name),glass=l.gl||(p.glass&&p.glass!=="-"?p.glass:"")||"";
  items.push({img:l.img||"",pc:!!l.pw||l.unit==="pc",rt:c.win,desc:l.desc||"",code:items.length+1,name:l.name,sys:l.sys||p.series||"",glass,loc:l.loc||"",W:Math.round(l.w*f),H:Math.round(l.h*f),sizeStr:q.dim==="ft"?"W = "+fmtFt(l.w)+"; H = "+fmtFt(l.h):"W = "+f2(Math.round(l.w*f))+"; H = "+f2(Math.round(l.h*f)),qty,area,unit,psf:area?unit/area:0,val:c.amt,
   prof:TL(p.prof),acc:TL(p.acc),rem:l.rem||"",
   spec:{lay,W:Math.round(l.w*f),H:Math.round(l.h*f),panels:2,mesh:lay==="slider"?(l.mesh??defMesh(l.name)):false,bf:l.bf||0,hinge:l.hinge==="R"?"R":"L",toughened:/tough/i.test(glass)}});
 });
 const comps=items.reduce((s,x)=>s+x.qty,0),area=items.reduce((s,x)=>s+x.area*x.qty,0)+cpAreaSqft,totWt=extras.filter((e:any)=>e.u==="kg").reduce((s:number,e:any)=>s+e.qty,0)+cpWtKg;
 const sys=new Map<string,number>();items.forEach(x=>sys.set(x.sys||"-",(sys.get(x.sys||"-")||0)+x.qty));
 const rate=q.gstRate??18;
 const terms=(q.terms??TL(S.terms)).filter((x:string)=>x.trim());

 // terms pages are filled by line count so the "n of N" numbering is exact
 const tk:Tk[]=[];
 if(S.warranty)tk.push({k:"p",t:"Warranty: - "+S.warranty,w:wt(S.warranty)+1});
 tk.push({k:"h",t:"Terms and Conditions: -",w:2});terms.forEach((x:string,i:number)=>tk.push({k:"p",t:(i+1)+". "+x,w:wt(x)}));
 if(S.bank&&S.bank.trim()){tk.push({k:"h",t:"Bank Details:",w:2});TL(S.bank).forEach(x=>tk.push({k:"p",t:x,w:1}))}
 const pre=TL(S.prereq);if(pre.length){tk.push({k:"h",t:"Pre-Requisites for installation of Windows: -",w:2});pre.forEach((x,i)=>tk.push({k:"p",t:(i+1)+". "+x,w:wt(x)}))}
 const ACC="I hereby accept the estimate as per above mentioned price and specifications. I have read and understood the terms & conditions and agree to them.";
 tk.push({k:"u",t:ACC,w:wt(ACC)+4});
 const CAP=44,tp:Tk[][]=[[]];let used=0;
 tk.forEach(x=>{if(used+x.w>CAP&&tp[tp.length-1].length){tp.push([]);used=0}tp[tp.length-1].push(x);used+=x.w});

 const wp=chunk(items,2);
 const sysRows=Array.from(sys.entries());
 const inLast=wp.length>0&&wp[wp.length-1].length===1&&sysRows.length<=4&&!extras.length;
 type Pg={k:"cover"}|{k:"win";its:It[];tot:boolean}|{k:"tot"}|{k:"terms";tk:Tk[]};
 const pages:Pg[]=[{k:"cover"}];
 wp.forEach((its,i)=>pages.push({k:"win",its,tot:inLast&&i===wp.length-1}));
 if(!inLast)pages.push({k:"tot"});
 tp.forEach(x=>pages.push({k:"terms",tk:x}));
 const N=pages.length;

 const Head=({n}:{n:number})=><>
  <div className="hd">{S.headImg?<img alt="" src={S.headImg}/>:<div className="hdt"><b>{S.name}</b><div>{S.addr}</div><div>{S.phone}</div><div>{S.email} · GSTIN : {S.gstin}</div></div>}</div>
  <div className="qn">Quote No. : {q.no} / Project : {q.site||"-"} / Date : {dmy(q.date)}</div></>;
 const Foot=({n}:{n:number})=><div className="ft"><div className="pn">{n} of {N}</div>{S.footImg?<img alt="" src={S.footImg}/>:<div className="ftt">{S.phone} · GSTIN : {S.gstin} · {S.email}</div>}</div>;

 const Block=({x}:{x:It})=><table className="bk"><colgroup><col style={{width:"11%"}}/><col style={{width:"29%"}}/><col style={{width:"15%"}}/><col style={{width:"45%"}}/></colgroup><tbody>
  <tr><td className="lb">Code :</td><td>{x.code}</td><td className="lb">Size :</td><td>{x.sizeStr}</td></tr>
  <tr><td className="lb">Name :</td><td>{x.name}</td><td className="lb">Profile System :</td><td>{x.sys}</td></tr>
  <tr><td className="lb">Location :</td><td>{x.loc}</td><td className="lb">Glass :</td><td>{x.glass}</td></tr>
  <tr><td colSpan={2} className="dr">{x.img?<img src={x.img} alt="" style={{maxWidth:"100%",maxHeight:"62mm",objectFit:"contain"}}/>:<><WinDraw spec={x.spec} id={"q"+x.code} strip max={330}/><div className="vf">View From Inside</div></>}<div className="rfo">This image is for reference purpose only.</div></td>
   <td colSpan={2} className="rt"><table className="in"><colgroup><col style={{width:"46%"}}/><col style={{width:"38%"}}/><col style={{width:"16%"}}/></colgroup><tbody>
    <tr><td colSpan={3} className="hdr">Computed Values</td></tr>
    <tr><td>Sq.Ft. per window</td><td className="rr">{f3(x.area)}</td><td>Sq.Ft.</td></tr>
    <tr><td>{x.pc?"Rate per window":"Value per Sq.Ft."}</td><td className="rr">{f2(x.pc?x.rt:x.psf)}</td><td>INR</td></tr>
    <tr><td>Unit Price</td><td className="rr">{f2(x.unit)}</td><td>INR</td></tr>
    <tr><td>Quantity</td><td className="rr">{x.qty}</td><td>Pcs</td></tr>
    <tr><td>Value</td><td className="rr">{f2(x.val)}</td><td>INR</td></tr></tbody></table>
    <table className="in"><colgroup><col style={{width:"66%"}}/><col style={{width:"34%"}}/></colgroup><tbody>
    <tr><td className="hdr">Profile</td><td className="hdr">Accessories</td></tr>
    <tr><td className="ls">{x.prof.map((s,i)=><div key={i}>{s}</div>)}</td><td className="ls">{x.acc.map((s,i)=><div key={i}>{s}</div>)}</td></tr></tbody></table></td></tr>
  {x.desc&&<tr><td colSpan={4}><b>Description :</b> {x.desc}</td></tr>}<tr><td colSpan={4}><b>Remarks :</b> {x.rem}</td></tr></tbody></table>;

 const Totals=()=><>
  {extras.length>0&&<table className="tt"><colgroup><col style={{width:"42%"}}/><col style={{width:"8%"}}/><col style={{width:"13%"}}/><col style={{width:"16%"}}/><col style={{width:"21%"}}/></colgroup><tbody><tr><td className="hdr" colSpan={5}>{kg&&extras.every((e:any)=>e.u==="kg")?"Items (by weight)":"Additional items"}</td></tr>{extras.map((e,i)=><tr key={i}><td>{e.d}{e.kgNote&&<div style={{fontSize:"7.8pt",color:"#444"}}>{e.kgNote}</div>}{e.desc&&<div style={{fontSize:"7.8pt",color:"#444"}}>{e.desc}</div>}</td><td className="rr">{e.qty}</td><td>{e.u}</td><td className="rr">{f2(e.r)}</td><td className="rr">{f2(e.a)} INR</td></tr>)}</tbody></table>}
  <table className="tt"><tbody><tr><td className="hdr" colSpan={2}>Quote Total</td></tr>
   {comps>0&&<tr><td><b>No. of Components</b></td><td className="rr"><b>{comps} Pcs</b></td></tr>}
   {area>0&&<tr><td><b>Total Area</b></td><td className="rr"><b>{f2(area)} Sq.Ft.</b></td></tr>}
   {totWt>0&&<tr><td><b>Total Weight</b></td><td className="rr"><b>{f2(totWt)} kg</b></td></tr>}
   <tr><td><b>Basic Value</b></td><td className="rr"><b>{f2(t.sub)}</b> INR</td></tr>
   {q.disc>0&&<tr><td>Less : discount ({q.disc}%)</td><td className="rr">− {f2(t.d)} INR</td></tr>}
   <tr><td><b>Sub Total</b></td><td className="rr"><b>{f2(t.taxable)}</b> INR</td></tr>
   <tr><td><b>Total Project Cost</b></td><td className="rr"><b>{f2(t.taxable)}</b> INR</td></tr>
   {q.gst&&<tr><td>Gst @{rate}%</td><td className="rr">{f2(t.gst)} INR</td></tr>}
   <tr><td><b>Grand Total</b></td><td className="rr"><b>{f2(t.total)}</b> INR</td></tr>
   {area>0&&!extras.length&&(q.gst?<><tr><td>Average Price per Sq.Ft. without GST</td><td className="rr">{f2(area?t.taxable/area:0)} INR</td></tr><tr><td>Average Price per Sq.Ft.</td><td className="rr">{f2(area?t.total/area:0)} INR</td></tr></>
    :<tr><td>Average Price per Sq.Ft.</td><td className="rr">{f2(area?t.total/area:0)} INR</td></tr>)}</tbody></table>
  {sysRows.length>0&&<table className="tt sy"><tbody><tr><td className="hdr">System Name</td><td className="hdr">Quantity</td></tr>{sysRows.map(([n,c],i)=><tr key={i}><td>{n}</td><td className="rr">{c}</td></tr>)}</tbody></table>}</>;

 return<div className="doc qd"><style>{CSS}</style>
  {pages.map((pg,i)=><section className="pg" key={i}>{S.watermark&&<img className="wm" alt="" src={S.watermark}/>}<Head n={i+1}/><div className="bd">
   {pg.k==="cover"&&<div className="cv"><p><b>To</b></p><p><b>{q.name}</b>{(q.addr||q.site)&&<><br/>{q.addr||q.site}</>}</p><div style={{height:"22mm"}}/>
     <p>Dear Customer,</p>{String(S.cover||"").split(/\n\s*\n/).map((para:string,j:number)=><p key={j} style={{whiteSpace:"pre-line"}}>{para}</p>)}
     <p style={{marginTop:"10mm"}}>For <b>{S.name}</b>,</p>{S.sign?<img src={S.sign} alt="" style={{height:"16mm",display:"block",margin:"3mm 0"}}/>:<div style={{height:"22mm"}}/>}<p>{S.firm&&S.firm!=="national"?(S.role||"Authorized Signatory"):"Authorized Signatory"}</p>{S.firm==="raj"&&S.closing&&<p style={{marginTop:"8mm",fontWeight:600}}>{S.closing}</p>}</div>}
   {pg.k==="win"&&<>{pg.its.map(x=><Block key={x.code} x={x}/>)}{pg.tot&&<Totals/>}</>}
   {pg.k==="tot"&&<Totals/>}
   {pg.k==="terms"&&<div className="tm">{pg.tk.map((x,j)=>x.k==="h"?<p key={j} className="th"><b><u>{x.t}</u></b></p>:x.k==="u"?<div key={j}><p style={{marginTop:"8mm"}}>{x.t}</p><div className="sg"><span>{S.firm&&S.firm!=="national"?(S.role||"Authorized Signatory"):"Authorized Signatory"}</span><span>Signature of Customer</span></div></div>:<p key={j}>{x.t}</p>)}</div>}
  </div><Foot n={i+1}/></section>)}</div>;
}
const CSS=`
.qd.doc{max-width:none;background:transparent;box-shadow:none;border-radius:0;overflow:visible;padding:0}
.qd,.qd *{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}
.qd .pg{width:210mm;height:297mm;background:#fff;margin:0 auto 14px;position:relative;overflow:hidden;font:8.5pt/1.3 Arial,Helvetica,sans-serif;color:#000;box-shadow:0 10px 30px rgba(17,24,28,.25)}
.qd .hd img,.qd .ft img{display:block;width:100%}
.qd .hdt{padding:6mm 10mm;border-bottom:2px solid #b69a6b;font-size:9pt}
.qd .qn{text-align:right;padding:2mm 10mm 3mm;font-size:8.5pt;color:#222}
.qd .bd{padding:0 10mm;position:relative;z-index:1}.qd .hd,.qd .qn,.qd .ft{position:relative;z-index:1}.qd .ft{position:absolute}.qd .wm{position:absolute;left:50%;top:52%;transform:translate(-50%,-50%);width:58%;z-index:0;pointer-events:none}
.qd .ft{position:absolute;left:0;right:0;bottom:0}
.qd .pn{text-align:center;font-weight:bold;font-size:8pt;padding-bottom:1.5mm}
.qd .ftt{padding:3mm 10mm;font-size:8pt;border-top:1px solid #999;text-align:center}
.qd .cv{font-size:10pt;line-height:1.5}.qd .cv p{margin:0 0 4mm}
.qd table{border-collapse:collapse;width:100%;table-layout:fixed}
.qd .bk{margin-bottom:3mm}
.qd .bk td,.qd .tt td{border:1px solid #444;padding:.7mm 1.8mm;vertical-align:top;word-wrap:break-word}
.qd .lb{font-weight:bold;background:#e9eef5}
.qd .hdr{font-weight:bold;background:#b8c7de}
.qd .rr{text-align:right}
.qd .dr{text-align:center;vertical-align:middle;padding:2mm}
.qd .vf{font-size:8.5pt;margin-top:1mm}
.qd .rfo{font-size:7pt;font-style:italic;color:#555;margin-top:.8mm}
.qd .rt{padding:0;vertical-align:top}
.qd table.in td{border:0;border-bottom:1px solid #888;border-right:1px solid #888;padding:.6mm 1.8mm}
.qd table.in td:last-child{border-right:0}
.qd .ls{font-size:7.6pt;line-height:1.25;vertical-align:top}
.qd .tt{margin-bottom:5mm}
.qd .sy{width:55%}
.qd .tm p{margin:0 0 1.6mm;font-size:9pt;line-height:1.35}
.qd .th{margin-top:3.5mm!important}
.qd .sg{display:flex;justify-content:space-between;margin-top:14mm;font-size:9pt}
@media print{@page{size:A4;margin:0}.qd .pg{margin:0;box-shadow:none;break-after:page;page-break-after:always}.qd .pg:last-child{break-after:auto;page-break-after:auto}}
`;
