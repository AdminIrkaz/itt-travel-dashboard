// Optional allowlist hardening (defense in depth on top of Supabase Auth).
export function emailAllowed(email: string, env: NodeJS.ProcessEnv = process.env): boolean {
  const list = (env.ALLOWED_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (list.length) return list.includes(email.toLowerCase());
  const domain = (env.ALLOWED_EMAIL_DOMAIN || "").trim().toLowerCase();
  if (domain) return email.toLowerCase().endsWith("@" + domain);
  return true; // no restriction configured -> any authenticated Supabase user
}
