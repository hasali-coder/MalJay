
-- Update albums SELECT policy to allow all authenticated users
DROP POLICY "Users can view own albums" ON public.albums;
CREATE POLICY "Authenticated users can view all albums"
  ON public.albums FOR SELECT
  TO authenticated
  USING (true);

-- Update media SELECT policy to allow all authenticated users
DROP POLICY "Users can view own media" ON public.media;
CREATE POLICY "Authenticated users can view all media"
  ON public.media FOR SELECT
  TO authenticated
  USING (true);

-- Update soundtracks SELECT policy to allow all authenticated users
DROP POLICY "Users can view own soundtracks" ON public.soundtracks;
CREATE POLICY "Authenticated users can view all soundtracks"
  ON public.soundtracks FOR SELECT
  TO authenticated
  USING (true);
