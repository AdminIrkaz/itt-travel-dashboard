export function displayName(value:unknown) {
  if(typeof value!=="string")return "";
  const clean=value.trim().replace(/\s+/g," ");
  return clean.length<=70 && !/[\x00-\x1f\x7f]/.test(clean)?clean:"";
}

export function profileData(form:FormData) {
  const name=displayName(form.get("name"));
  const phone=String(form.get("phone")??"").trim();
  if(!name || (phone && !/^[+\d() .-]{6,24}$/.test(phone)))return null;
  return {crm_display_name:name,crm_phone:phone};
}
