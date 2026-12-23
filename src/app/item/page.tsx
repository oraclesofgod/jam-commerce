"use client";
import { useEffect, useState } from "react";
import ProductDetail from "@/app/product/[slug]/product-detail";
export default function CatalogueItemPage(){const [slug,setSlug]=useState("");useEffect(()=>{setSlug(new URLSearchParams(window.location.search).get("slug")??"");},[]);if(!slug)return <main className="app-shell"><p className="account-feedback">Opening this JAM piece…</p></main>;return <ProductDetail slug={slug}/>;}
