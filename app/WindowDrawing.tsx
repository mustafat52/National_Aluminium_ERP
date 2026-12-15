"use client";
import {useMemo} from "react";
import {drawingSvg,stripSvg,WinSpec} from "./lib/winlayout";
/** A window drawn from its size and layout (mm). `id` must be unique per drawing on a page. */
export default function WinDraw({spec,id,strip,max}:{spec:WinSpec;id:string;strip?:boolean;max?:number}){
 const key=JSON.stringify(spec);
 const d=useMemo(()=>drawingSvg(spec,id),[key,id]);
 return<div style={{maxWidth:Math.min(max||d.w,d.w)+"px",margin:"0 auto"}}><div className="wdr" style={{lineHeight:0}} dangerouslySetInnerHTML={{__html:d.svg}}/>
  {strip&&<div style={{lineHeight:0,marginTop:6}} dangerouslySetInnerHTML={{__html:stripSvg(spec.lay)}}/>}
  <style>{`.wdr svg{width:100%;height:auto;display:block}`}</style></div>;
}
