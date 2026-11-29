"use client";
import {useEffect} from "react";
// Full-screen welcome: two glass sliding shutters open, then the name appears letter by letter.
export default function Welcome({name,onDone}:{name:string;onDone:()=>void}){
 useEffect(()=>{const t=setTimeout(onDone,4400),k=()=>onDone();window.addEventListener("keydown",k);return()=>{clearTimeout(t);window.removeEventListener("keydown",k)}},[onDone]);
 const L=(s:string,d:number)=>s.split("").map((c,i)=><span key={i} className="wl-ch" style={{animationDelay:(d+i*0.06)+"s"}}>{c===" "?"\u00A0":c}</span>);
 return<div className="wl" onClick={onDone}><div className="wl-pane l"/><div className="wl-pane r"/>
 <div className="wl-in"><div className="logo wl-logo"/><div className="wl-hi">{L("WELCOME",1.3)}</div><div className="wl-name">{L(name,1.75)}</div>
 <div className="wl-sub">National Glass &amp; Aluminium</div><div className="wl-bar"><i/></div><div className="wl-skip">Click anywhere to continue</div></div></div>;
}
