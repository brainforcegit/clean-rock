"use client";

import React, { useCallback, useState, useRef } from "react";
import { Upload, X, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ImageUploaderProps {
  onImageUpload: (file: File, preview: string) => void;
  uploadedImage: string | null;
}

export function ImageUploader({ onImageUpload, uploadedImage }: ImageUploaderProps) {
  const [isDragActive, setIsDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback(
    (files: FileList | null) => {
      if (files && files.length > 0) {
        const file = files[0];
        
        // Check file type
        if (!file.type.startsWith("image/")) {
          alert("Please upload an image file");
          return;
        }
        
        // Check file size (10MB)
        if (file.size > 10 * 1024 * 1024) {
          alert("File size must be less than 10MB");
          return;
        }
        
        const reader = new FileReader();
        reader.onload = () => {
          onImageUpload(file, reader.result as string);
        };
        reader.readAsDataURL(file);
      }
    },
    [onImageUpload]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const clearImage = () => {
    onImageUpload(null as any, "");
  };

  if (uploadedImage) {
    return (
      <div className="relative rounded-lg overflow-hidden">
        <img
          src={uploadedImage}
          alt="Uploaded room"
          className="w-full h-[400px] object-cover"
        />
        <Button
          onClick={clearImage}
          size="sm"
          variant="destructive"
          className="absolute top-4 right-4"
        >
          <X className="h-4 w-4 mr-1" />
          Remove
        </Button>
        <div className="absolute bottom-4 left-4 bg-black/70 text-white px-3 py-1 rounded-md text-sm">
          ✓ Room photo uploaded
        </div>
      </div>
    );
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={cn(
        "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all",
        isDragActive
          ? "border-purple-500 bg-purple-50"
          : "border-gray-300 hover:border-gray-400"
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp"
        onChange={(e) => handleFileSelect(e.target.files)}
        className="hidden"
      />
      <div className="flex flex-col items-center">
        <div
          className={cn(
            "h-16 w-16 rounded-full flex items-center justify-center mb-4 transition-colors",
            isDragActive ? "bg-purple-100" : "bg-gray-100"
          )}
        >
          {isDragActive ? (
            <ImageIcon className="h-8 w-8 text-purple-600" />
          ) : (
            <Upload className="h-8 w-8 text-gray-400" />
          )}
        </div>
        <h3 className="font-medium text-lg mb-2">
          {isDragActive ? "Drop your photo here" : "Upload a room photo"}
        </h3>
        <p className="text-gray-500 text-sm mb-4">
          Drag and drop or click to browse
        </p>
        <p className="text-xs text-gray-400">
          Supports JPG, PNG, WEBP up to 10MB
        </p>
      </div>
    </div>
  );
}