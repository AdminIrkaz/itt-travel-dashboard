import SalesMetrics from "./SalesMetrics";
import Sidebar from "./Sidebar";
import {pageAccess,roster} from "@/lib/access";
import {branches} from "@/lib/branches";

import Script from "next/script";

import { MARKUP } from "./_markup";

export const dynamic = "force-dynamic";

export default async function DashboardPage({searchParams}:{searchParams:Promise<{branch?:string}>}) {
  const user=await pageAccess((await searchParams).branch);
  return (
    <div className="crm">
      <Sidebar scope={user} email={user.email}/>
      <div id="authInfo" data-branch={user.branch} data-label={branches[user.branch]} data-role={user.role} data-email={user.email} data-staff={JSON.stringify(await roster(user))} style={{ display: "none" }} />
      <div dangerouslySetInnerHTML={{ __html: MARKUP }} />
      <SalesMetrics/>
      <Script src="/dashboard.js?v=branch1" strategy="afterInteractive" />
    </div>
  );
}
