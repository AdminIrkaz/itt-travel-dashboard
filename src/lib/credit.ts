type Counts = { achievedE: number; achievedB: number; achievedFIT: number };

export function staffEmails(actor: string, manager=false) {
  const list = process.env.ACHIEVED_STAFF_EMAILS?.trim() || process.env.ALLOWED_EMAILS || "";
  const emails = list.split(",").map(s => s.trim().toLowerCase())
    .filter(s => /^[^\s@<>"']+@[^\s@<>"']+$/.test(s));
  if(manager)emails.push(actor.trim().toLowerCase());
  return emails.length ? [...new Set(emails)].sort() : [actor.toLowerCase()];
}

export function creditFor(next: Counts, previous: Counts | null, selected: unknown, actor: string, manager=false) {
  const fields = ["achievedE", "achievedB", "achievedFIT"] as const;
  if (!fields.some(k => next[k] > (previous?.[k] ?? 0))) return null;
  if(manager && (selected==null||selected===""))return actor.trim().toLowerCase();
  if (typeof selected !== "string" || !staffEmails(actor,manager).includes(selected)) {
    throw new Error("Select a staff email for the Achieved increase.");
  }
  return selected;
}
