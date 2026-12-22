import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {pageAccess} from "@/lib/access";
import {branches,codes,isBranch} from "@/lib/branches";
import {prisma} from "@/lib/prisma";
import {salesMetrics} from "@/lib/metrics";
import {toClient} from "@/lib/departures";
import Sidebar from "../Sidebar";

async function assign(form:FormData){
  "use server";
  const user=await pageAccess(null);
  if(user.role!=="HQ")redirect("/access");
  const branch=form.get("branch"), role=form.get("role"), userId=form.get("userId");
  if(!isBranch(branch)||typeof userId!=="string"||userId===user.id||
    !["STAFF","MANAGER","NONE"].includes(String(role)))redirect("/branches?error=1");
  await prisma.$transaction(async tx=>{
    const current=await tx.branchMember.findUnique({where:{userId}});
    if(current?.role==="HQ")throw new Error("Protected HQ account");
    if(role==="NONE"){
      if(!current)return;
      await tx.branchMember.delete({where:{userId}});
    }else{
      const data={branch,role:String(role)};
      await tx.branchMember.upsert({where:{userId},create:{userId,...data},update:data});
    }
    await tx.auditLog.create({data:{
      actorEmail:user.email,action:"ACCESS",branch:role==="NONE"?current!.branch:branch,
      detail:{message:"Account "+userId+" · "+(current?.branch??"Unassigned")+" → "+
        (role==="NONE"?"Unassigned":branch+" "+role)}
    }});
  },{isolationLevel:"Serializable"});
  revalidatePath("/branches");
  redirect("/branches?saved=1");
}

export default async function Overview({searchParams}:{searchParams:Promise<{branch?:string;saved?:string;error?:string}>}){
  const params=await searchParams;
  const user=await pageAccess(params.branch);
  if(user.role!=="HQ")redirect("/access");
  const rows=await prisma.departure.findMany({where:{branch:{in:codes},deletedAt:null}});
  const people=await prisma.$queryRaw<{id:string;email:string;branch:string|null;role:string|null}[]>`
    SELECT u.id::text,u.email,m.branch,m.role FROM auth.users u
    LEFT JOIN public."BranchMember" m ON u.id=m."userId"
    WHERE u.email IS NOT NULL AND u.email_confirmed_at IS NOT NULL AND u.deleted_at IS NULL
    ORDER BY lower(u.email)`;
  const unassigned=await prisma.departure.count({where:{branch:null}});
  const totals=salesMetrics(rows.map(toClient),"All");
  return <div className="crm"><Sidebar scope={user} email={user.email} overview/>
    <main className="shell branchAdmin">
      <h1 className="reportHeading">Branch overview</h1>
      <p>All branches · {totals.achieved} achieved across {rows.length} active departures</p>
      {unassigned>0&&<p role="status">{unassigned} unassigned departure records excluded pending review.</p>}
      <section>{codes.map(code=>{
        const trips=rows.filter(r=>r.branch===code);
        const m=salesMetrics(trips.map(toClient),"All");
        return <article key={code}><h2>{branches[code]}</h2>
          <strong>{m.achieved} / {m.target}</strong> seats
          <p>{trips.length} departures · {people.filter(p=>p.branch===code).length} accounts</p>
          <a href={"/?branch="+code}>Departures</a> · <a href={"/reports?branch="+code}>Leads Report</a>
        </article>;
      })}</section>
      <h2>Staff assignments</h2>
      <p>Assign confirmed accounts to one home branch. Managers can credit colleagues within their branch. Transfers keep past sales in their original branch.</p>
      {params.saved&&<p role="status">Assignment saved.</p>}
      {params.error&&<p role="alert">Check the selected branch and role.</p>}
      {people.map(person=><form key={person.id} action={assign}>
        <strong>{person.email}</strong>
        {person.role==="HQ"?<span>HQ · {person.branch}</span>:<>
          <input type="hidden" name="userId" value={person.id}/>
          <select aria-label={"Branch for "+person.email} name="branch" defaultValue={person.branch||user.branch}>
            {codes.map(c=><option key={c} value={c}>{branches[c]}</option>)}
          </select>
          <select aria-label={"Role for "+person.email} name="role" defaultValue={person.role||"NONE"}>
            <option value="NONE">No access</option><option value="STAFF">Staff</option><option value="MANAGER">Manager</option>
          </select>
          <button className="btn primary">Save</button>
        </>}
      </form>)}
    </main>
  </div>;
}
