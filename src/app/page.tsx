import SalesMetrics from "./SalesMetrics";
import Sidebar from "./Sidebar";
import { staffEmails } from "@/lib/credit";
import { redirect } from "next/navigation";
import Script from "next/script";
import { getUser } from "@/lib/auth";
import { MARKUP } from "./_markup";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getUser();
  if (!user) redirect("/login");
  return (
    <div className="crm">
      <Sidebar email={user.email}/>
      <div id="authInfo" data-email={user.email} data-staff={JSON.stringify(staffEmails(user.email))} style={{ display: "none" }} />
      <div dangerouslySetInnerHTML={{ __html: MARKUP }} />
      <SalesMetrics/>
      <Script src="/dashboard.js?v=schedule-2026-2027" strategy="afterInteractive" />
    </div>
  );
}
