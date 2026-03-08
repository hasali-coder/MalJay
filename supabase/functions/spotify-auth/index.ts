import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SPOTIFY_CLIENT_ID = Deno.env.get("SPOTIFY_CLIENT_ID")!;
const SPOTIFY_CLIENT_SECRET = Deno.env.get("SPOTIFY_CLIENT_SECRET")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const SCOPES = [
  "user-read-private",
  "user-read-email",
  "playlist-modify-public",
  "playlist-modify-private",
].join(" ");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const pathParts = url.pathname.split("/").filter(Boolean);
    const action = pathParts[pathParts.length - 1];

    // ── GET /spotify-auth/login ──
    if (action === "login" && req.method === "GET") {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
      const token = authHeader.replace("Bearer ", "");
      const { data: userData, error: userError } = await supabase.auth.getUser(token);
      if (userError || !userData.user) {
        return new Response(JSON.stringify({ error: "Invalid token" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const redirectUri = `${SUPABASE_URL}/functions/v1/spotify-auth/callback`;
      const state = btoa(JSON.stringify({ user_id: userData.user.id }));

      const spotifyUrl = new URL("https://accounts.spotify.com/authorize");
      spotifyUrl.searchParams.set("client_id", SPOTIFY_CLIENT_ID);
      spotifyUrl.searchParams.set("response_type", "code");
      spotifyUrl.searchParams.set("redirect_uri", redirectUri);
      spotifyUrl.searchParams.set("scope", SCOPES);
      spotifyUrl.searchParams.set("state", state);
      spotifyUrl.searchParams.set("show_dialog", "true");

      return new Response(JSON.stringify({ url: spotifyUrl.toString() }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── GET /spotify-auth/callback ──
    if (action === "callback" && req.method === "GET") {
      const code = url.searchParams.get("code");
      const state = url.searchParams.get("state");
      const error = url.searchParams.get("error");

      if (error || !code || !state) {
        // Redirect back to app with error
        const appUrl = req.headers.get("origin") || url.origin;
        return new Response(null, {
          status: 302,
          headers: { Location: `${appUrl}/home?spotify=error` },
        });
      }

      let userId: string;
      try {
        const parsed = JSON.parse(atob(state));
        userId = parsed.user_id;
      } catch {
        return new Response("Invalid state", { status: 400 });
      }

      const redirectUri = `${SUPABASE_URL}/functions/v1/spotify-auth/callback`;

      // Exchange code for tokens
      const tokenRes = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: `Basic ${btoa(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`)}`,
        },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: redirectUri,
        }),
      });

      const tokenData = await tokenRes.json();
      if (!tokenRes.ok) {
        console.error("Token exchange failed:", tokenData);
        return new Response(null, {
          status: 302,
          headers: { Location: `${url.origin}/home?spotify=error` },
        });
      }

      // Get Spotify user profile
      const profileRes = await fetch("https://api.spotify.com/v1/me", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const profile = await profileRes.json();

      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

      const expiresAt = new Date(Date.now() + tokenData.expires_in * 1000).toISOString();

      // Upsert connection
      const { error: dbError } = await supabase.from("spotify_connections").upsert(
        {
          user_id: userId,
          spotify_user_id: profile.id,
          display_name: profile.display_name || profile.id,
          avatar_url: profile.images?.[0]?.url || null,
          access_token: tokenData.access_token,
          refresh_token: tokenData.refresh_token || null,
          token_expires_at: expiresAt,
          scopes: SCOPES,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );

      if (dbError) {
        console.error("DB upsert failed:", dbError);
        return new Response(null, {
          status: 302,
          headers: { Location: `${url.origin}/home?spotify=error` },
        });
      }

      // Find referring app URL from the Referer or fallback
      // Redirect to app with success
      const appBaseUrl = Deno.env.get("APP_URL") || "https://id-preview--4edb7cd3-34cc-4763-b79b-6a42bce7c233.lovable.app";
      return new Response(null, {
        status: 302,
        headers: { Location: `${appBaseUrl}/home?spotify=connected` },
      });
    }

    // ── POST /spotify-auth/search ──
    if (action === "search" && req.method === "POST") {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
      const token = authHeader.replace("Bearer ", "");
      const { data: userData, error: userError } = await supabase.auth.getUser(token);
      if (userError || !userData.user) {
        return new Response(JSON.stringify({ error: "Invalid token" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Get Spotify tokens
      const { data: conn, error: connError } = await supabase
        .from("spotify_connections")
        .select("*")
        .eq("user_id", userData.user.id)
        .single();

      if (connError || !conn) {
        return new Response(JSON.stringify({ error: "Spotify not connected" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Refresh token if expired
      let accessToken = conn.access_token;
      if (new Date(conn.token_expires_at) <= new Date()) {
        if (!conn.refresh_token) {
          return new Response(
            JSON.stringify({ error: "Token expired, please reconnect Spotify" }),
            { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const refreshRes = await fetch("https://accounts.spotify.com/api/token", {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Authorization: `Basic ${btoa(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`)}`,
          },
          body: new URLSearchParams({
            grant_type: "refresh_token",
            refresh_token: conn.refresh_token,
          }),
        });

        const refreshData = await refreshRes.json();
        if (!refreshRes.ok) {
          return new Response(
            JSON.stringify({ error: "Token refresh failed, please reconnect Spotify" }),
            { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        accessToken = refreshData.access_token;
        const newExpiry = new Date(Date.now() + refreshData.expires_in * 1000).toISOString();

        await supabase
          .from("spotify_connections")
          .update({
            access_token: accessToken,
            refresh_token: refreshData.refresh_token || conn.refresh_token,
            token_expires_at: newExpiry,
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", userData.user.id);
      }

      const body = await req.json();
      const query = body.query;
      if (!query) {
        return new Response(JSON.stringify({ error: "Query required" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const searchRes = await fetch(
        `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=15`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );

      if (!searchRes.ok) {
        const errBody = await searchRes.text();
        console.error(`Spotify search failed [${searchRes.status}]: ${errBody}`);
        return new Response(
          JSON.stringify({ error: "Spotify search failed" }),
          { status: searchRes.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const searchData = await searchRes.json();
      const tracks = searchData.tracks?.items?.map((t: any) => ({
        spotify_track_id: t.id,
        track_name: t.name,
        artist: t.artists?.map((a: any) => a.name).join(", "),
        album_art: t.album?.images?.[0]?.url,
        duration_ms: t.duration_ms,
        preview_url: t.preview_url,
      })) || [];

      return new Response(JSON.stringify({ tracks }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── POST /spotify-auth/disconnect ──
    if (action === "disconnect" && req.method === "POST") {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
      const token = authHeader.replace("Bearer ", "");
      const { data: userData, error: userError } = await supabase.auth.getUser(token);
      if (userError || !userData.user) {
        return new Response(JSON.stringify({ error: "Invalid token" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      await supabase
        .from("spotify_connections")
        .delete()
        .eq("user_id", userData.user.id);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── POST /spotify-auth/status ──
    if (action === "status" && req.method === "GET") {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
      const token = authHeader.replace("Bearer ", "");
      const { data: userData, error: userError } = await supabase.auth.getUser(token);
      if (userError || !userData.user) {
        return new Response(JSON.stringify({ connected: false }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { data: conn } = await supabase
        .from("spotify_connections")
        .select("display_name, avatar_url, spotify_user_id")
        .eq("user_id", userData.user.id)
        .single();

      return new Response(
        JSON.stringify({
          connected: !!conn,
          display_name: conn?.display_name || null,
          avatar_url: conn?.avatar_url || null,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ error: "Not found" }), {
      status: 404,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Edge function error:", err);
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Internal error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
