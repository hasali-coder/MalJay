import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Download, Loader2, Heart, Image, Music, MapPin, Calendar, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface WrapData {
  headline: string;
  summary: string;
  vibe: string;
  emoji: string;
}

interface WrapViewerProps {
  open: boolean;
  onClose: () => void;
  album: {
    id: string;
    title: string;
    location: string | null;
    occasion: string | null;
    escape_date: string | null;
    mood: string | null;
    notes: string | null;
    cover_url: string | null;
  };
  media: { id: string; file_url: string; caption: string | null; is_favorite: boolean }[];
  trackCount: number;
}

type AspectRatio = "9:16" | "1:1";

const SLIDE_DURATION = 3500;

const WrapViewer = ({ open, onClose, album, media, trackCount }: WrapViewerProps) => {
  const [wrapData, setWrapData] = useState<WrapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("9:16");
  const [autoPlay, setAutoPlay] = useState(true);

  const favoriteCount = media.filter((m) => m.is_favorite).length;
  const topCaption = media.find((m) => m.caption)?.caption || null;

  // Slides: intro → stats → photos (up to 6) → outro
  const photoSlides = media.slice(0, 6);
  const totalSlides = 2 + photoSlides.length + 1; // intro + stats + photos + outro

  const generateWrap = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-wrap", {
        body: {
          album,
          photoCount: media.length,
          trackCount,
          favoriteCount,
          topCaption,
        },
      });
      if (error) throw error;
      setWrapData(data);
    } catch (e) {
      console.error("Wrap generation failed:", e);
      setWrapData({
        headline: album.title,
        summary: "A beautiful escape worth remembering.",
        vibe: album.mood || "memorable",
        emoji: "✨",
      });
    } finally {
      setLoading(false);
    }
  }, [album, media.length, trackCount, favoriteCount, topCaption]);

  useEffect(() => {
    if (open) {
      setCurrentSlide(0);
      setAutoPlay(true);
      generateWrap();
    }
  }, [open, generateWrap]);

  // Auto-advance slides
  useEffect(() => {
    if (!autoPlay || loading || !open) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => {
        if (prev >= totalSlides - 1) {
          setAutoPlay(false);
          return prev;
        }
        return prev + 1;
      });
    }, SLIDE_DURATION);
    return () => clearInterval(timer);
  }, [autoPlay, loading, open, totalSlides]);

  const goTo = (dir: "prev" | "next") => {
    setAutoPlay(false);
    setCurrentSlide((prev) => {
      if (dir === "prev") return Math.max(0, prev - 1);
      return Math.min(totalSlides - 1, prev + 1);
    });
  };

  const containerClass = aspectRatio === "9:16"
    ? "w-[340px] h-[604px] sm:w-[360px] sm:h-[640px]"
    : "w-[340px] h-[340px] sm:w-[400px] sm:h-[400px]";

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[60] bg-background/95 backdrop-blur-xl flex flex-col items-center justify-center"
      >
        {/* Top bar */}
        <div className="absolute top-0 left-0 right-0 flex items-center justify-between p-4 z-10">
          <div className="flex items-center gap-3">
            <button onClick={onClose} className="w-10 h-10 rounded-full glass flex items-center justify-center">
              <X className="w-5 h-5 text-foreground" />
            </button>
            <h2 className="text-sm font-display font-semibold text-foreground">Your Wrap</h2>
          </div>

          {/* Aspect ratio toggle */}
          <div className="flex items-center gap-1 p-1 rounded-xl glass">
            <button
              onClick={() => setAspectRatio("9:16")}
              className={`px-3 py-1.5 rounded-lg text-xs font-body font-medium transition-all ${
                aspectRatio === "9:16" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              9:16
            </button>
            <button
              onClick={() => setAspectRatio("1:1")}
              className={`px-3 py-1.5 rounded-lg text-xs font-body font-medium transition-all ${
                aspectRatio === "1:1" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              1:1
            </button>
          </div>
        </div>

        {/* Wrap container */}
        <div className="relative">
          {loading ? (
            <div className={`${containerClass} rounded-2xl glass flex items-center justify-center`}>
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin text-glow mx-auto mb-3" />
                <p className="text-sm text-muted-foreground font-body">Generating your wrap…</p>
              </div>
            </div>
          ) : (
            <div className={`${containerClass} rounded-2xl overflow-hidden relative bg-surface shadow-2xl`}>
              {/* Progress dots */}
              <div className="absolute top-3 left-3 right-3 z-20 flex gap-1">
                {Array.from({ length: totalSlides }).map((_, i) => (
                  <div key={i} className="flex-1 h-[3px] rounded-full overflow-hidden bg-foreground/20">
                    <motion.div
                      className="h-full bg-foreground/80 rounded-full"
                      initial={{ width: "0%" }}
                      animate={{
                        width: i < currentSlide ? "100%" : i === currentSlide ? "100%" : "0%",
                      }}
                      transition={i === currentSlide ? { duration: SLIDE_DURATION / 1000, ease: "linear" } : { duration: 0.2 }}
                    />
                  </div>
                ))}
              </div>

              <AnimatePresence mode="wait">
                {/* Slide 0: Intro */}
                {currentSlide === 0 && (
                  <SlideWrapper key="intro">
                    <div className="absolute inset-0">
                      <img
                        src={album.cover_url || media[0]?.file_url || ""}
                        className="w-full h-full object-cover"
                        alt=""
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/70 to-surface/30" />
                    </div>
                    <div className="relative z-10 flex flex-col items-center justify-end h-full pb-16 px-6 text-center">
                      <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="text-5xl mb-4"
                      >
                        {wrapData?.emoji}
                      </motion.p>
                      <motion.h1
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 }}
                        className="text-3xl font-display font-bold text-foreground mb-3"
                      >
                        {wrapData?.headline}
                      </motion.h1>
                      <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.7 }}
                        className="text-sm text-muted-foreground font-body max-w-[250px]"
                      >
                        {wrapData?.summary}
                      </motion.p>
                    </div>
                  </SlideWrapper>
                )}

                {/* Slide 1: Stats */}
                {currentSlide === 1 && (
                  <SlideWrapper key="stats">
                    <div className="absolute inset-0 bg-gradient-to-br from-surface-elevated to-surface" />
                    <div className="relative z-10 flex flex-col items-center justify-center h-full px-8">
                      <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-xs text-glow font-body uppercase tracking-widest mb-8"
                      >
                        Your Escape in Numbers
                      </motion.p>

                      <div className="w-full space-y-5">
                        <StatRow icon={<Image className="w-5 h-5" />} label="Moments captured" value={media.length} delay={0.2} />
                        <StatRow icon={<Heart className="w-5 h-5" />} label="Favorite memories" value={favoriteCount} delay={0.4} />
                        <StatRow icon={<Music className="w-5 h-5" />} label="Soundtrack tracks" value={trackCount} delay={0.6} />
                        {album.location && (
                          <StatRow icon={<MapPin className="w-5 h-5" />} label="Location" value={album.location} delay={0.8} />
                        )}
                        {album.escape_date && (
                          <StatRow icon={<Calendar className="w-5 h-5" />} label="Date" value={new Date(album.escape_date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} delay={1.0} />
                        )}
                      </div>

                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1.2 }}
                        className="mt-8 px-4 py-2 rounded-full bg-glow/10 border border-glow/20"
                      >
                        <p className="text-xs text-glow font-body font-medium capitalize">Vibe: {wrapData?.vibe}</p>
                      </motion.div>
                    </div>
                  </SlideWrapper>
                )}

                {/* Photo slides */}
                {currentSlide >= 2 && currentSlide < 2 + photoSlides.length && (
                  <SlideWrapper key={`photo-${currentSlide}`}>
                    <img
                      src={photoSlides[currentSlide - 2].file_url}
                      className="w-full h-full object-cover"
                      alt=""
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-surface/80 via-transparent to-transparent" />
                    {photoSlides[currentSlide - 2].caption && (
                      <div className="absolute bottom-0 left-0 right-0 p-6 z-10">
                        <motion.p
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="text-sm text-foreground font-body italic text-center"
                        >
                          "{photoSlides[currentSlide - 2].caption}"
                        </motion.p>
                      </div>
                    )}
                    {photoSlides[currentSlide - 2].is_favorite && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.3, type: "spring" }}
                        className="absolute top-8 right-4 z-10"
                      >
                        <Heart className="w-6 h-6 text-glow fill-glow drop-shadow-lg" />
                      </motion.div>
                    )}
                  </SlideWrapper>
                )}

                {/* Outro */}
                {currentSlide === totalSlides - 1 && (
                  <SlideWrapper key="outro">
                    <div className="absolute inset-0 bg-gradient-to-br from-surface-elevated to-surface" />
                    <div className="relative z-10 flex flex-col items-center justify-center h-full px-8 text-center">
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{ type: "spring", delay: 0.2 }}
                      >
                        <Sparkles className="w-12 h-12 text-glow mx-auto mb-4" />
                      </motion.div>
                      <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                        className="text-2xl font-display font-bold text-foreground mb-2"
                      >
                        {album.title}
                      </motion.h2>
                      <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.6 }}
                        className="text-sm text-muted-foreground font-body mb-8"
                      >
                        Made with MalJay
                      </motion.p>
                      <motion.button
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8 }}
                        onClick={() => {
                          setCurrentSlide(0);
                          setAutoPlay(true);
                        }}
                        className="px-6 py-3 rounded-xl bg-gradient-warm text-primary-foreground font-display font-semibold text-sm shadow-glow"
                      >
                        Replay
                      </motion.button>
                    </div>
                  </SlideWrapper>
                )}
              </AnimatePresence>

              {/* Tap zones for nav */}
              <div className="absolute inset-0 z-30 flex">
                <button className="w-1/3 h-full" onClick={() => goTo("prev")} />
                <div className="w-1/3" />
                <button className="w-1/3 h-full" onClick={() => goTo("next")} />
              </div>
            </div>
          )}

          {/* Navigation arrows (desktop) */}
          {!loading && (
            <>
              {currentSlide > 0 && (
                <button
                  onClick={() => goTo("prev")}
                  className="absolute left-[-52px] top-1/2 -translate-y-1/2 w-10 h-10 rounded-full glass flex items-center justify-center hidden sm:flex"
                >
                  <ChevronLeft className="w-5 h-5 text-foreground" />
                </button>
              )}
              {currentSlide < totalSlides - 1 && (
                <button
                  onClick={() => goTo("next")}
                  className="absolute right-[-52px] top-1/2 -translate-y-1/2 w-10 h-10 rounded-full glass flex items-center justify-center hidden sm:flex"
                >
                  <ChevronRight className="w-5 h-5 text-foreground" />
                </button>
              )}
            </>
          )}
        </div>

        {/* Bottom info */}
        {!loading && (
          <div className="mt-6 text-center">
            <p className="text-xs text-muted-foreground font-body">
              Tap left/right to navigate • {currentSlide + 1}/{totalSlides}
            </p>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};

/* Slide animation wrapper */
const SlideWrapper = ({ children }: { children: React.ReactNode }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    transition={{ duration: 0.4 }}
    className="absolute inset-0"
  >
    {children}
  </motion.div>
);

/* Stat row */
const StatRow = ({
  icon,
  label,
  value,
  delay,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  delay: number;
}) => (
  <motion.div
    initial={{ opacity: 0, x: -20 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay }}
    className="flex items-center gap-4 p-3 rounded-xl bg-foreground/5 border border-border/10"
  >
    <div className="w-10 h-10 rounded-lg bg-glow/10 flex items-center justify-center text-glow shrink-0">
      {icon}
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-xs text-muted-foreground font-body">{label}</p>
      <p className="text-lg font-display font-bold text-foreground truncate">{String(value)}</p>
    </div>
  </motion.div>
);

export default WrapViewer;
