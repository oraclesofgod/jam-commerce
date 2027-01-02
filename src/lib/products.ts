export type Product={slug:string;name:string;type:string;price:number;image:string;tag:string;category:string;description:string};
export const products:Product[]=[
{slug:"amber-noir",name:"Amber Noir",type:"Eau de parfum · 100ml",price:48000,image:"https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1000&q=85",tag:"Bestseller",category:"Perfumes",description:"A warm, captivating scent profile with an elegant, lasting presence."},
{slug:"santal-33",name:"Santal 33",type:"Woody · Unisex",price:62000,image:"https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=1000&q=85",tag:"New arrival",category:"Perfumes",description:"A modern woody profile with a confident, understated character."},
{slug:"rose-velvet",name:"Rose Velvet",type:"Floral · 80ml",price:39500,image:"https://images.unsplash.com/photo-1595425970377-c9703cf48b6d?auto=format&fit=crop&w=1000&q=85",tag:"The edit",category:"Perfumes",description:"A soft floral impression designed for everyday elegance."},
{slug:"soft-glow",name:"Soft Glow",type:"Body mist ·  body care",price:18500,image:"https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=1000&q=85",tag:"Everyday",category:"Body mists",description:"A light, refreshing finishing touch for your daily routine."}
];
export const money=(amount:number)=>new Intl.NumberFormat("en-NG",{style:"currency",currency:"NGN",minimumFractionDigits:0,maximumFractionDigits:0}).format(amount);
