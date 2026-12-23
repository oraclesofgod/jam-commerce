"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {Home,Search,Heart,UserRound,ShoppingBag} from "lucide-react";
const items=[{href:"/",label:"Home",Icon:Home},{href:"/catalog/",label:"Catalog",Icon:Search},{href:"/favorites/",label:"Favorites",Icon:Heart},{href:"/profile/",label:"Profile",Icon:UserRound}];
export default function AppNavigation(){const path=usePathname();return <><nav className="bottom-nav" aria-label="Main navigation">{items.map(({href,label,Icon})=><Link key={href} className={path===href?"nav-item selected":"nav-item"} href={href}><Icon size={21}/><span>{label}</span></Link>)}</nav><Link href="/bag/" className="floating-bag" aria-label="Shopping bag"><ShoppingBag size={19}/><span>Bag</span></Link></>}
