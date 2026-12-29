import {createHash} from "node:crypto";

// Explicit staging test account for CSV upload and manager review.
const uploader="cf7d80454b5b5c3cf57387d1186cf54867263e9a69299ffd546708026a8b2eb4";
export function stagingTarget(env:NodeJS.ProcessEnv=process.env){
  return env.VERCEL_ENV!=="production" && env.VERCEL_GIT_COMMIT_REF==="staging" &&
    (env.VERCEL_TARGET_ENV==="staging" || env.VERCEL_ENV==="preview");
}
export function canImport(email:string,env:NodeJS.ProcessEnv=process.env){
  const address=email.trim().toLowerCase();
  if(!address)return false;
  if(env.LEADS_IMPORTERS?.split(",").some(v=>v.trim().toLowerCase()===address))return true;
  return stagingTarget(env)&&createHash("sha256").update(address).digest("hex")===uploader;
}

export function canManageReports(email:string,env:NodeJS.ProcessEnv=process.env){
  const address=email.trim().toLowerCase();
  if(!address)return false;
  if(env.LEADS_MANAGERS?.split(",").some(v=>v.trim().toLowerCase()===address))return true;
  return stagingTarget(env)&&createHash("sha256").update(address).digest("hex")===uploader;
}
