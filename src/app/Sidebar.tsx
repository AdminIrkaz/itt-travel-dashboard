import {branches,codes,type Scope} from "@/lib/branches";
import React from "react";
import "./crm.css";

const links = [
  ["dashboard","Departures","M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z"],
  ["reports","Leads Report","M3 3v18h18 M8 16v-5 M13 16V5 M18 16V8"],
  ["deleted","Deleted trips","M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7"],
  ["profile","My profile","M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 8 0 0 1 16 0"],
  ["audit","Audit trail","M3 4v6h6 M3 10a9 9 0 1 1 1 7 M12 7v5l3 2"]
];

export default function Sidebar({overview=false,scope,email,profile=false,report=false}:{overview?:boolean;scope:Scope;email:string;profile?:boolean;report?:boolean}) {
  const query="?branch="+scope.branch;
  return <aside className="crmSide">
    <header><img src="/irkaz-logo.png" alt=""/><div>Irkaz Travel<small>Sales CRM</small></div></header>
    <details className="branchMenu">
      <summary>{branches[scope.branch]}<small>{scope.role==="HQ"?"HQ · Switch branch":scope.role==="MANAGER"?"Branch manager":"Staff"}</small></summary>
      {scope.role==="HQ"?<>
        {codes.map(code=><a key={code} href={(report?"/reports":profile?"/profile":"/")+"?branch="+code}>{branches[code]}</a>)}
        <a href={"/branches"+query}>Branch overview</a>
      </>:<small>Contact HQ for a transfer.</small>}
    </details>
    <nav aria-label="Sales workspace">{links.map(([key,label,path])=>
      <a key={key} data-view={key} href={key==="profile"?"/profile"+query:key==="reports"?"/reports"+query:"/"+query+"#"+key}
        aria-current={!overview&&key===(profile?"profile":report?"reports":"dashboard")?"page":undefined}>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d={path}/></svg>{label}
      </a>)}</nav>
    <form action="/auth/signout" method="post"><small>{email}</small><button>Sign out</button></form>
  </aside>;
}
