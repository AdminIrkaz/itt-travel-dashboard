import {createHash} from "node:crypto";
import type {Daily} from "./daily";
import type {summary} from "./report";

export type Snapshot={daily:Daily[];labels:Record<string,string>;result:ReturnType<typeof summary>};
export function fingerprint(date:string,end:string,report:Snapshot){
  if(!report.daily.length&&!report.result.entries.length)return "";
  return createHash("sha256").update(JSON.stringify([date,end,report])).digest("hex");
}
