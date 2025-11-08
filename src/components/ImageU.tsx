import { useCallback, useState } from "react";
import { Upload, X, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ProcessedImages } from "./ProcessedImages";

interface ProcessedImage {
  original: string;
  denoised: string;
  foreground: string;
}

export const ImageUpload = () => {
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [processedImages, setProcessedImages] = useState<ProcessedImage | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragging(true);
    } else if (e.type === "dragleave") {
      setIsDragging(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      const file = files[0];
      if (file.type.startsWith("image/")) {
        handleImageFile(file);
      } else {
        toast.error("Please upload an image file");
      }
    }
  }, []);

    const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
    setSelectedFile(file);
    setProcessedImages(null); // Clear any previous results
    toast.success("Image uploaded successfully!");
  };

  const handleConvert = async () => {
    if (!selectedFile) {
      toast.error("Please select an image first");
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch("http://localhost:8000/api/process-image/", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to process image");
      }

      const result = await response.json();
      if (result.error) {
        throw new Error(result.error);
      }

      setProcessedImages(result);
      toast.success("Image processed successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to process image");
      setProcessedImages(null);
    } finally {
      setLoading(false);
    }

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files[0]) {
      handleImageFile(files[0]);
    }
  };

  const handleConvert = async () => {
    if (!selectedFile) {
      toast.error("Please select an image first");
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await fetch("http://localhost:8000/api/process-image/", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to process image");
      }

      const result = await response.json();
      if (result.error) {
        throw new Error(result.error);
      }

      setProcessedImages(result);
      toast.success("Image processed successfully!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to process image");
      setProcessedImages(null);
    } finally {
      setLoading(false);
    }
  };

  const clearImage = () => {
    setPreview(null);
    setSelectedFile(null);
    setProcessedImages(null);
    toast("Image cleared");
  };

  return (
    <div className="flex flex-col h-full">
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`
          relative flex-1 flex flex-col items-center justify-center
          border-4 border-dashed rounded-3xl
          transition-all duration-300
          ${isDragging 
            ? "border-primary bg-primary/10 scale-105" 
            : "border-border bg-card hover:border-primary/50 hover:bg-muted/50"
          }
          ${preview ? "p-4" : "p-8"}
        `}
      >
        {preview ? (
          <div className="relative w-full h-full flex items-center justify-center">
            <img
              src={preview}
              alt="Preview"
              className="max-w-full max-h-full object-contain rounded-2xl"
            />
            <Button
              onClick={clearImage}
              size="icon"
              variant="destructive"
              className="absolute top-2 right-2 rounded-full"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          <label className="cursor-pointer flex flex-col items-center gap-4 w-full">
            <div className="p-6 rounded-full bg-gradient-to-br from-primary to-secondary">
              <Upload className="w-12 h-12 text-white" />
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-foreground mb-2">
                Upload Image Here
              </p>
              <p className="text-muted-foreground">
                Drag & drop or click to browse
              </p>
            </div>
            <input
              type="file"
              className="hidden"
              accept="image/*"
              onChange={handleFileInput}
            />
          </label>
        )}
      </div>
    </div>
  );
};
