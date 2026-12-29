"use client";
import React,{useActionState,useState} from "react";

export default function ProfileForm(props:{name:string;phone:string;email:string;save:(s:string,f:FormData)=>Promise<string>}){
  const [message,action,pending]=useActionState(props.save,"");
  const [name,setName]=useState(props.name);
  const [phone,setPhone]=useState(props.phone);
  const [dirty,setDirty]=useState(false);
  return <form action={action} onSubmit={()=>setDirty(false)} onChange={()=>setDirty(true)}>
    <header><b>{(name.trim()||props.email).slice(0,1).toUpperCase()}</b>
      <div><strong>{name||"Your account"}</strong><small>{props.email}</small></div></header>
    <label>Display name<input autoComplete="name" required name="name" maxLength={70} value={name}
      disabled={pending} onChange={e=>setName(e.target.value)}/></label>
    <p>This name appears on current and past Leads Reports. Your sign-in email stays the same.</p>
    <label>Contact number (optional)<input type="tel" autoComplete="tel" name="phone" value={phone}
      minLength={6} maxLength={24} disabled={pending} onChange={e=>setPhone(e.target.value)}/></label>
    <footer><button className="btn primary" disabled={pending}>{pending?"Saving…":"Save changes"}</button>
      <span role="status">{!dirty&&!pending&&message}</span></footer>
  </form>;
}
