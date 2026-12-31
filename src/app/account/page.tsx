"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/brand-mark";
import { ArrowLeft, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, UserRound } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { saveCustomerIdentity } from "@/lib/customer-identity";

type Mode = "signin" | "signup" | "forgot" | "reset";
function accountRedirect(mode?: string) {
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return `${window.location.origin}${basePath}${mode ? `/account/?mode=${mode}` : "/"}`;
}
export default function AccountPage() {
  const [mode,setMode]=useState<Mode>("signin"),[name,setName]=useState(""),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[showPassword,setShowPassword]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState("");
  useEffect(()=>{
    const requested=new URLSearchParams(window.location.search).get("mode");
    if(requested==="reset"||requested==="signup"||requested==="signin")setMode(requested);
    let subscription:{unsubscribe:()=>void}|undefined;
    try {
      const {data}=getSupabaseBrowserClient().auth.onAuthStateChange((event)=>{
        if(event==="PASSWORD_RECOVERY"){
          setMode("reset");
          setMessage("");
          setError("");
        }
      });
      subscription=data.subscription;
    } catch {}
    return ()=>subscription?.unsubscribe();
  },[]);
  async function handleSubmit(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setMessage("");setError("");try{const supabase=getSupabaseBrowserClient();
    if(mode==="signup"){const {data,error:authError}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{full_name:name.trim()},emailRedirectTo:accountRedirect()}});if(authError)throw authError;
      if(data.session){saveCustomerIdentity(data.user);try{localStorage.setItem("jam-show-install-after-auth","1");}catch{}const basePath=process.env.NEXT_PUBLIC_BASE_PATH??"";window.location.assign(`${window.location.origin}${basePath}/profile/`);return;}setMessage("Your account has been created. Please check your email to confirm it, then sign in to continue.");
    }else if(mode==="signin"){const {data,error:authError}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(authError)throw authError;saveCustomerIdentity(data.user);const basePath=process.env.NEXT_PUBLIC_BASE_PATH??"";window.location.assign(`${window.location.origin}${basePath}/profile/`);return;
    }else if(mode==="forgot"){const {error:authError}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:accountRedirect("reset")});if(authError)throw authError;setMessage("If an account exists for that email, a password reset link will arrive shortly.");
    }else{const {error:authError}=await supabase.auth.updateUser({password});if(authError)throw authError;setMessage("Your password has been updated.");setPassword("");setMode("signin");}
  }catch(cause){setError(cause instanceof Error?cause.message:"We couldn't complete that request. Please try again.");}finally{setBusy(false);}}
  const titles:Record<Mode,string>={signin:"Welcome back.",signup:"Make it yours.",forgot:"Reset your password.",reset:"Choose a new password."};
  return <main className="app-shell inner-screen account-screen">
    <header className="screen-header"><Link href="/" className="screen-back" aria-label="Back to shopping"><ArrowLeft size={19}/></Link><div><BrandMark className="screen-brand-logo" /><h1>Your JAM account</h1></div></header>
    <>
      <section className="account-intro">
        <p className="eyebrow">{mode==="signup"?"YOUR PERSONAL SPACE":mode==="forgot"?"ACCOUNT RECOVERY":mode==="reset"?"SECURE PASSWORD UPDATE":"JAM MEMBER ACCESS"}</p><h2>{titles[mode]}</h2><p>{mode==="signup"?"Create your account and keep your details, favourites and orders together.":mode==="forgot"?"Enter your email and we'll send a secure reset link if an account exists.":mode==="reset"?"Your secure reset link has brought you here.":"Your personal edit, saved favourites and order history are waiting. Sign in to pick up where you left off."}</p>
      </section>
      <form className="account-form" onSubmit={handleSubmit}>
        {mode==="signup"&&<label className="account-field"><span>Full name</span><span className="account-input"><UserRound size={17}/><input autoComplete="name" value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" required/></span></label>}
        {mode!=="reset"&&<label className="account-field"><span>Email address</span><span className="account-input"><Mail size={17}/><input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required/></span></label>}
        {mode!=="forgot"&&<label className="account-field"><span>{mode==="reset"?"New password":"Password"}</span><span className="account-input"><LockKeyhole size={17}/><input type={showPassword?"text":"password"} autoComplete={mode==="signup"||mode==="reset"?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder={mode==="reset"?"Enter your new password":"At least 8 characters"} minLength={8} required/><button type="button" className="password-toggle" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?"Hide password":"Show password"}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>}
        {error&&<p className="account-feedback error" role="alert">{error}</p>}{message&&<p className="account-feedback success" role="status"><CheckCircle2 size={17}/>{message}</p>}
        <button className="account-submit" type="submit" disabled={busy}>{busy?"Please wait…":mode==="signup"?"Create my JAM account":mode==="forgot"?"Send reset link":mode==="reset"?"Update password":"Sign in"}</button>
      </form>
      <div className="account-links">
        {mode==="signin"&&<><button onClick={()=>{setMode("forgot");setMessage("");setError("");}}>Forgot password?</button><p>New to JAM? <button onClick={()=>{setMode("signup");setMessage("");setError("");}}>Create an account</button></p></>}
        {mode==="signup"&&<p>Already a JAM customer? <button onClick={()=>{setMode("signin");setMessage("");setError("");}}>Sign in</button></p>}
        {(mode==="forgot"||mode==="reset")&&<p><button onClick={()=>{setMode("signin");setMessage("");setError("");}}>Back to sign in</button></p>}
        </div>
      <p className="account-privacy">Your account is protected by JAM’s secure sign-in service.</p>
    </>
  </main>;
}
