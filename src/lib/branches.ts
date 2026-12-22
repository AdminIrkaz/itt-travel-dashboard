export const branches={BGS:"Bangsar",AOR:"Alor Setar",JHB:"Johor Bahru"} as const;
export type Branch=keyof typeof branches;
export const codes=Object.keys(branches) as Branch[];
export type Role="STAFF"|"MANAGER"|"HQ";
export type Scope={branch:Branch;role:Role;home:Branch};
export function isBranch(value:unknown):value is Branch{
  return typeof value==="string" && Object.hasOwn(branches,value);
}
export function resolveScope(member:{branch:string;role:string}|null,requested:unknown):Scope|null{
  if(!member || !isBranch(member.branch))return null;
  const {branch:home,role}=member;
  if(role!=="HQ"&&role!=="MANAGER"&&role!=="STAFF")return null;
  const branch=requested??home;
  if(!isBranch(branch)||(role!=="HQ"&&home!==branch))return null;
  return {branch,role,home};
}
