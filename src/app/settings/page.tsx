"use client";
import Link from "next/link";
import { ArrowLeft, Bell, ChevronRight, LockKeyhole, MapPin, ShieldCheck, UserRound } from "lucide-react";
import ScreenHeader from "@/components/screen-header";
import AppNavigation from "@/components/app-navigation";

const options=[
 {title:"Personal details",description:"Your name and contact information",icon:UserRound,href:"/profile/"},
 {title:"Delivery addresses",description:"Manage where your JAM orders arrive",icon:MapPin,href:"/profile/"},
 {title:"Notifications",description:"Updates about orders and the JAM edit",icon:Bell,href:"/profile/"},
 {title:"Privacy & security",description:"Your account and personal information",icon:ShieldCheck,href:"/profile/"},
 {title:"Sign-in & password",description:"Manage access to your JAM account",icon:LockKeyhole,href:"/account/"},
];
export default function SettingsPage(){
 return <main className="app-shell inner-screen settings-screen">
  <ScreenHeader title="Settings" back backHref="/profile/"/>
  <div className="settings-intro"><p className="eyebrow">MAKE JAM YOURS</p><h2>Your preferences,<br/><em>your way.</em></h2><p>Keep your shopping experience feeling just right.</p></div>
  <section className="settings-list" aria-label="Account settings">{options.map(({title,description,icon:Icon,href})=><Link href={href} className="settings-row" key={title}><span className="settings-icon"><Icon size={19}/></span><span className="settings-copy"><strong>{title}</strong><small>{description}</small></span><ChevronRight size={18}/></Link>)}</section>
  <div className="settings-note"><span>JOMI’S AURA & MART</span><p>Thoughtful details. A more personal way to shop.</p></div>
  <AppNavigation/>
 </main>;
}
