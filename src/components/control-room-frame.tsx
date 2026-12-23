"use client";
import {ReactNode,useEffect,useState} from "react";
import Link from "next/link";
import {ArrowLeft,LayoutDashboard,Package,Users,ClipboardList,Boxes,Megaphone,Store,Settings,ShieldCheck,LoaderCircle} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";
import type {User} from "@supabase/supabase-js";

const nav=[
 {label:"Overview",href:"/control-room/overview/",Icon:LayoutDashboard},
 {label:"Products",href:"/control-room/",Icon:Package},
 {label:"Customers",href:"/control-room/customers/",Icon:Users},
 {label:"Orders",href:"/control-room/orders/",Icon:ClipboardList},
 {label:"Inventory",href:"/control-room/inventory/",Icon:Boxes},
 {label:"Marketing",href:"/control-room/marketing/",Icon:Megaphone},
 {label:"Storefront",href:"/control-room/storefront/",Icon:Store},
 {label:"Settings",href:"/control-room/settings/",Icon:Settings},
];
export default function ControlRoomFrame({title,subtitle,children}:{title:string;subtitle:string;children:ReactNode}){
 const [user,setUser]=useState<User|null>(null),[allowed,setAllowed]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{let alive=true;async function check(){try{const supabase=getSupabaseBrowserClient();const {data,error:sessionError}=await supabase.auth.getSession();if(sessionError)throw sessionError;const current=data.session?.user??null;if(!alive)return;setUser(current);if(current){const {data:membership,error:membershipError}=await supabase.from("admin_users").select("role").eq("user_id",current.id).maybeSingle();if(membershipError)throw membershipError;if(alive)setAllowed(!!membership);}}catch(cause){if(alive)setError(cause instanceof Error?cause.message:"Unable to verify Control Room access.");}finally{if(alive)setLoading(false);}}void check();return()=>{alive=false;};},[]);
 if(loading)return <main className="control-room"><div className="control-loading"><LoaderCircle className="spin" size={24}/>Securing JAM Control Room…</div></main>;
 if(!user||!allowed)return <main className="control-room"><header className="control-top"><Link href="/profile/"><ArrowLeft size={18}/> Your space</Link><span>JAM / CONTROL ROOM</span></header><section className="control-gate"><ShieldCheck size={35}/><p className="eyebrow">PRIVATE BUSINESS WORKSPACE</p><h1>{!user?"Sign in to continue.":"Owner access required."}</h1><p>{error||(!user?"The Control Room is reserved for authorised JAM team members.":"This account does not have a JAM management role.")}</p><Link href="/account/">Continue to JAM account</Link></section></main>;
 return <main className="control-room control-ecosystem"><header className="control-top"><Link href="/profile/"><ArrowLeft size={18}/> Storefront</Link><span>JAM / CONTROL ROOM</span><span className="control-user">{user.email}</span></header><div className="control-ecosystem-layout"><aside className="control-sidebar"><div className="control-brand"><span>JAM</span><small>BUSINESS OPERATIONS</small></div><nav aria-label="Control Room modules">{nav.map(({label,href,Icon})=><Link key={href} href={href} className={href===("/control-room/"+(typeof window!=="undefined"?window.location.pathname.split("/")[2]||"": "")+"/")?"active":""}><Icon size={17}/>{label}</Link>)}</nav><div className="control-sidebar-foot"><ShieldCheck size={16}/> Private workspace</div></aside><section className="control-workspace"><div className="control-module-heading"><div><p className="eyebrow">JAM / BUSINESS OPERATIONS</p><h1>{title}<span>.</span></h1><p>{subtitle}</p></div><span className="control-live"><i/> Connected workspace</span></div>{children}</section></div></main>;
}
