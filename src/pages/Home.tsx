import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Plus, MapPin, Music, Calendar, ChevronRight, LogOut, Settings, User, Sun, Moon, Sunset } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";
import { toast } from "sonner";
import InsightsChart from "@/components/InsightsChart";

interface Album {
  id: string;
  title: string;
  occasion: string | null;
  escape_date: string | null;
  cover_url: string | null;
  mood: string | null;
  location: string | null;
  created_at: string;
}

const getQuarterInfo = () => {
  const now = new Date();
  const month = now.getMonth();
  const quarter = Math.floor(month / 3) + 1;
  const quarterEnd = new Date(now.getFullYear(), quarter * 3, 0);
  const daysLeft = Math.ceil((quarterEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return { quarter, daysLeft };
};

const getYearProgress = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const end = new Date(now.getFullYear(), 11, 31);
  return Math.round(((now.getTime() - start.getTime()) / (end.getTime() - start.getTime())) * 100);
};
const getTimeOfDay = () => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return { period: "morning", greeting: "Good morning", icon: "sun", message: "Start your day with a new escape" } as const;
  if (hour >= 12 && hour < 17) return { period: "afternoon", greeting: "Good afternoon", icon: "sun", message: "Perfect time to capture moments" } as const;
  if (hour >= 17 && hour < 21) return { period: "evening", greeting: "Good evening", icon: "sunset", message: "Reflect on today's adventures" } as const;
  return { period: "night", greeting: "Good night", icon: "moon", message: "Relive your favorite escapes" } as const;
};

