"use client";
import {createContext,useCallback,useContext,useEffect,useState,Dispatch,SetStateAction} from "react";
import {useCloud} from "./useCloud";
import {logEvent} from "./activity";

/** Three firms, one ERP (added 31 Dec 2026).
 *  Same owners, same login, same features/products/rates everywhere.
 *  Only the books are separate: every enquiry, site visit, quotation, order and
 *  expense carries a `firm` stamp, and screens only ever see the selected
 *  firm's records. Records saved before this module have no stamp and belong
 *  to National, so existing production data needs no migration. */
export type FirmId="national"|"johar"|"raj";
export const FIRMS:{id:FirmId;name:string;short:string;sub:string;ini:string;bg:string;accent:string;doc:string}[]=[
 {id:"national",name:"National Glass & Aluminium",short:"National Aluminium",sub:"Jeedimetla, Hyderabad",ini:"NG",bg:"linear-gradient(135deg,#1b3840,#1f7a85)",accent:"#b9793a",doc:"company"},
 {id:"johar",name:"Johar Traders",short:"Johar Traders",sub:"Ranigunj, Secunderabad",ini:"JT",bg:"linear-gradient(135deg,#24292e,#3c444c)",accent:"#29abe2",doc:"company_johar"},
 {id:"raj",name:"Raj Enterprise",short:"Raj Enterprise",sub:"Jeedimetla, Hyderabad",ini:"RE",bg:"linear-gradient(135deg,#0a4a26,#14663a)",accent:"#d4af37",doc:"company_raj"}];
export const firmMeta=(f:FirmId)=>FIRMS.find(x=>x.id===f)||FIRMS[0];
export const firmOf=(r:any):FirmId=>(r&&r.firm)||"national";

const Ctx=createContext<{firm:FirmId;openPicker:()=>void}>({firm:"national",openPicker:()=>{}});
export const useFirm=()=>useContext(Ctx);

export function FirmProvider({children}:{children:React.ReactNode}){
 const[firm,setFirm]=useState<FirmId>("national");
 const[last,setLast]=useState<FirmId|null>(null);
 const[picking,setPicking]=useState(true);   // covers the app until we know the firm for this session
 const[chosen,setChosen]=useState(false);
 useEffect(()=>{try{
  const l=localStorage.getItem("ng_firm") as FirmId|null;
  if(l&&FIRMS.some(f=>f.id===l)){setLast(l);setFirm(l)}
  if(sessionStorage.getItem("ng_firm_chosen")==="1"){setChosen(true);setPicking(false)}
 }catch{}},[]);
 const choose=(f:FirmId)=>{setFirm(f);setLast(f);setChosen(true);setPicking(false);
  try{localStorage.setItem("ng_firm",f);sessionStorage.setItem("ng_firm_chosen","1")}catch{}
  logEvent("working in",firmMeta(f).name,"session")};
 return<Ctx.Provider value={{firm,openPicker:()=>setPicking(true)}}>
  {children}
  {picking&&<div className="fpick noprint" role="dialog" aria-label="Choose firm"><style>{CSS}</style>
   <div className="fp-in">
    <div className="fp-h">Which firm do you want to work in?</div>
    <p className="fp-s">Same system, same products and rates. Each firm's quotations and accounts are kept separate.</p>
    <div className="fp-g">{FIRMS.map(f=><button key={f.id} className={"fp-t"+(chosen&&firm===f.id?" on":"")} onClick={()=>choose(f.id)} style={{background:f.bg}}>
     <span className="fp-ini" style={{borderColor:f.accent}}>{f.ini}</span>
     <b>{f.short}</b><small>{f.sub}</small>
     {last===f.id&&<span className="fp-badge" style={{background:f.accent}}>Last used</span>}
     {chosen&&firm===f.id&&<span className="fp-cur">Currently open</span>}
    </button>)}</div>
    {chosen&&<button className="fp-x" onClick={()=>setPicking(false)}>← Back to {firmMeta(firm).short}</button>}
   </div></div>}
 </Ctx.Provider>;
}
const CSS=`
.fpick{position:fixed;inset:0;z-index:90;display:grid;place-items:center;padding:20px;background:radial-gradient(900px 500px at 70% 15%,rgba(31,122,133,.35),transparent 60%),linear-gradient(135deg,#0b1215,#14262c 60%,#0b1215);overflow-y:auto}
.fp-in{width:min(920px,100%);text-align:center;color:#fff;padding:24px 0}
.fp-h{font:700 clamp(26px,5vw,40px) var(--hd,Arial);letter-spacing:.5px}
.fp-s{color:#b9c9cf;margin:10px auto 30px;max-width:560px;line-height:1.5}
.fp-g{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.fp-t{position:relative;border:2px solid transparent;border-radius:18px;color:#fff;padding:38px 18px 30px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:8px;transition:.15s;font-family:inherit;box-shadow:0 18px 40px rgba(0,0,0,.35)}
.fp-t:hover{transform:translateY(-4px);border-color:#ffffff88}
.fp-t.on{border-color:#fff}
.fp-ini{width:84px;height:84px;border-radius:50%;border:3px solid;display:grid;place-items:center;font:700 30px var(--hd,Arial);background:rgba(255,255,255,.08)}
.fp-t b{font-size:21px;line-height:1.25}
.fp-t small{color:#cfdde2;font-size:13px}
.fp-badge{position:absolute;top:14px;right:14px;color:#fff;font-size:11px;font-weight:700;padding:4px 10px;border-radius:20px;text-transform:uppercase;letter-spacing:.6px}
.fp-cur{font-size:12px;color:#ffe9b8;font-weight:600}
.fp-x{margin-top:26px;background:none;border:1px solid #ffffff55;color:#fff;border-radius:10px;padding:10px 18px;cursor:pointer;font:600 14px inherit}
@media(max-width:720px){.fp-g{grid-template-columns:1fr}.fp-t{padding:26px 16px 22px}.fp-ini{width:64px;height:64px;font-size:24px}}
`;

