import { canManageReports } from "@/lib/import-access";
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
  const manager=canManageReports(user.email);
  return (
    <div className="crm">
      <Sidebar email={user.email}/>
      <div id="authInfo" data-email={user.email} data-manager={String(manager)} data-staff={JSON.stringify(staffEmails(user.email,manager))} style={{ display: "none" }} />
      <div dangerouslySetInnerHTML={{ __html: MARKUP }} />
      <SalesMetrics/>
      <Script src="/dashboard.js?v=manager-credit" strategy="afterInteractive" />
    </div>
  );
}
