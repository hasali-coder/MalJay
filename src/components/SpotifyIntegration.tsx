import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Plus, X, Music, Loader2, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

interface SpotifyTrack {
  spotify_track_id: string;
  track_name: string;
  artist: string;
  album_art: string;
  duration_ms: number;
  preview_url: string | null;
}

interface SpotifySearchModalProps {
  open: boolean;
  onClose: () => void;
  albumId: string;
  onTrackAdded: () => void;
}

const formatDuration = (ms: number) => {
  const min = Math.floor(ms / 60000);
  const sec = Math.floor((ms % 60000) / 1000);
  return `${min}:${sec.toString().padStart(2, "0")}`;
};

export const SpotifySearchModal = ({ open, onClose, albumId, onTrackAdded }: SpotifySearchModalProps) => {
  const { user, session } = useAuth();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SpotifyTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState<string | null>(null);

  const searchTracks = useCallback(async () => {
    if (!query.trim() || !session) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("spotify-auth/search", {
        body: { query: query.trim() },
      });
      if (error) throw error;
      setResults(data.tracks || []);
    } catch (err: any) {
      if (err.message?.includes("not connected") || err.message?.includes("reconnect")) {
        toast.error("Spotify not connected. Please connect first.");
      } else {
        toast.error("Search failed. Try again.");
      }
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [query, session]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim().length >= 2) searchTracks();
    }, 400);
    return () => clearTimeout(timer);
  }, [query, searchTracks]);

  const addTrack = async (track: SpotifyTrack) => {
    if (!user) return;
    setAdding(track.spotify_track_id);
    try {
      const { data: existing } = await supabase
        .from("soundtracks")
        .select("id")
        .eq("album_id", albumId)
        .eq("spotify_track_id", track.spotify_track_id)
        .maybeSingle();

      if (existing) {
        toast.info("Track already in soundtrack");
        setAdding(null);
        return;
      }

      const { data: maxOrder } = await supabase
        .from("soundtracks")
        .select("sort_order")
        .eq("album_id", albumId)
        .order("sort_order", { ascending: false })
        .limit(1);

      const nextOrder = (maxOrder?.[0]?.sort_order ?? -1) + 1;

      const { error } = await supabase.from("soundtracks").insert({
        album_id: albumId,
        user_id: user.id,
        track_name: track.track_name,
        artist: track.artist,
        spotify_track_id: track.spotify_track_id,
        sort_order: nextOrder,
      });

      if (error) throw error;

      toast.success(`Added "${track.track_name}"`);
      onTrackAdded();
    } catch (err) {
      toast.error("Failed to add track");
      console.error(err);
    } finally {
      setAdding(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="bg-card border-border max-w-lg max-h-[80vh] flex flex-col p-0 gap-0">
        <DialogTitle className="sr-only">Search Spotify</DialogTitle>

        {/* Search bar */}
        <div className="p-4 border-b border-border/30">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tracks, artists…"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-muted/20 border border-border/30 text-foreground font-body text-sm placeholder:text-muted-foreground focus:outline-none focus:border-glow/40"
            />
            {query && (
              <button onClick={() => { setQuery(""); setResults([]); }} className="absolute right-3 top-1/2 -translate-y-1/2">
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            )}
          </div>
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto p-2 min-h-[200px]">
          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 text-glow animate-spin" />
            </div>
          )}

          {!loading && results.length === 0 && query.length >= 2 && (
            <div className="text-center py-12">
              <Music className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground font-body">No tracks found</p>
            </div>
          )}

          {!loading && results.length === 0 && query.length < 2 && (
            <div className="text-center py-12">
              <Search className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground font-body">Search for a track to add</p>
            </div>
          )}

          <div className="space-y-1">
            {results.map((track) => (
              <motion.div
                key={track.spotify_track_id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-muted/10 transition-colors group"
              >
                {/* Album art */}
                <div className="w-11 h-11 rounded-lg overflow-hidden flex-shrink-0 bg-muted/20">
                  {track.album_art ? (
                    <img src={track.album_art} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Music className="w-5 h-5 text-muted-foreground" />
                    </div>
                  )}
                </div>

                {/* Track info */}
                <div className="flex-1 min-w-0">
                  <p className="font-body font-medium text-foreground text-sm truncate">{track.track_name}</p>
                  <p className="font-body text-xs text-muted-foreground truncate">{track.artist} · {formatDuration(track.duration_ms)}</p>
                </div>

                {/* Add button */}
                <button
                  onClick={() => addTrack(track)}
                  disabled={adding === track.spotify_track_id}
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-glow/10 text-glow hover:bg-glow/20 transition-colors flex-shrink-0 disabled:opacity-50"
                >
                  {adding === track.spotify_track_id ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

/* ── Spotify Connect Hook ── */
export const useSpotifyConnection = () => {
  const { session } = useAuth();
  const [status, setStatus] = useState<{
    connected: boolean;
    display_name: string | null;
    avatar_url: string | null;
    loading: boolean;
  }>({ connected: false, display_name: null, avatar_url: null, loading: true });

  const checkStatus = useCallback(async () => {
    if (!session) {
      setStatus({ connected: false, display_name: null, avatar_url: null, loading: false });
      return;
    }
    try {
      const { data, error } = await supabase.functions.invoke("spotify-auth/status", {
        method: "GET",
      });
      if (error) throw error;
      setStatus({
        connected: data.connected,
        display_name: data.display_name,
        avatar_url: data.avatar_url,
        loading: false,
      });
    } catch {
      setStatus((s) => ({ ...s, loading: false }));
    }
  }, [session]);

  useEffect(() => { checkStatus(); }, [checkStatus]);

  const connect = async () => {
    try {
      const { data, error } = await supabase.functions.invoke("spotify-auth/login", {
        method: "GET",
      });
      if (error) throw error;
      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      toast.error("Failed to start Spotify connection");
      console.error(err);
    }
  };

  const disconnect = async () => {
    try {
      const { error } = await supabase.functions.invoke("spotify-auth/disconnect", {
        method: "POST",
      });
      if (error) throw error;
      setStatus({ connected: false, display_name: null, avatar_url: null, loading: false });
      toast.success("Spotify disconnected");
    } catch {
      toast.error("Failed to disconnect");
    }
  };

  return { ...status, connect, disconnect, refresh: checkStatus };
};
