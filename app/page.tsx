"use client";
import {useEffect,useState,Dispatch,SetStateAction} from "react";
import {useCloud,useCloudDoc} from "./lib/useCloud";
import {logEvent} from "./lib/activity";
import CostingX,{run,D as RD} from "./Costing";
import BarCuttingX from "./BarCutting";
import ProductionX from "./Production";
import RateSheetX from "./RateSheet";
import CostModelsX,{NewCalc} from "./CostModels";
import {resolveModels,variantsOf,rateFor,refRate,limitMsg} from "./lib/costmodel";
import RecipesX from "./Recipes";
import SiteVisitX from "./SiteVisit";
import QuotationDoc from "./QuotationDoc";
import Collections from "./Collections";
import Orders from "./Orders";
import Vendors from "./Vendors";
import Dashboard from "./Dashboard";
import Reminders from "./Reminders";
import {cutRecipes,cutCodeOf} from "./lib/cutrecipes";
import {STAGES,migrateOrder} from "./lib/stages";
import WinDraw from "./WindowDrawing";
import {defLay,defMesh,LAYOUTS,Lay,WinSpec} from "./lib/winlayout";
import JobPickerX from "./JobPicker";
import SyncBadge from "./SyncBadge";
import MobileNav from "./MobileNav";
import {sb} from "./lib/supabase";
import {Customers,Expenses,Reports,Settings,ActivityLog,Alerts,RecentActivity,DEF} from "./Accounts";
import {FirmProvider,useFirm,useFirmList,firmMeta,JOHAR_DEF,RAJ_DEF} from "./lib/firm";
import {Dim,toIn,toMm,convertSize,parseFeet,fmtFt} from "./lib/dim";
import {UqcOptGroups,unitKind,areaMeasure,lengthMeasure,kgFactor,unitLabel,unitShort,fmtQty,isUqc} from "./lib/uqc";
/** If a screen's file is missing, empty or has no default export, show which one instead of crashing the whole app. */
const need=(n:string,c:any):any=>c||(()=><div className="card" style={{borderLeft:"4px solid #c0392b"}}><b>Missing file or export: {n}</b><div className="spec">The file for “{n}” (app/{n}.tsx) is missing, empty, or has no default export. Copy it again from the latest delivery, save, then stop and restart the dev server.</div></div>);
const Costing=need("Costing",CostingX),BarCutting=need("BarCutting",BarCuttingX),Production=need("Production",ProductionX),RateSheet=need("RateSheet",RateSheetX),CostModels=need("CostModels",CostModelsX),Recipes=need("Recipes",RecipesX),SiteVisit=need("SiteVisit",SiteVisitX),JobPicker=need("JobPicker",JobPickerX);
type Unit="sqft"|"rft"|"pc";
type P={id:string;name:string;cat:string;series:string;glass:string;finish:string;unit:Unit;rate:number;minArea:number;desc:string;recipe?:string;cutrec?:string;lay?:string;prof?:string;acc?:string};
type L={pid:string;name:string;spec:string;unit:string;minArea:number;rate:number;ov:boolean;w:number;h:number;qty:number;add:string[];custom?:boolean;uom?:string;mv?:string;img?:string;pw?:boolean;cp?:boolean;desc?:string;lay?:string;mesh?:boolean;bf?:number;hinge?:string;loc?:string;gl?:string;sys?:string;rem?:string;wt?:number;rateKg?:number};
type Q={firm?:string;enq?:string;id:string;no:string;date:string;name:string;phone:string;email:string;addr:string;site:string;dim:Dim;lines:L[];disc:number;valid:number;status:string;ver:number;subject?:string;terms?:string[];note?:string;gst?:boolean;gstRate?:number;gstType?:string};
type En={firm?:string;id:string;name:string;phone:string;src:string;req:string;status:string;date:string};
type Pay={amt:number;date:string;mode:string;note:string;ref?:string;rno?:string;rv?:boolean};
type Or={firm?:string;id:string;no:string;name:string;total:number;stage:number;sv?:number;pay:Pay[];date?:string;due?:string;lines?:L[];ist?:number[];dim?:Dim;site?:string;phone?:string;addr?:string};
const P28:P={"id":"p-28","name":"Aluminium 2 track with grill, Y channel and toughened glass","cat":"Windows","series":"","glass":"Toughened","finish":"-","unit":"sqft","rate":0,"minArea":0,"desc":"","recipe":"alu-2t-g"};
const SEED:P[]=[{"id": "p-01", "name": "Glass sheet cutting", "cat": "Glass", "series": "", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-02", "name": "Normal 2 track 2 shutter sliding window", "cat": "Windows", "series": "", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": "alu-2t"},
{"id": "p-03", "name": "Normal 2 track 2 shutter sliding with outside fixed flymesh window", "cat": "Windows", "series": "", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": "alu-2t-fm"},
{"id": "p-04", "name": "Normal 3 track sliding window", "cat": "Windows", "series": "", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": "alu-3t"},
{"id": "p-05", "name": "2 track Domal/Delux series sliding windows", "cat": "Windows", "series": "Domal/Delux", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": "dom-2t"},
{"id": "p-06", "name": "3 track Domal/Delux series sliding windows", "cat": "Windows", "series": "Domal/Delux", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": "dom-3t"},
{"id": "p-07", "name": "2 track Sliding - german 25 series", "cat": "Windows", "series": "German 25", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-08", "name": "2 track sliding - german 29 series", "cat": "Windows", "series": "German 29", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-09", "name": "3 track Sliding - german 25 series", "cat": "Windows", "series": "German 25", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-10", "name": "3 track Sliding - german 29 series", "cat": "Windows", "series": "German 29", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-11", "name": "2 track UPVC 60 series sliding windows", "cat": "Windows", "series": "60 Series", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": "upvc60-2t"},
{"id": "p-12", "name": "2.5 track UPVC 80 series sliding windows", "cat": "Windows", "series": "80 Series", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": "upvc80-25t"},
{"id": "p-13", "name": "2.5 track UPVC 90 series sliding windows", "cat": "Windows", "series": "90 Series", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-14", "name": "3 track UPVC 110 series sliding windows/french doors", "cat": "Doors", "series": "110 Series", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-15", "name": "Casement", "cat": "Windows", "series": "", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-16", "name": "60 series UPVC Casement/openable windows", "cat": "Windows", "series": "60 Series", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-17", "name": "UPVC openable doors / french openable doors", "cat": "Doors", "series": "", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-18", "name": "Aluminium casement 40 series openable windows", "cat": "Windows", "series": "40 Series", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-19", "name": "Aluminium casement 50 series openable windows", "cat": "Windows", "series": "50 Series", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-20", "name": "Aluminium 2.5x1.5 section partition", "cat": "Partitions", "series": "2.5X1.5 Section", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-21", "name": "Aluminium openable door", "cat": "Doors", "series": "", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-22", "name": "Aluminium sliding door", "cat": "Doors", "series": "", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-23", "name": "Glass partition with slim series profiles", "cat": "Partitions", "series": "Slim", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-24", "name": "Glass doors frameless", "cat": "Doors", "series": "", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-25", "name": "Glass doors with aluminium outer frame profile", "cat": "Doors", "series": "", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-26", "name": "Kitchen profile shutter", "cat": "Interiors", "series": "", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""},
{"id": "p-27", "name": "Stallion/slim series wardrobe sliding doors", "cat": "Interiors", "series": "Stallion", "glass": "-", "finish": "-", "unit": "sqft", "rate": 0, "minArea": 0, "desc": "", "recipe": ""}];
const ENQ:En[]=[
{id:"e1",name:"Rakesh Reddy",phone:"98480 11223",src:"Walk-in",req:"4 sliding windows, 3BHK",status:"New",date:"2026-11-02"},
{id:"e2",name:"Anita Sharma",phone:"99890 44556",src:"WhatsApp",req:"Glass partition for office",status:"Site visit",date:"2026-11-01"},
{id:"e3",name:"Suresh Constructions",phone:"90000 77880",src:"Referral",req:"24 DGU windows villa project",status:"New",date:"2026-10-30"}];
const ADD:Record<string,number>={Mesh:60,Grill:120,Installation:40};
const inr=(n:number)=>"₹"+Math.round(n).toLocaleString("en-IN");
const d10=(p:string)=>(p||"").replace(/\D/g,"").slice(-10);
const uid=()=>Math.random().toString(36).slice(2,8);
const today=()=>new Date().toISOString().slice(0,10);
const fy=(d:Date)=>{const y=d.getFullYear()%100;return d.getMonth()>=3?`${y}-${y+1}`:`${y-1}-${y}`};
const oNo=(n:string)=>{const m=(n||"").match(/^([A-Z]+)\/(.*)$/);return m&&m[1]!=="NGA"?"O-"+m[1]+"-"+m[2].replace(/\//g,"-"):"O-"+n.replace(/^Q-/,"").replace(/^NGA\//,"").replace(/\//g,"-")};
const TL=(t:string)=>(t||"").split("\n").filter(Boolean);
const CG=(a:number[])=><colgroup>{a.map((w,i)=><col key={i} style={{width:w+"%"}}/>)}</colgroup>;
const wd=(n:number):string=>{const a=["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"],b=["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
 const h=(x:number):string=>x<20?a[x]:x<100?b[Math.floor(x/10)]+(x%10?" "+a[x%10]:""):a[Math.floor(x/100)]+" Hundred"+(x%100?" and "+h(x%100):"");
 const c=Math.floor(n/1e7),l=Math.floor(n/1e5)%100,k=Math.floor(n/1e3)%100,r=n%1000;return[c&&h(c)+" Crore",l&&h(l)+" Lakh",k&&h(k)+" Thousand",r&&((r<100&&(c||l||k)?"and ":"")+h(r))].filter(Boolean).join(" ")||"Zero"};
function useLS<T>(k:string,d:T):[T,Dispatch<SetStateAction<T>>]{
 const[v,s]=useState<T>(d);const[ok,setOk]=useState(false);
 useEffect(()=>{try{const x=localStorage.getItem(k);if(x)s(JSON.parse(x))}catch{}setOk(true)},[k]);
 useEffect(()=>{if(ok)localStorage.setItem(k,JSON.stringify(v))},[v,ok,k]);
 return[v,s];
}
function calc(l:L,dim:Dim){
 if(l.custom)return{area:0,bill:0,amt:l.qty*l.rate,win:l.rate,measure:l.qty};
 const kind=unitKind(l.unit);
 // A custom product's own Rate-per unit governs in every quote mode (incl. Weight):
 // measure units (kg, box, litres...) are quantity x rate, never wt x rateKg.
 if(l.cp&&kind==="measure")return{area:0,bill:0,amt:l.qty*l.rate,win:l.rate,measure:l.qty};
 if(dim==="kg"&&!l.cp){const win=(l.wt||0)*(l.rateKg||0);return{area:0,bill:0,amt:win*l.qty,win,measure:l.wt||0}}
 // cp area/length lines inside a Weight quote enter W/H in inches (labelled so).
 const f=dim==="kg"?1:(toIn[dim]||1),r=(v:number)=>Math.ceil((v*f)/3)*3;
 const area=(r(l.w)*r(l.h))/144,bill=(kind==="area"||l.unit==="pc"||l.unit==="rft")?Math.max(area,l.minArea):0;
 const measure=kind==="area"?areaMeasure(l.unit,bill):kind==="length"?lengthMeasure(l.unit,r(l.w)):0;
 const base=kind==="pc"?l.rate:measure*l.rate;
 // Add-ons are per billed sq ft: area lines, plus legacy pc/rft exactly as before.
 const add=(kind==="area"||l.unit==="pc"||l.unit==="rft")?l.add.reduce((s,a)=>s+ADD[a]*Math.max(area,l.minArea),0):0;
 return{area,bill,amt:(base+add)*l.qty,win:base,measure};
}
const tot=(q:Q)=>{const sub=q.lines.reduce((s,l)=>s+calc(l,q.dim).amt,0),d=sub*q.disc/100,taxable=sub-d,gst=q.gst?taxable*(q.gstRate??18)/100:0;return{sub,d,taxable,gst,total:taxable+gst}};
const specOf=(p:P)=>[p.series,p.glass,p.finish].filter(x=>x&&x!=="-").join(" · ")+(p.desc?" — "+p.desc:"");
const ln=(p:P,w:number,h:number,qty:number,add:string[]=[],rate?:number):L=>({pid:p.id,name:p.name,spec:specOf(p),unit:p.unit,minArea:p.minArea,rate:rate??p.rate,ov:false,w,h,qty,add});
const SQ:Q[]=[
{id:"q1",no:"Q-1001",date:"2026-10-28",name:"Meera Iyer",phone:"98765 43210",email:"meera@example.com",addr:"Plot 42, Jubilee Hills, Hyderabad",site:"3BHK Apartment",dim:"in",lines:[ln(SEED[1],60,48,4,["Mesh"],520),ln(SEED[15],36,48,2,[],780),ln(SEED[22],48,60,1,[],410)],disc:5,valid:15,status:"Accepted",ver:2},
{enq:"e2",id:"q2",no:"Q-1002",date:"2026-11-01",name:"Anita Sharma",phone:"99890 44556",email:"anita@example.com",addr:"Madhapur, Hyderabad",site:"Office fit-out",dim:"in",lines:[ln(SEED[22],120,96,1,[],640),ln(SEED[11],48,48,3,[],1150)],disc:0,valid:15,status:"Sent",ver:1},
{enq:"e3",id:"q3",no:"Q-1003",date:"2026-11-03",name:"Suresh Constructions",phone:"90000 77880",email:"",addr:"Gachibowli, Hyderabad",site:"Villa project",dim:"in",lines:[ln(SEED[11],48,60,24,["Installation"],1150)],disc:8,valid:15,status:"Draft",ver:1}];
const SO:Or[]=[{id:"o1",no:"O-1001",name:"Meera Iyer",total:tot(SQ[0]).total,stage:2,sv:2,pay:[{amt:60000,date:"2026-10-30",mode:"UPI",note:"Advance 50%"}],lines:SQ[0].lines,ist:[3,2,4],dim:"in",site:"3BHK Apartment",phone:"98765 43210",addr:"Plot 42, Jubilee Hills, Hyderabad"}];
const Win=({n}:{n:string})=>{const k=/sliding/i.test(n)?(/3[- ]track/i.test(n)?3:2):/casement/i.test(n)?"c":/double|dgu/i.test(n)?"d":/partition/i.test(n)?"p":/wardrobe/i.test(n)?"w":"f";
return<svg viewBox="0 0 120 90" className="win"><defs><linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e4f5ff"/><stop offset="1" stopColor="#7fb8e6"/></linearGradient></defs>
<rect x="6" y="6" width="108" height="78" rx="4" fill="#9aa8b5"/><rect x="12" y="12" width="96" height="66" fill="url(#gl)"/>
{(k===2||k===3)&&<line x1="60" y1="12" x2="60" y2="78" stroke="#9aa8b5" strokeWidth="5"/>}{k===3&&<><line x1="44" y1="12" x2="44" y2="78" stroke="#9aa8b5" strokeWidth="4"/><line x1="76" y1="12" x2="76" y2="78" stroke="#9aa8b5" strokeWidth="4"/></>}
{k==="c"&&<><line x1="60" y1="12" x2="60" y2="78" stroke="#9aa8b5" strokeWidth="5"/><circle cx="54" cy="46" r="2.5" fill="#445"/><circle cx="66" cy="46" r="2.5" fill="#445"/></>}
{k==="d"&&<rect x="20" y="20" width="80" height="50" fill="none" stroke="#fff" strokeWidth="2" opacity=".8"/>}{k==="w"&&<><line x1="40" y1="12" x2="40" y2="78" stroke="#fff" strokeWidth="3" opacity=".7"/><line x1="80" y1="12" x2="80" y2="78" stroke="#fff" strokeWidth="3" opacity=".7"/></>}
<path d="M18 74 L50 16 L60 16 L28 74Z" fill="#fff" opacity=".35"/></svg>};
const Fld=({l,children}:{l:string;children:React.ReactNode})=><div><label>{l}</label>{children}</div>;
/** Size field: plain number in in/mm/ft, and in ft mode also accepts 4'6" / 4 ft 6 in while typing. */
const SizeInput=({value,dim,onChange}:{value:number;dim:Dim;onChange:(v:number)=>void})=>{
 const[txt,setTxt]=useState<string|null>(null);
 const shown=txt!==null?txt:(value?(dim==="ft"?fmtFt(value):String(value)):"");
 return<input type="text" inputMode="decimal" value={shown} placeholder={dim==="ft"?"e.g. 4.5 or 4'6\"":""}
  onFocus={e=>{const el=e.target;setTxt(value?(dim==="ft"?fmtFt(value):String(value)):"");requestAnimationFrame(()=>el.select())}}
  onChange={e=>{const t=e.target.value;setTxt(t);const v=dim==="ft"?parseFeet(t):parseFloat(t);if(!isNaN(v))onChange(v);else if(!t.trim())onChange(0)}}
  onBlur={()=>setTxt(null)}/>};
/** What a quotation line looks like as a drawing (sizes in mm). */
const wspec=(l:L,dim:Dim):WinSpec=>{const f=toMm[dim]||25.4,lay=(l.lay as Lay)||defLay(l.name);return{lay,W:Math.round(l.w*f)||1000,H:Math.round(l.h*f)||1000,panels:2,mesh:lay==="slider"?(l.mesh??defMesh(l.name)):false,bf:l.bf||0,hinge:l.hinge==="R"?"R":"L",toughened:/tough/i.test(l.gl||"")}};

function AppInner(){
 const[tab,setTab]=useState("dash");
 const{firm,openPicker}=useFirm();const FM=firmMeta(firm);
 const[P,setP]=useCloud<P>("products",SEED);const[E,setE]=useFirmList<En>("enquiries",ENQ);
 const[Q,setQ]=useFirmList<Q>("quotes",SQ);const[O,setO]=useFirmList<Or>("orders",SO);
 // Firm profiles: National keeps its existing "company" settings document untouched;
 // Johar/Raj have their own. The profit margin is shared master data, so it always
 // comes from (and is written back to) the National document, whichever firm edits it.
 const[SN,setSN]=useCloudDoc<any>("company",DEF);const[SJ,setSJ]=useCloudDoc<any>("company_johar",JOHAR_DEF);const[SR,setSR]=useCloudDoc<any>("company_raj",RAJ_DEF);
 const Sraw=firm==="johar"?SJ:firm==="raj"?SR:SN;
 const S={...Sraw,firm,margin:SN.margin??25};
 const setS=(n:any)=>{const{firm:_f,...rest}=n;if(+(n.margin??25)!==+(SN.margin??25))setSN({...SN,margin:n.margin});(firm==="johar"?setSJ:firm==="raj"?setSR:setSN)(rest)};
 useEffect(()=>{if(O.some(o=>!o.sv))setO(O.map(migrateOrder))},[O]);
 const[ed,setEd]=useState<P|null>(null);const[dq,setDq]=useState<Q|null>(null);const[bulk,setBulk]=useState<{i:number;t:string}|null>(null);const[view,setView]=useState<Q|null>(null);
 const[ne,setNe]=useState<En|null>(null);const[pm,setPm]=useState<{id:string;amt:string;mode:string;note:string}|null>(null);const[fc,setFc]=useState("All");const[RC]=useCloudDoc<any>("recipe",RD);const[CM,setCM]=useCloudDoc<any>("costmodels",{ov:{}});const MOD=resolveModels(CM,RC,+(S.margin??25));
 /** Calculators that already give a rate. An empty new calculator (all rates 0) is ignored, so a manually typed product rate still works. */
 const MODL:typeof MOD=Object.fromEntries(Object.entries(MOD).filter(([,m])=>refRate(m).rate>0));const[cmSel,setCmSel]=useState("alu-2t");
 const hasCalc=(p:P)=>variantsOf(p.id,MODL).length>0;
 const Qc=Q.filter(q=>q.status!=="Estimate");
 const lk=(q:Q)=>q.enq||(q.name?E.find(e=>e.name.trim().toLowerCase()===q.name.trim().toLowerCase())?.id:undefined);
 const badRate=(q:Q)=>q.lines.some(l=>!l.custom&&(l.cp?!!l.name&&!(l.rate>0)&&(unitKind(l.unit)==="measure"||unitKind(l.unit)==="pc"?l.qty>0:unitKind(l.unit)==="length"?l.w>0:l.w>0&&l.h>0):q.dim==="kg"?!!l.pid&&(l.wt||0)>0&&!((l.rateKg||0)>0):!!l.pid&&l.w>0&&l.h>0&&!(l.rate>0)));
 const worked=(q:Q)=>q.status==="Accepted"&&O.some(o=>o.no===oNo(q.no)),Qs=Q.filter(worked);
 const startWork=(q:Q)=>{const nid=uid();setOSel(nid);setOOpen(true);setO([...O,{firm,id:nid,no:oNo(q.no),name:q.name,total:tot(q).total,stage:0,sv:2,pay:[],date:today(),lines:q.lines.filter(l=>!l.custom).map(({img,...r})=>r as L),ist:q.lines.filter(l=>!l.custom).map(()=>0),dim:q.dim,site:q.site,phone:q.phone,addr:q.addr}]);setTab("ord")};
 const ES=["New","Site visit","Estimate","Converted","Lost"],enSt=(e:En)=>e.status==="Quoted"?"Estimate":e.status;
 const[ef,setEf]=useState("All"),[oSel,setOSel]=useState(""),[oOpen,setOOpen]=useState(false);
 const qOf=(o:{no:string})=>Q.find(q=>oNo(q.no)===o.no)?.no||"";
 const curO=O.find(o=>o.id===oSel)||O.find(o=>o.stage<9)||O[0];
 const eNo=()=>{const p=firm==="national"?"EST-":"EST-"+(S.qprefix||"")+"-";const n=Q.filter(q=>q.no.startsWith(p)).map(q=>+q.no.slice(p.length)||0);return p+(Math.max(1000,...n)+1)};
 const estOf=(id:string)=>Q.find(q=>q.status==="Estimate"&&q.enq===id),quoOf=(id:string)=>Q.find(q=>q.enq===id&&q.status!=="Estimate");
 const upsertQ=(nq:Q)=>setQ(a=>a.some(x=>x.id===nq.id)?a.map(x=>x.id===nq.id?nq:x):[...a,nq]);
 const saveEst=(q:Q)=>{upsertQ(q);if(q.enq)setE(a=>a.map(e=>e.id===q.enq&&enSt(e)!=="Converted"?{...e,status:"Estimate"}:e));setDq(null)};
 const toQuote=(q:Q)=>{if(badRate(q))return;upsertQ({...q,status:"Draft",no:nxt(),ver:1,date:today()});if(q.enq)setE(a=>a.map(e=>e.id===q.enq?{...e,status:"Converted"}:e));setDq(null);setTab("enq")};
 const[hideNote,setHN]=useState(false);useEffect(()=>{try{setHN(localStorage.getItem("ng_hide_note")==="1")}catch{}},[]);
 const setHideNote=(v:boolean)=>{setHN(v);try{localStorage.setItem("ng_hide_note",v?"1":"0")}catch{}};
 useEffect(()=>{try{if(!sb&&P.length>0&&!P.some(p=>p.id==="p-28")&&localStorage.getItem("ng_p28")!=="1"){localStorage.setItem("ng_p28","1");setP(a=>[...a,P28])}}catch{}},[P.length]);
 const rng=(m:any)=>{const r=refRate(m);return inr(r.rate)+" at "+r.h+"×"+r.w+" ft"};
 const calcCard=(p:P)=>{const vs=variantsOf(p.id,MODL);const r=refRate(vs[0]);return<><b>{inr(r.rate)}</b><small> / sq ft at {r.h}×{r.w} ft</small>{!hideNote&&<div className="spec">From the cost calculator. Smaller windows cost more per sq ft, bigger ones less; the exact rate is worked out for the size you quote. <button className="btn s g" style={{padding:"1px 9px",marginLeft:4}} onClick={()=>setHideNote(true)}>Hide</button></div>}{vs.slice(1).map(v=><div className="spec" key={v.id}>{v.label}: <span style={{fontWeight:600,color:"#1d2a30"}}>{inr(refRate(v).rate)}</span> / sq ft at {refRate(v).h}×{refRate(v).w} ft</div>)}</>};
 const fixL=(l:L,dim:Dim):L=>{if(dim==="kg")return l;const pr=P.find(x=>x.id===l.pid);if(!pr||l.custom||l.ov)return l;const vs=variantsOf(pr.id,MODL);if(!vs.length)return l;const m=vs.find(v=>v.id===l.mv)||vs[0],f=toIn[dim]||1,r=(v:number)=>Math.ceil(v*f/3)*3/12;return{...l,mv:m.id,rate:rateFor(m,l.h>0?r(l.h):4,l.w>0?r(l.w):5)}};
 const nxt=()=>{const p=S.qprefix||"NGA";const n=Q.filter(q=>q.no.startsWith(p+"/")).map(q=>+(q.no.split("/").pop()||0));return p+"/"+fy(new Date())+"/"+(Math.max(+(S.qstart||1)-1,...n)+1)};
 const newQ=(e?:En):Q=>({firm,id:uid(),no:nxt(),date:today(),name:e?.name||"",phone:e?.phone||"",email:"",addr:"",site:"",dim:"mm",lines:[],disc:0,valid:15,status:"Draft",ver:1});
 const collected=O.reduce((s,o)=>s+o.pay.reduce((a,p)=>a+p.amt,0),0),ordTotal=O.reduce((s,o)=>s+o.total,0);
 const nav=(t:string)=>{if(t==="ord")setOOpen(false);setTab(t);setView(null);setDq(null)};
 const GR:[string,string,string,[string,string][]][]=[["dash","Dashboard","▦",[]],["enq","Enquiries","✉",[]],["visit","Site visits","◉",[]],["quo","Sales","❐",[]],["cus","Customers","☺",[]],["col","Collections","☷",[]],["rem","Reminders","✆",[]],["ven","Vendors","▣",[]],["acc","Accounts","₹",[["exp","Expenses"],["rep","Reports"]]],["work","Orders & Production","◈",[["ord","Orders & payments"],["pro","Production board"],["bar","Bar cutting"]]],["cat","Products & Costing","◫",[["prod","Products"],["rates","Rate sheet"],["recipes","Recipes"],["cost","Costing"]]],["adm","Settings","☰",[["set","Settings"],["act","Activity log"]]]];
/** Small headings in the sidebar: every page stays visible, just grouped so it is easy to find. */
const SIDE_HEAD:Record<string,string>={enq:"Sell",col:"Money",work:"Factory",adm:"Admin"};
 const grp=GR.find(g=>g[0]===tab||g[3].some(x=>x[0]===tab));
 const title=(grp&&grp[3].length>1?grp[3].find(x=>x[0]===tab)?.[1]:grp?.[1])||"National Glass";
  return<><MobileNav GR={GR} tab={tab} title={title} nav={nav} firm={FM} onSwitch={openPicker}/><div className="side"><div className="brand"><div className="logo" style={{background:FM.bg,fontSize:13,color:"#fff",display:"grid",placeItems:"center",fontWeight:700}}><span style={{position:"relative",zIndex:2}}>{FM.ini}</span></div><div><b>{firm==="national"?"National Glass":FM.short}</b><small>{firm==="national"?"& Aluminium":FM.sub}</small></div></div>
 <button onClick={openPicker} style={{border:"1px solid #ffffff2a",marginBottom:10}}><span className="i">⇄</span>Switch firm</button>
 {GR.map(g=><div key={g[0]} style={{display:"contents"}}>{SIDE_HEAD[g[0]]&&<div className="sgl">{SIDE_HEAD[g[0]]}</div>}<button className={grp===g?"on":""} onClick={()=>nav(g[3].length?g[3][0][0]:g[0])}><span className="i">{g[2]}</span>{g[1]}</button></div>)}
 <div className="sp"/><SyncBadge/>{process.env.NEXT_PUBLIC_SEED_DEMO==="1"&&<button onClick={()=>{if(confirm("Reset all demo data?")){localStorage.clear();location.reload()}}}>Reset demo</button>}</div>
 <div className="main">
 {grp&&grp[3].length>1&&<div className="subtabs noprint" data-n={grp[3].length}>{grp[3].map(([k,n])=><button key={k} className={tab===k?"on":""} onClick={()=>nav(k)}>{n}</button>)}</div>}

 {tab==="dash"&&<Dashboard O={O} Q={Q} Qc={Qc} E={E} S={S} tot={tot} go={nav} newEstimate={()=>{setDq({...newQ(),no:eNo(),status:"Estimate"});setTab("enq")}} dateOf={(o:any)=>o.date||Q.find(q=>oNo(q.no)===o.no)?.date||""}/>}

 {tab==="enq"&&!dq&&!view&&(()=>{
 const SG=["New","Site visit","Estimate","Quotation draft","Quotation sent","Accepted","Lost"],rank:Record<string,number>={Rejected:0,Estimate:1,Draft:2,Sent:3,Accepted:4};
 const qs=(q:Q)=>q.status==="Estimate"?"Estimate":q.status==="Draft"?"Quotation draft":q.status==="Sent"?"Quotation sent":q.status==="Accepted"?"Accepted":"Lost";
 const moved=E.filter(e=>Q.some(q=>lk(q)===e.id&&worked(q))).length;
 const items:{id:string;e?:En;q?:Q;date:string;name:string;phone:string;src:string;req:string;stage:string}[]=[
  ...E.filter(e=>!Q.some(q=>lk(q)===e.id&&worked(q))).map(e=>{const q=Q.filter(x=>lk(x)===e.id&&!worked(x)).sort((a,b)=>rank[b.status]-rank[a.status])[0];
   return{id:e.id,e,q,date:e.date,name:e.name,phone:e.phone,src:e.src,req:e.req,stage:q?qs(q):e.status==="Lost"?"Lost":e.status==="Site visit"?"Site visit":["Quoted","Converted","Estimate"].includes(e.status)?"Estimate":"New"}}),
  ...Q.filter(q=>!lk(q)&&!worked(q)).map(q=>({id:q.id,q,date:q.date,name:q.name,phone:q.phone,src:"Direct",req:q.site||"",stage:qs(q)}))];
 const del=(it:{e?:En;q?:Q})=>{if(it.q)setQ(Q.filter(i=>i.id!==it.q!.id));else if(it.e)setE(E.filter(i=>i.id!==it.e!.id))};
 return<><h1>Enquiries</h1><p className="spec" style={{marginTop:-8}}>Enquiry → Site visit → Estimate → Quotation (draft, sent) → Accepted. When work starts (the quotation is converted to an order) it moves to the Sales page.</p>
 <div className="row"><button className="btn" onClick={()=>setNe({id:uid(),name:"",phone:"",src:"Walk-in",req:"",status:"New",date:today()})}>+ New enquiry</button><button className="btn g" onClick={()=>setDq({...newQ(),no:eNo(),status:"Estimate"})}>+ New estimate</button></div>
 {ne&&<div className="card"><div className="f">
 <Fld l="Name"><input value={ne.name} onChange={x=>setNe({...ne,name:x.target.value})}/></Fld>
 <Fld l="Phone"><input value={ne.phone} onChange={x=>setNe({...ne,phone:x.target.value})}/></Fld>
 <Fld l="Source"><select value={ne.src} onChange={x=>setNe({...ne,src:x.target.value})}>{["Walk-in","WhatsApp","Call","Website","Referral"].map(s=><option key={s}>{s}</option>)}</select></Fld>
 <Fld l="Requirement"><input value={ne.req} onChange={x=>setNe({...ne,req:x.target.value})}/></Fld></div>
 <button className="btn" onClick={()=>{if(!ne.name)return;setE([ne,...E.filter(e=>e.id!==ne.id)]);setNe(null)}}>Save</button> <button className="btn g" onClick={()=>setNe(null)}>Cancel</button></div>}
 <div className="row">{["All",...SG].map(s=><button key={s} className={"chip"+(ef===s?" on":"")} onClick={()=>setEf(s)}>{s} ({s==="All"?items.length:items.filter(it=>it.stage===s).length})</button>)}</div>
 {moved>0&&<p className="spec">{moved} enquir{moved===1?"y has":"ies have"} moved to Sales (work started).</p>}
 <div className="card"><table><thead><tr><th>Date</th><th>Customer</th><th>Source</th><th>Requirement</th><th>Stage</th><th>Estimate / quotation</th><th></th></tr></thead><tbody>
 {items.filter(it=>ef==="All"||it.stage===ef).map(it=>{const{e,q}=it,isEst=q?.status==="Estimate";return<tr key={it.id}><td>{it.date}</td><td>{it.name||"–"}<div className="spec">{it.phone}</div></td><td>{it.src}</td><td>{it.req}</td>
 <td>{q&&!isEst?<select className={"sel s"+q.status} value={q.status} onChange={x=>setQ(Q.map(i=>i.id===q.id?{...i,status:x.target.value}:i))}>{["Draft","Sent","Accepted","Rejected"].map(s=><option key={s}>{s}</option>)}</select>
  :isEst?<span className="tag" style={{background:"#efe9fb",color:"#5b3fb0"}}>Estimate</span>
  :e&&<select className={"sel s"+e.status.split(" ")[0]} value={e.status} onChange={x=>setE(E.map(i=>i.id===e.id?{...i,status:x.target.value}:i))}>{Array.from(new Set([e.status,"New","Site visit","Lost"])).map(s=><option key={s}>{s}</option>)}</select>}</td>
 <td>{q?<>{q.no}{!isEst&&<> <span className="tag">v{q.ver}</span></>}<div className="spec">{inr(tot(q).total)}</div>{badRate(q)&&<div className="spec" style={{color:"#b3382c"}}>⚠ rate missing</div>}</>:<span className="spec">–</span>}</td>
 <td>{d10(it.phone).length===10&&<><a className="btn s g" style={{textDecoration:"none"}} href={"tel:+91"+d10(it.phone)}>Call</a> <a className="btn s g" style={{textDecoration:"none"}} target="_blank" href={"https://wa.me/91"+d10(it.phone)+"?text="+encodeURIComponent(q&&!isEst?"Dear "+it.name+",\n\n"+(q.status==="Sent"?"A gentle follow-up on our quotation ":"Please find our quotation ")+q.no+" for "+inr(tot(q).total)+(q.site?" ("+q.site+")":"")+". Please let us know if you would like to go ahead.\n\n– "+S.name:"Dear "+it.name+",\n\nThank you for your enquiry"+(it.req?" regarding "+it.req:"")+". We will get back to you shortly.\n\n– "+S.name)}>WhatsApp</a> </>}
 {!q&&e&&<button className="btn s" onClick={()=>setDq({...newQ(e),no:eNo(),status:"Estimate",enq:e.id})}>Make estimate</button>}
 {q&&isEst&&<><button className="btn s g" onClick={()=>setDq(q)}>Edit estimate</button> <button className="btn s" disabled={!q.name||!q.lines.length||badRate(q)} title={badRate(q)?"Some items have no rate yet":""} onClick={()=>toQuote(q)}>Convert to quotation</button></>}
 {q&&!isEst&&<><button className="btn s g" onClick={()=>setView(q)}>View / Print</button> <button className="btn s g" onClick={()=>setDq(q)}>Edit (new version)</button> <button className="btn s g" onClick={()=>setDq({...q,id:uid(),no:nxt(),date:today(),status:"Draft",ver:1})}>Duplicate</button>{q.status==="Accepted"&&<> <button className="btn s" onClick={()=>startWork(q)}>Start work</button></>}</>} <button className="btn s r" onClick={()=>del(it)}>Delete</button></td></tr>})}</tbody></table>{!items.length&&<p className="spec">Nothing in the pipeline. Add an enquiry to start.</p>}</div></>})()}
 {tab==="prod"&&<><h1>Product &amp; rate master</h1><p className="spec" style={{marginTop:-8}}>Products and rates are shared by all three firms — change a rate here and it applies in National, Johar Traders and Raj Enterprise.</p>{hideNote&&<button className="btn s g" style={{marginBottom:12}} onClick={()=>setHideNote(false)}>Show price notes</button>}{P.some(p=>!p.rate&&!hasCalc(p))&&<div className="card" style={{padding:14,display:"flex",gap:12,alignItems:"center"}}><span>{P.filter(p=>!p.rate&&!hasCalc(p)).length} of {P.length} products have no rate yet.</span><div className="sp"/><button className="btn s" onClick={()=>setTab("rates")}>Open rate sheet</button></div>}<div className="row"><button className="btn" onClick={()=>setEd({id:uid(),name:"",cat:"Windows",series:"",glass:"",finish:"",unit:"sqft",rate:0,minArea:0,desc:""})}>+ Add product</button></div>
 {ed&&<div className="card"><div className="f">
 <Fld l="Name"><input value={ed.name} onChange={x=>setEd({...ed,name:x.target.value})}/></Fld>
 <Fld l="Category"><select value={ed.cat} onChange={x=>setEd({...ed,cat:x.target.value})}>{["Windows","Doors","Partitions","Interiors","Profiles","Glass"].map(s=><option key={s}>{s}</option>)}</select></Fld>
 <Fld l="Profile series"><input value={ed.series} onChange={x=>setEd({...ed,series:x.target.value})}/></Fld>
 <Fld l="Glass"><input value={ed.glass} onChange={x=>setEd({...ed,glass:x.target.value})}/></Fld>
 <Fld l="Finish"><input value={ed.finish} onChange={x=>setEd({...ed,finish:x.target.value})}/></Fld>
 <Fld l="Pricing unit"><select value={ed.unit} onChange={x=>setEd({...ed,unit:x.target.value as Unit})}><option value="sqft">per sq ft</option><option value="rft">per running ft</option><option value="pc">per piece</option></select></Fld>
 <Fld l="Rate (₹)"><input type="number" value={ed.rate} onChange={x=>setEd({...ed,rate:+x.target.value})}/></Fld>
 <Fld l="Min area (sq ft)"><input type="number" value={ed.minArea} onChange={x=>setEd({...ed,minArea:+x.target.value})}/></Fld></div>
 <Fld l="Description"><textarea rows={2} value={ed.desc} onChange={x=>setEd({...ed,desc:x.target.value})}/></Fld>
 <div className="f" style={{marginTop:10}}><Fld l="Cutting recipe (for the cut list and report)"><select value={cutCodeOf(ed)} onChange={x=>setEd({...ed,cutrec:x.target.value})}><option value="">None: no cut list for this product</option>{cutRecipes(RC).map(r=><option key={r.id} value={r.match}>{r.name}</option>)}</select><div className="spec" style={{marginTop:4}}>Products that use the same profiles can share one recipe.</div></Fld></div>
 <div className="f" style={{marginTop:10}}><Fld l="Window layout (for drawings)"><select value={ed.lay||""} onChange={x=>setEd({...ed,lay:x.target.value})}><option value="">Automatic from the name</option>{LAYOUTS.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}</select></Fld></div>
 <div className="f" style={{marginTop:10}}><Fld l="Profile list on quotation (one per line, e.g. Track : 3 Track Horizontal 116Mm X 45Mm)"><textarea rows={5} value={ed.prof||""} onChange={x=>setEd({...ed,prof:x.target.value})}/></Fld>
 <Fld l="Accessories on quotation (one per line, e.g. Handle color : BLACK)"><textarea rows={5} value={ed.acc||""} onChange={x=>setEd({...ed,acc:x.target.value})}/></Fld></div><br/>
 <button className="btn" onClick={()=>{if(!ed.name)return;setP(P.some(p=>p.id===ed.id)?P.map(p=>p.id===ed.id?ed:p):[...P,ed]);setEd(null)}}>Save product</button> <button className="btn g" onClick={()=>setEd(null)}>Cancel</button></div>}
 <div className="row">{["All","Windows","Doors","Partitions","Interiors","Profiles","Glass"].map(c=><button key={c} className={"chip"+(fc===c?" on":"")} onClick={()=>setFc(c)}>{c}</button>)}</div>
 <div className="pgrid">{P.filter(p=>fc==="All"||p.cat===fc).map(p=><div className="pcard" key={p.id}><div className="art"><Win n={p.name}/><span className="tag">{p.cat}</span></div><div className="pb"><h3>{p.name}</h3><div className="spec">{p.desc}</div><div className="chips">{[p.series,p.glass,p.finish].filter(x=>x&&x!=="-").map(x=><span key={x}>{x}</span>)}</div>
 <div className="price">{hasCalc(p)?calcCard(p):<>{p.rate>0?<b>{inr(p.rate)}</b>:<b style={{color:"#b3382c",fontSize:20}}>Rate not set</b>}<small> / {p.unit==="sqft"?"sq ft":p.unit==="rft"?"running ft":"piece"}{p.minArea>0?" · min "+p.minArea+" sq ft":""}</small></>}</div>
 <div className="row" style={{margin:0}}><button className="btn s g" onClick={()=>setEd(p)}>Edit</button><button className="btn s r" onClick={()=>confirm("Delete "+p.name+"? Old quotes keep their saved rates.")&&setP(P.filter(i=>i.id!==p.id))}>Delete</button></div></div></div>)}</div></>}

 {tab==="cus"&&<Customers Q={Qc} O={O} S={S} tot={tot}/>}{tab==="rem"&&<Reminders O={O} Q={Qc} S={S} tot={tot} go={nav} viewQuote={(q:any)=>{setView(q);setTab("enq")}}/>}{tab==="ven"&&<Vendors S={S}/>}{tab==="col"&&<Collections O={O} setO={setO} S={S} dateOf={(o:any)=>o.date||Q.find(q=>oNo(q.no)===o.no)?.date||""}/>}{tab==="exp"&&<Expenses/>}{tab==="rep"&&<Reports Q={Qc} O={O} E={E} tot={tot}/>}{tab==="act"&&<ActivityLog/>}{tab==="set"&&<Settings S={S} setS={setS} firmName={FM.name} def={firm==="johar"?JOHAR_DEF:firm==="raj"?RAJ_DEF:DEF}/>} 
 {tab==="visit"&&<SiteVisit P={P} S={S} MOD={MODL} onQuote={(v:any)=>{const dm=(["in","ft","mm"].includes(v.unit)?v.unit:"in") as Dim,rd2=(x:number)=>Math.round(x*10000)/10000,qq=newQ();setDq({...qq,no:eNo(),status:"Estimate",name:v.name,phone:v.phone,site:v.site,dim:dm,lines:v.rows.filter((r:any)=>r.pid&&r.w>0&&r.h>0).map((r:any)=>{const p=P.find(x=>x.id===r.pid)!;return fixL({...ln(p,rd2(r.w),rd2(r.h),r.q,v.inst?["Installation"]:[]),loc:r.loc||"",lay:(p.lay as any)||defLay(p.name),mesh:defMesh(p.name)},dm)})});setTab("enq")}}/>}
 {tab==="pro"&&<Production O={O} setO={setO} S={S} P={P} go={setTab} qOf={qOf} sel={curO?.id||""} onSel={setOSel}/>}
 {tab==="bar"&&<BarCutting P={P} S={S}/>}
 {tab==="rates"&&<RateSheet P={P} setP={setP} calc={(p:P)=>hasCalc(p)?rng(variantsOf(p.id,MODL)[0]):""}/>}{tab==="recipes"&&<Recipes P={P} setP={setP}/>}
 {tab==="cost"&&<><div className="row">{[...Object.values(MOD).filter(m=>m.id!=="upvc82").map(m=>[m.id,m.label==="Normal 2 track"||m.label==="Normal 3 track"?"Aluminium "+m.label.replace("Normal ",""):m.parent?"Aluminium 2 track + grill":m.label]),["upvc","uPVC 82 · 2.5 track"],["__new","+ New calculator"]].map(([id,t])=><button key={id} className={"chip"+(cmSel===id?" on":"")} onClick={()=>setCmSel(id)}>{t}</button>)}</div>
  {cmSel==="upvc"?<Costing onSave={(p:any)=>{setP(a=>[...a.filter(x=>x.id!==p.id),p]);setTab("prod")}}/>:cmSel==="__new"?<NewCalc CM={CM} setCM={setCM} P={P} MOD={MOD} onCreated={setCmSel}/>:<CostModels CM={CM} setCM={setCM} sel={cmSel} P={P} onGone={()=>setCmSel("alu-2t")}/>}</>}

 {tab==="quo"&&!dq&&!view&&<><h1>Sales</h1><p className="spec" style={{marginTop:-8}}>Accepted quotations whose work has started. Drafts and quotations waiting for an answer are in Enquiries.</p><div className="row"><button className="btn g" onClick={()=>setTab("enq")}>Go to Enquiries</button></div>
 <div className="card"><table><thead><tr><th>No.</th><th>Customer</th><th>Date</th><th>Total</th><th>Work stage</th><th></th></tr></thead><tbody>
 {Qs.map(q=>{const o=O.find(x=>x.no===oNo(q.no));return<tr key={q.id}><td>{q.no} <span className="tag">v{q.ver}</span></td><td>{q.name}</td><td>{q.date}</td><td>{inr(tot(q).total)}</td><td><span className="tag" style={{background:"#e1f2e6",color:"#1d6b35"}}>{o?STAGES[o.stage]:"–"}</span></td><td><button className="btn s g" onClick={()=>setView(q)}>View / Print</button> <button className="btn s" onClick={()=>{if(o){setOSel(o.id);setOOpen(true)}setTab("ord")}}>Open order →</button></td></tr>})}</tbody></table>{!Qs.length&&<p className="spec">Nothing here yet. A quotation moves here once it is accepted and work has started (converted to an order).</p>}</div></>}
 {(tab==="quo"||tab==="enq")&&dq&&(()=>{const q=dq,t=tot(q),ex=Q.some(x=>x.id===q.id),isEst=q.status==="Estimate",set=(k:string,v:any)=>setDq({...q,[k]:v}),upL=(i:number,p:Partial<L>)=>set("lines",q.lines.map((l,j)=>j===i?fixL({...l,...p},q.dim):l));
 const pick=(i:number,id:string)=>{if(id==="__custom"){const l=q.lines[i];upL(i,{pid:"__custom",cp:true,gl:"",img:undefined,name:"",desc:"",spec:"",unit:"pc",minArea:0,rate:0,ov:true,w:0,h:0,qty:l.qty||1,add:[],lay:"fixed",mesh:false,bf:0,mv:undefined});return}const p=P.find(x=>x.id===id);if(p)upL(i,{cp:false,pw:false,img:undefined,gl:q.lines.find((x,j)=>j!==i&&!x.cp&&x.pid===p.id&&x.gl)?.gl||"",desc:"",pid:p.id,name:p.name,spec:specOf(p),unit:p.unit,minArea:p.minArea,rate:p.rate,ov:false,lay:(p.lay as any)||defLay(p.name),mesh:defMesh(p.name),bf:0})};
 /** How the rate is given: the product's own basis (usually per sq ft) or per window. */
 /** Glass typed on one size of a product applies to every size of that product in this quotation. */
 const sameProd=(a:L,b:L)=>a.cp?(!!b.cp&&(a.name||"").trim().toLowerCase()===(b.name||"").trim().toLowerCase()):(!b.cp&&a.pid===b.pid);
 const setGlass=(l:L,v:string)=>set("lines",q.lines.map(x=>x.custom?x:sameProd(x,l)?{...x,gl:v}:x));
 /** Own photo / diagram for one window: shrunk to about 900 px so the quotation stays light. */
 const addPhoto=(l:L,file?:File|null)=>{if(!file)return;const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext("2d")!.drawImage(im,0,0,c.width,c.height);const j=q.lines.indexOf(l);if(j>=0)upL(j,{img:c.toDataURL("image/jpeg",0.78)})};im.src=String(fr.result)};fr.readAsDataURL(file)};
 const natU=(l:L)=>P.find(x=>x.id===l.pid)?.unit||"sqft";
 const isPw=(l:L)=>!l.cp&&!!l.pw;
 const typedPw=(l:L)=>isPw(l)&&l.unit==="pc"&&natU(l)!=="pc";
 const setBasis=(i:number,l:L,v:string)=>{if(v==="win")upL(i,{pw:true});else{const p=P.find(x=>x.id===l.pid);upL(i,{pw:false,unit:natU(l),ov:false,rate:p?.rate||0})}};
 const typePw=(i:number,l:L)=>upL(i,{unit:"pc",ov:true,rate:Math.round(calc(l,q.dim).win)});
 const calcPw=(i:number,l:L)=>{const p=P.find(x=>x.id===l.pid);upL(i,{unit:natU(l),ov:false,rate:p?.rate||0})};
 /** "2896 x 2438 x 2 Hall" per line -> width x height [x qty] [location] */
 const applyBulk=()=>{if(!bulk)return;const i=bulk.i,l=q.lines[i],rows:{w:number;h:number;qty:number;loc:string}[]=[];
  const SZ="(?:\\d+(?:\\.\\d+)?\\s*(?:'|ft|feet|foot)\\s*(?:\\d+(?:\\.\\d+)?\\s*(?:\"|in|inch|inches)?)?|\\d+(?:\\.\\d+)?\\s*(?:\"|in|inch|inches)|\\d+(?:\\.\\d+)?)";
  const szv=(t:string)=>{const ft=parseFeet(t);if(isNaN(ft))return NaN;return /['"a-z]/i.test(t)?ft/(toIn[q.dim]||1)*12:ft};
  bulk.t.split("\n").forEach(t=>{const m=t.trim().match(new RegExp("^("+SZ+")\\s*[x×*]\\s*("+SZ+")(?:\\s*[x×*]\\s*(\\d+))?[\\s,;:-]*(.*)$","i"));if(m){const w=szv(m[1]),h=szv(m[2]);if(w>0&&h>0)rows.push({w:Math.round(w*10000)/10000,h:Math.round(h*10000)/10000,qty:Math.max(1,+(m[3]||1)),loc:m[4]||""})}});
  if(!rows.length)return;
  const first=!(l.w>0&&l.h>0),mk=(r:any)=>fixL({...l,w:r.w,h:r.h,qty:r.qty,loc:r.loc||l.loc||"",rem:""},q.dim);
  const rest=first?rows.slice(1):rows,cur=first?mk(rows[0]):l;
  set("lines",[...q.lines.slice(0,i),cur,...rest.map(mk),...q.lines.slice(i+1)]);setBulk(null)};
 const kg=q.dim==="kg",f=kg?1:(toIn[q.dim]||1),rd=(v:number)=>Math.ceil(v*f/3)*3,cpOk=(l:L)=>!!l.name&&l.rate>0&&(unitKind(l.unit)==="measure"||unitKind(l.unit)==="pc"?l.qty>0:unitKind(l.unit)==="length"?l.w>0:l.w>0&&l.h>0),okL=q.lines.filter(l=>l.custom?(!!l.name&&l.rate>0):l.cp?cpOk(l):kg?(!!l.pid&&!!l.name&&(l.wt||0)>0):(l.pid&&l.w>0&&l.h>0)),noRate=okL.filter(l=>!l.custom&&!l.cp&&(kg?!((l.rateKg||0)>0):!(l.rate>0))),blocked=!q.name||!okL.length||noRate.length>0,area=okL.reduce((s,l)=>s+(!l.custom&&unitKind(l.unit)==="area"?calc(l,q.dim).bill*l.qty:0),0),totWt=okL.reduce((s,l)=>s+(l.custom?l.qty*kgFactor(l.uom):l.cp?(unitKind(l.unit)==="measure"?l.qty*kgFactor(l.unit):0):kg?(l.wt||0)*l.qty:0),0);
 const cs=kg?[]:okL.filter(l=>!l.custom&&P.find(x=>x.id===l.pid)?.recipe==="upvc80-25t").map(l=>({cost:run([{h:l.h*(toMm[q.dim]||25.4),w:l.w*(toMm[q.dim]||25.4),q:l.qty}],RC,false).cost,amt:calc(l,q.dim).amt})),cc=cs.reduce((s,x)=>s+x.cost,0),ca=cs.reduce((s,x)=>s+x.amt,0);
 return<><div className="row"><div><span className="eyebrow" style={{color:"#b9793a"}}>{isEst?(ex?"Revising estimate":"New estimate"):ex?"Revising quotation":"New quotation"}</span><h1 style={{margin:0}}>{q.no} {!isEst&&<span className="tag">v{q.ver}</span>}</h1></div></div>
 <div className="qb"><div>
 <div className="card"><h3>1 · Customer &amp; project</h3><div className="f">
 <Fld l="To (company / person)"><input value={q.name} placeholder="Full name" onChange={x=>set("name",x.target.value)}/></Fld><Fld l="Phone"><input value={q.phone} onChange={x=>set("phone",x.target.value)}/></Fld>
 <Fld l="Email"><input value={q.email} placeholder="optional" onChange={x=>set("email",x.target.value)}/></Fld><Fld l="Site / project"><input value={q.site} placeholder="e.g. 3BHK, Jubilee Hills" onChange={x=>set("site",x.target.value)}/></Fld></div>
 <div className="f"><Fld l="Location / address line"><input value={q.addr} onChange={x=>set("addr",x.target.value)}/></Fld><Fld l="Sizes / weight entered in"><div className="seg segdim">{([["in","Inches"],["mm","mm"],["ft","Feet"],["kg","Weight"]] as [Dim,string][]).map(([d,lb])=><button key={d} className={q.dim===d?"on":""} onClick={()=>{if(d===q.dim)return;if(d==="kg"||q.dim==="kg"){setDq({...q,dim:d});return}setDq({...q,dim:d,lines:q.lines.map(l=>l.custom||!(l.w>0||l.h>0)?l:fixL({...l,w:convertSize(l.w,q.dim,d),h:convertSize(l.h,q.dim,d)},d))})}}>{lb}</button>)}</div>{kg&&<div className="spec" style={{marginTop:4}}>Priced by weight: enter kg and rate per kg for each item.</div>}</Fld></div></div>
 <div className="card"><div className="row"><h3 style={{margin:0}}>2 · Items</h3><div className="sp"/><button className="btn" onClick={()=>set("lines",[...q.lines,{pid:"",name:"",spec:"",unit:"sqft",minArea:0,rate:0,ov:false,w:0,h:0,qty:1,add:[]}])}>+ Add item</button><button className="btn g" onClick={()=>set("lines",[...q.lines,{pid:"",name:"",spec:"",unit:"sqft",minArea:0,rate:0,ov:false,w:0,h:0,qty:1,add:[],custom:true,uom:"nos"}])}>+ Custom line</button></div>
 {!q.lines.length&&<div className="empty">No items yet. Click “+ Add item”, pick a product, and its specs and rate fill in automatically.</div>}
 {q.lines.map((l,i)=>{const c=calc(l,q.dim);if(l.custom)return <div className="ql" key={i}><div className="qh"><span className="qn2">{i+1}</span><b style={{flex:1}}>Custom line (service, freight, extras…)</b><button className="btn s r" onClick={()=>set("lines",q.lines.filter((_,j)=>j!==i))}>Remove</button></div><div className="qbody"><Fld l="Description"><textarea rows={2} value={l.name} onChange={x=>upL(i,{name:x.target.value})}/></Fld>
 <div className="qin"><Fld l="Quantity"><input type="number" step="any" value={l.qty||""} onChange={x=>upL(i,{qty:+x.target.value})}/></Fld><Fld l="Unit"><select value={l.uom||"nos"} onChange={x=>upL(i,{uom:x.target.value})}><optgroup label="Usual">{["sqft","rft","nos","trip","lot","sheet","set","kg"].map(u=><option key={u} value={u}>{u}</option>)}</optgroup><UqcOptGroups/></select></Fld><Fld l="Rate ₹"><input type="number" step="any" value={l.rate||""} onChange={x=>upL(i,{rate:+x.target.value})}/></Fld><Fld l="Amount"><b style={{fontSize:22}}>{inr(c.amt)}</b></Fld></div></div></div>;return<div className="ql" key={i}><div className="qh"><span className="qn2">{i+1}</span>
 <select value={l.cp?"__custom":l.pid} onChange={x=>pick(i,x.target.value)}><option value="">Select product…</option><option value="__custom">＋ Custom product (not saved in the system)</option>{P.map(p=><option key={p.id} value={p.id}>{p.name}{hasCalc(p)?" — calculated by size":p.rate>0?" — "+inr(p.rate)+"/"+(p.unit==="sqft"?"sqft":p.unit==="rft"?"rft":"pc"):" — rate pending"}</option>)}</select>
 {l.pid&&!kg&&!(l.cp&&unitKind(l.unit)==="measure")&&<><button className="btn s g" title="Type or paste many sizes at once" onClick={()=>setBulk(bulk&&bulk.i===i?null:{i,t:""})}>Many sizes</button></>}<button className="btn s r" onClick={()=>set("lines",q.lines.filter((_,j)=>j!==i))}>Remove</button></div>
 {l.pid?<div className="qbody">{bulk&&bulk.i===i&&<div style={{background:"#f4f8f9",border:"1px solid #cfe0e3",borderRadius:6,padding:12}}><label>Sizes of this product, one per line: width x height x qty location (qty and location optional), in {q.dim==="ft"?"feet (4.5 or 4'6\")":q.dim}</label><textarea rows={5} autoFocus placeholder={q.dim==="ft"?"5 x 4 x 2 Hall\n4'6\" x 4 Bedroom 1\n3 x 4 x 4":q.dim==="in"?"60 x 48 x 2 Hall\n48 x 48 Bedroom 1\n36 x 48 x 4":"1524 x 1219 x 2 Hall\n1219 x 1219 Bedroom 1\n914 x 1219 x 4"} value={bulk.t} onChange={x=>setBulk({i,t:x.target.value})}/><div className="row" style={{marginTop:8}}><button className="btn" onClick={applyBulk}>Add these sizes</button><button className="btn g" onClick={()=>setBulk(null)}>Cancel</button></div></div>}<div className="qa">{!kg&&!(l.cp&&(unitKind(l.unit)==="measure"||unitKind(l.unit)==="length"||!(l.w>0&&l.h>0)))&&<div style={{width:170,flex:"none"}}><WinDraw id={"ed"+i} spec={wspec(l,q.dim)} max={170}/></div>}{l.cp?<div style={{flex:1,minWidth:0}}><div className="qin" style={{gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))"}}><Fld l="Product name"><input autoFocus value={l.name} placeholder="e.g. Glass shower cabin" onChange={x=>upL(i,{name:x.target.value})}/></Fld>
  <><Fld l="Rate ₹"><input type="number" step="any" value={l.rate||""} onChange={x=>upL(i,{rate:+x.target.value})}/></Fld>
  <Fld l="Rate per"><select value={l.unit} onChange={x=>upL(i,{unit:x.target.value})}><optgroup label="Usual"><option value="pc">Window / piece</option><option value="sqft">Square foot</option><option value="rft">Running foot</option></optgroup><UqcOptGroups/></select></Fld></></div>
  <div style={{marginTop:8}}><Fld l="Description (printed on the quotation)"><textarea rows={2} value={l.desc||""} placeholder="Size, material, finish, anything the customer should know" onChange={x=>upL(i,{desc:x.target.value,spec:x.target.value})}/></Fld></div>
  {unitKind(l.unit)==="area"&&!(l.w>0&&l.h>0)&&<div className="spec" style={{color:"#b3382c",marginTop:6}}>This is priced per {unitLabel(l.unit)}: enter the width and height below.</div>}{unitKind(l.unit)==="length"&&!(l.w>0)&&<div className="spec" style={{color:"#b3382c",marginTop:6}}>This is priced per {unitLabel(l.unit)}: enter the width below (height optional).</div>}{unitKind(l.unit)==="measure"&&<div className="spec" style={{marginTop:6}}>Priced per {unitLabel(l.unit)}: quantity below is the measure in {unitShort(l.unit)}; width/height optional.</div>}</div>
  :<div><b style={{fontSize:16}}>{l.name}</b><div className="spec">{l.spec}</div></div>}</div>
 {kg&&!l.cp?<div className="qin"><Fld l="Weight (kg)"><input type="number" step="any" inputMode="decimal" value={l.wt||""} onChange={x=>upL(i,{wt:+x.target.value})}/></Fld>
 <Fld l="Quantity"><input type="number" min={1} value={l.qty} onChange={x=>upL(i,{qty:Math.max(1,+x.target.value)})}/></Fld>
 <Fld l="Rate ₹ per kg"><input type="number" step="any" inputMode="decimal" value={l.rateKg||""} onChange={x=>upL(i,{rateKg:+x.target.value})}/></Fld>
 <Fld l="Amount"><b style={{fontSize:22}}>{inr(c.amt)}</b></Fld></div>
 :<div className="qin"><Fld l={l.cp&&unitKind(l.unit)==="measure"?"Width (optional)":`Width (${kg?"in":q.dim})`}><SizeInput value={l.w} dim={kg?"in":q.dim} onChange={v=>upL(i,{w:v})}/></Fld><Fld l={l.cp&&(unitKind(l.unit)==="measure"||unitKind(l.unit)==="length")?"Height (optional)":`Height (${kg?"in":q.dim})`}><SizeInput value={l.h} dim={kg?"in":q.dim} onChange={v=>upL(i,{h:v})}/></Fld>
 {l.cp?<Fld l={unitKind(l.unit)==="measure"?"Quantity ("+unitShort(l.unit)+")":"Quantity"}><input type="number" step="any" inputMode="decimal" value={l.qty||""} onChange={x=>upL(i,{qty:+x.target.value})}/></Fld>:<Fld l="Quantity"><input type="number" min={1} value={l.qty} onChange={x=>upL(i,{qty:Math.max(1,+x.target.value)})}/></Fld>}
 {l.cp?<Fld l="Amount"><b style={{fontSize:22}}>{inr(c.amt)}</b></Fld>:(()=>{const nat=natU(l),pw=isPw(l),typed=typedPw(l),w=calc(l,q.dim);
  return<div><div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",gap:6}}><label style={{margin:0,whiteSpace:"nowrap"}}>Rate ₹</label>
   {nat!=="pc"&&<select title="How the rate is shown" style={{width:"auto",minHeight:0,padding:"2px 22px 2px 8px",fontSize:12}} value={pw?"win":"std"} onChange={x=>setBasis(i,l,x.target.value)}><option value="std">per {nat==="rft"?"running ft":"sq ft"}</option><option value="win">per window</option></select>}</div>
   {pw?(typed?<input type="number" value={l.rate||""} placeholder="Rate per window" onChange={x=>upL(i,{rate:+x.target.value})}/>:<input disabled value={w.win>0?Math.round(w.win).toLocaleString("en-IN"):""} placeholder="Enter size"/>):<input type="number" disabled={!l.ov} value={l.rate} onChange={x=>upL(i,{rate:+x.target.value})}/>}
   {!pw&&l.ov&&<div className="spec" style={{marginTop:4}}>Special rate</div>}
   {pw&&<div className="spec" style={{marginTop:4}}>{typed?<a style={{cursor:"pointer",color:"#1f7a85"}} onClick={()=>calcPw(i,l)}>Use the calculated rate instead</a>:<>{l.unit==="sqft"&&w.bill>0?"₹"+(+l.rate).toFixed(2)+" × "+w.bill.toFixed(2)+" sq ft (this window's size). ":"Worked out from the size. "}<a style={{cursor:"pointer",color:"#1f7a85"}} onClick={()=>typePw(i,l)}>Type my own rate</a></>}</div>}</div>})()}</div>}
 <div className="qin" style={{gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))"}}><Fld l="Location"><input value={l.loc||""} placeholder="Hall, Bedroom 1…" onChange={x=>upL(i,{loc:x.target.value})}/></Fld>
 {!kg&&!(l.cp&&(unitKind(l.unit)==="measure"||unitKind(l.unit)==="length"||!(l.w>0&&l.h>0)))&&<Fld l="Window layout (drawing)"><select value={l.lay||defLay(l.name)} onChange={x=>upL(i,{lay:x.target.value})}>{LAYOUTS.map(a=><option key={a.id} value={a.id}>{a.label}</option>)}</select></Fld>}
 {!kg&&(l.lay||defLay(l.name))==="slider"&&<Fld l="Mesh shutter"><select value={(l.mesh??defMesh(l.name))?"y":"n"} onChange={x=>upL(i,{mesh:x.target.value==="y"})}><option value="y">With mesh</option><option value="n">No mesh</option></select></Fld>}
 {!kg&&(l.lay||defLay(l.name))!=="fixed"&&<Fld l="Bottom fixed height (mm)"><input type="number" value={l.bf||""} placeholder="none" onChange={x=>upL(i,{bf:+x.target.value})}/></Fld>}
 {!kg&&(l.lay||defLay(l.name))==="casement"&&<Fld l="Hinge side"><select value={l.hinge||"L"} onChange={x=>upL(i,{hinge:x.target.value})}><option value="L">Left</option><option value="R">Right</option></select></Fld>}
 {!kg&&!(l.cp&&(unitKind(l.unit)==="measure"||unitKind(l.unit)==="length"))&&<Fld l={l.cp?"Glass (optional)":"Glass (blank = product's)"}><input title="Applies to every size of this product" value={l.gl||""} placeholder={P.find(x=>x.id===l.pid)?.glass||""} onChange={x=>setGlass(l,x.target.value)}/></Fld>}
 <Fld l="Remarks"><input value={l.rem||""} onChange={x=>upL(i,{rem:x.target.value})}/></Fld></div>
 {l.pid&&!l.cp&&(kg?!((l.rateKg||0)>0):!(l.rate>0))&&<div className="spec" style={{color:"#b3382c",margin:"8px 0",fontWeight:600}}>{kg?"⚠ Enter the rate per kg above.":typedPw(l)?"⚠ Type the rate per window above.":isPw(l)?"⚠ No sq ft rate is set for this product, so the window price cannot be worked out. Add one in Products & Costing → Rate sheet, or choose “Type my own rate”.":"⚠ No rate set for this product. Add one in Products & Costing → Rate sheet, or tick “Special rate” and type a rate here."}</div>}
 {!kg&&(()=>{const vs=variantsOf(l.pid,MODL),mm=vs.find(v=>v.id===l.mv)||vs[0],msg=mm?limitMsg(mm,l.h,l.w,q.dim):"";return msg?<div className="spec" style={{color:"#b9793a",margin:"6px 0",fontWeight:600}}>⚠ {msg} You can still quote it, but check with the factory first.</div>:null})()}
 {!kg&&(()=>{const vs=variantsOf(l.pid,MODL);return vs.length>1?<div className="tgs"><span className="spec" style={{alignSelf:"center"}}>Variant</span>{vs.map(v=><button key={v.id} className={"tg"+((l.mv||vs[0].id)===v.id?" on":"")} onClick={()=>upL(i,{mv:v.id})}>{v.label}</button>)}</div>:null})()}
 {!kg&&!(l.cp&&(unitKind(l.unit)==="measure"||(unitKind(l.unit)==="length"&&l.unit!=="rft")))&&<div className="tgs">{Object.keys(ADD).map(a=><button key={a} className={"tg"+(l.add.includes(a)?" on":"")} onClick={()=>upL(i,{add:l.add.includes(a)?l.add.filter(z=>z!==a):[...l.add,a]})}>{a} · ₹{ADD[a]}/sqft</button>)}
 <div className="sp"/>{!isPw(l)&&<button className={"tg"+(l.ov?" on":"")} onClick={()=>upL(i,{ov:!l.ov})}>Special rate</button>}</div>}
 {kg&&!l.cp?<div className="kv"><span>{l.wt||0} kg × ₹{l.rateKg||0}/kg{l.qty>1?" × "+l.qty:""}</span><b>{inr(c.amt)}</b></div>
 :l.cp&&unitKind(l.unit)==="measure"?<div className="kv"><span>{fmtQty(l.unit,l.qty)} {unitShort(l.unit)} × ₹{l.rate}/{unitShort(l.unit)} <small>({unitLabel(l.unit)})</small></span><b>{inr(c.amt)}</b></div>
 :l.cp&&unitKind(l.unit)==="length"&&l.unit!=="rft"?<div className="kv"><span>Length {fmtQty(l.unit,c.measure)} {unitShort(l.unit)} × ₹{l.rate}/{unitShort(l.unit)}{l.qty!==1?" × "+l.qty:""}</span><b>{inr(c.amt)}</b></div>
 :l.cp&&isUqc(l.unit)&&unitKind(l.unit)==="area"?<div className="kv"><span>Billed size <b style={{all:"unset",color:"#1d2a30",fontWeight:600}}>{rd(l.w)}″ × {rd(l.h)}″</b></span><span>Billed {fmtQty(l.unit,c.measure)} {unitShort(l.unit)} ({c.bill.toFixed(2)} sqft)</span><b>{inr(c.amt)}</b></div>
 :<div className="kv"><span>Billed size <b style={{all:"unset",color:"#1d2a30",fontWeight:600}}>{rd(l.w)}″ × {rd(l.h)}″</b></span><span>Area {c.area.toFixed(2)} sqft · billed {c.bill.toFixed(2)} sqft</span><b>{inr(c.amt)}</b></div>}{!kg&&P.find(x=>x.id===l.pid)?.recipe==="upvc80-25t"&&l.w>0&&l.h>0&&(()=>{const mm=toMm[q.dim]||25.4,o=run([{h:l.h*mm,w:l.w*mm,q:l.qty}],RC,false),m=+(S.margin??25),pr=c.amt-o.cost,pf=o.cost?pr*100/o.cost:0,sug=o.cost*(1+m/100)/(c.bill*l.qty);
 return<div className={"cc"+(pr<=0?" bad":pf<m?" low":"")}><b>Cost check · owner only</b><span>Cost to make {inr(o.cost)}</span><span>Your price {inr(c.amt)}</span><span>Profit <em>{inr(pr)} ({pf.toFixed(0)}%)</em></span><span>{pr<=0?"Below cost!":pf<m?"Below your "+m+"% target":"Healthy margin"}</span><div className="sp"/><span>Suggested ₹{Math.round(sug)}/sq ft</span><button className="btn s" onClick={()=>upL(i,{rate:Math.round(sug),ov:true})}>Use suggested rate</button></div>})()}</div>
 :<div className="spec" style={{padding:16}}>Choose a product above. Specs, description and rate fill in automatically.</div>}</div>})}</div><div className="card"><h3>3 · Subject, terms &amp; note</h3><label>Line below “Dear sir,”</label><input value={q.subject??"We are pleased to submit our best quotation for ;"} onChange={x=>set("subject",x.target.value)}/><br/><br/>
 <label>Terms (one per line)</label><textarea rows={4} value={(q.terms??TL(S.terms)).join("\n")} onChange={x=>set("terms",x.target.value.split("\n"))}/><br/><br/><label>Note (optional)</label><input value={q.note||""} onChange={x=>set("note",x.target.value)}/></div></div>
 <aside className="qs"><div className="card"><h3>Summary</h3>
 {okL.map((l,i)=><div className="sr" key={i}><span>{l.name} <small>×{l.qty}</small>{kg&&!l.custom&&!l.cp&&<small> · {l.wt||0} kg × ₹{l.rateKg||0}/kg</small>}{l.cp&&unitKind(l.unit)==="measure"&&<small> · {fmtQty(l.unit,l.qty)} {unitShort(l.unit)} × ₹{l.rate}</small>}{l.custom&&isUqc(l.uom)&&<small> · {unitLabel(l.uom)}</small>}{!l.custom&&(!l.cp||(l.w>0&&l.h>0))&&<>{" "}<label title={l.img?"Change the photo":"Add your own photo or diagram for this size"} style={{cursor:"pointer",display:"inline-block",verticalAlign:"middle",color:"#1f7a85",margin:0}}><input type="file" accept="image/*" style={{display:"none"}} onChange={e=>{addPhoto(l,e.target.files?.[0]);e.target.value=""}}/><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg></label></>}{l.img&&<> <img src={l.img} alt="" style={{height:24,verticalAlign:"middle",borderRadius:3,border:"1px solid #cdd8dc"}}/> <a title="Remove the photo" style={{cursor:"pointer",color:"#b3382c"}} onClick={()=>{const j=q.lines.indexOf(l);if(j>=0)upL(j,{img:undefined})}}>✕</a></>}</span><b>{inr(calc(l,q.dim).amt)}</b></div>)}{!okL.length&&<p className="spec">{kg?"Add items with weight to see the total.":"Add items with sizes to see the total."}</p>}
 {(area>0||!kg)&&<div className="sr"><small>Total billed area</small><span>{area.toFixed(1)} sqft</span></div>}{totWt>0&&<div className="sr"><small>Total weight</small><span>{Math.round(totWt*100)/100} kg</span></div>}<div className="sr"><span>Subtotal</span><b>{inr(t.sub)}</b></div>
 <div className="sr" style={{alignItems:"center"}}><span>Discount %</span><input type="number" style={{width:80}} value={q.disc} onChange={x=>set("disc",+x.target.value)}/><span>−{inr(t.d)}</span></div>
 <div className="sr" style={{alignItems:"center"}}><label style={{margin:0,display:"flex",gap:10,alignItems:"center",textTransform:"none",fontSize:13,letterSpacing:0,color:"inherit"}}><span className={"sw"+(q.gst?" on":"")} onClick={()=>{const cur=q.terms??TL(S.terms);setDq({...q,gst:!q.gst,terms:q.gst?(cur.some((x:string)=>/gst/i.test(x))?cur:[...TL(S.terms).filter((x:string)=>/gst/i.test(x)),...cur]):cur.filter((x:string)=>!/gst/i.test(x))})}}/>Charge GST</label>
 {q.gst&&<span style={{display:"flex",gap:6,alignItems:"center"}}><input type="number" style={{width:64}} value={q.gstRate??18} onChange={x=>set("gstRate",+x.target.value)}/>%</span>}</div>
 {q.gst&&<><div className="sr"><span>Type</span><select style={{width:"auto"}} value={q.gstType||"cgst"} onChange={x=>set("gstType",x.target.value)}><option value="cgst">CGST + SGST</option><option value="igst">IGST</option></select></div>
 <div className="sr"><span>Taxable value</span><b>{inr(t.taxable)}</b></div>
 {(q.gstType==="igst"?[["IGST "+(q.gstRate??18)+"%",t.gst]]:[["CGST "+(q.gstRate??18)/2+"%",t.gst/2],["SGST "+(q.gstRate??18)/2+"%",t.gst/2]]).map(([a,b]:any)=><div className="sr" key={a}><span>{a}</span><span>{inr(b)}</span></div>)}</>}
 <div className="spec" style={{marginTop:8}}>{q.gst?"Total including GST":"Total (GST not charged)"}</div>
 <div className="big">{inr(t.total)}</div>
 {cs.length>0&&<div className="own"><b>Owner view</b> (costed items)<br/>Cost to make {inr(cc)}<br/>Estimated profit <b>{inr(ca-cc)}</b> ({cc?Math.round((ca-cc)*100/cc):0}%)</div>}
 <Fld l="Valid for (days)"><input type="number" value={q.valid} onChange={x=>set("valid",+x.target.value)}/></Fld><br/>
 {isEst?<><button className="btn full" disabled={!q.name||!okL.length} style={{opacity:!q.name||!okL.length?.5:1}} onClick={()=>saveEst(q)}>Save estimate</button>
 <button className="btn w full" disabled={blocked} style={{opacity:blocked?.5:1}} onClick={()=>toQuote(q)}>Convert to quotation →</button></>:<button className="btn full" disabled={blocked} style={{opacity:blocked?.5:1}} onClick={()=>{setQ(ex?Q.map(x=>x.id===q.id?{...q,ver:q.ver+1}:x):[...Q,q]);setDq(null)}}>{ex?"Save as v"+(q.ver+1):"Save quotation"}</button>}
 <button className="btn g full" onClick={()=>setDq(null)}>Cancel</button>{(!q.name||!okL.length)&&<p className="spec">Enter a customer name and at least one item with a {kg?"weight":"size"} to save.</p>}{noRate.length>0&&<p className="spec" style={{color:"#b3382c",fontWeight:600}}>{noRate.length} item{noRate.length>1?"s have":" has"} no rate, so the total would be wrong. {isEst?"You can save this estimate and finish it later, but it cannot become a quotation until every item has a rate.":"Set a rate to save."}</p>}</div></aside></div></>})()}

 {(tab==="quo"||tab==="enq")&&view&&(()=>{const q=view,t=tot(q),msg="Dear "+q.name+",\n\nPlease find quotation "+q.no+" for "+inr(t.total)+".\n\n– "+S.name;
 return<><div className="row noprint"><button className="btn g" onClick={()=>setView(null)}>← Back</button><div className="sp"/><button className="btn" onClick={()=>{logEvent("printed","quotation "+q.no,"share");window.print()}}>Download PDF / Print</button><a className="btn g" style={{textDecoration:"none"}} target="_blank" onClick={()=>logEvent("shared","quotation "+q.no+" on WhatsApp","share")} href={"https://wa.me/91"+q.phone.replace(/\D/g,"")+"?text="+encodeURIComponent(msg)}>WhatsApp</a>{q.email&&<a className="btn g" style={{textDecoration:"none"}} onClick={()=>logEvent("shared","quotation "+q.no+" by email","share")} href={"mailto:"+q.email+"?subject="+encodeURIComponent("Quotation "+q.no+" – "+S.name)+"&body="+encodeURIComponent(msg)}>Email</a>}</div>
 <QuotationDoc q={q} t={t} S={S} P={P} calc={calc}/></>})()}

 {tab==="ord"&&<Orders O={O} setO={setO} S={S} STAGES={STAGES} qOf={qOf} sel={curO?.id||""} onSel={setOSel} open={oOpen} setOpen={setOOpen} onPay={(id:string)=>setPm({id,amt:"",mode:"UPI",note:"Advance"})} go={setTab}/>}
 </div>{pm&&<div className="ov" onClick={()=>setPm(null)}><div className="modal" onClick={e=>e.stopPropagation()}><h3>Record payment</h3><div className="f"><Fld l="Amount (₹)"><input type="number" autoFocus value={pm.amt} onChange={x=>setPm({...pm,amt:x.target.value})}/></Fld><Fld l="Mode"><select value={pm.mode} onChange={x=>setPm({...pm,mode:x.target.value})}>{["UPI","Cash","Bank transfer","Cheque"].map(m=><option key={m}>{m}</option>)}</select></Fld></div><Fld l="Note"><input value={pm.note} onChange={x=>setPm({...pm,note:x.target.value})}/></Fld><br/>
 <button className="btn" onClick={()=>{const a=+pm.amt,oo=O.find(x=>x.id===pm.id),left=oo?oo.total-oo.pay.reduce((s,p)=>s+p.amt,0):0;if(a>left+0.5){alert("That is more than the balance of "+inr(left)+". Use Collections to record advances or corrections.");return}if(a>0)setO(O.map(x=>x.id===pm.id?{...x,pay:[...x.pay,{amt:a,date:today(),mode:pm.mode,note:pm.note}]}:x));setPm(null)}}>Save payment</button> <button className="btn g" onClick={()=>setPm(null)}>Cancel</button></div></div>}</>;
}
/** Three firms, one login: pick the firm first, then the same system opens with that firm's books. */
export default function App(){return<FirmProvider><AppInner/></FirmProvider>}
