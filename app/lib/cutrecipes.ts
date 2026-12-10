// Cutting recipes: for each product, which profile pieces a window needs and how long each one is.
// Lengths are formulas of H and W (window size in mm) and of earlier named values in `vars`.  The optimizer is the same for every recipe.
// To add a product: add a builder below, list it in RECIPE_DEFS with the product's `recipe` code (the "recipe" field on the product).
import {evalExpr} from "./costmodel";
export type CutProfile={key:string;name:string;kg:number;rate:number};            // kg = weight of ONE bar, rate = ₹ per kg
export type CutPart={profile:string;len:string;count:number};                      // count = pieces per window
export type CutRecipe={id:string;name:string;match:string;barLen:number;profiles:CutProfile[];vars:[string,string][];parts:CutPart[]};
export type Pc={len:number;lab:string;w:number};

/** uPVC 82 series 2.5 track sliding window. Built from the SAME numbers as the uPVC 82 costing screen (the "recipe" settings document). */
const upvc82=(R:any):CutRecipe=>({id:"upvc82",name:"2.5 track uPVC 82 series sliding window",match:"upvc80-25t",barLen:R.barLen,
 profiles:([["frame","Outer frame","wFrame"],["shut","Glass shutter","wShut"],["bead","Glass bead","wBead"],["mesh","Mesh shutter","wMesh"],["inter","Interlock","wInter"]] as [string,string,string][]).map(([key,name,wk])=>({key,name,kg:R[wk],rate:R.pKg})),
 vars:[["fh","H+"+R.frameAdd],["fw","W+"+R.frameAdd],["sh","fh-"+R.shDrop],["sw","(fw-"+R.wDed+")/2"],["bh","fh-"+R.beadH],["bw","(fw-"+R.beadW+")/2"]],
 parts:([["frame","fh",2],["frame","fw",2],["shut","sh",4],["shut","sw",4],["bead","bh",4],["bead","bw",4],["mesh","sh",2],["mesh","sw",2],["inter","sh",2]] as [string,string,number][]).map(([profile,len,count])=>({profile,len,count}))});

export const RECIPE_DEFS:{match:string;build:(R:any)=>CutRecipe}[]=[{match:"upvc80-25t",build:upvc82}];
/** Product `recipe` codes that have a cutting recipe. */
export const CUT_MATCHES:string[]=RECIPE_DEFS.map(d=>d.match);
export const cutRecipes=(RC:any):CutRecipe[]=>RECIPE_DEFS.map(d=>d.build(RC));

/** The pieces to cut for a list of windows (h, w in mm; q = quantity). `al` = extra mm added to every piece (weld allowance). */
export function cutPieces(rec:CutRecipe,rows:{h:number;w:number;q:number}[],al:number){
 const o:Record<string,Pc[]>={};rec.profiles.forEach(p=>{o[p.key]=[]});
 rows.forEach((x,i)=>{if(!(x.h>0&&x.w>0&&x.q>0))return;
  const v:Record<string,number>={H:x.h,W:x.w};rec.vars.forEach(([k,e])=>{v[k]=evalExpr(e,v)});
  rec.parts.forEach(pt=>{const len=evalExpr(pt.len,v);for(let j=0;j<pt.count*x.q;j++)o[pt.profile].push({len:len+al,lab:"W"+(i+1),w:i})})});
 return o;
}