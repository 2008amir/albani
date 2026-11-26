
create policy "media read" on storage.objects for select to anon, authenticated using (bucket_id='media');
create policy "media staff write" on storage.objects for insert to authenticated with check (bucket_id='media' and public.is_staff(auth.uid()));
create policy "media staff update" on storage.objects for update to authenticated using (bucket_id='media' and public.is_staff(auth.uid()));
create policy "media staff delete" on storage.objects for delete to authenticated using (bucket_id='media' and public.is_staff(auth.uid()));
create policy "proof own upload" on storage.objects for insert to authenticated with check (
  bucket_id='payment-proofs' and public.my_student_id() is not null and (storage.foldername(name))[1] = public.my_student_id()::text);
create policy "proof read" on storage.objects for select to authenticated using (
  bucket_id='payment-proofs' and ((storage.foldername(name))[1] = public.my_student_id()::text
   or public.can(auth.uid(),'fees','view') or public.can(auth.uid(),'registration_fees','view')));
