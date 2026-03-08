import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Upload, Loader2, AlertCircle, RotateCcw, Image as ImageIcon, Film } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Progress } from "@/components/ui/progress";

interface UploadingFile {
  id: string;
  file: File;
  preview: string;
  progress: number;
  status: "queued" | "uploading" | "done" | "error";
  error?: string;
  mediaType: "image" | "video";
}

interface MediaUploaderProps {
  albumId: string;
  onUploadComplete: () => void;
}

const MAX_IMAGE_SIZE = 20 * 1024 * 1024; // 20MB
const PARALLEL_BATCH_SIZE = 6;
const MAX_VIDEO_SIZE = 50 * 1024 * 1024; // 50MB
const MAX_VIDEO_DURATION = 60; // seconds
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/heic", "image/heif", "image/webp"];
const ACCEPTED_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/mov"];
const ACCEPTED_TYPES = [...ACCEPTED_IMAGE_TYPES, ...ACCEPTED_VIDEO_TYPES];

const compressImage = async (file: File, maxWidth = 1920, quality = 0.85): Promise<File> => {
  if (file.size < 1024 * 1024) return file; // Skip if < 1MB

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement("canvas");
      let { width, height } = img;
      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d")!;
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob && blob.size < file.size) {
            resolve(new File([blob], file.name, { type: "image/jpeg" }));
          } else {
            resolve(file);
          }
        },
        "image/jpeg",
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
};

