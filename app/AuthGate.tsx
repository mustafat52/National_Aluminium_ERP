"use client";
import {useCallback,useEffect,useState} from "react";
import {sb} from "./lib/supabase";
import Welcome from "./Welcome";
import {logEvent} from "./lib/activity";
const NAMES=["Hakimuddin Bhai","Ali Asgar Bhai","Huzefa Bhai","Taha Bhai"];
const Brand=()=><div className="brand" style={{borderColor:"#c3cfd4"}}><div className="logo"/><div><b style={{color:"#11181c"}}>National Glass</b><small>&amp; Aluminium</small></div></div>;
export default function AuthGate({children}:{children:React.ReactNode}){
 const[s,setS]=useState<any>(undefined),[own,setOwn]=useState<boolean|null>(null),[nm,setNm]=useState(""),[wl,setWl]=useState(false),[du,setDu]=useState<string|null|undefined>(undefined);
 const[e,setE]=useState(""),[p,setP]=useState(""),[m,setM]=useState(""),[b,setB]=useState(false);
 useEffect(()=>{if(!sb){setDu(sessionStorage.getItem("ng_user"));return}sb.auth.getSession().then(({data})=>setS(data.session));const{data}=sb.auth.onAuthStateChange((_,x)=>setS(x));return()=>data.subscription.unsubscribe()},[]);
 useEffect(()=>{if(!sb)return;if(!s){setOwn(null);setNm("");return}
  sb.rpc("is_owner").then(async({data}:any)=>{setOwn(!!data);if(!data)return;
   const r:any=await sb!.from("owners").select("name").ilike("email",s.user.email).maybeSingle();
   const nmv=r.data?.name||s.user.email.split("@")[0];sessionStorage.setItem("ng_me",nmv);setNm(nmv);const first=!sessionStorage.getItem("ng_w_"+s.user.id);if(first)logEvent("signed in","","session");setWl(first)})},[s]);
 const key=s?"ng_w_"+s.user.id:"ng_w_demo";
 const done=useCallback(()=>{sessionStorage.setItem(key,"1");setWl(false)},[key]);
 const outBtn=(label:string,fn:()=>void)=><button className="usr" onClick={()=>confirm("Sign out?")&&fn()}><span className="av">{label.slice(0,1).toUpperCase()}</span><span>{label}<small>Click to sign out</small></span></button>;
 if(!sb){ // demo mode: no database, pick a name
  if(du===undefined)return null;
  if(!du)return<div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr)",placeItems:"center",minHeight:"100vh",padding:16}}><div className="card" style={{width:"min(380px,100%)"}}><Brand/><h3>Who is signing in?</h3>
   {NAMES.map(n=><button key={n} className="btn g" style={{width:"100%",marginBottom:10}} onClick={()=>{sessionStorage.setItem("ng_user",n);sessionStorage.setItem("ng_me",n);setDu(n);setWl(true);logEvent("signed in","","session")}}>{n}</button>)}</div></div>;
  return<>{children}{wl&&<Welcome name={du} onDone={done}/>}{outBtn(du,()=>{logEvent("signed out","","session");sessionStorage.removeItem("ng_user");sessionStorage.removeItem("ng_firm_chosen");setDu(null)})}</>;
 }
 if(s===undefined)return<div style={{padding:40}}>Loading…</div>;
 if(s&&own&&nm)return<>{children}{wl&&<Welcome name={nm} onDone={done}/>}{outBtn(nm,()=>{sessionStorage.removeItem(key);sessionStorage.removeItem("ng_firm_chosen");logEvent("signed out","","session").finally(()=>sb!.auth.signOut())})}</>;
 if(s&&own===false)return<div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr)",placeItems:"center",minHeight:"100vh",padding:16}}><div className="card" style={{width:"min(380px,100%)"}}><h3>Not an owner account</h3><p className="spec">{s.user.email} is not on the owners list. Ask the administrator to add it.</p>{outBtn(s.user.email,()=>{sessionStorage.removeItem("ng_firm_chosen");sb!.auth.signOut()})}</div></div>;
 if(s)return<div style={{padding:40}}>Checking access…</div>;
 return<div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr)",placeItems:"center",minHeight:"100vh",padding:16}}><div className="card" style={{width:"min(380px,100%)"}}><Brand/>
 <label>Email</label><input type="email" value={e} onChange={x=>setE(x.target.value)}/><br/><br/><label>Password</label><input type="password" value={p} onChange={x=>setP(x.target.value)}/><br/>
 {m&&<p style={{color:"#b3382c"}}>{m}</p>}<br/>
 <button className="btn" disabled={b} style={{width:"100%"}} onClick={async()=>{setB(true);setM("");const{error}=await sb!.auth.signInWithPassword({email:e,password:p});if(error)setM(error.message);setB(false)}}>Sign in</button></div></div>;
}