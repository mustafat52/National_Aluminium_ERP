// Cost models: a product is a list of cost lines.  line cost = quantity-per-window (a formula of H, W, A) x rate.
// H and W are in FEET, A = H x W (sq ft); Hm and Wm are the same sizes in mm.  A model can also define named sub-formulas in `vars`.  Profile weights are kg per 12 ft bar and are used in formulas by name.
// These models are copied from the client's Excel "estimate maker" files.  They deliberately reproduce his sheets,
// including the points listed in `notes`, so the rate chart matches his.  Change a rate or a formula on the Cost screen.
export type MLine={id:string;name:string;qty:string;unit:string;rate:number;gst:boolean;opt?:boolean;note?:string};
export type Model={id:string;name:string;label:string;parent?:string;weights:Record<string,{n:string;kg12:number}>;lines:MLine[];
 addAgain:string[];gstPct:number;sizes:[number,number][];chart?:number[];notes:string[];
 vars?:[string,string][];margin?:number;settingsMargin?:boolean;src?:string;ref?:[number,number];
 products?:string[];limits?:{minH?:number;maxH?:number;minW?:number;maxW?:number}};

/** Functions usable in formulas, e.g. ceil(W/3), max(A,10), if(H>6,2,1). */
const FN:Record<string,{n:[number,number];f:(a:number[])=>number}>={
 ceil:{n:[1,1],f:a=>Math.ceil(a[0]-1e-9)},floor:{n:[1,1],f:a=>Math.floor(a[0]+1e-9)},round:{n:[1,1],f:a=>Math.round(a[0])},abs:{n:[1,1],f:a=>Math.abs(a[0])},
 min:{n:[1,99],f:a=>Math.min(...a)},max:{n:[1,99],f:a=>Math.max(...a)},if:{n:[3,3],f:a=>a[0]?a[1]:a[2]}};
const has=(o:object,k:string)=>Object.prototype.hasOwnProperty.call(o,k);
/** Names that cannot be used for your own named values. */
export const RESERVED=["H","W","A","Hm","Wm",...Object.keys(FN)];
/** Tiny safe formula reader: numbers, names, + - * / ( ), comparisons (> < >= <= == !=) and the functions above. No eval. */
export function evalExpr(src:string,v:Record<string,number>):number{
 const s=src.replace(/\s+/g,"");const tk=s.match(/\d*\.?\d+|[A-Za-z_]\w*|>=|<=|==|!=|[-+*/()<>,]/g)||[];
 if(!s||tk.join("")!==s)throw new Error("Cannot read: "+src);
 let i=0;const peek=()=>tk[i];
 const ex=():number=>{const a=ad(),o=peek();if(o&&[">","<",">=","<=","==","!="].includes(o)){i++;const b=ad();return(o===">"?a>b:o==="<"?a<b:o===">="?a>=b:o==="<="?a<=b:o==="=="?a===b:a!==b)?1:0}return a};
 const ad=():number=>{let a=te();while(peek()==="+"||peek()==="-"){const o=tk[i++],b=te();a=o==="+"?a+b:a-b}return a};
 const te=():number=>{let a=fa();while(peek()==="*"||peek()==="/"){const o=tk[i++],b=fa();a=o==="*"?a*b:a/b}return a};
 const fa=():number=>{const t=tk[i++];if(t===undefined)throw new Error("Incomplete: "+src);
  if(t==="-")return -fa();
  if(t==="("){const a=ex();if(tk[i++]!==")")throw new Error("Missing )");return a}
  if(/^[A-Za-z_]/.test(t)){
   if(peek()==="("){const f=has(FN,t)?FN[t]:undefined;if(!f)throw new Error("Unknown function: "+t);i++;const args:number[]=[];
    if(peek()!==")"){for(;;){args.push(ex());if(peek()===","){i++;continue}break}}
    if(tk[i++]!==")")throw new Error("Missing ) after "+t+"(");
    if(args.length<f.n[0]||args.length>f.n[1])throw new Error(t+"() needs "+(f.n[0]===f.n[1]?f.n[0]:f.n[0]+" or more")+" value(s)");return f.f(args)}
   if(!has(v,t))throw new Error("Unknown name: "+t);return v[t]}
  return parseFloat(t)};
 const r=ex();if(i!==tk.length)throw new Error("Cannot read: "+src);if(!isFinite(r))throw new Error("The formula gives an invalid number");return r;
}

