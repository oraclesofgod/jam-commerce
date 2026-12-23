import ProductDetail from "./product-detail";
export function generateStaticParams(){ return [{slug:"amber-noir"},{slug:"santal-33"}]; }
export default function ProductPage(){ return <ProductDetail/>; }
