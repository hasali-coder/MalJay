
-- Allow any authenticated user to update albums
DROP POLICY IF EXISTS "Users can update own albums" ON public.albums;
CREATE POLICY "Authenticated users can update albums"
  ON public.albums FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);

-- Allow any authenticated user to delete albums
DROP POLICY IF EXISTS "Users can delete own albums" ON public.albums;
CREATE POLICY "Authenticated users can delete albums"
  ON public.albums FOR DELETE TO authenticated
  USING (true);

-- Allow any authenticated user to update media
DROP POLICY IF EXISTS "Users can update own media" ON public.media;
CREATE POLICY "Authenticated users can update media"
  ON public.media FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);

-- Allow any authenticated user to delete media
DROP POLICY IF EXISTS "Users can delete own media" ON public.media;
CREATE POLICY "Authenticated users can delete media"
  ON public.media FOR DELETE TO authenticated
  USING (true);

-- Allow any authenticated user to update soundtracks
DROP POLICY IF EXISTS "Users can update own soundtracks" ON public.soundtracks;
CREATE POLICY "Authenticated users can update soundtracks"
  ON public.soundtracks FOR UPDATE TO authenticated
  USING (true)
  WITH CHECK (true);

-- Allow any authenticated user to delete soundtracks
DROP POLICY IF EXISTS "Users can delete own soundtracks" ON public.soundtracks;
CREATE POLICY "Authenticated users can delete soundtracks"
  ON public.soundtracks FOR DELETE TO authenticated
  USING (true);
