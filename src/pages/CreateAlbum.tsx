import { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, MapPin, Calendar, Tag, FileText, Music, ChevronDown, X, CalendarIcon } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";

const moods = ["chill", "hype", "romantic", "roadtrip", "nightlife"];
const occasions = ["Date Night", "Birthday", "Road Trip", "Beach Day", "Anniversary", "Adventure", "Concert", "Weekend Escape"];

const CreateAlbum = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [location, setLocation] = useState("");
  const [occasion, setOccasion] = useState("");
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [mood, setMood] = useState("");
  const [escapeDate, setEscapeDate] = useState<Date | undefined>(new Date());
  const [showOccasions, setShowOccasions] = useState(false);
  const [errors, setErrors] = useState<{ location?: string; occasion?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const albumTitle = location ? `${location} Escaped` : "Your Escape";

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const validate = () => {
    const newErrors: typeof errors = {};
    if (!location.trim()) newErrors.location = "Location is required";
    if (!occasion) newErrors.occasion = "Please select an occasion";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCreate = async () => {
    if (!validate() || !user) return;
    setIsSubmitting(true);
    try {
      const { error } = await supabase.from("albums").insert({
        title: albumTitle,
        location,
        occasion,
        mood: mood || null,
        notes: notes || null,
        tags: tags.length > 0 ? tags : null,
        user_id: user.id,
        escape_date: escapeDate ? format(escapeDate, "yyyy-MM-dd") : null,
      } as any);
      if (error) throw error;
      toast.success("Escapade created!");
      navigate("/home");
    } catch (err: any) {
      toast.error(err.message || "Failed to create escapade");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Shared input classes using design tokens
  const inputClasses =
    "w-full px-4 py-3.5 rounded-xl bg-[hsl(220,30%,95%)] border border-[hsl(215,30%,25%/0.15)] text-[hsl(222,60%,8%)] placeholder:text-[hsl(222,60%,8%/0.5)] font-body focus:outline-none focus:ring-2 focus:ring-glow/60 focus:border-glow/40 transition-all";

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-background/80 backdrop-blur-xl border-b border-border/50">
        <div className="max-w-[900px] mx-auto px-4 md:px-6 py-4 flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="font-display font-semibold text-foreground">New Escape</h2>
          <div className="w-5" />
        </div>
      </div>

      {/* Main content container */}
      <div className="max-w-[900px] mx-auto px-4 md:px-6 pt-8 pb-16">
        {/* Preview title */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-10 text-center">
          <p className="text-xs text-muted-foreground font-body mb-2 tracking-wide uppercase">Album title</p>
          <h1 className="text-3xl md:text-4xl font-display font-bold text-gradient">{albumTitle}</h1>
        </motion.div>

        {/* Form */}
        <div className="space-y-6 md:space-y-7">
          {/* Location */}
          <div>
            <label className="flex items-center gap-2 text-sm font-body text-muted-foreground mb-2">
              <MapPin className="w-4 h-4 shrink-0" /> Location <span className="text-glow">*</span>
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => { setLocation(e.target.value); if (errors.location) setErrors(prev => ({ ...prev, location: undefined })); }}
              placeholder="e.g., Diani, Nairobi, Mombasa"
              className={inputClasses}
            />
            <p className="text-xs text-muted-foreground/70 font-body mt-1.5 ml-1">Where did you escape to?</p>
            {errors.location && <p className="text-xs text-destructive font-body mt-1 ml-1">{errors.location}</p>}
          </div>

          {/* Occasion */}
          <div>
            <label className="flex items-center gap-2 text-sm font-body text-muted-foreground mb-2">
              <Calendar className="w-4 h-4 shrink-0" /> Occasion <span className="text-glow">*</span>
            </label>
            <button
              onClick={() => setShowOccasions(!showOccasions)}
              className={`${inputClasses} text-left flex items-center justify-between`}
            >
              <span className={occasion ? "text-[hsl(222,60%,8%)]" : "text-[hsl(222,60%,8%/0.5)]"}>
                {occasion || "Select occasion"}
              </span>
              <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${showOccasions ? "rotate-180" : ""}`} />
            </button>
            <p className="text-xs text-muted-foreground/70 font-body mt-1.5 ml-1">What was the occasion?</p>
            {errors.occasion && <p className="text-xs text-destructive font-body mt-1 ml-1">{errors.occasion}</p>}
            {showOccasions && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 flex flex-wrap gap-2"
              >
                {occasions.map((o) => (
                  <button
                    key={o}
                    onClick={() => { setOccasion(o); setShowOccasions(false); if (errors.occasion) setErrors(prev => ({ ...prev, occasion: undefined })); }}
                    className={`px-3.5 py-2 rounded-lg text-sm font-body transition-all ${
                      occasion === o
                        ? "bg-glow text-[hsl(222,60%,8%)] font-medium shadow-sm"
                        : "bg-card border border-border/60 text-card-foreground hover:border-glow/30"
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </motion.div>
            )}
          </div>

          {/* Escape Date */}
          <div>
            <label className="flex items-center gap-2 text-sm font-body text-muted-foreground mb-2">
              <CalendarIcon className="w-4 h-4 shrink-0" /> Date of Escape
            </label>
            <Popover>
              <PopoverTrigger asChild>
                <button className={`${inputClasses} text-left flex items-center justify-between`}>
                  <span className={escapeDate ? "text-[hsl(222,60%,8%)]" : "text-[hsl(222,60%,8%/0.5)]"}>
                    {escapeDate ? format(escapeDate, "PPP") : "Pick a date"}
                  </span>
                  <CalendarIcon className="w-4 h-4 text-muted-foreground" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarPicker
                  mode="single"
                  selected={escapeDate}
                  onSelect={setEscapeDate}
                  disabled={(date) => date > new Date()}
                  initialFocus
                  className={cn("p-3 pointer-events-auto")}
                />
              </PopoverContent>
            </Popover>
            <p className="text-xs text-muted-foreground/70 font-body mt-1.5 ml-1">When did this escape happen?</p>
          </div>

          {/* Mood */}
          <div>
            <label className="flex items-center gap-2 text-sm font-body text-muted-foreground mb-2">
              <Music className="w-4 h-4 shrink-0" /> Mood
            </label>
            <div className="flex gap-2.5 flex-wrap">
              {moods.map((m) => (
                <button
                  key={m}
                  onClick={() => setMood(mood === m ? "" : m)}
                  className={`px-5 py-2.5 rounded-full text-sm font-body capitalize transition-all border ${
                    mood === m
                      ? "bg-glow/20 border-glow text-glow font-medium shadow-[0_0_16px_-4px_hsl(var(--glow)/0.4)]"
                      : "bg-card/60 border-border/50 text-card-foreground hover:border-glow/30 hover:bg-card"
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
              <FileText className="w-4 h-4 shrink-0" /> Notes
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="How was it? Any highlights?"
              rows={3}
              className={`${inputClasses} resize-none`}
            />
          </div>

          {/* Tags */}
          <div>
            <label className="flex items-center gap-2 text-sm font-body text-muted-foreground mb-2">
              <Tag className="w-4 h-4 shrink-0" /> Tags
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addTag())}
                placeholder="Add a tag"
                className={`${inputClasses} flex-1`}
              />
              <button
                onClick={addTag}
                className="w-full sm:w-[120px] py-3.5 rounded-xl bg-glow/15 border border-glow/30 text-glow font-body font-medium hover:bg-glow/25 transition-all"
              >
                Add
              </button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {tags.map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-glow/10 text-glow text-sm font-body border border-glow/20">
                    {tag}
                    <button onClick={() => setTags(tags.filter((t) => t !== tag))} className="hover:text-glow/70 transition-colors">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* CTA */}
        <div className="mt-10 space-y-3">
          <motion.button
            whileHover={{ scale: 1.005 }}
            whileTap={{ scale: 0.995 }}
            onClick={handleCreate}
            disabled={isSubmitting}
            className="w-full py-4 rounded-xl bg-glow hover:bg-[hsl(39,50%,63%)] text-[hsl(220,40%,5%)] font-display font-semibold text-lg shadow-[0_4px_24px_-6px_hsl(var(--glow)/0.4)] disabled:opacity-50 transition-all"
          >
            {isSubmitting ? "Creating..." : "Add Escapade"}
          </motion.button>
          <button
            onClick={() => navigate(-1)}
            className="w-full py-3 text-muted-foreground hover:text-foreground font-body text-sm transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateAlbum;
