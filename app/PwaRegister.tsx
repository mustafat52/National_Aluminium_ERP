"use client";
import {useEffect,useState} from "react";
export default function PwaRegister(){
 const[ev,setEv]=useState<any>(null),[done,setDone]=useState(false);
 useEffect(()=>{
  if("serviceWorker" in navigator&&process.env.NODE_ENV==="production")navigator.serviceWorker.register("/sw.js").catch(()=>{});
  const h=(e:any)=>{e.preventDefault();setEv(e);(window as any).__pwa=e;window.dispatchEvent(new Event("pwa-ready"))},d=()=>setDone(true);
  window.addEventListener("beforeinstallprompt",h);window.addEventListener("appinstalled",d);
  return()=>{window.removeEventListener("beforeinstallprompt",h);window.removeEventListener("appinstalled",d)}},[]);
 if(!ev||done)return null;
 return<button className="btn pwa" onClick={async()=>{ev.prompt();await ev.userChoice;setEv(null)}}>⬇ Install app</button>;
}