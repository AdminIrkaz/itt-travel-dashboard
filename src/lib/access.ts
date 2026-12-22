import {getUser} from "./auth";
import {prisma} from "./prisma";
import {resolveScope,type Scope} from "./branches";
import {redirect} from "next/navigation";

export async function access(requested:unknown){
  const user=await getUser();
  if(!user)return null;
  const member=await prisma.branchMember.findUnique({where:{userId:user.id}});
  const scope=resolveScope(member,requested);
  return scope?{...user,...scope}:null;
}

export async function pageAccess(branch:unknown){
  const user=await access(branch);
  if(!user)redirect("/access");
  return user;
}

export async function roster(user:Scope & {email:string}){
  const self=user.email.toLowerCase();
  if(user.role==="STAFF")return [self];
  const rows=await prisma.$queryRaw<{email:string}[]>`
    SELECT lower(u.email) AS email FROM auth.users u
    JOIN public."BranchMember" m ON u.id=m."userId"
    WHERE m.branch=${user.branch} AND u.deleted_at IS NULL
      AND u.email_confirmed_at IS NOT NULL AND u.email IS NOT NULL
      AND (u.banned_until IS NULL OR u.banned_until<now())
    ORDER BY lower(u.email)`;
  return rows.map(r=>r.email);
}
