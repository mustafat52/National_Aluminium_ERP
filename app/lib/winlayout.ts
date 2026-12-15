// Window drawings for quotations, job cards and (later) cutting.
// A drawing is built from the window's own size and layout, so it always shows the right dimensions.
// Sizes passed in here are in MILLIMETRES.  The output is a plain SVG string (no libraries), safe to print.
export type Lay="fixed"|"slider"|"casement";
export type WinSpec={lay:Lay;W:number;H:number;panels?:number;mesh?:boolean;bf?:number;hinge?:"L"|"R";toughened?:boolean;frame?:string};
export const LAYOUTS:{id:Lay;label:string}[]=[{id:"fixed",label:"Fixed glass"},{id:"slider",label:"Sliding"},{id:"casement",label:"Openable (casement)"}];

/** Best guess of the layout from a product name; the user can always change it on the quotation line. */
export function defLay(name:string):Lay{
 const n=(name||"").toLowerCase();
 if(/sliding|slider|wardrobe/.test(n))return"slider";
 if(/casement|openable|door/.test(n))return"casement";
 return"fixed";
}
/** Sliding windows with a mesh shutter: 3 track, 2.5 track, or anything that says mesh. */
export const defMesh=(name:string)=>/mesh|3[- ]track|2\.5 track/i.test(name||"");

const r0=(n:number)=>String(Math.round(n));
let seq=0;

