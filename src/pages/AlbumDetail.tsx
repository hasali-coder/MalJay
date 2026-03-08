import { motion } from "framer-motion";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Heart, Play, MapPin, Calendar, Music, Plus, Share2, MoreHorizontal, Image } from "lucide-react";

const mockAlbum = {
  id: "1",
  title: "Diani Escaped",
  occasion: "Beach Getaway",
  date: "Feb 14, 2026",
  mood: "romantic",
  notes: "The most incredible sunset we've ever seen. Pure magic ✨",
  coverUrl: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&h=1000&fit=crop",
  tags: ["beach", "sunset", "valentine"],
  photos: [
    { id: "p1", url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&h=400&fit=crop", caption: "Endless blue", isFavorite: true },
    { id: "p2", url: "https://images.unsplash.com/photo-1519046904884-53103b34b206?w=400&h=400&fit=crop", caption: "Morning walk", isFavorite: false },
    { id: "p3", url: "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=400&h=400&fit=crop", caption: "Paradise found", isFavorite: true },
    { id: "p4", url: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=400&h=400&fit=crop", caption: "Golden hour", isFavorite: false },
    { id: "p5", url: "https://images.unsplash.com/photo-1468413253725-0d5181091126?w=400&h=400&fit=crop", caption: "Us ❤️", isFavorite: true },
    { id: "p6", url: "https://images.unsplash.com/photo-1504681869696-d977211a5f4c?w=400&h=400&fit=crop", caption: "Night sky", isFavorite: false },
  ],
  tracks: [
    { id: "t1", name: "Blinding Lights", artist: "The Weeknd", isMain: true },
    { id: "t2", name: "Kiss Me More", artist: "Doja Cat ft. SZA", isMain: false },
    { id: "t3", name: "Adorn", artist: "Miguel", isMain: false },
    { id: "t4", name: "Best Part", artist: "Daniel Caesar ft. H.E.R.", isMain: false },
  ],
};

const AlbumDetail = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  return (
    <div className="min-h-screen bg-background grain pb-24">
      {/* Cover image */}
      <div className="relative h-[45vh] max-h-[500px] overflow-hidden">
        <img
          src={mockAlbum.coverUrl}
          alt={mockAlbum.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />

        {/* Nav overlay */}
        <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between z-10">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-full glass flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <div className="flex gap-2">
            <button className="w-10 h-10 rounded-full glass flex items-center justify-center">
              <Share2 className="w-4 h-4 text-foreground" />
            </button>
            <button className="w-10 h-10 rounded-full glass flex items-center justify-center">
              <MoreHorizontal className="w-4 h-4 text-foreground" />
            </button>
          </div>
        </div>

        {/* Title overlay */}
        <div className="absolute bottom-0 left-0 right-0 px-5 pb-6">
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-3xl font-display font-bold text-foreground mb-1">{mockAlbum.title}</h1>
            <div className="flex items-center gap-3 text-sm text-muted-foreground font-body">
              <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{mockAlbum.occasion}</span>
              <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{mockAlbum.date}</span>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Content container – constrained on desktop */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* Mood & Notes */}
        <div className="pt-4 pb-2">
          <div className="flex items-center gap-2 mb-3">
            <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-body capitalize">{mockAlbum.mood}</span>
            {mockAlbum.tags.map((tag) => (
              <span key={tag} className="px-3 py-1 rounded-full bg-muted text-muted-foreground text-xs font-body">#{tag}</span>
            ))}
          </div>
          {mockAlbum.notes && (
            <p className="text-sm text-secondary-foreground font-body italic leading-relaxed">"{mockAlbum.notes}"</p>
          )}
        </div>

        {/* Soundtrack section */}
        <div className="py-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-display font-semibold text-foreground flex items-center gap-2">
              <Music className="w-5 h-5 text-primary" /> Soundtrack
            </h2>
            <button className="text-sm text-primary font-body flex items-center gap-1">
              <Plus className="w-4 h-4" /> Add
            </button>
          </div>

          <div className="space-y-2">
            {mockAlbum.tracks.map((track, i) => (
              <motion.div
                key={track.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + i * 0.05 }}
                className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                  track.isMain ? "bg-primary/10 border border-primary/20" : "glass"
                }`}
              >
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  track.isMain ? "bg-gradient-warm" : "bg-muted"
                }`}>
                  <Play className={`w-4 h-4 ${track.isMain ? "text-primary-foreground" : "text-muted-foreground"}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-body font-medium text-foreground text-sm truncate">{track.name}</p>
                  <p className="font-body text-xs text-muted-foreground truncate">{track.artist}</p>
                </div>
                {track.isMain && (
                  <span className="text-xs text-primary font-body font-medium px-2 py-1 rounded-full bg-primary/10">Main</span>
                )}
              </motion.div>
            ))}
          </div>
        </div>

        {/* Photos Grid */}
        <div className="py-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-display font-semibold text-foreground flex items-center gap-2">
              <Image className="w-5 h-5 text-primary" /> Moments
            </h2>
            <span className="text-sm text-muted-foreground font-body">{mockAlbum.photos.length} photos</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-3">
            {mockAlbum.photos.map((photo, i) => (
              <motion.div
                key={photo.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 + i * 0.05 }}
                className="relative aspect-[4/5] max-h-[320px] rounded-xl overflow-hidden group cursor-pointer"
              >
                <img
                  src={photo.url}
                  alt={photo.caption}
                  className="w-full h-full object-cover transition-all duration-500 group-hover:scale-[1.02] group-hover:brightness-110"
                />
                {photo.isFavorite && (
                  <div className="absolute top-2 right-2">
                    <Heart className="w-4 h-4 text-primary fill-primary" />
                  </div>
                )}
                {photo.caption && (
                  <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-background/80 to-transparent">
                    <p className="text-xs text-foreground font-body truncate">{photo.caption}</p>
                  </div>
                )}
              </motion.div>
            ))}
          </div>

          {/* Add photos button */}
          <button className="w-full mt-4 py-4 rounded-xl glass text-muted-foreground font-body flex items-center justify-center gap-2 hover:border-primary/20 transition-all">
            <Plus className="w-5 h-5" /> Add Photos
          </button>
        </div>
      </div>
    </div>
  );
};

export default AlbumDetail;
