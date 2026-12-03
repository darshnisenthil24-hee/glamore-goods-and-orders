create policy "Owner can read product images" on storage.objects
  for select to authenticated
  using (bucket_id = 'product-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Owner can upload product images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'product-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Owner can update product images" on storage.objects
  for update to authenticated
  using (bucket_id = 'product-images' and (select public.has_role((select auth.uid()), 'admin')))
  with check (bucket_id = 'product-images' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Owner can delete product images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'product-images' and (select public.has_role((select auth.uid()), 'admin')));