export const MediaUploader = ({ albumId, onUploadComplete }: MediaUploaderProps) => {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<UploadingFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const getMediaType = (file: File): "image" | "video" => {
    return file.type.startsWith("video/") ? "video" : "image";
  };

  const validateFile = (file: File): string | null => {
    const mediaType = getMediaType(file);
    if (!ACCEPTED_TYPES.includes(file.type)) {
      return `Unsupported format: ${file.type.split("/")[1] || "unknown"}`;
    }
    if (mediaType === "image" && file.size > MAX_IMAGE_SIZE) {
      return `Image too large (max ${MAX_IMAGE_SIZE / 1024 / 1024}MB)`;
    }
    if (mediaType === "video" && file.size > MAX_VIDEO_SIZE) {
      return `Video too large (max ${MAX_VIDEO_SIZE / 1024 / 1024}MB)`;
    }
    return null;
  };

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const fileArray = Array.from(newFiles);
    const uploadFiles: UploadingFile[] = [];

    for (const file of fileArray) {
      const error = validateFile(file);
      const mediaType = getMediaType(file);
      const preview = mediaType === "image" ? URL.createObjectURL(file) : "";

      uploadFiles.push({
        id: crypto.randomUUID(),
        file,
        preview,
        progress: 0,
        status: error ? "error" : "queued",
        error: error || undefined,
        mediaType,
      });
    }

    setFiles((prev) => [...prev, ...uploadFiles]);
  }, []);

  const removeFile = (id: string) => {
    setFiles((prev) => {
      const file = prev.find((f) => f.id === id);
      if (file?.preview) URL.revokeObjectURL(file.preview);
      return prev.filter((f) => f.id !== id);
    });
  };

  const retryFile = (id: string) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, status: "queued" as const, progress: 0, error: undefined } : f))
    );
  };

  const uploadSingleFile = async (uploadFile: UploadingFile, sortOrder: number) => {
    if (!user) return;

    setFiles((prev) =>
      prev.map((f) => (f.id === uploadFile.id ? { ...f, status: "uploading" as const, progress: 10 } : f))
    );

    try {
      let fileToUpload = uploadFile.file;
      
      // Compress images
      if (uploadFile.mediaType === "image") {
        setFiles((prev) =>
          prev.map((f) => (f.id === uploadFile.id ? { ...f, progress: 20 } : f))
        );
        fileToUpload = await compressImage(uploadFile.file);
      }

      const ext = fileToUpload.name.split(".").pop() || (uploadFile.mediaType === "image" ? "jpg" : "mp4");
      const filePath = `${user.id}/${albumId}/${uploadFile.id}.${ext}`;

      setFiles((prev) =>
        prev.map((f) => (f.id === uploadFile.id ? { ...f, progress: 40 } : f))
      );

      const { error: storageError } = await supabase.storage
        .from("media")
        .upload(filePath, fileToUpload, { contentType: fileToUpload.type, upsert: false });

      if (storageError) throw storageError;

      setFiles((prev) =>
        prev.map((f) => (f.id === uploadFile.id ? { ...f, progress: 70 } : f))
      );

      const { data: urlData } = supabase.storage.from("media").getPublicUrl(filePath);

      setFiles((prev) =>
        prev.map((f) => (f.id === uploadFile.id ? { ...f, progress: 85 } : f))
      );

      const { error: dbError } = await supabase.from("media").insert({
        album_id: albumId,
        user_id: user.id,
        file_url: urlData.publicUrl,
        media_type: uploadFile.mediaType,
        sort_order: sortOrder,
      });

      if (dbError) throw dbError;

      setFiles((prev) =>
        prev.map((f) => (f.id === uploadFile.id ? { ...f, status: "done" as const, progress: 100 } : f))
      );
    } catch (err: any) {
      console.error("Upload failed:", err);
      setFiles((prev) =>
        prev.map((f) =>
          f.id === uploadFile.id
            ? { ...f, status: "error" as const, error: err.message || "Upload failed" }
            : f
        )
      );
    }
  };

  const startUpload = async () => {
    const queued = files.filter((f) => f.status === "queued");
    if (queued.length === 0) return;

    setIsUploading(true);

    // Fetch max sort_order once before all uploads
    const { data: maxOrderData } = await supabase
      .from("media")
      .select("sort_order")
      .eq("album_id", albumId)
      .order("sort_order", { ascending: false })
      .limit(1);

    let nextOrder = (maxOrderData?.[0]?.sort_order ?? -1) + 1;

    // Upload in parallel batches
    for (let i = 0; i < queued.length; i += PARALLEL_BATCH_SIZE) {
      const batch = queued.slice(i, i + PARALLEL_BATCH_SIZE);
      await Promise.allSettled(
        batch.map((file, idx) => uploadSingleFile(file, nextOrder + i + idx))
      );
    }

    setIsUploading(false);
    
    const finalFiles = files;
    const successCount = finalFiles.filter((f) => f.status === "done").length + queued.length;
    const errorCount = finalFiles.filter((f) => f.status === "error").length;

    if (errorCount === 0) {
      toast.success(`${successCount} file${successCount > 1 ? "s" : ""} uploaded`);
      setTimeout(() => {
        setFiles((prev) => prev.filter((f) => f.status !== "done"));
      }, 1500);
    } else {
      toast.error(`${errorCount} file${errorCount > 1 ? "s" : ""} failed to upload`);
    }

    onUploadComplete();
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files);
    }
  };

  const totalProgress =
    files.length === 0
      ? 0
      : Math.round(files.reduce((sum, f) => sum + f.progress, 0) / files.length);

  const queuedCount = files.filter((f) => f.status === "queued").length;
  const hasFiles = files.length > 0;

  return (
    <div className="space-y-4">
      {/* Trigger button + drop zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !isUploading && fileInputRef.current?.click()}
        className={`w-full py-4 rounded-xl border font-body flex items-center justify-center gap-2 transition-all text-sm font-medium cursor-pointer ${
          isDragging
            ? "border-glow bg-glow/10 text-glow"
            : "border-glow/20 bg-glow/5 text-glow hover:bg-glow/10 hover:border-glow/30"
        }`}
      >
        <Upload className="w-5 h-5" />
        {isDragging ? "Drop files here" : "Add Photos & Videos"}
      </div>

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={ACCEPTED_TYPES.join(",")}
        className="hidden"
        onChange={(e) => {
          if (e.target.files) addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* File queue */}
      <AnimatePresence>
        {hasFiles && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-3 overflow-hidden"
          >
            {/* Overall progress */}
            {isUploading && (
              <div className="p-3 rounded-xl glass space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground font-body">Uploading…</p>
                  <p className="text-xs text-foreground font-body font-medium">{totalProgress}%</p>
                </div>
                <Progress value={totalProgress} className="h-1.5" />
              </div>
            )}

            {/* File thumbnails */}
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
              {files.map((f) => (
                <motion.div
                  key={f.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="relative aspect-square rounded-lg overflow-hidden bg-muted/20 border border-border/30 group"
                >
                  {f.mediaType === "image" && f.preview ? (
                    <img src={f.preview} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-muted/10">
                      <Film className="w-6 h-6 text-muted-foreground" />
                    </div>
                  )}

                  {/* Status overlay */}
                  {f.status === "uploading" && (
                    <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
                      <Loader2 className="w-5 h-5 text-glow animate-spin" />
                    </div>
                  )}
                  {f.status === "done" && (
                    <div className="absolute inset-0 bg-background/40 flex items-center justify-center">
                      <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                        <span className="text-xs text-white">✓</span>
                      </motion.div>
                    </div>
                  )}
                  {f.status === "error" && (
                    <div className="absolute inset-0 bg-background/60 flex flex-col items-center justify-center gap-1 p-1">
                      <AlertCircle className="w-4 h-4 text-destructive" />
                      <button
                        onClick={(e) => { e.stopPropagation(); retryFile(f.id); }}
                        className="text-[10px] text-glow font-body flex items-center gap-0.5"
                      >
                        <RotateCcw className="w-3 h-3" /> Retry
                      </button>
                    </div>
                  )}

                  {/* Remove button */}
                  {f.status !== "uploading" && (
                    <button
                      onClick={(e) => { e.stopPropagation(); removeFile(f.id); }}
                      className="absolute top-1 right-1 w-5 h-5 rounded-full bg-background/80 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3 text-foreground" />
                    </button>
                  )}
                </motion.div>
              ))}
            </div>

            {/* Upload button */}
            {queuedCount > 0 && !isUploading && (
              <button
                onClick={startUpload}
                className="w-full py-3 rounded-xl bg-gradient-warm text-primary-foreground font-body font-medium text-sm flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
              >
                <Upload className="w-4 h-4" />
                Upload {queuedCount} file{queuedCount > 1 ? "s" : ""}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
