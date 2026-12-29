// Cutting recipes: for each product, which profile pieces a window needs and how long each one is.
// Lengths are formulas of H and W (window size in mm) and of earlier named values in `vars`.  The optimizer is the same for every recipe.
// To add a product: add a builder below, list it in RECIPE_DEFS with the product's `recipe` code (the "recipe" field on the product).
import {evalExpr} from "./costmodel";
export type CutProfile={key:string;name:string;kg:number;rate:number;code?:string;desc?:string};            // kg = weight of ONE bar, rate = ₹ per kg
export type CutPart={profile:string;len:string;count:number;ang?:"45"|"90";pos?:"W"|"H"};                      // count = pieces per window
export type Glaze={name:string;code:string;w:string;h:string;count:number};
export type CutRecipe={id:string;name:string;match:string;barLen:number;profiles:CutProfile[];vars:[string,string][];parts:CutPart[];glaze?:Glaze[]};
export type Pc={len:number;lab:string;w:number};

/** uPVC 80 series 2.5 track sliding window (2 glass sashes + 1 mesh sash).
 *  Item codes, pieces, angles and positions follow the factory Production Report (page for W 907 x H 1259).
 *  The lengths are calibrated so that window comes out exactly as that report; the offsets are the "CUTTING:" settings on the costing screen. Check them against other sizes. */
const upvc82=(R:any):CutRecipe=>({id:"upvc82",name:"2.5 track uPVC 80 series sliding window",match:"upvc80-25t",barLen:R.barLen,
 profiles:[
  {key:"frame",name:"Outer frame",desc:"SLD 3T FRAME 99MM X 50MM",code:"99TLK",kg:R.wFrame,rate:R.pKg},
  {key:"shut",name:"Sash (glass + mesh)",desc:"SLIDING SASH 37MM X 66MM",code:"80TLDSB",kg:R.wShut,rate:R.pKg},
  {key:"bead",name:"Sash beading",desc:"SASH BEADING 20MM",code:"80DYB",kg:R.wBead,rate:R.pKg},
  {key:"inter",name:"Interlock",desc:"SLD INTERLOCK 39MM X 27MM",code:"80FG",kg:R.wInter,rate:R.pKg},
  {key:"rail",name:"Aluminium guide rail",desc:"ALUMINIUM GUIDE RAIL",code:"BD-AGR",kg:0,rate:0}],
 vars:[["fh","H+"+R.frameAdd],["fw","W+"+R.frameAdd],["sh","fh-"+R.cShH],["sw","(fw-"+R.cShW+")/2"],["bh","sh-"+R.cBd],["bw","sw-"+R.cBd],["ih","sh-"+R.cInt],["gr","W-"+R.cRail],["gh","sh-"+R.cGl],["gw","sw-"+R.cGl]],
 parts:([["frame","fw",2,"45","W"],["frame","fh",2,"45","H"],["shut","sw",6,"45","W"],["shut","sh",6,"45","H"],["bead","bw",6,"45","W"],["bead","bh",6,"45","H"],["inter","ih",3,"90","H"],["rail","gr",3,"90","W"]] as [string,string,number,"45"|"90","W"|"H"][]).map(([profile,len,count,ang,pos])=>({profile,len,count,ang,pos})),
 glaze:[{name:"5 MM CLEAR GLASS",code:"SG0001",w:"gw",h:"gh",count:2},{name:"NYLON-MESH",code:"MESH-NY",w:"gw",h:"gh",count:1}]});

export const RECIPE_DEFS:{match:string;build:(R:any)=>CutRecipe}[]=[{match:"upvc80-25t",build:upvc82}];
/** Product `recipe` codes that have a cutting recipe. */
export const CUT_MATCHES:string[]=RECIPE_DEFS.map(d=>d.match);
export const cutRecipes=(RC:any):CutRecipe[]=>RECIPE_DEFS.map(d=>d.build(RC));

/** The pieces to cut for a list of windows (h, w in mm; q = quantity). `al` = extra mm added to every piece (weld allowance). */
export function cutPieces(rec:CutRecipe,rows:{h:number;w:number;q:number}[],al:number){
 const o:Record<string,Pc[]>={};rec.profiles.forEach(p=>{o[p.key]=[]});
 rows.forEach((x,i)=>{if(!(x.h>0&&x.w>0&&x.q>0))return;
  const v:Record<string,number>={H:x.h,W:x.w};rec.vars.forEach(([k,e])=>{v[k]=evalExpr(e,v)});
  rec.parts.forEach(pt=>{const len=evalExpr(pt.len,v);if(len<=0)return;for(let j=0;j<pt.count*x.q;j++)o[pt.profile].push({len:len+al,lab:"W"+(i+1),w:i})})});
 return o;
}
export type FabRow={len:number;a1:string;a2:string;qty:number;pos:string};
export type FabProf={key:string;desc:string;code:string;rows:FabRow[]};
export type FabGlaze={desc:string;code:string;w:number;h:number;qty:number;pos:number};
/** One window as the factory report lists it: every profile piece with item code, length, cut angles, quantity and position, then the glazing. */
export function fabRows(rec:CutRecipe,x:{h:number;w:number;q:number}){
 const v:Record<string,number>={H:x.h,W:x.w};rec.vars.forEach(([k,e])=>{v[k]=evalExpr(e,v)});
 const prof:FabProf[]=[];
 rec.profiles.forEach(pf=>{const rows=rec.parts.filter(p=>p.profile===pf.key).map(p=>({len:Math.round(evalExpr(p.len,v)),a1:p.ang==="90"?"90°":"45°",a2:p.ang==="90"?"90°":"135°",qty:p.count*x.q,pos:p.pos||""}));
  if(rows.length)prof.push({key:pf.key,desc:pf.desc||pf.name,code:pf.code||"",rows})});
 let n=0;const glaze:FabGlaze[]=[];
 (rec.glaze||[]).forEach(g=>{for(let i=0;i<g.count;i++)glaze.push({desc:g.name,code:g.code,w:Math.round(evalExpr(g.w,v)),h:Math.round(evalExpr(g.h,v)),qty:x.q,pos:++n})});
 return{prof,glaze};
}

/** The cutting recipe a product uses: its own "cutting recipe" setting, else the older recipe code if that is one we can cut. */
export const cutCodeOf=(p:any):string=>!p?"":CUT_MATCHES.includes(p.cutrec||"")?p.cutrec:CUT_MATCHES.includes(p.recipe||"")?p.recipe:"";
