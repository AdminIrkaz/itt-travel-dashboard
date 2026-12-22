import {getUser} from "@/lib/auth";
import {prisma} from "@/lib/prisma";
export default async function Access(){
  const user=await getUser();
  const member=user && await prisma.branchMember.findUnique({where:{userId:user.id}});
  return <main className="shell">
    <h1>Branch access</h1>
    {member?<a href="/">Return to your assigned branch</a>:<p>Ask HQ to check your account and assign your branch before opening the CRM.</p>}
    <form action="/auth/signout" method="post"><button className="btn">Sign out</button></form>
  </main>;
}
