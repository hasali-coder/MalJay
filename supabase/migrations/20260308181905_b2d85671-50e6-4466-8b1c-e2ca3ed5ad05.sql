
-- Make media bucket public for reads
UPDATE storage.buckets SET public = true WHERE id = 'media';
