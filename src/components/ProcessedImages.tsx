'use client';

import { useState } from "react";
import { Card } from "./ui/card";
import { Skeleton } from "./ui/skeleton";

interface ProcessedImage {
  original: string;
  denoised: string;
  foreground: string;
}

interface ProcessedImagesProps {
  images: ProcessedImage | null;
  loading: boolean;
}

export const ProcessedImages = ({ images, loading }: ProcessedImagesProps) => {
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());

  const handleImageLoad = (path: string) => {
    console.log('Image loaded successfully:', path);
    setLoadedImages((prev) => new Set(prev).add(path));
  };

  const handleImageError = (path: string) => {
    console.error('Failed to load image:', path);
  };

  if (!images && !loading) return null;

  return (
    <div className="space-y-6 w-full max-w-3xl mx-auto mt-8">
      {["Original", "Denoised", "Foreground"].map((label, index) => {
        const path = images?.[label.toLowerCase() as keyof ProcessedImage];
        const fullPath = path ? `http://localhost:8001${path}` : "";
        
        return (
          <Card key={label} className="p-4">
            <h3 className="text-lg font-semibold mb-4">{label} Image</h3>
            <div className="relative aspect-video w-full overflow-hidden rounded-lg">
              {loading || !loadedImages.has(fullPath) ? (
                <Skeleton className="w-full h-full" />
              ) : null}
              {path && (
                <img
                  src={fullPath}
                  alt={`${label} version`}
                  className="w-full h-full object-contain"
                  style={{ 
                    opacity: loadedImages.has(fullPath) ? 1 : 0,
                    transition: "opacity 0.3s ease-in-out"
                  }}
                  onLoad={() => handleImageLoad(fullPath)}
                  onError={() => handleImageError(fullPath)}
                />
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
};