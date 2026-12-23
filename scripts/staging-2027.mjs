import { PrismaClient } from "@prisma/client";
import {pathToFileURL} from "node:url";

const marker="SEEDED_DUMMY_2027_V1";
const project="dxncpqawcxgeoqjnqnrk";
export function samples(){
  return Array.from({length:12},(_,i)=>{
    const departureDate=new Date(Date.UTC(2027,i,i===11?26:10+i));
    const short=i%3===1;
    return {
      departureDate,returnDate:new Date(+departureDate+(short?8:11)*86400000),
      package:["12D10N","9D7N","PREMIUM"][i%3],sector:i%2?"MADINAH":"JEDDAH",
      flight:"DEMO-"+String(i+1).padStart(2,"0"),status:"DUMMY",
      targetE:30,targetB:4,targetFIT:0,
      achievedE:[0,6,12,17,24,30,10,28,18,22,29,8][i],achievedB:i===5?4:i%4,achievedFIT:0
    };
  });
}

export async function seedOnce(tx){
  await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtext(${marker}))`;
  if(await tx.auditLog.findFirst({where:{action:marker}}))return "already applied";
  const data=samples();
  const {count}=await tx.departure.createMany({data});
  const found=await tx.departure.count({where:{OR:data,deletedAt:null}});
  if(count!==12||found!==12)throw Error("Unexpected number of staging samples");
  await tx.auditLog.create({data:{action:marker,actorEmail:"system",detail:{message:"Added 12 dummy departures for 2027 · DEMO-01 to DEMO-12"}}});
  return "verified 12 dummy departures";
}

async function run(){
  if(process.env.VERCEL_GIT_COMMIT_REF!=="staging"||process.env.VERCEL_ENV==="production"||!process.env.VERCEL)return;
  const url=(process.env.DATABASE_URL||"").trim().replace(/^DATABASE_URL\s*=\s*/,"").replace(/^(["'])(.*)\1$/,"$2").trim();
  const db=new URL(url);
  if(!(db.hostname==="db."+project+".supabase.co"||
     (db.hostname.endsWith(".pooler.supabase.com")&&db.username==="postgres."+project)))throw Error("Staging database does not match expected project");
  const client=new PrismaClient({datasourceUrl:url});
  try{console.log("2027 schedule",await client.$transaction(seedOnce,{timeout:20000}))}
  finally{await client.$disconnect()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  run().catch(()=>{console.error("2027 staging sample verification failed. Check database target and connectivity.");process.exitCode=1});
}
