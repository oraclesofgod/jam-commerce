"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {useEffect,useState} from "react";
import {Home,Search,Heart,UserRound} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";
const items=[{href:"/",label:"Home",Icon:Home},{href:"/catalog/",label:"Catalog",Icon:Search},{href:"/favorites/",label:"Favorites",Icon:Heart}];
export default function AppNavigation(){
 const path=usePathname(); const [signedIn,setSignedIn]=useState(false);
 useEffect(()=>{let alive=true;try{const supabase=getSupabaseBrowserClient();supabase.auth.getSession().then(({data})=>{if(alive)setSignedIn(Boolean(data.session));});const {data}=supabase.auth.onAuthStateChange((_event,session)=>{if(alive)setSignedIn(Boolean(session));});return()=>{alive=false;data.subscription.unsubscribe();};}catch{return()=>{alive=false;};}},[]);
 const profileHref=signedIn?"/profile/":"/account/";
 return <nav className="bottom-nav" aria-label="Main navigation">{items.map(({href,label,Icon})=><Link key={href} className={path===href?"nav-item selected":"nav-item"} href={href}><Icon size={21}/><span>{label}</span></Link>)}<Link className={path==="/profile/"||path==="/account/"?"nav-item selected":"nav-item"} href={profileHref}><UserRound size={21}/><span>Profile</span></Link></nav>;
}
