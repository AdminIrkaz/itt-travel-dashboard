import {createHash} from "node:crypto";

// Cron has no year field. Only accept the requested Malaysia date and allow
// for delayed invocation within Vercel's one-hour delivery window.
const start=Date.parse("2026-12-30T15:30:00+08:00");
export function earlyWindow(now:Date){
  return +now>=start && +now<start+3600000;
}

// Pin the approved distribution without publishing inboxes in this public repo.
// Never fall back to the manager directory for the extra run.
export function approvedInboxes(addresses:string[]|null){
  return addresses?.length===3 && createHash("sha256").update([...addresses].sort().join(",")).digest("hex")===
    "36237a61324f8e03cf2b5055cefc674df87b515fa8cfaf75d55464f9f644c2ad";
}
