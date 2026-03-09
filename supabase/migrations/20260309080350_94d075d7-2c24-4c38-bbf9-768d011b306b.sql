-- Allow any authenticated user to view media files
DROP POLICY IF EXISTS "Users can view own media files" ON storage.objects;
CREATE POLICY "Authenticated users can view media files"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'media');

-- Allow any authenticated user to update media files  
DROP POLICY IF EXISTS "Users can delete own media files" ON storage.objects;
CREATE POLICY "Authenticated users can delete media files"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'media');

-- Allow any authenticated user to update/upsert media files
DROP POLICY IF EXISTS "Users can update own media" ON storage.objects;
CREATE POLICY "Authenticated users can update media files"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'media');