export function evaluate(m:Model,H:number,W:number,on:Record<string,boolean>={}){
 const v:Record<string,number>={H,W,A:H*W,Hm:H*304.8,Wm:W*304.8};for(const k in m.weights)v[k]=m.weights[k].kg12/12;
 let verr="";for(const[k,x]of m.vars||[]){try{v[k]=evalExpr(x,v)}catch(e:any){v[k]=0;verr=e.message}}
 const lines=m.lines.filter(l=>!l.opt||on[l.id]).map(l=>{let q=0,err="";try{q=evalExpr(l.qty,v)}catch(e:any){err=e.message}return{...l,q,amt:q*l.rate,err}});
 const sum=(f:(l:any)=>boolean)=>lines.filter(f).reduce((s,l)=>s+l.amt,0);
 const cost=sum(()=>true),gst=sum(l=>l.gst)*m.gstPct/100,again=sum(l=>m.addAgain.includes(l.id)),sellEx=cost*(1+(m.margin||0)/100)+again,sellInc=sellEx+gst,area=H*W;
 return{vals:v,verr,lines,cost,gst,again,sellEx,sellInc,area,perSqEx:area?sellEx/area:0,perSqInc:area?sellInc/area:0,perSqCost:area?cost/area:0,bad:!!verr||lines.some(l=>l.err)};
}
/** A plain-words warning when a size (in "in", "ft" or "mm") is outside what this product can be made in. Empty if fine. */
export function limitMsg(m:Model,h:number,w:number,unit:string){
 const L=m.limits;if(!L||unit==="kg"||!(h>0)||!(w>0))return"";const f=unit==="mm"?1/304.8:unit==="in"?1/12:1,H=h*f,W=w*f,r=(x:number)=>Math.round(x*10)/10;
 if(L.maxH&&H>L.maxH)return"Height "+r(H)+" ft is more than the maximum of "+L.maxH+" ft for this product.";
 if(L.minH&&H<L.minH)return"Height "+r(H)+" ft is less than the minimum of "+L.minH+" ft for this product.";
 if(L.maxW&&W>L.maxW)return"Width "+r(W)+" ft is more than the maximum of "+L.maxW+" ft for this product.";
 if(L.minW&&W<L.minW)return"Width "+r(W)+" ft is less than the minimum of "+L.minW+" ft for this product.";
 return"";
}
/** Selling rate per sq ft, without GST, for one window of this size (feet). */
export const rateFor=(m:Model,H:number,W:number,on:Record<string,boolean>={})=>Math.round(evaluate(m,H,W,on).perSqEx*100)/100;
/** Rate shown on the Products card: one number at a reference size (feet). */
export const refRate=(m:Model)=>{const[h,w]=m.ref||m.sizes[0]||[4,4];return{rate:rateFor(m,h,w),h,w}};
/** Lowest and highest rate over the model's standard sizes (the client's rate chart). */
export function refRange(m:Model){const r=m.sizes.map(([h,w])=>evaluate(m,h,w).perSqEx).filter(x=>x>0);return r.length?{min:Math.min(...r),max:Math.max(...r)}:null}

const L=(id:string,name:string,qty:string,unit:string,rate:number,gst=true,note?:string,opt=false):MLine=>({id,name,qty,unit,rate,gst,note,opt:opt||undefined});
const S2:[number,number][]=[[2,2],[2,3],[3,3],[4,3],[4,3.5],[4,4],[4,4.5],[4,5]];

