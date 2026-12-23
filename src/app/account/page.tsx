"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Camera, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, UserRound, Sparkles } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import PwaInstallCard from "@/components/pwa-install-card";

type Mode = "choice" | "signin" | "signup" | "forgot" | "reset";
const AVATAR_KEY = "jam-profile-avatar";
function accountRedirect(mode?: string) {
  const basePath = process.env.NODE_ENV === "production" ? "/jam-commerce" : "";
  return `${window.location.origin}${basePath}/account/${mode ? `?mode=${mode}` : ""}`;
}
function resizeAvatar(file: File): Promise<string> {
  return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(new Error("We couldn't read that image."));reader.onload=()=>{const image=new Image();image.onerror=()=>reject(new Error("Please choose a valid image."));image.onload=()=>{const canvas=document.createElement("canvas");const scale=Math.min(1,512/Math.max(image.width,image.height));canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);const ctx=canvas.getContext("2d");if(!ctx){reject(new Error("Image preview is unavailable."));return;}ctx.drawImage(image,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL("image/jpeg",.82));};image.src=String(reader.result);};reader.readAsDataURL(file);});
}
export default function AccountPage() {
  const [mode,setMode]=useState<Mode>("choice"),[name,setName]=useState(""),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[showPassword,setShowPassword]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState(""),[avatar,setAvatar]=useState("");
  const fileRef=useRef<HTMLInputElement>(null);
  useEffect(()=>{const requested=new URLSearchParams(window.location.search).get("mode");if(requested==="reset"||requested==="signup")setMode(requested);try{setAvatar(localStorage.getItem(AVATAR_KEY)||"");}catch{}},[]);
  async function chooseAvatar(file?:File){if(!file)return;if(!file.type.startsWith("image/")){setError("Choose an image file to continue.");return;}if(file.size>8*1024*1024){setError("Please choose an image smaller than 8 MB.");return;}try{setAvatar(await resizeAvatar(file));setError("");}catch(cause){setError(cause instanceof Error?cause.message:"Unable to prepare that image.");}}
  async function handleSubmit(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setMessage("");setError("");try{const supabase=getSupabaseBrowserClient();
    if(mode==="signup"){const {data,error:authError}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{full_name:name.trim()},emailRedirectTo:accountRedirect()}});if(authError)throw authError;if(avatar){try{localStorage.setItem(AVATAR_KEY,avatar);}catch{}}
      if(data.session){if(avatar)await supabase.auth.updateUser({data:{avatar_url:avatar}});window.location.assign(accountRedirect());return;}setMessage("Your account is ready. Confirm your email, then sign in on this device to finish setting up your profile photo.");
    }else if(mode==="signin"){const {data,error:authError}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(authError)throw authError;if(avatar)try{localStorage.setItem(AVATAR_KEY,avatar);}catch{};window.location.assign(accountRedirect());return;
    }else if(mode==="forgot"){const {error:authError}=await supabase.auth.resetPasswordForEmail(email.trim(),{redirectTo:accountRedirect("reset")});if(authError)throw authError;setMessage("If an account exists for that email, a password reset link will arrive shortly.");
    }else{const {error:authError}=await supabase.auth.updateUser({password});if(authError)throw authError;setMessage("Your password has been updated.");setPassword("");setMode("signin");}
  }catch(cause){setError(cause instanceof Error?cause.message:"We couldn't complete that request. Please try again.");}finally{setBusy(false);}}
  const titles:Record<Exclude<Mode,"choice">,string>={signin:"Welcome back.",signup:"Make it yours.",forgot:"Reset your password.",reset:"Choose a new password."};
  return <main className="app-shell inner-screen account-screen">
    <header className="screen-header"><Link href="/" className="screen-back" aria-label="Back to shopping"><ArrowLeft size={19}/></Link><div><p className="eyebrow">JOMI’S AURA & MART</p><h1>Your JAM account</h1></div></header>
    {mode==="choice"? <section className="account-choice">
      <div className="account-choice-mark"><Sparkles size={22}/></div><p className="eyebrow">A MORE PERSONAL JAM</p><h2>How would you like to shop?</h2><p>Come in, explore, and enjoy the collection. Choose the experience that feels right.</p>
      <button className="account-choice-card account-choice-primary" onClick={()=>setMode("signup")}><span><strong>I'm here to stay</strong><small>Create an account, save your details and keep your favourites close.</small></span><b>Join JAM <span>↗</span></b></button>
      <PwaInstallCard />
      <button className="account-choice-card" onClick={()=>setMode("signin")}><span><strong>I already have an account</strong><small>Pick up right where you left off.</small></span><b>Sign in <span>↗</span></b></button>
      <Link href="/catalog/" className="guest-entry">I’m just browsing — continue as a guest <span>→</span></Link>
      <p className="account-privacy">No account is needed to explore the JAM collection.</p>
    </section>:<>
      <section className="account-intro">
        {mode==="signup"&&<button type="button" className="avatar-upload" onClick={()=>fileRef.current?.click()} aria-label="Upload your profile photo">{avatar?<img src={avatar} alt="Profile preview"/>:<span className="avatar-upload-placeholder"><UserRound size={34}/></span>}<span className="avatar-camera"><Camera size={16}/></span></button>}
        {mode==="signup"&&<input ref={fileRef} className="avatar-file-input" type="file" accept="image/*" onChange={e=>chooseAvatar(e.target.files?.[0])}/>}
        <p className="eyebrow">{mode==="signup"?"YOUR PERSONAL SPACE":"WELCOME BACK TO JAM"}</p><h2>{titles[mode]}</h2><p>{mode==="signup"?"Add a photo and a few details. Your JAM space will be ready in moments.":mode==="forgot"?"Enter your email and we'll send a secure reset link if an account exists.":mode==="reset"?"Your secure reset link has brought you here.":"Sign in to access your personal JAM space."}</p>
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
        <button onClick={()=>setMode("choice")}>Back to shopping choices</button>
      </div>
      <p className="account-privacy">Your account is protected by JAM’s secure sign-in service.</p>
    </>}
  </main>;
}
