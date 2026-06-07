UPDATE storage.buckets SET public = false WHERE id = 'memory-assets';
DROP POLICY IF EXISTS "public read images" ON storage.objects;