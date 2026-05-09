// Album Detail Page
import { useEffect, useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, Heart, Play, MapPin, Calendar, Music, Plus, Share2,
  MoreHorizontal, Image, X, ChevronLeft, ChevronRight,
  Trash2, Edit3, Star, Sparkles, Loader2, CheckCircle2,
  Pencil, PlusCircle, MessageSquare, ImageIcon, Download
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import { MediaUploader } from "@/components/MediaUploader";
import { SpotifySearchModal, useSpotifyConnection } from "@/components/SpotifyIntegration";
import { EditAlbumDialog } from "@/components/EditAlbumDialog";
import WrapViewer from "@/components/WrapViewer";

interface Album {
  id: string;
  title: string;
  occasion: string | null;
  escape_date: string | null;
  cover_url: string | null;
  mood: string | null;
  location: string | null;
  notes: string | null;
  tags: string[] | null;
  created_at: string;
}

interface MediaItem {
  id: string;
  file_url: string;
  caption: string | null;
  is_favorite: boolean;
  sort_order: number;
}

interface Track {
  id: string;
  track_name: string;
  artist: string | null;
  is_main: boolean;
  sort_order: number;
}

const AlbumDetail = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user } = useAuth();

  const [album, setAlbum] = useState<Album | null>(null);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [spotifyModalOpen, setSpotifyModalOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [uploadingCover, setUploadingCover] = useState(false);
  const [wrapOpen, setWrapOpen] = useState(false);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const spotify = useSpotifyConnection();

  const fetchAlbum = useCallback(async () => {
    if (!id || !user) return;
    setLoading(true);
    const [albumRes, mediaRes, tracksRes] = await Promise.all([
      supabase.from("albums").select("*").eq("id", id).single(),
      supabase.from("media").select("*").eq("album_id", id).order("sort_order"),
      supabase.from("soundtracks").select("*").eq("album_id", id).order("sort_order"),
    ]);
    if (albumRes.data) setAlbum(albumRes.data);
    if (mediaRes.data) setMedia(mediaRes.data);
    if (tracksRes.data) setTracks(tracksRes.data);
    setLoading(false);
  }, [id, user]);

  useEffect(() => { fetchAlbum(); }, [fetchAlbum]);

  const toggleFavorite = async (mediaId: string, current: boolean) => {
    await supabase.from("media").update({ is_favorite: !current }).eq("id", mediaId);
    setMedia((prev) => prev.map((m) => m.id === mediaId ? { ...m, is_favorite: !current } : m));
  };

  const setMainTrack = async (trackId: string) => {
    if (!id) return;
    await supabase.from("soundtracks").update({ is_main: false }).eq("album_id", id);
    await supabase.from("soundtracks").update({ is_main: true }).eq("id", trackId);
    setTracks((prev) => prev.map((t) => ({ ...t, is_main: t.id === trackId })));
    toast.success("Main track updated");
  };

  const removeTrack = async (trackId: string) => {
    await supabase.from("soundtracks").delete().eq("id", trackId);
    setTracks((prev) => prev.filter((t) => t.id !== trackId));
    toast.success("Track removed");
  };

  const deletePhoto = async (mediaId: string) => {
    await supabase.from("media").delete().eq("id", mediaId);
    setMedia((prev) => prev.filter((m) => m.id !== mediaId));
    setLightboxIndex(null);
    toast.success("Photo deleted");
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const deleteSelected = async () => {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    await Promise.all(ids.map((mid) => supabase.from("media").delete().eq("id", mid)));
    setMedia((prev) => prev.filter((m) => !selectedIds.has(m.id)));
    toast.success(`${ids.length} photo${ids.length > 1 ? "s" : ""} deleted`);
    setSelectedIds(new Set());
    setSelectMode(false);
  };

  const deleteAlbum = async () => {
    if (!id) return;
    await supabase.from("media").delete().eq("album_id", id);
    await supabase.from("soundtracks").delete().eq("album_id", id);
    await supabase.from("albums").delete().eq("id", id);
    toast.success("Album deleted");
    navigate("/home");
  };

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !id || !user) return;
    setUploadingCover(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `${user.id}/covers/${id}.${ext}`;
      const { error: uploadError } = await supabase.storage.from("media").upload(path, file, { upsert: true });
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from("media").getPublicUrl(path);
      await supabase.from("albums").update({ cover_url: publicUrl }).eq("id", id);
      setAlbum((prev) => prev ? { ...prev, cover_url: publicUrl } : prev);
      toast.success("Cover photo updated");
    } catch (err: any) {
      toast.error(err.message || "Failed to upload cover");
    } finally {
      setUploadingCover(false);
      if (coverInputRef.current) coverInputRef.current.value = "";
    }
  };

  const heroTitle = album?.location ? `${album.location} Escaped` : album?.title || "Your Escape";
  const coverUrl = album?.cover_url || media[0]?.file_url || "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&h=1000&fit=crop";

  if (loading) return <LoadingSkeleton />;
  if (!album) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="text-center">
        <p className="text-muted-foreground font-body mb-4">Album not found</p>
        <button onClick={() => navigate("/home")} className="text-primary font-body underline">Go home</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background grain pb-24">
      {/* Hero */}
      <div className="relative h-[50vh] max-h-[550px] overflow-hidden">
        <img src={coverUrl} alt={heroTitle} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/50 to-background/20" />

        {/* Top nav */}
        <div className="absolute top-0 left-0 right-0 z-10">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-4 flex items-center justify-between">
            <button onClick={() => navigate(-1)} className="w-10 h-10 rounded-full glass flex items-center justify-center">
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </button>
            <div className="flex gap-2">
              <button className="w-10 h-10 rounded-full glass flex items-center justify-center">
                <Share2 className="w-4 h-4 text-foreground" />
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="w-10 h-10 rounded-full glass flex items-center justify-center">
                    <MoreHorizontal className="w-4 h-4 text-foreground" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-card border-border">
                  <DropdownMenuItem onClick={() => coverInputRef.current?.click()} className="gap-2 text-foreground">
                    <ImageIcon className="w-4 h-4" /> {uploadingCover ? "Uploading…" : "Change Cover Photo"}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setEditOpen(true)} className="gap-2 text-foreground"><Edit3 className="w-4 h-4" /> Edit Album</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setDeleteOpen(true)} className="gap-2 text-destructive"><Trash2 className="w-4 h-4" /> Delete Album</DropdownMenuItem>
                </DropdownMenuContent>
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleCoverUpload}
                />
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Hero text */}
        <div className="absolute bottom-0 left-0 right-0">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-8">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <h1 className="text-3xl sm:text-4xl font-display font-bold text-foreground mb-2">{heroTitle}</h1>
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground font-body mb-4">
                {album.occasion && (
                  <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />{album.occasion}</span>
                )}
                {album.escape_date && (
                  <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />{format(new Date(album.escape_date), "MMM d, yyyy")}</span>
                )}
              </div>
              <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
                {album.mood && (
                  <span className="px-3 py-1 rounded-full bg-glow/20 text-glow text-xs font-body capitalize border border-glow/30 whitespace-nowrap">{album.mood}</span>
                )}
                {album.tags?.map((tag) => (
                  <span key={tag} className="px-3 py-1 rounded-full bg-muted/20 text-muted-foreground text-xs font-body whitespace-nowrap border border-border/30">#{tag}</span>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Notes */}
        {album.notes && (
          <div className="pt-6 pb-2">
            <p className="text-sm text-muted-foreground font-body italic leading-relaxed">"{album.notes}"</p>
          </div>
        )}

        {/* Generate Wrap CTA */}
        <div className="py-6">
          <button
            onClick={() => setWrapOpen(true)}
            className="w-full p-4 rounded-xl glass border-glow/20 hover:border-glow/40 transition-all flex items-center gap-4"
          >
            <div className="w-12 h-12 rounded-xl bg-gradient-warm flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="text-left">
              <p className="text-sm font-body font-semibold text-foreground">Generate Reel / Wrap</p>
              <p className="text-xs text-muted-foreground font-body">Quarterly + Yearly highlights</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground ml-auto" />
          </button>
        </div>

        {/* Soundtrack */}
        <section className="py-6 border-t border-border/20">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-display font-semibold text-foreground flex items-center gap-2">
              <Music className="w-5 h-5 text-glow" /> Soundtrack
            </h2>
            {spotify.connected ? (
              <button
                onClick={() => setSpotifyModalOpen(true)}
                className="text-sm text-glow font-body flex items-center gap-1 hover:opacity-80 transition-opacity"
              >
                <Plus className="w-4 h-4" /> Add from Spotify
              </button>
            ) : (
              <button
                onClick={spotify.connect}
                className="text-sm text-glow font-body flex items-center gap-1 hover:opacity-80 transition-opacity"
              >
                <Music className="w-4 h-4" /> Connect Spotify
              </button>
            )}
          </div>

          {!spotify.connected && !spotify.loading && (
            <div className="p-4 rounded-xl glass border-glow/20 mb-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#1DB954]/20 flex items-center justify-center flex-shrink-0">
                <Music className="w-5 h-5 text-[#1DB954]" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-body font-medium text-foreground">Connect Spotify</p>
                <p className="text-xs text-muted-foreground font-body">Add soundtracks to your escapes</p>
              </div>
              <button
                onClick={spotify.connect}
                className="px-3 py-1.5 rounded-lg bg-[#1DB954] text-white text-xs font-body font-medium hover:bg-[#1ed760] transition-colors"
              >
                Connect
              </button>
            </div>
          )}

          {tracks.length === 0 ? (
            <div className="p-6 rounded-xl glass text-center">
              <Music className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground font-body mb-1">No soundtrack yet</p>
              <p className="text-xs text-muted-foreground font-body">Add your first track to set the vibe</p>
            </div>
          ) : (
            <div className="space-y-2">
              {tracks.map((track, i) => (
                <motion.div
                  key={track.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                    track.is_main ? "bg-glow/10 border border-glow/25" : "glass"
                  }`}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    track.is_main ? "bg-gradient-warm" : "bg-muted/20"
                  }`}>
                    <Play className={`w-4 h-4 ${track.is_main ? "text-primary-foreground" : "text-muted-foreground"}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-body font-medium text-foreground text-sm truncate">{track.track_name}</p>
                    <p className="font-body text-xs text-muted-foreground truncate">{track.artist}</p>
                  </div>
                  {track.is_main && (
                    <span className="text-xs text-glow font-body font-medium px-2 py-1 rounded-full bg-glow/10 border border-glow/20 flex items-center gap-1">
                      <Star className="w-3 h-3" /> Main
                    </span>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-muted/20 transition-colors">
                        <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-card border-border">
                      {!track.is_main && (
                        <DropdownMenuItem onClick={() => setMainTrack(track.id)} className="gap-2 text-foreground">
                          <Star className="w-4 h-4" /> Set as Main
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem onClick={() => removeTrack(track.id)} className="gap-2 text-destructive">
                        <Trash2 className="w-4 h-4" /> Remove
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </motion.div>
              ))}
            </div>
          )}
        </section>

        {/* Moments */}
        <section className="py-6 border-t border-border/20">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-display font-semibold text-foreground flex items-center gap-2">
              <Image className="w-5 h-5 text-glow" /> Moments
            </h2>
            <div className="flex items-center gap-2">
              {media.length > 0 && !selectMode && (
                <button
                  onClick={() => setSelectMode(true)}
                  className="text-sm text-muted-foreground font-body hover:text-foreground transition-colors"
                >
                  Select
                </button>
              )}
              {selectMode && (
                <>
                  <button
                    onClick={() => {
                      if (selectedIds.size === media.length) setSelectedIds(new Set());
                      else setSelectedIds(new Set(media.map((m) => m.id)));
                    }}
                    className="text-xs text-primary font-body hover:opacity-80 transition-opacity"
                  >
                    {selectedIds.size === media.length ? "Deselect All" : "Select All"}
                  </button>
                  <button
                    onClick={() => { setSelectMode(false); setSelectedIds(new Set()); }}
                    className="text-xs text-muted-foreground font-body hover:text-foreground transition-colors"
                  >
                    Cancel
                  </button>
                </>
              )}
              {!selectMode && (
                <span className="text-sm text-muted-foreground font-body">{media.length} photos</span>
              )}
            </div>
          </div>

          {/* Select mode action bar */}
          {selectMode && selectedIds.size > 0 && (
            <div className="mb-4 p-3 rounded-xl glass border-destructive/20 flex items-center justify-between">
              <span className="text-sm font-body text-foreground">{selectedIds.size} selected</span>
              <button
                onClick={deleteSelected}
                className="px-4 py-1.5 rounded-lg bg-destructive text-destructive-foreground text-xs font-body font-medium hover:bg-destructive/90 transition-colors flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          )}

          {media.length === 0 ? (
            <div className="p-10 rounded-xl glass text-center">
              <Image className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground font-body mb-1">No moments yet</p>
              <p className="text-xs text-muted-foreground font-body mb-4">Capture your first memory</p>
              <MediaUploader albumId={id!} onUploadComplete={fetchAlbum} />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
                {media.map((photo, i) => (
                  <motion.div
                    key={photo.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 + i * 0.03 }}
                    className={`relative aspect-[4/5] rounded-xl overflow-hidden group cursor-pointer ${
                      selectMode && selectedIds.has(photo.id) ? "ring-2 ring-primary ring-offset-2 ring-offset-background" : ""
                    }`}
                    onClick={() => selectMode ? toggleSelect(photo.id) : setLightboxIndex(i)}
                  >
                    <img
                      src={photo.file_url}
                      alt={photo.caption || "Photo"}
                      className="w-full h-full object-cover transition-all duration-500 group-hover:scale-[1.03] group-hover:brightness-110"
                      loading="lazy"
                    />
                    {selectMode && (
                      <div className="absolute top-2 left-2 z-10">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
                          selectedIds.has(photo.id) ? "bg-primary" : "bg-background/60 border border-border"
                        }`}>
                          {selectedIds.has(photo.id) && <CheckCircle2 className="w-4 h-4 text-primary-foreground" />}
                        </div>
                      </div>
                    )}
                    {!selectMode && photo.is_favorite && (
                      <div className="absolute top-2 right-2">
                        <Heart className="w-4 h-4 text-glow fill-glow drop-shadow-md" />
                      </div>
                    )}
                    {!selectMode && photo.caption && (
                      <div className="absolute top-2 left-2">
                        <MessageSquare className="w-3.5 h-3.5 text-foreground/80 drop-shadow-md" />
                      </div>
                    )}
                    {photo.caption && (
                      <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-background/80 to-transparent">
                        <p className="text-xs text-foreground font-body truncate">{photo.caption}</p>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-background/0 group-hover:bg-background/10 transition-colors duration-300" />
                  </motion.div>
                ))}
              </div>

              {/* Upload CTA */}
              <div className="mt-5">
                <MediaUploader albumId={id!} onUploadComplete={fetchAlbum} />
              </div>
            </>
          )}
        </section>
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxIndex !== null && media[lightboxIndex] && (
          <Lightbox
            media={media}
            index={lightboxIndex}
            onClose={() => setLightboxIndex(null)}
            onNavigate={setLightboxIndex}
            onToggleFavorite={toggleFavorite}
            onDelete={deletePhoto}
            onUpdateCaption={async (mediaId, caption) => {
              await supabase.from("media").update({ caption }).eq("id", mediaId);
              setMedia((prev) => prev.map((m) => m.id === mediaId ? { ...m, caption } : m));
            }}
          />
        )}
      </AnimatePresence>

      {/* Spotify Search Modal */}
      <SpotifySearchModal
        open={spotifyModalOpen}
        onClose={() => setSpotifyModalOpen(false)}
        albumId={id!}
        onTrackAdded={fetchAlbum}
      />

      {/* Edit Album Dialog */}
      {album && (
        <EditAlbumDialog
          open={editOpen}
          onClose={() => setEditOpen(false)}
          album={album}
          onSaved={fetchAlbum}
        />
      )}

      {/* Delete Confirmation */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="bg-card border-border max-w-sm">
          <DialogTitle className="font-display text-foreground">Delete this escape?</DialogTitle>
          <DialogDescription className="font-body text-muted-foreground">
            This will permanently delete the album, all photos, and soundtracks. This action cannot be undone.
          </DialogDescription>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setDeleteOpen(false)} className="flex-1 py-2.5 rounded-xl border border-border text-sm font-body text-muted-foreground hover:bg-muted/10 transition-colors">
              Cancel
            </button>
            <button onClick={deleteAlbum} className="flex-1 py-2.5 rounded-xl bg-destructive text-destructive-foreground text-sm font-body font-medium hover:bg-destructive/90 transition-colors">
              Delete
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Wrap Viewer */}
      {album && (
        <WrapViewer
          open={wrapOpen}
          onClose={() => setWrapOpen(false)}
          album={album}
          media={media}
          trackCount={tracks.length}
        />
      )}
    </div>
  );
};

