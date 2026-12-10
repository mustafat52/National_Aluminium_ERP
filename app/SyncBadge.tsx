"use client";
import {useEffect} from "react";
import {sb} from "./lib/supabase";
import {useSync} from "./lib/sync";
/** Small save-status line in the sidebar. Warns before the tab is closed while anything is unsaved. */
export default function SyncBadge(){
 const s=useSync();
 useEffect(()=>{const h=(e:BeforeUnloadEvent)=>{if(s.pending||s.failed){e.preventDefault();e.returnValue=""}};window.addEventListener("beforeunload",h);return()=>window.removeEventListener("beforeunload",h)},[s.pending,s.failed]);
 if(!sb)return<div className="syncb">Saved in this browser only</div>;
 if(s.failed)return<div className="syncb bad">⚠ Not saved yet ({s.failed}). Retrying… Do not close this page.</div>;
 if(s.pending)return<div className="syncb">Saving…</div>;
 return<div className="syncb ok">✓ All changes saved</div>;
}