export const DEFAULT_MODELS:Record<string,Model>={
 "alu-2t":{id:"alu-2t",products:["p-02"],name:"Aluminium 2 track sliding window",label:"Normal 2 track",ref:[4,4],gstPct:18,addAgain:["fab"],sizes:S2,chart:[437,388,316,280,269,260,253,248],
  weights:{t2bot:{n:"2 track bottom",kg12:2.5},t2top:{n:"2 track top",kg12:2.2},plain:{n:"Plain",kg12:1.6},hsec:{n:"H section",kg12:1.65},inter:{n:"Interlock",kg12:1.7}},
  lines:[
   L("al","Aluminium sections","H*t2top*2 + H*plain*inter*2 + W*(t2bot+t2top) + W*hsec*2 + W*0.525","kg",255,true,"Shutter height part multiplies two weights (plain x interlock) exactly as in the client's sheet; it is probably meant to be plain + interlock. Confirm."),
   L("rub","Rubber","H*4 + W*2","rft",6,true,"Sheet heading says ₹9.8, row 1 uses ₹6, other rows ₹8."),
   L("felt","Track felt","H*8 + W*8","rft",1.5),
   L("pco","Powder coating, outer frame","H*2 + W*2","rft",10),
   L("pcs","Powder coating, shutter","H*4 + W*2","rft",8),
   L("gl","Glass 4 mm","A","sqft",39,true,"Sheet heading says ₹53/sqft, row 1 uses ₹39."),
   L("fab","Fabrication","A","sqft",35,false,"Heading says ₹40/sqft, formula uses ₹35. Not charged GST in his sheet."),
   L("hw","Hardware (lump sum)","1","window",200)],
  notes:["Aluminium rate: sheet heading ₹275/kg, formula ₹255/kg. Using ₹255.","Selling price = cost + fabrication added again, as in his sheet (confirm this is intended).","GST (18%) is charged on everything except fabrication, as in his sheet."]},
 "alu-2t-g":{id:"alu-2t-g",products:["p-28"],name:"Aluminium 2 track with grill, Y channel and toughened glass",label:"With grill, Y channel, toughened glass",parent:"alu-2t",ref:[4,4],gstPct:18,addAgain:["fab"],sizes:S2,
  weights:{},
  lines:[
   L("al","Aluminium sections","H*0.94 + W*0.69","kg",255,true,"Sheet heading says ₹182/kg, formula uses ₹255."),
   L("rub","Rubber","H*4 + W*2","rft",8),
   L("felt","Track felt","H*8 + W*8","rft",1.5,true,"Heading says ₹1/rft, formula uses ₹1.5."),
   L("pco","Powder coating, outer frame","H*2 + W*2","rft",8.5),
   L("pcs","Powder coating, shutter","H*4 + W*2","rft",5.8),
   L("gl","Glass (toughened)","A","sqft",39,true,"Same ₹39 as normal glass in his sheet. Is there a separate toughened rate?"),
   L("fab","Fabrication","A","sqft",45,false,"Heading says ₹40/sqft, formula uses ₹45."),
   L("hw","Hardware (lump sum)","1","window",300),
   L("grill","Grill","A","sqft",50,true,"Rate changes by row in his file (₹50, 60, 75). Using the first row, ₹50."),
   L("ych","Y channel and powder coating","H*2 + W*2","rft",15.5,true,"Rate changes by row (₹15.5, 13, 15). Using the first row."),
   L("amesh","Aluminium mesh","A","sqft",0,true,"His file links this rate to another workbook that is missing, so it counts as ₹0. Set a rate if mesh is used.",true)],
  notes:["Base weights and rates differ from the normal 2 track sheet, so this is its own product with its own model.","Selling price = cost + fabrication added again, and GST excludes fabrication, as in his sheet."]},
 "alu-3t":{id:"alu-3t",products:["p-04"],name:"Aluminium 3 track sliding window",label:"Normal 3 track",ref:[4,4],gstPct:18,addAgain:["fab"],sizes:[[2,2],[2,3],[4,3],[4,4],[4,4.5],[4,5]],chart:[581,484,396,351,337,325],
  weights:{},
  lines:[
   L("al","Aluminium sections","H*1.375 + W*0.767","kg",255,true,"Sheet heading says ₹275/kg, formula ₹255."),
   L("rub","Rubber","H*4 + W*2","rft",8),
   L("felt","Track felt","H*12 + W*12","rft",1.5),
   L("pco","Powder coating, outer frame","H*2 + W*2","rft",12),
   L("pcs","Powder coating, shutter","H*6 + W*3","rft",6),
   L("gl","Glass","A","sqft",39,true,"Heading says ₹53/sqft, formula ₹39."),
   L("fab","Fabrication","A","sqft",50,false,"Heading says ₹45/sqft, formula ₹50 (one row uses ₹45)."),
   L("ub","U beading","H*2 + W","rft",12.5),
   L("mesh","Mesh","A/2","sqft",15,true,"One row in his file uses ₹10."),
   L("hw","Hardware (lump sum)","1","window",200),
   L("grill","Grill (optional)","A","sqft",50,true,undefined,true),
   L("ych","Y channel and powder coating (optional)","H*6 + W*3","rft",15.5,true,undefined,true),
   L("amesh","Aluminium mesh (optional)","A","sqft",8,true,undefined,true)],
  notes:["Selling price = cost + fabrication added again, and GST excludes fabrication, as in his sheet."]},
 "alu-3t-domal":{id:"alu-3t-domal",products:["p-06"],name:"Domal/Delux 3 track sliding window (aluminium)",label:"Domal 3 track",ref:[4,4],gstPct:0,addAgain:[],margin:25,settingsMargin:true,
  sizes:[[3,3],[4,4],[5,5],[6.5,8]],weights:{},
  lines:[
   L("al","Aluminium sections","(H+W)*0.48*2 + H*0.262*4 + W*0.262*2 + H*0.26*2 + W*0.26 + H*0.094*2","kg",480,false,"His sheet: row 1 uses ₹430/kg, other rows ₹480/kg, and a note says ₹410/kg. Using ₹480 (the template default). Confirm."),
   L("pco","Powder coating, outer frame","(H+W)*2","rft",19,false),
   L("pcs","Powder coating, glass shutters","H*4 + W*2","rft",9.2,false),
   L("pcm","Powder coating, mesh shutter","H*2 + W","rft",9.2,false),
   L("pci","Powder coating, interlock","H*2","rft",7,false),
   L("gl","Glass 5 mm black tinted toughened","A","sqft",120,false),
   L("epdm","EPDM rubber gasket","H*4 + W*2","rft",15,false),
   L("bear","Bearings (Kinlong)","6","pcs",100,false),
   L("lock","Lock set (Kinlong)","1","pcs",150,false),
   L("cleat","Cleats for the shutter corners","12","pcs",10,false),
   L("scr","L angle and screws","1","window",300,false),
   L("fab","Fabrication","A","sqft",100,false)],
  notes:["His sheet gives COST price only, so the selling price here is cost + the profit margin from Settings.","The notes at the bottom of his sheet list different section weights (0.313, 0.545, 0.277 …) from the ones his formulas use (0.48, 0.262, 0.26, 0.094). The formulas are used here.","No GST in his sheet."]},
 "upvc88":{id:"upvc88",products:["p-13"],name:"uPVC 88 series 2.5 track sliding window (I-Plast)",label:"uPVC 88 series",ref:[4,4],gstPct:0,addAgain:[],margin:25,settingsMargin:true,
  sizes:[[3,3],[4,4],[5,5],[6,6]],weights:{},
  lines:[
   L("pr","uPVC profiles","(H+W)*0.376*2 + H*0.172*4 + W*0.172*2 + H*0.071*4 + W*0.071*2 + H*0.172*2 + W*0.172 + H*0.086*2","kg",130,false,"Weight per foot, as in his formula (no whole-bar rounding)."),
   L("gl","Glass","A","sqft",60,false),
   L("mesh","Aluminium flymesh (half the area)","A/2","sqft",10,false),
   L("bear","Bearings","4","pcs",50,false),
   L("lock","Lock set","1","pcs",50,false),
   L("scr","Screws","1","window",150,false),
   L("fab","Fabrication","A","sqft",70,false)],
  notes:["His sheet gives COST price only, so the selling price here is cost + the profit margin from Settings.","The notes at the bottom of his 88 sheet (aluminium sections, powder coating, aluminium rate) are copied from the Domal sheet and do not apply to uPVC. They are ignored.","Linked to the 90 series product on the assumption that 88 = 90 series. Confirm with him.","No GST in his sheet."]},
};
/** uPVC 82 series: built from the SAME rates and cutting rules as the uPVC 82 costing screen (the "recipe" document),
 *  so there is one source of truth. Sizes are cut from the outer frame (mm); profiles are costed by weight (no whole-bar rounding),
 *  and the selling price is cost + the profit margin from Settings. */
