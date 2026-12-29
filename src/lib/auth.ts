import {canManageReports} from "./import-access";
import { emailAllowed } from "./email-access";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AppUser = { id: string; email: string };

export async function getUser(): Promise<AppUser | null> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !user.email) return null;
  if (!emailAllowed(user.email,process.env,canManageReports(user.email))) return null;
  return { id: user.id, email: user.email };
}
