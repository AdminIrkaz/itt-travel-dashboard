import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
import {pageAccess} from "@/lib/access";
import {getUser} from "@/lib/auth";
import {createSupabaseServerClient} from "@/lib/supabase/server";
import {displayName,profileData} from "@/lib/profile";
import Sidebar from "../Sidebar";
import ProfileForm from "./ProfileForm";
import "./profile.css";

async function save(_:string,form:FormData){
  "use server";
  const owner=await getUser();
  if(!owner)redirect("/login");
  const data=profileData(form);
  if(!data)return "Enter a display name and check the phone number.";
  const client=await createSupabaseServerClient();
  const {error}=await client.auth.updateUser({data});
  if(error)return "Unable to save your profile. Please try again.";
  revalidatePath("/reports");
  revalidatePath("/profile");
  return "Profile saved.";
}

export default async function Profile({searchParams}:{searchParams:Promise<{branch?:string}>}){
  const user=await pageAccess((await searchParams).branch);
  const client=await createSupabaseServerClient();
  const {data}=await client.auth.getUser();
  const meta=data.user?.user_metadata;
  return <div className="crm"><Sidebar scope={user} email={user.email} profile/>
    <main className="myProfile">
      <h1 className="reportHeading">My profile</h1>
      <ProfileForm email={user.email} name={displayName(meta?.crm_display_name)}
        phone={typeof meta?.crm_phone==="string"?meta.crm_phone:""} save={save}/>
    </main>
  </div>;
}
