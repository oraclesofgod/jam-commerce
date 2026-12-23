-- JAM catalogue foundation: migrate the current illustrative storefront records into manageable rows.
-- Existing customer, order and profile records are not deleted or rewritten.
begin;

insert into public.categories (name,slug,description,sort_order,is_active)
values
 ('Perfumes','perfumes','Fragrance and eau de parfum edits.',10,true),
 ('Body mists','body-mists','Lighter everyday fragrance and body mists.',20,true),
 ('Watches','watches','Timepieces and everyday accessories.',30,true),
 ('Bags','bags','Bags and carry essentials.',40,true),
 ('Beauty','beauty','Beauty and personal-care essentials.',50,true),
 ('Gifting','gifting','Considered gifts and curated sets.',60,true)
on conflict (slug) do update set
 name=excluded.name,description=excluded.description,sort_order=excluded.sort_order,is_active=excluded.is_active;

alter table public.product_images add column if not exists external_url text;

insert into public.products (category_id,sku,slug,name,short_description,description,price_kobo,stock_quantity,is_published,is_featured)
select c.id,v.sku,v.slug,v.name,v.short_description,v.description,v.price_kobo,v.stock_quantity,true,v.is_featured
from (values
 ('perfumes','JAM-PRF-001','amber-noir','Amber Noir','Eau de parfum · 100ml','A warm, captivating scent profile with an elegant, lasting presence.',4800000::bigint,0,true),
 ('perfumes','JAM-PRF-002','santal-33','Santal 33','Woody · Unisex','A modern woody profile with a confident, understated character.',6200000::bigint,0,true),
 ('perfumes','JAM-PRF-003','rose-velvet','Rose Velvet','Floral · 80ml','A soft floral impression designed for everyday elegance.',3950000::bigint,0,false),
 ('body-mists','JAM-BDY-001','soft-glow','Soft Glow','Body mist · body care','A light, refreshing finishing touch for your daily routine.',1850000::bigint,0,false)
) as v(category_slug,sku,slug,name,short_description,description,price_kobo,stock_quantity,is_featured)
join public.categories c on c.slug=v.category_slug
on conflict (slug) do update set
 category_id=excluded.category_id,sku=excluded.sku,name=excluded.name,
 short_description=excluded.short_description,description=excluded.description,
 price_kobo=excluded.price_kobo,is_published=true,is_featured=excluded.is_featured;

insert into public.product_images(product_id,storage_path,external_url,alt_text,sort_order,is_primary)
select p.id,'external/'||p.slug,u.image_url,p.name||' product image',0,true
from (values
 ('amber-noir','https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1000&q=85'),
 ('santal-33','https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=1000&q=85'),
 ('rose-velvet','https://images.unsplash.com/photo-1595425970377-c9703cf48b6d?auto=format&fit=crop&w=1000&q=85'),
 ('soft-glow','https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=1000&q=85')
) u(slug,image_url)
join public.products p on p.slug=u.slug
where not exists(select 1 from public.product_images pi where pi.product_id=p.id and pi.is_primary=true);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('jam-product-media','jam-product-media',true,10485760,array['image/jpeg','image/png','image/webp','image/avif'])
on conflict(id) do update set public=true,file_size_limit=10485760,allowed_mime_types=array['image/jpeg','image/png','image/webp','image/avif'];

drop policy if exists "Public read JAM product media" on storage.objects;
create policy "Public read JAM product media" on storage.objects
 for select to anon,authenticated using(bucket_id='jam-product-media');
drop policy if exists "JAM admins upload product media" on storage.objects;
create policy "JAM admins upload product media" on storage.objects
 for insert to authenticated with check(bucket_id='jam-product-media' and public.is_jam_admin());
drop policy if exists "JAM admins update product media" on storage.objects;
create policy "JAM admins update product media" on storage.objects
 for update to authenticated using(bucket_id='jam-product-media' and public.is_jam_admin())
 with check(bucket_id='jam-product-media' and public.is_jam_admin());
drop policy if exists "JAM admins delete product media" on storage.objects;
create policy "JAM admins delete product media" on storage.objects
 for delete to authenticated using(bucket_id='jam-product-media' and public.is_jam_admin());

commit;
