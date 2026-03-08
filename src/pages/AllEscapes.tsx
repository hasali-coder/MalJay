import { useEffect, useState, useMemo } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, MapPin, Calendar, Music, Search, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";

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

const AllEscapes = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search.trim()) return albums;
    const q = search.toLowerCase();
    return albums.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.location?.toLowerCase().includes(q) ||
        a.occasion?.toLowerCase().includes(q) ||
        a.mood?.toLowerCase().includes(q)
    );
  }, [albums, search]);

  useEffect(() => {
    if (!user) return;
    const fetchAlbums = async () => {
      const { data } = await supabase
        .from("albums")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      setAlbums((data as any) || []);
      setLoading(false);
    };
    fetchAlbums();
  }, [user]);

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-20 bg-background/80 backdrop-blur-xl border-b border-border/50">
        <div className="max-w-[900px] mx-auto px-4 md:px-6 py-4 flex items-center justify-between">
          <button onClick={() => navigate("/home")} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="font-display font-semibold text-foreground">All Escapes</h2>
          <div className="w-5" />
        </div>
      </div>

      <div className="max-w-[900px] mx-auto px-4 md:px-6 pt-4 pb-16">
        {/* Search */}
        <div className="relative mb-5">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, location, occasion…"
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-card border border-border/50 text-sm font-body text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-all"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 rounded-2xl bg-card/60 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground font-body">{search ? "No escapes match your search" : "No escapes yet. Create your first one!"}</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((album, i) => (
              <motion.div
                key={album.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => navigate(`/album/${album.id}`)}
                className="flex gap-4 p-3 rounded-2xl glass cursor-pointer group hover:border-primary/20 transition-all"
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-muted">
                  {album.cover_url ? (
                    <img src={album.cover_url} alt={album.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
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
                      {album.escape_date ? format(new Date(album.escape_date), "MMM d, yyyy") : format(new Date(album.created_at), "MMM d, yyyy")}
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
  );
};

export default AllEscapes;