export function buildUpvc82(R:Record<string,number>,margin:number):Model{
 const L2=(id:string,name:string,qty:string,unit:string,rate:number):MLine=>({id,name,qty,unit,rate,gst:false});
 return{id:"upvc82",name:"uPVC 82 series 2.5 track sliding window",label:"uPVC 82 series",products:["p-12"],ref:[4,5],gstPct:0,addAgain:[],margin,src:"recipe",
  sizes:[[3,4],[4,5],[5,6],[6,7]],weights:{},
  vars:[["fh","Hm+"+R.frameAdd],["fw","Wm+"+R.frameAdd],["sh","fh-"+R.shDrop],["sw","(fw-"+R.wDed+")/2"],["bh","fh-"+R.beadH],["bw","(fw-"+R.beadW+")/2"],["bar",""+R.barLen]],
  lines:[
   L2("pr","Profiles (kg)",`((2*fh+2*fw)*${R.wFrame} + (4*sh+4*sw)*${R.wShut} + (4*bh+4*bw)*${R.wBead} + (2*sh+2*sw)*${R.wMesh} + 2*sh*${R.wInter})/bar`,"kg",R.pKg),
   L2("rub","Mesh rubber (kg)",`(2*sh+2*sw)/1000/${R.rubM}`,"kg",R.rubKg),
   L2("gl","Glass","A","sqft",R.glass),L2("mesh","Mesh (half the area)","A/2","sqft",R.mesh),
   L2("lock","Touch lock","1","pcs",R.lock),L2("bear","Bearings",""+R.bearN,"pcs",R.bear),L2("iron","Iron reinforcement",""+R.ironN,"pcs",R.iron),
   L2("scr","Screws",""+R.screwN,"pcs",R.screw),L2("sil","Silicone","1","window",R.sil),
   L2("fab","Fabrication","A","sqft",R.fab),L2("fit","Fitting","A","sqft",R.fit)],
  notes:["Rates and cutting rules come from the uPVC 82 costing screen: change them there.","Selling price = cost + the profit margin set in Settings ("+margin+"%).","Profiles are costed by weight, not rounded up to whole bars."]};
}
/** Defaults plus any rates or formulas edited on the Cost screen (saved in the settings table). */
export const resolveModels=(CM:any,RC?:Record<string,number>,margin=25):Record<string,Model>=>{
 const m:Record<string,Model>={...DEFAULT_MODELS,...(CM?.ov||{}),...(RC?{upvc82:buildUpvc82(RC,margin)}:{})};
 for(const k in m)if(m[k].settingsMargin)m[k]={...m[k],margin};   // these sheets give cost only: the profit margin comes from Settings
 return m;};
/** The calculator(s) linked to a product. The first one is the default; any others are offered as variants. */
export const variantsOf=(pid:string,M:Record<string,Model>)=>Object.values(M).filter(m=>m.products?.includes(pid));