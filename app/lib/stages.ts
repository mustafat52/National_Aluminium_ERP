/** Production stages. Cutting and fabrication are one stage ("Cutting / Fabrication").
 *  Orders saved before this change are converted once, automatically (migrateOrder). */
export const STAGES=["Confirmed","Measurement","Cutting / Fabrication","Glazing","QC","Ready","Dispatched","Delivered","Installed","Handed over"];
/** the stages of one item (window) */
export const IS=["Pending","Cutting / Fabrication","Glazing","QC","Ready","Dispatched","Installed"];
/** order stage that follows from the least advanced item */
export const MAP=[1,2,3,4,5,6,8];
export const ITEM_LAST=6;   // Installed
export const ORDER_LAST=9;  // Handed over
const OLD_ITEM=[0,1,1,2,3,4,5,6];
const OLD_ORDER=[0,1,2,2,3,4,5,6,7,8,9];
export const migrateOrder=(o:any)=>o.sv>=2?o:{...o,sv:2,stage:OLD_ORDER[o.stage||0]??(o.stage||0),ist:(o.ist||[]).map((v:number)=>OLD_ITEM[v]??v)};
