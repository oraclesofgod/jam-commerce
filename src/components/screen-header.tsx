import Link from "next/link";
import {ArrowLeft,Bell} from "lucide-react";
export default function ScreenHeader({title,back=false}:{title:string;back?:boolean}){return <header className="screen-header">{back?<Link href="/" className="screen-back" aria-label="Back"><ArrowLeft size={19}/></Link>:<div className="screen-mark">J</div>}<div><p className="eyebrow">JOMI’S AURA & MART</p><h1>{title}</h1></div><Link href="/profile/" className="screen-action" aria-label="Profile"><Bell size={18}/></Link></header>}
