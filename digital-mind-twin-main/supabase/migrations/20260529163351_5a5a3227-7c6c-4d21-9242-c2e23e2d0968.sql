
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "own uploads read" ON storage.objects;
CREATE POLICY "own uploads read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'memory-assets' AND auth.uid()::text = (storage.foldername(name))[1]);
CREATE POLICY "public read images" ON storage.objects FOR SELECT TO anon
  USING (bucket_id = 'memory-assets');
