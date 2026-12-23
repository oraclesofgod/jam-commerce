import Link from "next/link";
import {ArrowLeft,ShoppingBag,UserRound} from "lucide-react";
export default function ScreenHeader({title,back=false}:{title:string;back?:boolean}){return <header className="screen-header">{back?<Link href="/" className="screen-back" aria-label="Back"><ArrowLeft size={19}/></Link>:<div className="screen-mark"><UserRound size={20}/></div>}<div><p className="eyebrow">JOMI’S AURA & MART</p><h1>{title}</h1></div><Link href="/bag/" className="screen-action" aria-label="Shopping bag" title="Shopping bag"><ShoppingBag size={18}/></Link></header>}
