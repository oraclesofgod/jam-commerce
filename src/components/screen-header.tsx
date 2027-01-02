"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {ArrowLeft,ShoppingBag,UserRound} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";
import BrandMark from "@/components/brand-mark";
import {readCustomerIdentity} from "@/lib/customer-identity";
import {createProfileAvatarUrl} from "@/lib/profile-avatar";

export default function ScreenHeader({title,back=false,backHref="/",showAccount=true}:{title:string;back?:boolean;backHref?:string;showAccount?:boolean}){
 const [avatar,setAvatar]=useState(()=>readCustomerIdentity()?.avatarPreview||"");
 const [signedIn,setSignedIn]=useState(()=>Boolean(readCustomerIdentity()));
 const [accountReady,setAccountReady]=useState(false);
 useEffect(()=>{
  let alive=true;
  const cachedIdentity=readCustomerIdentity();
  if(cachedIdentity){
   setSignedIn(true);
   if(cachedIdentity.avatarPreview)setAvatar(cachedIdentity.avatarPreview);
   if(cachedIdentity.avatar){
    try{
     const cachedClient=getSupabaseBrowserClient();
     void createProfileAvatarUrl(cachedClient,cachedIdentity.avatar).then(url=>{if(alive&&url)setAvatar(url);}).catch(()=>{});
    }catch{}
   }
  }
  let supabase:ReturnType<typeof getSupabaseBrowserClient>;
  try{supabase=getSupabaseBrowserClient();}catch{
   if(!cachedIdentity)setSignedIn(false);
   setAccountReady(true);
   return()=>{alive=false;};
  }
  const applyUser=(user:import("@supabase/supabase-js").User|null)=>{
   if(!alive)return;
   if(!user){setSignedIn(Boolean(readCustomerIdentity()));setAccountReady(true);return;}
   setSignedIn(true);
   const currentIdentity=readCustomerIdentity();
   const avatarPath=typeof user.user_metadata?.avatar_url==="string"&&user.user_metadata.avatar_url?user.user_metadata.avatar_url:currentIdentity?.avatar||"";
   if(currentIdentity?.userId!==user.id&&!avatarPath)setAvatar("");
   void (async()=>{
    let path:unknown=avatarPath;
    if(!path){
     const {data:profile}=await supabase.from("customer_profiles").select("avatar_path").eq("id",user.id).maybeSingle();
     path=profile?.avatar_path;
    }
    const url=await createProfileAvatarUrl(supabase,path);
    if(alive&&url)setAvatar(url);
    else if(alive&&!currentIdentity?.avatarPreview)setAvatar("");
   })().catch(()=>{});
   setAccountReady(true);
  };
  const {data:listener}=supabase.auth.onAuthStateChange((event,session)=>{
   if(event==="SIGNED_OUT"){setSignedIn(false);setAvatar("");setAccountReady(true);return;}
   if(event==="INITIAL_SESSION"&&!session?.user&&cachedIdentity){setSignedIn(true);setAccountReady(true);return;}
   applyUser(session?.user??null);
  });
  supabase.auth.getSession().then(({data,error})=>{if(error)throw error;applyUser(data.session?.user??null);}).catch(()=>{
   if(alive){if(!cachedIdentity)setSignedIn(false);setAccountReady(true);}
  });
  return()=>{alive=false;listener.subscription.unsubscribe();};
 },[]);
 return <header className="screen-header">
  {back?<Link href={backHref} className="screen-back" aria-label="Back"><ArrowLeft size={19}/></Link>:showAccount?(signedIn?<Link href="/profile/" className="screen-account-link screen-account-avatar" aria-label="Your account">{avatar?<img src={avatar} alt="Your profile" className="screen-avatar-image" style={{objectFit:"cover",objectPosition:"center",width:"100%",height:"100%",minWidth:0,minHeight:0,maxWidth:"100%",maxHeight:"100%"}}/>:<UserRound size={20}/>}</Link>:accountReady?<Link href="/account/" className="screen-account-signin"><UserRound size={17}/><span>Sign in</span></Link>:<span className="screen-account-link screen-account-avatar" aria-hidden="true" />):null}
  <div><BrandMark className="screen-brand-logo"/><h1>{title}</h1></div>
  <Link href="/bag/" className="screen-action" aria-label="Shopping bag" title="Shopping bag"><ShoppingBag size={18}/></Link>
 </header>;
}
