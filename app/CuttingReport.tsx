"use client";
import WinDraw from "./WindowDrawing";
import {CutRecipe,fabRows} from "./lib/cutrecipes";
import {WinSpec} from "./lib/winlayout";
const f2=(n:number,d=3)=>(n||0).toLocaleString("en-IN",{minimumFractionDigits:d,maximumFractionDigits:d});
type W={h:number;w:number;q:number;n?:string};

/** Production (cutting) report: one A4 page per window with its technical details, drawing, every piece to cut and the glazing. */
export default function CuttingReport({rec,rows,project,code,date,S,prod}:{rec:CutRecipe;rows:W[];project:string;code:string;date:string;S:any;prod?:any}){
 const list=rows.map((x,i)=>({...x,i})).filter(x=>x.h>0&&x.w>0&&x.q>0);
 const N=list.length;
 const dmy=(d:string)=>{const a=(d||"").split("-");return a.length===3?a[2]+"/"+a[1]+"/"+a[0]:d};
 return<div className="doc qd cr"><style>{CSS}</style>
 {N===0&&<p className="spec" style={{textAlign:"center"}}>Enter at least one window with height, width and quantity.</p>}
 {list.map((x,k)=>{
  const f=fabRows(rec,x),glass=f.glaze.filter(g=>!/mesh/i.test(g.desc)),mesh=f.glaze.filter(g=>/mesh/i.test(g.desc));
  const sqm=x.w*x.h/1e6,spec:WinSpec={lay:"slider",W:x.w,H:x.h,panels:2,mesh:mesh.length>0,bf:0,hinge:"L",toughened:false};
  const pos=(a:typeof glass)=>a.length?"("+a.map(g=>g.pos).join(",")+") ":"";
  const T:[string,string][]=[["Design Ref",x.n||"W"+(x.i+1)],["Dimension","W = "+f2(x.w,2)+"; H = "+f2(x.h,2)],["Quantity",String(x.q)],
   ...(prod?.series?[["Series",prod.series] as [string,string]]:[]),...(prod?.finish&&prod.finish!=="-"?[["Profile Finish",prod.finish] as [string,string]]:[]),
   ...(glass.length?[["Glass",pos(glass)+glass[0].desc] as [string,string]]:[]),...(mesh.length?[["Mesh",pos(mesh)+mesh[0].desc] as [string,string]]:[]),
   ["Area",f2(sqm)+" Sqmt / "+f2(sqm*10.7639)+" Sqft"]];
  return<section className="pg" key={k}>
   <div className="rh"><div className="rt1">Production Report</div><div className="rd">Date : {dmy(date)}</div></div><div className="rl"/>
   <div className="rp"><b>Project : {project||"-"}</b><b>Project Code : {code||"-"}</b></div>
   <div className="rtop"><div className="rn">{k+1}.</div>
    <table className="tech"><tbody>{T.map(([a,b],i)=><tr key={i}><td className="lb">{a}</td><td>{b}</td></tr>)}</tbody></table>
    <div className="rdw"><WinDraw spec={spec} id={"cr"+k} strip max={250}/><div className="vf">View from Inside</div></div></div>
   <table className="fab"><colgroup><col style={{width:"3.5%"}}/><col style={{width:"28%"}}/><col style={{width:"13%"}}/><col style={{width:"15%"}}/><col style={{width:"6.5%"}}/><col style={{width:"6.5%"}}/><col style={{width:"10%"}}/><col style={{width:"17.5%"}}/></colgroup><thead><tr className="hb"><th></th><th>Description</th><th>Item Code</th><th>Dimension (mm)</th><th colSpan={2}>Cut Angle</th><th>Qty</th><th>Position</th></tr></thead>
    <tbody><tr className="sec"><td colSpan={8}>Fabrication</td></tr>
    {f.prof.map((p,pi)=>p.rows.map((r,ri)=><tr key={p.key+ri}>
     {pi===0&&ri===0&&<td className="vt" rowSpan={f.prof.reduce((s,q)=>s+q.rows.length,0)}><span>Profile</span></td>}
     {ri===0&&<td rowSpan={p.rows.length} className="ds">{p.desc}</td>}{ri===0&&<td rowSpan={p.rows.length}>{p.code}</td>}
     <td className="c">{r.len}</td><td className="c">{r.a1}</td><td className="c">{r.a2}</td><td className="c">{r.qty} Pcs</td><td className="c">{r.pos}</td></tr>))}
    {f.glaze.map((g,gi)=><tr key={"g"+gi}>
     {gi===0&&<td className="vt" rowSpan={f.glaze.length}><span>Glazing</span></td>}
     {(gi===0||f.glaze[gi-1].desc!==g.desc)&&<td className="ds" rowSpan={f.glaze.filter(z=>z.desc===g.desc).length}>{g.desc}</td>}
     {(gi===0||f.glaze[gi-1].desc!==g.desc)&&<td rowSpan={f.glaze.filter(z=>z.desc===g.desc).length}>{g.code}</td>}
     <td className="c">{g.w} X {g.h}</td><td/><td/><td className="c">{g.qty} Pcs</td><td className="c">{g.pos}</td></tr>)}
    </tbody></table>
   <div className="rf"><span>{S?.name||""}</span><span className="pn">Page {k+1} of {N}</span><span/></div>
  </section>})}</div>;
}
const CSS=`
.qd.doc{max-width:none;background:transparent;box-shadow:none;border-radius:0;overflow:visible;padding:0}
.qd,.qd *{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}
.qd .pg{width:210mm;height:297mm;background:#fff;margin:0 auto 14px;position:relative;overflow:hidden;color:#000;box-shadow:0 10px 30px rgba(17,24,28,.25)}
@media print{@page{size:A4;margin:0}.qd .pg{margin:0;box-shadow:none;break-after:page;page-break-after:always}.qd .pg:last-child{break-after:auto;page-break-after:auto}}
.qd.cr .pg{padding:10mm 10mm 0;font:9pt/1.3 Arial,Helvetica,sans-serif}
.qd.cr .rh{display:flex;justify-content:space-between;align-items:flex-end}
.qd.cr .rt1{font:bold 20pt Arial;letter-spacing:-.3px}.qd.cr .rd{font-size:10pt}
.qd.cr .rl{height:3px;background:#2e74b5;margin:2mm 0 4mm;border-radius:2px}
.qd.cr .rp{display:flex;justify-content:space-between;margin-bottom:2mm;font-size:10pt}
.qd.cr .rtop{display:flex;gap:3mm;align-items:flex-start;margin-bottom:4mm}
.qd.cr .rn{font:bold 11pt Arial;width:6mm;padding-top:1mm}
.qd.cr table.tech{width:56%;border-collapse:collapse;table-layout:fixed;border:1px solid #444}
.qd.cr table.tech td{border:1px solid #888;padding:.6mm 1.8mm;font-size:8.5pt;vertical-align:top}
.qd.cr table.tech td.lb{width:30%;background:#f3f3f3}
.qd.cr .rdw{flex:1;text-align:center}.qd.cr .vf{font-size:8pt;margin-top:1mm}
.qd.cr table.fab{width:100%;border-collapse:collapse;table-layout:fixed;border:1px solid #333}
.qd.cr table.fab th{background:#9dc3e6;font:bold 9pt Arial;padding:1.6mm 1mm;border:1px solid #333;text-align:center}
.qd.cr table.fab td{border:1px solid #666;padding:1.3mm 1.8mm;font-size:9pt;vertical-align:top}
.qd.cr table.fab td.c{text-align:center}.qd.cr table.fab td.ds{font-size:8.7pt}
.qd.cr table.fab tr.sec td{background:#9dc3e6;font:bold 11pt Arial;border:1px solid #333}
.qd.cr table.fab td.vt{padding:0;text-align:center;vertical-align:middle;background:#fff}
.qd.cr table.fab td.vt span{writing-mode:vertical-rl;transform:rotate(180deg);font:bold 9pt Arial;display:inline-block}
.qd.cr .rf{position:absolute;left:10mm;right:10mm;bottom:6mm;display:flex;justify-content:space-between;font-size:8pt;border-top:1px solid #999;padding-top:1.5mm}
.qd.cr .rf .pn{font-weight:bold}
`;
