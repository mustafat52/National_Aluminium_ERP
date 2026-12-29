"use client";
import WinDraw from "./WindowDrawing";
import {CutRecipe,fabRows} from "./lib/cutrecipes";
import {WinSpec} from "./lib/winlayout";
const f2=(n:number,d=3)=>(n||0).toLocaleString("en-IN",{minimumFractionDigits:d,maximumFractionDigits:d});
type W={h:number;w:number;q:number;n?:string;g?:string;rec?:CutRecipe;nm?:string;rem?:string;add?:string[];spec?:WinSpec;prod?:any};

/** Production (cutting) report: one A4 page per window with its technical details, drawing, every piece to cut and the glazing. */
export default function CuttingReport({rec,rows,project,code,date,S,prod}:{rec?:CutRecipe;rows:W[];project:string;code:string;date:string;S:any;prod?:any}){
 const list=rows.map((x,i)=>({...x,i})).filter(x=>x.h>0&&x.w>0&&x.q>0);
 const N=list.length;
 const dmy=(d:string)=>{const a=(d||"").split("-");return a.length===3?a[2]+"/"+a[1]+"/"+a[0]:d};
 return<div className="doc qd cr"><style>{CSS}</style>
 {N===0&&<p className="spec" style={{textAlign:"center"}}>Enter at least one window with height, width and quantity.</p>}
 {list.map((x,k)=>{
  const R=x.rec||rec;const pr=x.prod||prod;
  if(!R){const sqm0=x.w*x.h/1e6,sp:WinSpec=x.spec||{lay:"fixed",W:x.w,H:x.h,panels:2,mesh:false,bf:0,hinge:"L",toughened:false};
   const T0:[string,string][]=[["Design Ref",x.n||"W"+(x.i+1)],["Product",x.nm||"-"],["Dimension","W = "+f2(x.w,2)+"; H = "+f2(x.h,2)],["Quantity",String(x.q)],...(x.g?[["Glass",x.g] as [string,string]]:[]),...(x.add&&x.add.length?[["Add-ons",x.add.join(", ")] as [string,string]]:[]),...(x.rem?[["Remarks",x.rem] as [string,string]]:[]),["Area",f2(sqm0)+" Sqmt / "+f2(sqm0*10.7639)+" Sqft"]];
   return<section className="pg" key={k}>
    <div className="cr_rh"><div className="cr_rt1">Production Sheet</div><div className="cr_rd">Date : {dmy(date)}</div></div><div className="cr_rl"/>
    <div className="cr_rp"><b>Project : {project||"-"}</b><b>Project Code : {code||"-"}</b></div>
    <div className="cr_rtop"><div className="cr_rn">{k+1}.</div><table className="cr_tech"><tbody>{T0.map(([a,b],i)=><tr key={i}><td className="cr_lb">{a}</td><td>{b}</td></tr>)}</tbody></table>
     <div className="cr_rdw"><WinDraw spec={sp} id={"cr"+k} strip max={250}/><div className="cr_vf">View from Inside</div></div></div>
    <div style={{border:"1px solid #e0a43a",background:"#fff7e6",padding:"3mm 4mm",marginBottom:"4mm",fontSize:"9.5pt"}}><b>No cutting recipe is set for this product</b>, so the profile cut list is not printed. Cut from the overall size above and write the pieces in the table below.</div>
    <table className="cr_fab"><colgroup><col style={{width:"30%"}}/><col style={{width:"16%"}}/><col style={{width:"18%"}}/><col style={{width:"12%"}}/><col style={{width:"10%"}}/><col style={{width:"14%"}}/></colgroup><thead><tr className="cr_hb"><th>Profile / Part</th><th>Item Code</th><th>Length (mm)</th><th>Angle</th><th>Qty</th><th>Done</th></tr></thead><tbody>{Array.from({length:10}).map((_,r)=><tr key={r}>{[0,1,2,3,4,5].map(c=><td key={c} style={{height:"8mm"}}>&nbsp;</td>)}</tr>)}</tbody></table>
    <div className="cr_rf"><span>{S?.name||""}</span><span className="cr_pn">Page {k+1} of {N}</span><span/></div></section>}
  const f=fabRows(R,x);if(x.g)f.glaze=f.glaze.map(g=>/mesh/i.test(g.desc)?g:{...g,desc:x.g as string});const bad=f.prof.some(pp=>pp.rows.some(r=>r.len<=0))||f.glaze.some(g=>g.w<=0||g.h<=0),glass=f.glaze.filter(g=>!/mesh/i.test(g.desc)),mesh=f.glaze.filter(g=>/mesh/i.test(g.desc));
  const sqm=x.w*x.h/1e6,spec:WinSpec=x.spec||{lay:"slider",W:x.w,H:x.h,panels:2,mesh:mesh.length>0,bf:0,hinge:"L",toughened:false};
  const pos=(a:typeof glass)=>a.length?"("+a.map(g=>g.pos).join(",")+") ":"";
  const T:[string,string][]=[["Design Ref",x.n||"W"+(x.i+1)],["Dimension","W = "+f2(x.w,2)+"; H = "+f2(x.h,2)],["Quantity",String(x.q)],
   ...(pr?.series?[["Series",pr.series] as [string,string]]:[]),...(pr?.finish&&pr.finish!=="-"?[["Profile Finish",pr.finish] as [string,string]]:[]),
   ...(glass.length?[["Glass",pos(glass)+glass[0].desc] as [string,string]]:[]),...(mesh.length?[["Mesh",pos(mesh)+mesh[0].desc] as [string,string]]:[]),
   ["Area",f2(sqm)+" Sqmt / "+f2(sqm*10.7639)+" Sqft"]];
  return<section className="pg" key={k}>
   <div className="cr_rh"><div className="cr_rt1">Production Report</div><div className="cr_rd">Date : {dmy(date)}</div></div><div className="cr_rl"/>
   <div className="cr_rp"><b>Project : {project||"-"}</b><b>Project Code : {code||"-"}</b></div>
   <div className="cr_rtop"><div className="cr_rn">{k+1}.</div>
    <table className="cr_tech"><tbody>{T.map(([a,b],i)=><tr key={i}><td className="cr_lb">{a}</td><td>{b}</td></tr>)}</tbody></table>
    <div className="cr_rdw"><WinDraw spec={spec} id={"cr"+k} strip max={250}/><div className="cr_vf">View from Inside</div></div></div>
   {bad&&<div style={{border:"2px solid #c0392b",background:"#fdecea",color:"#a32517",padding:"3mm 4mm",marginBottom:"4mm",fontSize:"10pt"}}><b>This size is too small for this product.</b> A window of {x.w} × {x.h} mm gives cut lengths of zero or less, so no cut list can be made. Sizes are in millimetres (for example 1524, not 60). Please correct the size and print again.</div>}
   {!bad&&<table className="cr_fab"><colgroup><col style={{width:"3.5%"}}/><col style={{width:"28%"}}/><col style={{width:"13%"}}/><col style={{width:"15%"}}/><col style={{width:"6.5%"}}/><col style={{width:"6.5%"}}/><col style={{width:"10%"}}/><col style={{width:"17.5%"}}/></colgroup><thead><tr className="cr_hb"><th></th><th>Description</th><th>Item Code</th><th>Dimension (mm)</th><th colSpan={2}>Cut Angle</th><th>Qty</th><th>Position</th></tr></thead>
    <tbody><tr className="cr_sec"><td colSpan={8}>Fabrication</td></tr>
    {f.prof.map((p,pi)=>p.rows.map((r,ri)=><tr key={p.key+ri}>
     {pi===0&&ri===0&&<td className="cr_vt" rowSpan={f.prof.reduce((s,q)=>s+q.rows.length,0)}><span>Profile</span></td>}
     {ri===0&&<td rowSpan={p.rows.length} className="cr_ds">{p.desc}</td>}{ri===0&&<td rowSpan={p.rows.length}>{p.code}</td>}
     <td className="cr_c">{r.len}</td><td className="cr_c">{r.a1}</td><td className="cr_c">{r.a2}</td><td className="cr_c">{r.qty} Pcs</td><td className="cr_c">{r.pos}</td></tr>))}
    {f.glaze.map((g,gi)=><tr key={"g"+gi}>
     {gi===0&&<td className="cr_vt" rowSpan={f.glaze.length}><span>Glazing</span></td>}
     {(gi===0||f.glaze[gi-1].desc!==g.desc)&&<td className="cr_ds" rowSpan={f.glaze.filter(z=>z.desc===g.desc).length}>{g.desc}</td>}
     {(gi===0||f.glaze[gi-1].desc!==g.desc)&&<td rowSpan={f.glaze.filter(z=>z.desc===g.desc).length}>{g.code}</td>}
     <td className="cr_c">{g.w} X {g.h}</td><td/><td/><td className="cr_c">{g.qty} Pcs</td><td className="cr_c">{g.pos}</td></tr>)}
    </tbody></table>}
   <div className="cr_rf"><span>{S?.name||""}</span><span className="cr_pn">Page {k+1} of {N}</span><span/></div>
  </section>})}</div>;
}
const CSS=`
.qd.doc{max-width:none;background:transparent;box-shadow:none;border-radius:0;overflow:visible;padding:0}
.qd,.qd *{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box}
.qd .pg{width:210mm;height:297mm;background:#fff;margin:0 auto 14px;position:relative;overflow:hidden;color:#000;box-shadow:0 10px 30px rgba(17,24,28,.25)}
@media print{@page{size:A4;margin:0}.qd .pg{margin:0;box-shadow:none;break-after:page;page-break-after:always}.qd .pg:last-child{break-after:auto;page-break-after:auto}}
.qd.cr .pg{padding:10mm 10mm 0;font:9pt/1.3 Arial,Helvetica,sans-serif}
.qd.cr table td,.qd.cr table th{font-family:Arial,Helvetica,sans-serif;color:#000;text-transform:none;letter-spacing:0;background-clip:padding-box}
.qd.cr table.cr_fab th{color:#000}
.qd.cr .cr_rh{display:flex;justify-content:space-between;align-items:flex-end}
.qd.cr .cr_rt1{font:bold 20pt Arial;letter-spacing:-.3px}.qd.cr .cr_rd{font-size:10pt}
.qd.cr .cr_rl{height:3px;background:#2e74b5;margin:2mm 0 4mm;border-radius:2px}
.qd.cr .cr_rp{display:flex;justify-content:space-between;margin-bottom:2mm;font-size:10pt}
.qd.cr .cr_rtop{display:flex;gap:3mm;align-items:flex-start;margin-bottom:4mm}
.qd.cr .cr_rn{font:bold 11pt Arial;width:6mm;padding-top:1mm}
.qd.cr table.cr_tech{width:56%;border-collapse:collapse;table-layout:fixed;border:1px solid #444}
.qd.cr table.cr_tech td{border:1px solid #888;padding:.6mm 1.8mm;font-size:8.5pt;vertical-align:top}
.qd.cr table.cr_tech td.cr_lb{width:30%;background:#f3f3f3}
.qd.cr .cr_rdw{flex:1;text-align:center}.qd.cr .cr_vf{font-size:8pt;margin-top:1mm}
.qd.cr table.cr_fab{width:100%;border-collapse:collapse;table-layout:fixed;border:1px solid #333}
.qd.cr table.cr_fab th{background:#9dc3e6;font:bold 9pt Arial;padding:1.6mm 1mm;border:1px solid #333;text-align:center}
.qd.cr table.cr_fab td{border:1px solid #666;padding:1.3mm 1.8mm;font-size:9pt;vertical-align:top}
.qd.cr table.cr_fab td.cr_c{text-align:center}.qd.cr table.cr_fab td.cr_ds{font-size:8.7pt}
.qd.cr table.cr_fab tr.cr_sec td{background:#9dc3e6;font:bold 11pt Arial;border:1px solid #333}
.qd.cr table.cr_fab td.cr_vt{padding:0;text-align:center;vertical-align:middle;background:#fff}
.qd.cr table.cr_fab td.cr_vt span{writing-mode:vertical-rl;transform:rotate(180deg);font:bold 9pt Arial;display:inline-block}
.qd.cr .cr_rf{position:absolute;left:10mm;right:10mm;bottom:6mm;display:flex;justify-content:space-between;font-size:8pt;border-top:1px solid #999;padding-top:1.5mm}
.qd.cr .cr_rf .cr_pn{font-weight:bold}
`;