/* ── Lightbox ── */
interface LightboxProps {
  media: MediaItem[];
  index: number;
  onClose: () => void;
  onNavigate: (i: number) => void;
  onToggleFavorite: (id: string, current: boolean) => void;
  onDelete: (id: string) => void;
  onUpdateCaption: (id: string, caption: string | null) => void;
}

const MAX_CAPTION_LENGTH = 200;

const Lightbox = ({ media, index, onClose, onNavigate, onToggleFavorite, onDelete, onUpdateCaption }: LightboxProps) => {
  const item = media[index];
  const [editing, setEditing] = useState(false);
  const [captionDraft, setCaptionDraft] = useState(item.caption || "");
  const inputRef = useRef<HTMLInputElement>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  // Sync draft when navigating
  useEffect(() => {
    setCaptionDraft(item.caption || "");
    setEditing(false);
  }, [item.id, item.caption]);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (editing) return; // don't intercept while editing
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && index > 0) onNavigate(index - 1);
      if (e.key === "ArrowRight" && index < media.length - 1) onNavigate(index + 1);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [index, media.length, onClose, onNavigate, editing]);

  const saveCaption = () => {
    const trimmed = captionDraft.trim();
    onUpdateCaption(item.id, trimmed || null);
    setEditing(false);
  };

  const cancelEdit = () => {
    setCaptionDraft(item.caption || "");
    setEditing(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-background/95 backdrop-blur-xl flex flex-col"
    >
      {/* Top bar with caption */}
      <div className="backdrop-blur-md bg-background/60 border-b border-border/20">
        <div className="flex items-center justify-between p-4">
          <p className="text-sm text-muted-foreground font-body font-medium shrink-0">{index + 1} / {media.length}</p>

          {/* Caption area - center */}
          <div className="flex-1 mx-4 min-w-0">
            {editing ? (
              <div className="flex items-center gap-2">
                <div className="flex-1 relative">
                  <input
                    ref={inputRef}
                    dir="ltr"
                    value={captionDraft}
                    onChange={(e) => setCaptionDraft(e.target.value.slice(0, MAX_CAPTION_LENGTH))}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") { e.preventDefault(); saveCaption(); }
                      if (e.key === "Escape") { e.preventDefault(); cancelEdit(); }
                    }}
                    placeholder="Write a note…"
                    className="w-full bg-background/80 border border-border/60 rounded-lg pl-3 pr-14 py-2 text-sm text-foreground font-body placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-glow/50"
                    style={{ direction: 'ltr', textAlign: 'left', unicodeBidi: 'plaintext' }}
                    maxLength={MAX_CAPTION_LENGTH}
                    autoComplete="off"
                    autoCorrect="on"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground/50 font-body pointer-events-none">
                    {captionDraft.length}/{MAX_CAPTION_LENGTH}
                  </span>
                </div>
                <button onClick={saveCaption} className="px-3 py-2 rounded-lg bg-glow/20 text-glow text-xs font-body font-medium hover:bg-glow/30 transition-colors shrink-0">
                  Save
                </button>
                <button onClick={cancelEdit} className="px-3 py-2 rounded-lg bg-muted/20 text-muted-foreground text-xs font-body hover:bg-muted/30 transition-colors shrink-0">
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setEditing(true)}
                className="flex items-center gap-1.5 max-w-full group"
              >
                {item.caption ? (
                  <>
                    <p className="text-sm text-foreground/90 font-body truncate">{item.caption}</p>
                    <Pencil className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </>
                ) : (
                  <>
                    <PlusCircle className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
                    <span className="text-sm text-muted-foreground/60 font-body italic">Add a note…</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Action icons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onToggleFavorite(item.id, item.is_favorite)}
              className="w-10 h-10 rounded-full glass flex items-center justify-center"
            >
              <Heart className={`w-4 h-4 ${item.is_favorite ? "text-glow fill-glow" : "text-muted-foreground"}`} />
            </button>
            <button
              onClick={async () => {
                try {
                  const res = await fetch(item.file_url);
                  const blob = await res.blob();
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  const ext = (item.file_url.split("?")[0].split(".").pop() || "jpg").toLowerCase();
                  a.download = `${item.caption?.replace(/[^a-z0-9]/gi, "_").slice(0, 40) || `photo-${index + 1}`}.${ext}`;
                  document.body.appendChild(a);
                  a.click();
                  a.remove();
                  URL.revokeObjectURL(url);
                } catch {
                  window.open(item.file_url, "_blank");
                }
              }}
              className="w-10 h-10 rounded-full glass flex items-center justify-center"
              title="Download photo"
            >
              <Download className="w-4 h-4 text-foreground" />
            </button>
            <button
              onClick={() => setConfirmDeleteOpen(true)}
              className="w-10 h-10 rounded-full glass flex items-center justify-center"
              title="Delete photo"
            >
              <Trash2 className="w-4 h-4 text-destructive" />
            </button>
            <button onClick={onClose} className="w-10 h-10 rounded-full glass flex items-center justify-center">
              <X className="w-5 h-5 text-foreground" />
            </button>
          </div>
        </div>
      </div>

      {/* Image */}
      <div className="flex-1 flex items-center justify-center relative px-4">
        {index > 0 && (
          <button onClick={() => onNavigate(index - 1)} className="absolute left-4 w-10 h-10 rounded-full glass flex items-center justify-center z-10">
            <ChevronLeft className="w-5 h-5 text-foreground" />
          </button>
        )}
        <motion.img
          key={item.id}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          src={item.file_url}
          alt={item.caption || "Photo"}
          className="max-h-[80vh] max-w-full object-contain rounded-lg"
        />
        {index < media.length - 1 && (
          <button onClick={() => onNavigate(index + 1)} className="absolute right-4 w-10 h-10 rounded-full glass flex items-center justify-center z-10">
            <ChevronRight className="w-5 h-5 text-foreground" />
          </button>
        )}
      </div>

      {/* Delete Photo Confirmation */}
      <Dialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <DialogContent className="bg-card border-border max-w-sm">
          <DialogTitle className="font-display text-foreground">Delete this photo?</DialogTitle>
          <DialogDescription className="font-body text-muted-foreground">
            This will permanently remove the photo from the album. This action cannot be undone.
          </DialogDescription>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setConfirmDeleteOpen(false)} className="flex-1 py-2.5 rounded-xl border border-border text-sm font-body text-muted-foreground hover:bg-muted/10 transition-colors">
              Cancel
            </button>
            <button
              onClick={() => { onDelete(item.id); setConfirmDeleteOpen(false); }}
              className="flex-1 py-2.5 rounded-xl bg-destructive text-destructive-foreground text-sm font-body font-medium hover:bg-destructive/90 transition-colors"
            >
              Delete
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

/* ── Loading Skeleton ── */
const LoadingSkeleton = () => (
  <div className="min-h-screen bg-background grain">
    <Skeleton className="h-[50vh] w-full rounded-none" />
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-6 space-y-6">
      <div className="space-y-3">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-3 w-32" />
      </div>
      <Skeleton className="h-16 w-full rounded-xl" />
      <div className="space-y-2">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[4/5] rounded-xl" />
        ))}
      </div>
    </div>
  </div>
);

export default AlbumDetail;
