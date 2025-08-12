"use client";

import React, { useState } from "react";
import { Download, Maximize2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface ResultsGalleryProps {
  images: string[];
}

export function ResultsGallery({ images }: ResultsGalleryProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const downloadImage = async (imageUrl: string, index: number) => {
    try {
      const response = await fetch(imageUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `interior-design-${index + 1}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading image:", error);
    }
  };

  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        {images.map((image, index) => (
          <div
            key={index}
            className="group relative rounded-lg overflow-hidden bg-gray-100"
          >
            <img
              src={image}
              alt={`Design variation ${index + 1}`}
              className="w-full aspect-square object-cover"
            />
            
            {/* Overlay with actions */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setSelectedImage(image)}
                  className="bg-white/90 hover:bg-white"
                >
                  <Maximize2 className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => downloadImage(image, index)}
                  className="bg-white/90 hover:bg-white"
                >
                  <Download className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Design number */}
            <div className="absolute top-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
              Design {index + 1}
            </div>
          </div>
        ))}
      </div>

      {/* Full-screen preview dialog */}
      <Dialog open={!!selectedImage} onOpenChange={() => setSelectedImage(null)}>
        <DialogContent className="max-w-4xl p-0">
          <DialogHeader className="p-4 pb-0">
            <DialogTitle>Design Preview</DialogTitle>
          </DialogHeader>
          <div className="relative">
            <img
              src={selectedImage || ""}
              alt="Full size preview"
              className="w-full"
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                const index = images.indexOf(selectedImage || "");
                downloadImage(selectedImage || "", index);
              }}
              className="absolute bottom-4 right-4"
            >
              <Download className="h-4 w-4 mr-2" />
              Download 4K
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}