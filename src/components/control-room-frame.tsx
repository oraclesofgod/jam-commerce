"use client";
import {ReactNode,useEffect,useState} from "react";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {ArrowLeft,LayoutDashboard,Package,Users,ClipboardList,Boxes,Megaphone,Store,Settings,ShieldCheck,LoaderCircle,Award,AlertTriangle,UserCog} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";
import BrandMark from "@/components/brand-mark";
import type {User} from "@supabase/supabase-js";

const nav=[
 {label:"Overview",href:"/control-room/overview/",Icon:LayoutDashboard},
 {label:"Products",href:"/control-room/",Icon:Package},
 {label:"Customers",href:"/control-room/customers/",Icon:Users},
 {label:"Orders",href:"/control-room/orders/",Icon:ClipboardList},
 {label:"Inventory",href:"/control-room/inventory/",Icon:Boxes},
 {label:"Operations",href:"/control-room/operations/",Icon:AlertTriangle},
 {label:"Marketing",href:"/control-room/marketing/",Icon:Megaphone},
 {label:"Rewards",href:"/control-room/rewards/",Icon:Award},
 {label:"Storefront",href:"/control-room/storefront/",Icon:Store},
 {label:"Settings",href:"/control-room/settings/",Icon:Settings},
 {label:"Team",href:"/control-room/team/",Icon:UserCog,ownerOnly:true},
 {label:"Team",href:"/control-room/team/",Icon:UserCog,ownerOnly:true},
];
export default function ControlRoomFrame({title,subtitle,children}:{title:string;subtitle:string;children:ReactNode}){
 const pathname=usePathname();
 const [user,setUser]=useState<User|null>(null),[allowed,setAllowed]=useState(false),[role,setRole]=useState<string|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{let alive=true;async function check(){try{const supabase=getSupabaseBrowserClient();const {data,error:sessionError}=await supabase.auth.getSession();if(sessionError)throw sessionError;const current=data.session?.user??null;if(!alive)return;setUser(current);if(current){const {data:membership,error:membershipError}=await supabase.from("admin_users").select("role").eq("user_id",current.id).maybeSingle();if(membershipError)throw membershipError;if(alive){setAllowed(!!membership);setRole(membership?.role??null);}}}catch(cause){if(alive)setError(cause instanceof Error?cause.message:"Unable to verify Control Room access.");}finally{if(alive)setLoading(false);}}void check();return()=>{alive=false;};},[]);
 if(loading)return <main className="control-room"><div className="control-loading"><LoaderCircle className="spin" size={24}/>Securing JAM Control Room…</div></main>;
 if(!user||!allowed)return <main className="control-room"><header className="control-top"><Link href="/profile/"><ArrowLeft size={18}/> Your space</Link><span className="control-top-brand"><BrandMark /><span>CONTROL ROOM</span></span></header><section className="control-gate"><ShieldCheck size={35}/><p className="eyebrow">PRIVATE BUSINESS WORKSPACE</p><h1>{!user?"Sign in to continue.":"Owner access required."}</h1><p>{error||(!user?"The Control Room is reserved for authorised JAM team members.":"This account does not have a JAM management role.")}</p><Link href="/account/">Continue to JAM account</Link></section></main>;
 return <main className={`control-room control-ecosystem${title === "Products" ? " has-product-summary" : ""}`}><header className="control-top"><Link href="/profile/"><ArrowLeft size={18}/> Storefront</Link><span className="control-top-brand"><BrandMark /><span>JAM / CONTROL ROOM</span></span><span className="control-user">{user.email}</span></header><section className="control-workspace"><div className="control-module-heading"><div><p className="eyebrow">JAM / BUSINESS OPERATIONS</p><h1>{title}<span>.</span></h1><p>{subtitle}</p></div><span className="control-live"><i/> Connected workspace</span></div>{children}</section><nav className="control-dock" aria-label="Control Room navigation">{nav.filter(item=>!item.ownerOnly||role==="owner").map(({label,href,Icon})=><Link key={href} href={href} className={pathname===href?"active":""}><Icon size={21} strokeWidth={1.8}/><span>{label}</span></Link>)}</nav></main>;
}
