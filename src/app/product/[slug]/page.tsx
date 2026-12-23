import ProductDetail from "./product-detail";
export function generateStaticParams(){ return [{slug:"amber-noir"},{slug:"santal-33"},{slug:"rose-velvet"},{slug:"soft-glow"}]; }
export default async function ProductPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;return <ProductDetail slug={slug}/>;}
