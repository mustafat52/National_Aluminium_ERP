// Recipe engine: every product is a list of parts. Rules come from the client's "Product & Work List" sheet.
// Lengths are measured from the OUTER FRAME size (size + frameAdd). Inputs in inches, outputs in mm.
// TODO(client): confirm deductions are taken from the frame size, and the glass-width rule (Batch 2 questions).
export type Part={n:string;pr:string;d:"H"|"W";add?:number;div?:number;q:number;note?:string};
export type Recipe={id:string;name:string;frameAdd:number;parts:Part[];glass:{ah:number;aw:number;div?:number;q:number}};
const mk=(id:string,name:string,fa:number,shAdd:number,shW:{add?:number;div?:number},glass:Recipe["glass"],extra:Part[]=[]):Recipe=>({id,name,frameAdd:fa,glass,parts:[
 {n:"Outer frame height",pr:"frame",d:"H",q:2},{n:"Outer frame width",pr:"frame",d:"W",q:2},
 {n:"Shutter vertical",pr:"shutter",d:"H",add:shAdd,q:4,note:"2 plain + 2 interlock"},{n:"Shutter horizontal",pr:"shutter",d:"W",...shW,q:4},...extra]});
const ych:Part[]=[{n:"Y channel height",pr:"ychannel",d:"H",add:-0.125,q:2},{n:"Y channel width",pr:"ychannel",d:"W",add:-0.125,q:2},
 {n:"Grill height",pr:"grill",d:"H",add:-1,q:1,note:"quantity not given in sheet"},{n:"Grill width",pr:"grill",d:"W",add:-1,q:1,note:"quantity not given in sheet"}];
const mesh=(a:number,w:{add?:number;div?:number},q:number):Part[]=>[{n:"Mesh shutter vertical",pr:"mesh",d:"H",add:a,q:2},{n:"Mesh shutter horizontal",pr:"mesh",d:"W",...w,q}];
export const RECIPES:Recipe[]=[
 mk("alu-2t","Normal 2 track 2 shutter sliding",0,-0.875,{add:-6,div:2},{ah:-4.25,aw:-5,div:2,q:2}),
 mk("alu-2t-fm","Normal 2 track with outside fixed flymesh",0,-0.875,{add:-6,div:2},{ah:-4.25,aw:-5,div:2,q:2},ych),
 mk("alu-3t","Normal 3 track sliding",0,-0.875,{add:-6,div:2},{ah:-4.25,aw:-5,div:2,q:2},mesh(0.875,{add:-6,div:2},1)),
 mk("dom-2t","2 track Domal/Delux sliding",0,-2.625,{div:2},{ah:-5,aw:-5,div:2,q:2}),
 mk("dom-3t","3 track Domal/Delux sliding",0,-2.625,{div:2},{ah:-5,aw:-5,div:2,q:2},mesh(-2.625,{div:2},2)),
 mk("upvc60-2t","2 track UPVC 60 series sliding",0.25,-2.625,{div:2},{ah:-6.125,aw:-7,div:2,q:2}),
 mk("upvc80-25t","2.5 track UPVC 80 series sliding",0.25,-2.625,{div:2},{ah:-6.125,aw:-7,div:2,q:2},mesh(-2.625,{div:2},2)),
];
const MM=25.4;
export function cutList(r:Recipe,wIn:number,hIn:number,qty:number){
 const fh=hIn+r.frameAdd,fw=wIn+r.frameAdd,g=r.glass;
 return{parts:r.parts.map(p=>({...p,len:((p.d==="H"?fh:fw)+(p.add||0))/(p.div||1)*MM,qty:p.q*qty})),
  glass:{h:(fh+g.ah)*MM,w:(fw+g.aw)/(g.div||1)*MM,qty:g.q*qty}};
}
