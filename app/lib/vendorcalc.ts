/** A supplier bill is a row of the expense log. New fields (all optional, so older rows keep working):
 *  vid (vendor profile), bill (supplier's bill no.), due, items [{d,q,u,r}], pays [{id,amt,date,mode,ref,vno,note,rv}] */
export const r2=(n:number)=>Math.round(n*100)/100;
export const paidAmt=(x:any)=>x.pays&&x.pays.length?r2(x.pays.reduce((s:number,p:any)=>s+p.amt,0)):(x.paid?x.amt:0);
export const balOf=(x:any)=>r2((x.amt||0)-paidAmt(x));
