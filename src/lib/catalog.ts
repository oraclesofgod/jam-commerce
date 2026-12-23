"use client";
import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { products as fallbackProducts, type Product } from "@/lib/products";

export type StoreProduct = Product & { id?: string; sku?: string | null; stockQuantity?: number; isPublished?: boolean; isFeatured?: boolean };
export function useCatalogProducts(){
 const [items,setItems]=useState<StoreProduct[]>(fallbackProducts);
 const [loading,setLoading]=useState(true);
 const [source,setSource]=useState<"database"|"demo">("demo");
 const [categoryNames,setCategoryNames]=useState<string[]>(["Perfumes","Body mists","Watches","Bags","Beauty","Gifting"]);
 useEffect(()=>{let alive=true;async function load(){try{
  const supabase=getSupabaseBrowserClient();
  const [{data,error},{data:categoryRows,error:categoryError}]=await Promise.all([supabase.from("products").select("id,sku,slug,name,short_description,description,price_kobo,stock_quantity,is_published,is_featured,categories(name),product_images(external_url,storage_path,alt_text,sort_order,is_primary)").eq("is_published",true).order("is_featured",{ascending:false}).order("created_at",{ascending:false}),supabase.from("categories").select("name").eq("is_active",true).order("sort_order")]);
  if(error)throw error;if(categoryError)throw categoryError;
  const mapped=(data??[]).map((row:any)=>{const images=[...(row.product_images??[])].sort((a:any,b:any)=>Number(b.is_primary)-Number(a.is_primary)||a.sort_order-b.sort_order);const image=images[0];let imageUrl=image?.external_url??"";if(!imageUrl&&image?.storage_path&&!image.storage_path.startsWith("external/"))imageUrl=supabase.storage.from("jam-product-media").getPublicUrl(image.storage_path).data.publicUrl;const category=Array.isArray(row.categories)?row.categories[0]?.name:row.categories?.name;return {id:row.id,sku:row.sku,slug:row.slug,name:row.name,type:row.short_description??"JAM selection",price:Number(row.price_kobo)/100,image:imageUrl,tag:row.is_featured?"Featured":"The edit",category:category??"JAM collection",description:row.description??row.short_description??"",stockQuantity:Number(row.stock_quantity),isPublished:row.is_published,isFeatured:row.is_featured} as StoreProduct;}).filter((p:StoreProduct)=>!!p.image);
  if(alive){setItems(mapped);setCategoryNames((categoryRows??[]).map((row:any)=>row.name));setSource("database");}
 }catch{if(alive){setItems(fallbackProducts);setSource("demo");}}finally{if(alive)setLoading(false);}}
 void load();return()=>{alive=false;};},[]);
 return {products:items,loading,source,categories:["All",...categoryNames]};
}
