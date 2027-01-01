alter policy "Admins manage storefront settings" on public.storefront_settings
using (
  (setting_key in ('announcement_bar','home_campaign') and private.has_jam_permission('storefront'))
  or (setting_key in ('delivery_policy','store_contact','returns_policy') and private.has_jam_permission('settings'))
  or (setting_key not in ('announcement_bar','home_campaign','delivery_policy','store_contact','returns_policy')
      and (private.has_jam_permission('storefront') or private.has_jam_permission('settings')))
)
with check (
  (setting_key in ('announcement_bar','home_campaign') and private.has_jam_permission('storefront'))
  or (setting_key in ('delivery_policy','store_contact','returns_policy') and private.has_jam_permission('settings'))
  or (setting_key not in ('announcement_bar','home_campaign','delivery_policy','store_contact','returns_policy')
      and (private.has_jam_permission('storefront') or private.has_jam_permission('settings')))
);
