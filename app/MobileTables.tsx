"use client";
import {useEffect} from "react";
// On phones, tables turn into stacked cards (CSS in globals.css). This labels each cell from its column header.
export default function MobileTables(){
 useEffect(()=>{
  const run=()=>document.querySelectorAll("table").forEach((t:any)=>{
   if(t.closest(".doc,.nq")||t.classList.contains("it")||t.classList.contains("nq-t"))return;
   const heads=Array.from(t.querySelectorAll("thead th")).map((h:any)=>h.textContent.trim());
   t.setAttribute("data-stack",heads.length?"1":"nohead");if(!heads.length)return;
   t.querySelectorAll("tbody tr").forEach((tr:any)=>{let c=0;Array.from(tr.children).forEach((td:any)=>{td.setAttribute("data-label",heads[c]||"");c+=td.colSpan||1})})});
  let f=0;const mo=new MutationObserver(()=>{cancelAnimationFrame(f);f=requestAnimationFrame(run)});
  run();mo.observe(document.body,{childList:true,subtree:true});return()=>mo.disconnect()},[]);
 return null;
}