/** A per-firm list: same shape as useCloud/useState, but the screen only sees
 *  the selected firm's records. The setter merges the screen's list back into
 *  the full list, so saving or deleting inside one firm can never touch the
 *  other firms' records. New records are stamped with the selected firm. */
export function useFirmList<T extends {id:string}>(table:string,seed:T[]=[]):[T[],Dispatch<SetStateAction<T[]>>]{
 const{firm}=useFirm();
 const[full,setFull]=useCloud<any>(table,seed as any[]);
 const rows=full.filter(r=>firmOf(r)===firm) as T[];
 const set:Dispatch<SetStateAction<T[]>>=useCallback(v=>{
  const cur=full.filter(r=>firmOf(r)===firm);
  const next:any[]=typeof v==="function"?(v as any)(cur):v;
  const byId=new Map(next.map(r=>[r.id,r])),known=new Set(full.map(r=>r.id)),out:any[]=[];
  full.forEach(r=>{if(firmOf(r)!==firm){out.push(r);return}const n=byId.get(r.id);if(n){out.push({...n,firm:firmOf(r)});byId.delete(r.id)}});
  byId.forEach(n=>{if(!known.has(n.id))out.push({...n,firm})});
  setFull(out);
 },[full,setFull,firm]);
 return[rows,set];
}

const COVER="We are delighted that you are considering our range of Windows and Doors for your premises.\n\nIn drawing this proposal, it has been our endeavor to suggest designs which would enhance your comfort and aesthetics from inside and improve the facade of the building.\n\nOur offer comprises of the following in enclosure for your kind perusal:\n\na. Window design, specification and value\nb. Terms and Conditions\n\nWe now look forward to be of service to you.";
const PREREQ="Walls should be plastered from inside and outside, with inside POP complete.\nAll jams, sills and soffits should be plastered.\nFlooring (where doors have to be installed) should be complete.\nAperture should be smooth.\nBase and top of window should be water levelled and sides should be in vertical plumb.\nSill width should be more than the window width.\nOpening should be accessible from inside for installation.\nGrills: adequate care should be taken if grills have to be installed.\nInstallation should happen before the last coat of paint. At least one coat of paint should be done before installation begins.\nScaffoldings / bracing should not interrupt the window openings where windows are supposed to be installed.\nScaffoldings and any other height-related installation requirement should be in your scope during installation.";

/** Johar Traders profile, from the supplied letterhead. Email/bank were not in
 *  the file: left blank for Settings. Terms/cover/prereq start as the same
 *  generic text National uses, editable per firm in Settings. */
export const JOHAR_DEF={name:"Johar Traders",tagline:"",projects:"",addr:"4-3-16/24, Macherla Complex, 1st Floor, Hill Street, Ranigunj, Secunderabad - 500003, Telangana",phone:"+91 81436 60651",email:"",gstin:"36HZMPK2416L1ZX",msme:"UDYAM-TS-20-0114592",role:"Authorized Signatory",closing:"",margin:25,qstart:1,qprefix:"JT",bank:"",terms:"TAXES : GST @ 18% EXTRA.\nTransport : EXTRA\nPayment : 50% Advance, Balance 50% On completion of work.",warranty:"",cover:COVER,prereq:PREREQ,sign:"/letterhead/johar-sign.png",headImg:"/letterhead/johar-header.png",footImg:"/letterhead/johar-footer.png",watermark:""};

/** Raj Enterprise profile, from the supplied quotation template (printed name
 *  RAJ ENTERPRISE, signatory Partner, CGST 9% + SGST 9%). Bank details were
 *  not in the file: left blank for Settings. */
export const RAJ_DEF={name:"RAJ ENTERPRISE",tagline:"",projects:"Civil works, Building Interior & Exterior works, PEB works, Architectural Glass & its products.",addr:"Plot no. 87, IDA phase 1, Fox sagar road, subhash nagar, Jeedimetla, Hyderabad, Medchal dist, 500055",phone:"7075026023, 9032472110, 9640942352",email:"rajenterprise11053@gmail.com",gstin:"36ABNFR4599K1Z8",msme:"UDYAM-TS-20-0193458",role:"Partner",closing:"We look forward to receiving your formal authorization to proceed.",margin:25,qstart:1,qprefix:"RE",bank:"",terms:"TAXES : GST @ 18% EXTRA (CGST 9% + SGST 9%).\nTransport : EXTRA\nPayment : 50% Advance, Balance 50% On completion of work.",warranty:"",cover:COVER,prereq:PREREQ,sign:"/letterhead/raj-sign.png",headImg:"/letterhead/raj-header.png",footImg:"/letterhead/raj-footer.png",watermark:"/letterhead/raj-watermark.png"};
