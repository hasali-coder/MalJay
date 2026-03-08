
-- Drop all RESTRICTIVE policies and recreate as PERMISSIVE for albums
DROP POLICY IF EXISTS "Users can delete own albums" ON public.albums;
DROP POLICY IF EXISTS "Users can insert own albums" ON public.albums;
DROP POLICY IF EXISTS "Users can update own albums" ON public.albums;
DROP POLICY IF EXISTS "Users can view own albums" ON public.albums;

CREATE POLICY "Users can view own albums" ON public.albums FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own albums" ON public.albums FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own albums" ON public.albums FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own albums" ON public.albums FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Drop all RESTRICTIVE policies and recreate as PERMISSIVE for media
DROP POLICY IF EXISTS "Users can delete own media" ON public.media;
DROP POLICY IF EXISTS "Users can insert own media" ON public.media;
DROP POLICY IF EXISTS "Users can update own media" ON public.media;
DROP POLICY IF EXISTS "Users can view own media" ON public.media;

CREATE POLICY "Users can view own media" ON public.media FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own media" ON public.media FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own media" ON public.media FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own media" ON public.media FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Drop all RESTRICTIVE policies and recreate as PERMISSIVE for profiles
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;

CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- Drop all RESTRICTIVE policies and recreate as PERMISSIVE for soundtracks
DROP POLICY IF EXISTS "Users can delete own soundtracks" ON public.soundtracks;
DROP POLICY IF EXISTS "Users can insert own soundtracks" ON public.soundtracks;
DROP POLICY IF EXISTS "Users can update own soundtracks" ON public.soundtracks;
DROP POLICY IF EXISTS "Users can view own soundtracks" ON public.soundtracks;

CREATE POLICY "Users can view own soundtracks" ON public.soundtracks FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own soundtracks" ON public.soundtracks FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own soundtracks" ON public.soundtracks FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own soundtracks" ON public.soundtracks FOR DELETE TO authenticated USING (auth.uid() = user_id);
