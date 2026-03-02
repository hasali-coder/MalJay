import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, MapPin, Calendar, Tag, FileText, Music, ChevronDown, X } from "lucide-react";

const moods = ["chill", "hype", "romantic", "roadtrip", "nightlife"];
const occasions = ["Date Night", "Birthday", "Road Trip", "Beach Day", "Anniversary", "Adventure", "Concert", "Weekend Escape"];

const CreateAlbum = () => {
  const navigate = useNavigate();
  const [location, setLocation] = useState("");
  const [occasion, setOccasion] = useState("");
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [mood, setMood] = useState("");
  const [showOccasions, setShowOccasions] = useState(false);

  const albumTitle = location ? `${location} Escaped` : "Your Escape";

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const handleCreate = () => {
    // TODO: Save to DB
    navigate("/home");
  };

  return (
    <div className="min-h-screen bg-background grain pb-12">
      {/* Header */}
      <div className="sticky top-0 z-20 px-5 py-4 bg-background/80 backdrop-blur-xl border-b border-border/50">
        <div className="flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="font-display font-semibold text-foreground">New Escape</h2>
          <div className="w-5" />
        </div>
      </div>

      <div className="px-5 pt-6">
        {/* Preview title */}
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-8 text-center">
          <p className="text-xs text-muted-foreground font-body mb-2">Album title</p>
          <h1 className="text-2xl font-display font-bold text-gradient">{albumTitle}</h1>
        </motion.div>

        {/* Form */}
        <div className="space-y-5">
          {/* Location */}
          <div>
            <label className="flex items-center gap-2 text-sm font-body text-muted-foreground mb-2">
              <MapPin className="w-4 h-4" /> Location *
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Diani, Nairobi, Mombasa"
              className="w-full px-4 py-3.5 rounded-xl bg-secondary border border-border text-foreground placeholder:text-muted-foreground font-body focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            />
          </div>

          {/* Occasion */}
          <div>
            <label className="flex items-center gap-2 text-sm font-body text-muted-foreground mb-2">
              <Calendar className="w-4 h-4" /> Occasion *
            </label>
            <button
              onClick={() => setShowOccasions(!showOccasions)}
              className="w-full px-4 py-3.5 rounded-xl bg-secondary border border-border text-left font-body flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
            >
              <span className={occasion ? "text-foreground" : "text-muted-foreground"}>
                {occasion || "Select occasion"}
              </span>
              <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${showOccasions ? "rotate-180" : ""}`} />
            </button>
            {showOccasions && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-2 flex flex-wrap gap-2"
              >
                {occasions.map((o) => (
                  <button
                    key={o}
                    onClick={() => { setOccasion(o); setShowOccasions(false); }}
                    className={`px-3 py-2 rounded-lg text-sm font-body transition-all ${
                      occasion === o
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-secondary-foreground hover:bg-muted"
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </motion.div>
            )}
          </div>

          {/* Mood */}
          <div>
            <label className="flex items-center gap-2 text-sm font-body text-muted-foreground mb-2">
              <Music className="w-4 h-4" /> Mood
            </label>
            <div className="flex gap-2 flex-wrap">
              {moods.map((m) => (
                <button
                  key={m}
                  onClick={() => setMood(mood === m ? "" : m)}
                  className={`px-4 py-2 rounded-full text-sm font-body capitalize transition-all ${
                    mood === m
                      ? "bg-gradient-warm text-primary-foreground shadow-glow"
                      : "glass text-secondary-foreground hover:border-primary/20"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="flex items-center gap-2 text-sm font-body text-muted-foreground mb-2">
              <FileText className="w-4 h-4" /> Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="How was it? Any highlights?"
              rows={3}
              className="w-full px-4 py-3.5 rounded-xl bg-secondary border border-border text-foreground placeholder:text-muted-foreground font-body focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all resize-none"
            />
          </div>

          {/* Tags */}
          <div>
            <label className="flex items-center gap-2 text-sm font-body text-muted-foreground mb-2">
              <Tag className="w-4 h-4" /> Tags
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                placeholder="Add a tag"
                className="flex-1 px-4 py-3.5 rounded-xl bg-secondary border border-border text-foreground placeholder:text-muted-foreground font-body focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
              />
              <button onClick={addTag} className="px-4 py-3.5 rounded-xl bg-primary text-primary-foreground font-body font-medium">
                Add
              </button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {tags.map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-body">
                    {tag}
                    <button onClick={() => setTags(tags.filter((t) => t !== tag))}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Create button */}
        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={handleCreate}
          disabled={!location || !occasion}
          className="w-full mt-8 py-4 rounded-xl bg-gradient-warm text-primary-foreground font-display font-semibold text-lg shadow-glow disabled:opacity-40 disabled:shadow-none transition-all"
        >
          Create Escape
        </motion.button>
      </div>
    </div>
  );
};

export default CreateAlbum;
