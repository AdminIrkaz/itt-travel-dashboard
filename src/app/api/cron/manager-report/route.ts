import {runManagerReport} from "./run";

export const dynamic="force-dynamic";
export const maxDuration=60;

export async function GET(request:Request){
  return runManagerReport(request);
}
