
CREATE TABLE public.spotify_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  spotify_user_id text NOT NULL,
  display_name text,
  avatar_url text,
  access_token text NOT NULL,
  refresh_token text,
  token_expires_at timestamp with time zone NOT NULL,
  scopes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.spotify_connections ENABLE ROW LEVEL SECURITY;

-- Users can only view their own connection
CREATE POLICY "Users can view own spotify connection"
  ON public.spotify_connections FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- Users can insert their own connection
CREATE POLICY "Users can insert own spotify connection"
  ON public.spotify_connections FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own connection
CREATE POLICY "Users can update own spotify connection"
  ON public.spotify_connections FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

-- Users can delete their own connection
CREATE POLICY "Users can delete own spotify connection"
  ON public.spotify_connections FOR DELETE TO authenticated
  USING (auth.uid() = user_id);
