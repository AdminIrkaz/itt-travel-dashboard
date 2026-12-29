import type { ClientRow } from "./departures";

export type Cabin = "All" | "E" | "B" | "FIT";
type Seats = Pick<ClientRow,"te"|"tb"|"tf"|"ae"|"ab"|"af">;
export function salesMetrics(rows: Seats[], cabin: Cabin) {
  let target=0, achieved=0, watch=0;
  for(const r of rows) {
    const [t,a] = cabin==="E" ? [r.te,r.ae] : cabin==="B" ? [r.tb,r.ab] :
      cabin==="FIT" ? [r.tf,r.af] : [r.te+r.tb+r.tf,r.ae+r.ab+r.af];
    target+=t;
    achieved+=a;
    if(t>0 && 2*a<t) watch++;
  }
  return {target,achieved,watch,balance:target-achieved,percent:target?Math.round(100*achieved/target):null};
}
