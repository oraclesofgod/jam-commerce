"use client";
import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { products as fallbackProducts, type Product } from "@/lib/products";

export type StoreProduct = Product & { id?: string; sku?: string | null; stockQuantity?: number; isPublished?: boolean; isFeatured?: boolean; images?: string[] };
const supabaseConfigured=!!process.env.NEXT_PUBLIC_SUPABASE_URL&&!!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export function useCatalogProducts(){
 const [items,setItems]=useState<StoreProduct[]>(supabaseConfigured?[]:fallbackProducts);
 const [loading,setLoading]=useState(true);
 const [source,setSource]=useState<"database"|"demo"|"unavailable">(supabaseConfigured?"unavailable":"demo");
 const [error,setError]=useState("");
 const [categoryNames,setCategoryNames]=useState<string[]>(["Perfumes","Body mists","Watches","Bags","Beauty","Gifting"]);
 useEffect(()=>{let alive=true;async function load(){try{
  if(!supabaseConfigured){if(alive){setItems(fallbackProducts);setSource("demo");}return;}
  const supabase=getSupabaseBrowserClient();
  const [{data,error},{data:categoryRows,error:categoryError}]=await Promise.all([supabase.from("products").select("id,sku,slug,name,short_description,description,price_kobo,stock_quantity,is_published,is_featured,archived_at,categories(name),product_images(external_url,storage_path,alt_text,sort_order,is_primary)").eq("is_published",true).is("archived_at",null).order("is_featured",{ascending:false}).order("created_at",{ascending:false}),supabase.from("categories").select("name").eq("is_active",true).order("sort_order")]);
  if(error)throw error;if(categoryError)throw categoryError;
  const mapped=(data??[]).map((row:any)=>{const images=[...(row.product_images??[])].sort((a:any,b:any)=>Number(b.is_primary)-Number(a.is_primary)||a.sort_order-b.sort_order).map((entry:any)=>{if(entry.external_url)return entry.external_url;if(entry.storage_path&&!entry.storage_path.startsWith("external/"))return supabase.storage.from("jam-product-media").getPublicUrl(entry.storage_path).data.publicUrl;return "";}).filter(Boolean);const category=Array.isArray(row.categories)?row.categories[0]?.name:row.categories?.name;return {id:row.id,sku:row.sku,slug:row.slug,name:row.name,type:row.short_description??"JAM selection",price:Number(row.price_kobo)/100,image:images[0]??"",images,tag:row.is_featured?"Featured":"The edit",category:category??"JAM collection",description:row.description??row.short_description??"",stockQuantity:Number(row.stock_quantity),isPublished:row.is_published,isFeatured:row.is_featured} as StoreProduct;}).filter((p:StoreProduct)=>!!p.image);
  if(alive){setItems(mapped);setCategoryNames((categoryRows??[]).map((row:any)=>row.name));setSource("database");setError("");}
 }catch(cause){if(alive){setItems([]);setSource("unavailable");setError(cause instanceof Error?cause.message:"The JAM catalogue could not be loaded.");}}finally{if(alive)setLoading(false);}}
 void load();return()=>{alive=false;};},[]);
 return {products:items,loading,source,error,categories:["All",...categoryNames]};
}
