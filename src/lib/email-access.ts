function entries(value?:string){
  return (value??"").split(",").map(item=>item.trim().toLowerCase()).filter(Boolean);
}

export function emailAllowed(email:string,env:NodeJS.ProcessEnv=process.env,manager?:boolean){
  const address=email.trim().toLowerCase();
  if(!/^[^@\s,<>]+@[^@\s,<>]+$/.test(address))return false;
  const domain=address.split("@")[1];
  const individual=entries(env.ALLOWED_EMAILS);
  if(individual.length&&!individual.includes(address))return false;
  if(env.ALLOWED_EMAIL_DOMAINS?.trim()){
    if(!entries(env.ALLOWED_EMAIL_DOMAINS).includes(domain))return false;
    // A second corporate domain does not automatically enrol all its staff.
    if(domain==="irkaz.com"){
      return individual.includes(address)||entries(env.LEADS_MANAGERS).includes(address)||
        manager===true||entries(env.APPROVED_STAFF_EMAILS).includes(address);
    }
    return true;
  }
  // Legacy deployments give the individual list precedence over the single domain.
  const legacy=env.ALLOWED_EMAIL_DOMAIN?.trim().toLowerCase();
  return individual.length>0||!legacy||domain===legacy;
}