/** The drawing, as an SVG string. `id` keeps gradient/pattern names unique when several drawings share a page. */
export function drawingSvg(sp:WinSpec,id?:string):{svg:string;w:number;h:number}{
 const uid=id||"w"+(++seq);
 const W=Math.max(1,sp.W||1),H=Math.max(1,sp.H||1);
 const panels=Math.min(3,Math.max(1,Math.round(sp.panels||2)));
 const slider=sp.lay==="slider",two=slider&&panels>1;
 const MAXW=220,MAXH=172,L=62,T=10,R=32,B=two?50:36;
 const s=Math.min(MAXW/W,MAXH/H),dw=W*s,dh=H*s,X0=L,Y0=T;
 const fc=sp.frame||"#5a3b26",sc="#7d583a",ink="#2a1a0f";
 const ft=Math.min(8,Math.max(4,Math.min(dw,dh)*0.05)),sw=Math.max(2.5,ft*0.6);
 const ix=X0+ft,iy=Y0+ft,iw=dw-2*ft,ih=dh-2*ft;
 const GL="url(#g"+uid+")",MS="url(#m"+uid+")";
 let o=`<defs><linearGradient id="g${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6f7fd"/><stop offset="1" stop-color="#8fd0ea"/></linearGradient>`
  +`<pattern id="m${uid}" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#cfe9f1"/><path d="M0 0L4 4M4 0L0 4" stroke="#4d6570" stroke-width=".7"/></pattern></defs>`;
 const tag=(x:number,y:number,t:string)=>`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(t.length*4.4+5).toFixed(1)}" height="9" fill="#fff" stroke="#444" stroke-width=".5"/><text x="${(x+2.5).toFixed(1)}" y="${(y+7).toFixed(1)}" font-size="6.5" fill="#111">${t}</text>`;
 const circ=(cx:number,cy:number,n:number|string,plus=false)=>(plus?`<path d="M${(cx-11).toFixed(1)} ${cy.toFixed(1)}H${(cx+11).toFixed(1)}M${cx.toFixed(1)} ${(cy-11).toFixed(1)}V${(cy+11).toFixed(1)}" stroke="#666" stroke-width=".5"/>`:"")
  +`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6.5" fill="#fff" stroke="#333" stroke-width=".8"/><text x="${cx.toFixed(1)}" y="${(cy+3).toFixed(1)}" font-size="8" text-anchor="middle" fill="#111">${n}</text>`;
 const pane=(x:number,y:number,w:number,h:number,fill:string)=>`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(1,w).toFixed(1)}" height="${Math.max(1,h).toFixed(1)}" fill="${fill}" stroke="#2f4a57" stroke-width=".8"/>`;
 const bar=(x:number,y:number,w:number,h:number)=>`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="#111"/>`;

 // frame
 o+=`<rect x="${X0}" y="${Y0}" width="${dw.toFixed(1)}" height="${dh.toFixed(1)}" fill="${fc}" stroke="${ink}" stroke-width="1"/>`;

 // optional fixed pane under a transom (bottom fixed)
 let uy=iy,uh=ih,sy=0,bf=0;
 if(sp.bf&&sp.bf>0&&sp.bf<H*0.8){const y=Y0+dh-sp.bf*s;if(y-ft/2-iy>14&&iy+ih-(y+ft/2)>14){bf=sp.bf;sy=y;uh=y-ft/2-iy}}
 let n=0;
 // upper area
 if(sp.lay==="fixed"){o+=pane(ix,uy,iw,uh,GL)+circ(ix+iw/2,uy+uh/2,++n,true)}
 else if(slider){
  const ov=sw*0.6,pw=(iw+(panels-1)*ov)/panels;
  for(let i=0;i<panels;i++){const px=ix+i*(pw-ov),isMesh=!!sp.mesh&&i===0;
   o+=`<rect x="${px.toFixed(1)}" y="${uy.toFixed(1)}" width="${pw.toFixed(1)}" height="${uh.toFixed(1)}" fill="${sc}" stroke="${ink}" stroke-width=".6"/>`
    +pane(px+sw,uy+sw,pw-2*sw,uh-2*sw,isMesh?MS:GL);
   if(isMesh)o+=tag(px+sw+2,uy+sw+2,"M");
   else{o+=circ(px+pw/2,uy+uh/2,++n);if(n===1)o+=tag(px+sw+2,uy+sw+2,"S1")}}
  // sliding arrow on the last panel, pointing at the others, plus handle marks
  const lx=ix+(panels-1)*(pw-ov),ay=uy+uh*0.62;
  o+=`<path d="M${(lx+pw*0.7).toFixed(1)} ${ay.toFixed(1)}H${(lx+pw*0.3).toFixed(1)}" stroke="#333" stroke-width="1"/><path d="M${(lx+pw*0.3).toFixed(1)} ${ay.toFixed(1)}l5 -3v6z" fill="#333"/>`;
  const hh=Math.min(16,uh*0.12);o+=bar(lx+sw*0.3,uy+uh/2-hh/2,2.4,hh);if(panels>1)o+=bar(ix+sw*0.3,uy+uh/2-hh/2,2.4,hh);
 } else { // casement
  const hl=sp.hinge!=="R",xh=hl?ix+sw:ix+iw-sw,xo=hl?ix+iw-sw:ix+sw,my=uy+uh/2;
  o+=`<rect x="${ix.toFixed(1)}" y="${uy.toFixed(1)}" width="${iw.toFixed(1)}" height="${uh.toFixed(1)}" fill="${sc}" stroke="${ink}" stroke-width=".6"/>`+pane(ix+sw,uy+sw,iw-2*sw,uh-2*sw,GL);
  o+=`<path d="M${xh.toFixed(1)} ${(uy+sw).toFixed(1)}L${xo.toFixed(1)} ${my.toFixed(1)}L${xh.toFixed(1)} ${(uy+uh-sw).toFixed(1)}" fill="none" stroke="#444" stroke-width=".7" stroke-dasharray="3 2"/>`;
  const hh=Math.min(16,uh*0.12);o+=bar(hl?xo-1.6:xo-0.8,my-hh/2,2.4,hh);
  o+=circ(ix+iw/2,uy+uh*0.38,++n);
  o+=`<rect x="${(ix+iw/2-10).toFixed(1)}" y="${(my+uh*0.1).toFixed(1)}" width="20" height="9" fill="#fff" stroke="#444" stroke-width=".5"/><text x="${(ix+iw/2).toFixed(1)}" y="${(my+uh*0.1+7).toFixed(1)}" font-size="6.5" text-anchor="middle" fill="#111">OUT</text>`;
  o+=tag(ix+sw+2,uy+sw+2,"S1");
 }
 // transom and bottom fixed pane
 if(bf){o+=`<rect x="${ix.toFixed(1)}" y="${(sy-ft/2).toFixed(1)}" width="${iw.toFixed(1)}" height="${ft.toFixed(1)}" fill="${fc}" stroke="${ink}" stroke-width=".6"/>`
  +pane(ix,sy+ft/2,iw,iy+ih-(sy+ft/2),GL)+circ(ix+iw/2,(sy+ft/2+iy+ih)/2,++n,true)+tag(ix+iw-16,sy-ft/2-10,"T1")}
 o+=tag(ix+iw-16,iy+ih-11,"F1");
 if(sp.toughened)o+=`<rect x="${(X0+dw+5).toFixed(1)}" y="${(Y0+dh-11).toFixed(1)}" width="16" height="10" fill="#fff" stroke="#444" stroke-width=".5"/><text x="${(X0+dw+13).toFixed(1)}" y="${(Y0+dh-3.5).toFixed(1)}" font-size="6.5" text-anchor="middle" fill="#111">TN</text>`;

 // dimension lines
 const lc="#222";
 const dimH=(xa:number,xb:number,y:number,label:string,from:number)=>`<path d="M${xa.toFixed(1)} ${from.toFixed(1)}V${(y+3).toFixed(1)}M${xb.toFixed(1)} ${from.toFixed(1)}V${(y+3).toFixed(1)}" stroke="#888" stroke-width=".5"/>`
  +`<path d="M${xa.toFixed(1)} ${y.toFixed(1)}H${xb.toFixed(1)}M${(xa-3).toFixed(1)} ${(y+3).toFixed(1)}l6 -6M${(xb-3).toFixed(1)} ${(y+3).toFixed(1)}l6 -6" stroke="${lc}" stroke-width=".8"/>`
  +`<text x="${((xa+xb)/2).toFixed(1)}" y="${(y-3).toFixed(1)}" font-size="9.5" text-anchor="middle" fill="#111">${label}</text>`;
 const dimV=(ya:number,yb:number,x:number,label:string,from:number)=>`<path d="M${from.toFixed(1)} ${ya.toFixed(1)}H${(x-3).toFixed(1)}M${from.toFixed(1)} ${yb.toFixed(1)}H${(x-3).toFixed(1)}" stroke="#888" stroke-width=".5"/>`
  +`<path d="M${x.toFixed(1)} ${ya.toFixed(1)}V${yb.toFixed(1)}M${(x-3).toFixed(1)} ${(ya+3).toFixed(1)}l6 -6M${(x-3).toFixed(1)} ${(yb+3).toFixed(1)}l6 -6" stroke="${lc}" stroke-width=".8"/>`
  +`<text transform="translate(${(x-4).toFixed(1)} ${((ya+yb)/2).toFixed(1)}) rotate(-90)" font-size="9.5" text-anchor="middle" fill="#111">${label}</text>`;
 const bot=Y0+dh;
 let rowY=bot+16;
 if(two){for(let i=0;i<panels;i++)o+=dimH(X0+i*dw/panels,X0+(i+1)*dw/panels,rowY,r0(W/panels),bot);rowY+=18}
 o+=dimH(X0,X0+dw,rowY,r0(W),two?rowY-18:bot);
 if(bf){o+=dimV(Y0,sy,X0-20,r0(H-bf),X0)+dimV(sy,bot,X0-20,r0(bf),X0)+dimV(Y0,bot,X0-42,r0(H),X0-20)}
 else o+=dimV(Y0,bot,X0-22,r0(H),X0);
 const Wt=Math.ceil(L+dw+R),Ht=Math.ceil(T+dh+B);
 return{w:Wt,h:Ht,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Wt} ${Ht}" width="${Wt}" height="${Ht}" font-family="Arial,Helvetica,sans-serif">${o}</svg>`};
}

/** The small plan-view strip shown under the drawing. */
export function stripSvg(lay:Lay):string{
 const w=lay==="fixed"?90:160;
 return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 20" width="${w}" height="20"><rect x="1" y="3" width="${w-2}" height="14" fill="#fff" stroke="#555" stroke-width=".7"/>`
  +(lay==="slider"?`<path d="M1 8H${w-1}M1 12H${w-1}" stroke="#999" stroke-width=".6"/><rect x="1" y="14" width="${Math.round(w*0.62)}" height="3" fill="#111"/>`
  :lay==="casement"?`<path d="M1 10H${w-1}" stroke="#999" stroke-width=".6"/><rect x="1" y="14" width="${Math.round(w*0.4)}" height="3" fill="#111"/>`
  :`<rect x="1" y="14" width="${w-2}" height="3" fill="#111"/>`)+`</svg>`;
}