const Home = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, signOut } = useAuth();
  const { quarter, daysLeft } = getQuarterInfo();
  const yearProgress = getYearProgress();
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<{ display_name: string | null; avatar_url: string | null }>({ display_name: null, avatar_url: null });

  // Handle Spotify callback
  useEffect(() => {
    const spotifyStatus = searchParams.get("spotify");
    if (spotifyStatus === "connected") {
      toast.success("Spotify connected ✓");
      searchParams.delete("spotify");
      setSearchParams(searchParams, { replace: true });
    } else if (spotifyStatus === "error") {
      toast.error("Spotify connection failed. Please try again.");
      searchParams.delete("spotify");
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (!user) return;

    // Fetch profile
    supabase.from("profiles").select("display_name, avatar_url").eq("id", user.id).single()
      .then(({ data }) => { if (data) setProfile(data); });

    const fetchAlbums = async () => {
      const { data } = await supabase
        .from("albums")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5);
      setAlbums((data as any) || []);
      setLoading(false);
    };
    fetchAlbums();

    // Real-time subscription
    const channel = supabase
      .channel("albums-home")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "albums" },
        () => { fetchAlbums(); }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  return (
    <div className="min-h-screen bg-background grain pb-24">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="pt-12 pb-6 flex items-start justify-between">
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-full overflow-hidden bg-muted border border-border flex-shrink-0 cursor-pointer"
              onClick={() => navigate("/settings")}
            >
              {profile.avatar_url ? (
                <img src={profile.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <User className="w-5 h-5 text-muted-foreground" />
                </div>
              )}
            </div>
            <div>
              <p className="text-sm text-muted-foreground font-body mb-0.5">
                {getTimeOfDay().greeting}{profile.display_name ? `, ${profile.display_name}` : ""}
              </p>
              <h1 className="text-2xl font-display font-bold text-foreground">Your Escapes</h1>
            </div>
          </motion.div>
          <div className="flex items-center gap-1 mt-1">
            <button
              onClick={() => navigate("/settings")}
              className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
              title="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              onClick={async () => { await signOut(); navigate("/login"); }}
              className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary transition-all"
              title="Sign out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Stats bar */}
        <div className="mb-8">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex gap-3"
          >
            <div className="flex-1 p-4 rounded-2xl glass">
              <p className="text-xs text-muted-foreground font-body mb-1">Q{quarter} Wrap</p>
              <p className="text-xl font-display font-bold text-primary">{daysLeft}d</p>
              <p className="text-xs text-muted-foreground font-body">left</p>
            </div>
            <div className="flex-1 p-4 rounded-2xl glass">
              <p className="text-xs text-muted-foreground font-body mb-1">Year</p>
              <div className="flex items-end gap-2">
                <p className="text-xl font-display font-bold text-foreground">{yearProgress}%</p>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${yearProgress}%` }}
                  transition={{ delay: 0.5, duration: 1 }}
                  className="h-full rounded-full bg-gradient-warm"
                />
              </div>
            </div>
            <div className="flex-1 p-4 rounded-2xl glass">
              <p className="text-xs text-muted-foreground font-body mb-1">Escapes</p>
              <p className="text-xl font-display font-bold text-foreground">{albums.length}</p>
              <p className="text-xs text-muted-foreground font-body">total</p>
            </div>
          </motion.div>
        </div>

        {/* Time-of-day greeting card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-8 p-4 rounded-2xl glass border-glow/10 flex items-center gap-4"
        >
          <div className="w-11 h-11 rounded-xl bg-gradient-warm flex items-center justify-center flex-shrink-0">
            {getTimeOfDay().icon === "sun" && <Sun className="w-5 h-5 text-primary-foreground" />}
            {getTimeOfDay().icon === "sunset" && <Sunset className="w-5 h-5 text-primary-foreground" />}
            {getTimeOfDay().icon === "moon" && <Moon className="w-5 h-5 text-primary-foreground" />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-display font-semibold text-foreground">{getTimeOfDay().message}</p>
            <p className="text-xs text-muted-foreground font-body mt-0.5">
              {albums.length === 0
                ? "Your escape journal awaits its first entry"
                : `You have ${albums.length} escape${albums.length !== 1 ? "s" : ""} so far this year`}
            </p>
          </div>
        </motion.div>

        {/* Insights */}
        <InsightsChart />

        {/* Recent Albums */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-display font-semibold text-foreground">Recent Escapes</h2>
            <button
              onClick={() => navigate("/escapes")}
              className="text-sm text-primary font-body flex items-center gap-1"
            >
              See all <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 rounded-2xl bg-card/60 animate-pulse" />
              ))}
            </div>
          ) : albums.length === 0 ? (
            <div className="text-center py-12 rounded-2xl glass">
              <p className="text-muted-foreground font-body mb-3">No escapes yet</p>
              <button
                onClick={() => navigate("/create")}
                className="px-5 py-2.5 rounded-xl bg-gradient-warm text-primary-foreground font-body font-medium text-sm"
              >
                Create your first escape
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {albums.map((album, i) => (
                <motion.div
                  key={album.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.1 }}
                  onClick={() => navigate(`/album/${album.id}`)}
                  className="flex gap-4 p-3 rounded-2xl glass cursor-pointer group hover:border-primary/20 transition-all"
                >
                  <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-muted">
                    {album.cover_url ? (
                      <img
                        src={album.cover_url}
                        alt={album.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-warm opacity-60" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 py-0.5">
                    <h3 className="font-display font-semibold text-foreground truncate">{album.title}</h3>
                    <p className="text-sm text-muted-foreground font-body flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-3 h-3" />
                      {album.occasion || album.location || "—"}
                    </p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-xs text-muted-foreground font-body flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {album.escape_date
                          ? format(new Date(album.escape_date), "MMM d, yyyy")
                          : format(new Date(album.created_at), "MMM d, yyyy")}
                      </span>
                      {album.mood && (
                        <span className="text-xs text-muted-foreground font-body flex items-center gap-1">
                          <Music className="w-3 h-3" />
                          {album.mood}
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* FAB */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.6, type: "spring" }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => navigate("/create")}
        className="fixed bottom-8 right-5 w-14 h-14 rounded-full bg-gradient-warm shadow-glow flex items-center justify-center z-50"
      >
        <Plus className="w-6 h-6 text-primary-foreground" />
      </motion.button>
    </div>
  );
};

export default Home;
