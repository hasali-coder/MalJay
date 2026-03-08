import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Plus, MapPin, Music, Calendar, ChevronRight } from "lucide-react";

const mockAlbums = [
  {
    id: "1",
    title: "Diani Escaped",
    occasion: "Beach Getaway",
    date: "Feb 14, 2026",
    coverUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&h=500&fit=crop",
    photoCount: 24,
    trackCount: 8,
    mood: "romantic",
  },
  {
    id: "2",
    title: "Nairobi Escaped",
    occasion: "Date Night",
    date: "Jan 28, 2026",
    coverUrl: "https://images.unsplash.com/photo-1611348586804-61bf6c080437?w=400&h=500&fit=crop",
    photoCount: 12,
    trackCount: 5,
    mood: "nightlife",
  },
  {
    id: "3",
    title: "Mombasa Escaped",
    occasion: "Road Trip",
    date: "Dec 20, 2025",
    coverUrl: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=400&h=500&fit=crop",
    photoCount: 48,
    trackCount: 15,
    mood: "roadtrip",
  },
];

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

const Home = () => {
  const navigate = useNavigate();
  const { quarter, daysLeft } = getQuarterInfo();
  const yearProgress = getYearProgress();

  return (
    <div className="min-h-screen bg-background grain pb-24">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
      {/* Header */}
      <div className="pt-12 pb-6">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-sm text-muted-foreground font-body mb-1">Welcome back</p>
          <h1 className="text-2xl font-display font-bold text-foreground">Your Escapes</h1>
        </motion.div>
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
            <p className="text-xl font-display font-bold text-foreground">{mockAlbums.length}</p>
            <p className="text-xs text-muted-foreground font-body">total</p>
          </div>
        </motion.div>
      </div>

      {/* Recent Albums */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-display font-semibold text-foreground">Recent Escapes</h2>
          <button className="text-sm text-primary font-body flex items-center gap-1">
            See all <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          {mockAlbums.map((album, i) => (
            <motion.div
              key={album.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.1 }}
              onClick={() => navigate(`/album/${album.id}`)}
              className="flex gap-4 p-3 rounded-2xl glass cursor-pointer group hover:border-primary/20 transition-all"
            >
              <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0">
                <img
                  src={album.coverUrl}
                  alt={album.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="flex-1 min-w-0 py-0.5">
                <h3 className="font-display font-semibold text-foreground truncate">{album.title}</h3>
                <p className="text-sm text-muted-foreground font-body flex items-center gap-1.5 mt-0.5">
                  <MapPin className="w-3 h-3" />
                  {album.occasion}
                </p>
                <div className="flex items-center gap-3 mt-2">
                  <span className="text-xs text-muted-foreground font-body flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {album.date}
                  </span>
                  <span className="text-xs text-muted-foreground font-body flex items-center gap-1">
                    <Music className="w-3 h-3" />
                    {album.trackCount} tracks
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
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
