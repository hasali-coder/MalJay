import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { X, Loader2 } from "lucide-react";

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
}

interface EditAlbumDialogProps {
  open: boolean;
  onClose: () => void;
  album: Album;
  onSaved: () => void;
}

const MOOD_OPTIONS = ["Chill", "Romantic", "Adventure", "Party", "Reflective", "Euphoric", "Nostalgic"];

export const EditAlbumDialog = ({ open, onClose, album, onSaved }: EditAlbumDialogProps) => {
  const [title, setTitle] = useState(album.title);
  const [location, setLocation] = useState(album.location || "");
  const [occasion, setOccasion] = useState(album.occasion || "");
  const [escapeDate, setEscapeDate] = useState(album.escape_date || "");
  const [mood, setMood] = useState(album.mood || "");
  const [notes, setNotes] = useState(album.notes || "");
  const [tags, setTags] = useState<string[]>(album.tags || []);
  const [tagInput, setTagInput] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle(album.title);
      setLocation(album.location || "");
      setOccasion(album.occasion || "");
      setEscapeDate(album.escape_date || "");
      setMood(album.mood || "");
      setNotes(album.notes || "");
      setTags(album.tags || []);
      setTagInput("");
    }
  }, [open, album]);

  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !tags.includes(t)) {
      setTags([...tags, t]);
    }
    setTagInput("");
  };

  const removeTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
  };

  const handleSave = async () => {
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("albums")
      .update({
        title: title.trim(),
        location: location.trim() || null,
        occasion: occasion.trim() || null,
        escape_date: escapeDate || null,
        mood: mood || null,
        notes: notes.trim() || null,
        tags: tags.length > 0 ? tags : null,
      })
      .eq("id", album.id);

    setSaving(false);
    if (error) {
      toast.error("Failed to update album");
    } else {
      toast.success("Album updated");
      onSaved();
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="bg-card border-border max-w-md max-h-[90vh] overflow-y-auto">
        <DialogTitle className="font-display text-lg text-foreground">Edit Escape</DialogTitle>

        <div className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground font-body">Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} className="bg-background border-border font-body" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-body">Location</Label>
              <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Bali" className="bg-background border-border font-body" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground font-body">Occasion</Label>
              <Input value={occasion} onChange={(e) => setOccasion(e.target.value)} placeholder="e.g. Anniversary" className="bg-background border-border font-body" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground font-body">Date</Label>
            <Input type="date" value={escapeDate} onChange={(e) => setEscapeDate(e.target.value)} className="bg-background border-border font-body" />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground font-body">Mood</Label>
            <div className="flex flex-wrap gap-2">
              {MOOD_OPTIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(mood === m.toLowerCase() ? "" : m.toLowerCase())}
                  className={`px-3 py-1.5 rounded-full text-xs font-body transition-colors border ${
                    mood === m.toLowerCase()
                      ? "bg-primary/20 text-primary border-primary/30"
                      : "bg-muted/10 text-muted-foreground border-border/30 hover:bg-muted/20"
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground font-body">Notes</Label>
            <Textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write something about this escape…"
              className="bg-background border-border font-body min-h-[80px] resize-none"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground font-body">Tags</Label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {tags.map((tag) => (
                <span key={tag} className="px-2.5 py-1 rounded-full bg-muted/20 text-muted-foreground text-xs font-body flex items-center gap-1 border border-border/30">
                  #{tag}
                  <button onClick={() => removeTag(tag)} className="hover:text-foreground transition-colors">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <Input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
              placeholder="Add a tag and press Enter"
              className="bg-background border-border font-body"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-border text-sm font-body text-muted-foreground hover:bg-muted/10 transition-colors">
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex-1 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-body font-medium hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Save
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
