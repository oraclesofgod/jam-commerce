"use client";
import {ReactNode,useEffect,useState} from "react";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {ArrowLeft,LayoutDashboard,Package,Users,ClipboardList,Boxes,Megaphone,Store,Settings,ShieldCheck,LoaderCircle,AlertTriangle,UserCog,Gift} from "lucide-react";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";
import BrandMark from "@/components/brand-mark";
import type {User} from "@supabase/supabase-js";

const nav=[
 {label:"Overview",href:"/control-room/overview/",Icon:LayoutDashboard,permission:"overview"},
 {label:"Products",href:"/control-room/",Icon:Package,permission:"inventory"},
 {label:"Customers",href:"/control-room/customers/",Icon:Users,permission:"customers"},
 {label:"Orders",href:"/control-room/orders/",Icon:ClipboardList,permission:"orders"},
 {label:"Inventory",href:"/control-room/inventory/",Icon:Boxes,permission:"inventory"},
 {label:"Operations",href:"/control-room/operations/",Icon:AlertTriangle,permission:"operations"},
 {label:"Marketing",href:"/control-room/marketing/",Icon:Megaphone,permission:"marketing"},
 {label:"Rewards",href:"/control-room/rewards/",Icon:Gift,permission:"rewards"},
 {label:"Storefront",href:"/control-room/storefront/",Icon:Store,permission:"storefront"},
 {label:"Settings",href:"/control-room/settings/",Icon:Settings,permission:"settings"},
 {label:"Team",href:"/control-room/team/",Icon:UserCog,ownerOnly:true},
];
export default function ControlRoomFrame({title,subtitle,children}:{title:string;subtitle:string;children:ReactNode}){
 const pathname=usePathname();
 const [user,setUser]=useState<User|null>(null),[allowed,setAllowed]=useState(false),[role,setRole]=useState<string|null>(null),[permissions,setPermissions]=useState<string[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{let alive=true;async function check(){try{const supabase=getSupabaseBrowserClient();const {data,error:sessionError}=await supabase.auth.getSession();if(sessionError)throw sessionError;const current=data.session?.user??null;if(!alive)return;setUser(current);if(current){const {data:membership,error:membershipError}=await supabase.from("admin_users").select("role,permissions").eq("user_id",current.id).maybeSingle();if(membershipError)throw membershipError;if(alive){setAllowed(!!membership);setRole(membership?.role??null);setPermissions(Array.isArray(membership?.permissions)?membership.permissions:[]);}}}catch(cause){if(alive)setError(cause instanceof Error?cause.message:"Unable to verify Control Room access.");}finally{if(alive)setLoading(false);}}void check();return()=>{alive=false;};},[]);
 const normalizedPath=pathname.endsWith("/")?pathname:pathname+"/";
 const currentNav=nav.find(item=>normalizedPath===item.href||(item.href!=="/control-room/"&&normalizedPath.startsWith(item.href)));
 const requiredPermission=currentNav&&"permission" in currentNav&&typeof currentNav.permission==="string"?currentNav.permission:null;
 const canAccess=role==="owner"||Boolean(requiredPermission&&permissions.includes(requiredPermission));
 if(loading)return <main className="control-room"><div className="control-loading"><LoaderCircle className="spin" size={24}/>Securing JAM Control Room…</div></main>;
 if(!user||!allowed)return <main className="control-room"><header className="control-top"><Link href="/profile/"><ArrowLeft size={18}/> Your space</Link><span className="control-top-brand"><BrandMark/><span>CONTROL ROOM</span></span></header><section className="control-gate"><ShieldCheck size={35}/><p className="eyebrow">PRIVATE BUSINESS WORKSPACE</p><h1>{!user?"Sign in to continue.":"Access restricted."}</h1><p>{error||(!user?"The Control Room is reserved for authorised JAM team members.":"This account does not have a JAM management role.")}</p><Link href="/account/">Continue to JAM account</Link></section></main>;
 if(!canAccess)return <main className="control-room"><header className="control-top"><Link href="/profile/"><ArrowLeft size={18}/> Your space</Link><span className="control-top-brand"><BrandMark/><span>JAM / CONTROL ROOM</span></span><span className="control-user">{user.email}</span></header><section className="control-gate"><ShieldCheck size={35}/><p className="eyebrow">STAFF PERMISSIONS</p><h1>Access not assigned.</h1><p>Your JAM owner has not granted this account permission to open this area.</p><Link href="/profile/">Return to your account</Link></section></main>;
 return <main className={`control-room control-ecosystem${title==="Products"?" has-product-summary":""}`}><header className="control-top"><Link href="/profile/"><ArrowLeft size={18}/> Storefront</Link><span className="control-top-brand"><BrandMark/><span>JAM / CONTROL ROOM</span></span><span className="control-user">{user.email}</span>{role==="owner"&&<Link href="/control-room/team/" className="control-team-shortcut"><UserCog size={16}/>Team access</Link>}</header><section className="control-workspace"><div className="control-module-heading"><div><p className="eyebrow">JAM / BUSINESS OPERATIONS</p><h1>{title}<span>.</span></h1><p>{subtitle}</p></div><span className="control-live"><i/> Connected workspace</span></div>{children}</section><nav className="control-dock" aria-label="Control Room navigation">{nav.filter(item=>("ownerOnly" in item&&item.ownerOnly)?role==="owner":role==="owner"||("permission" in item&&typeof item.permission==="string"&&permissions.includes(item.permission))).map(({label,href,Icon})=><Link key={href} href={href} className={pathname===href?"active":""}><Icon size={21} strokeWidth={1.8}/><span>{label}</span></Link>)}</nav></main>;
}
