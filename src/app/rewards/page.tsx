"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {ArrowLeft,Award,Clock3,Gift,ShieldCheck,Sparkles} from "lucide-react";
import AppNavigation from "@/components/app-navigation";
import ScreenHeader from "@/components/screen-header";
import {getSupabaseBrowserClient} from "@/lib/supabase/client";

type Entry={id:string;points_delta:number;event_type:string;description:string;created_at:string};
export default function RewardsPage(){
 const [active,setActive]=useState(false),[earning,setEarning]=useState(false),[redemption,setRedemption]=useState(false),[balance,setBalance]=useState(0),[entries,setEntries]=useState<Entry[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState("");
 useEffect(()=>{let alive=true;(async()=>{try{const db=getSupabaseBrowserClient();const [{data:settings,error:settingsError},{data:points,error:pointsError},{data:ledger,error:ledgerError}]=await Promise.all([db.from("rewards_program_settings").select("program_active,earning_enabled,redemption_enabled").eq("id",true).maybeSingle(),db.rpc("get_my_rewards_balance"),db.from("rewards_ledger").select("id,points_delta,event_type,description,created_at").order("created_at",{ascending:false}).limit(30)]);if(settingsError)throw settingsError;if(pointsError)throw pointsError;if(ledgerError)throw ledgerError;if(!alive)return;setActive(!!settings?.program_active);setEarning(!!settings?.earning_enabled);setRedemption(!!settings?.redemption_enabled);setBalance(Number(points??0));setEntries((ledger??[]) as Entry[]);}catch(cause){if(alive)setError(cause instanceof Error?cause.message:"Rewards information is temporarily unavailable.");}finally{if(alive)setLoading(false);}})();return()=>{alive=false;};},[]);
 const enabled=active&&(earning||redemption);
 return <main className="app-shell inner-screen rewards-screen">
  <ScreenHeader title="JAM Rewards"/>
  <section className="rewards-member-hero"><div className="rewards-member-icon"><Award size={25}/></div><p className="eyebrow">THE JAM LOYALTY EXPERIENCE</p><h1>Every return<br/><em>should feel rewarding.</em></h1><p>One considered experience for recognising your relationship with JAM.</p><span className={enabled?"rewards-member-state active":"rewards-member-state"}>{enabled?"PROGRAMME ACTIVE":"COMING SOON"}</span></section>
  <section className="rewards-balance-panel"><div><p className="eyebrow">YOUR POINTS BALANCE</p><strong>{loading?"—":balance.toLocaleString("en-NG")}</strong><small>JAM points</small></div><span><Sparkles size={20}/></span><p>{enabled?"Your available balance is shown here.":"Your rewards account is being prepared. Your points and benefits will appear here when the programme opens."}</p></section>
  <section className="rewards-benefit-grid"><article><Gift size={19}/><strong>Member benefits</strong><p>Exclusive rewards and thoughtful offers when the programme launches.</p></article><article><ShieldCheck size={19}/><strong>Clear and secure</strong><p>Points activity will be recorded in a transparent account history.</p></article></section>
  <section className="rewards-history"><div className="rewards-history-heading"><div><p className="eyebrow">YOUR ACTIVITY</p><h2>Points history</h2></div><Clock3 size={19}/></div>{error?<p className="rewards-empty">{error}</p>:loading?<p className="rewards-empty">Loading your rewards activity…</p>:entries.length?entries.map(entry=><article className="rewards-history-row" key={entry.id}><div><strong>{entry.description}</strong><small>{entry.event_type.replaceAll("_"," ")} · {new Date(entry.created_at).toLocaleDateString("en-NG")}</small></div><b className={entry.points_delta<0?"negative":""}>{entry.points_delta>0?"+":""}{Number(entry.points_delta).toLocaleString("en-NG")} pts</b></article>):<p className="rewards-empty">Your points activity will appear here. No points have been issued yet.</p>}</section>
  <p className="rewards-policy-note">Points earning and redemption are not currently enabled. JAM will publish programme rules and benefits before activation.</p>
  <div className="rewards-back-link"><Link href="/profile/"><ArrowLeft size={15}/> Back to your account</Link></div>
  <AppNavigation/>
 </main>;
}
