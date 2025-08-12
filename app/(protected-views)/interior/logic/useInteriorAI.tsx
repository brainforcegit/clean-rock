"use client";

import { useState, useCallback } from "react";
import { useAuth } from "@/contexts/auth-context";


export function useInteriorAI() {
  const { user } = useAuth();
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [selectedStyle, setSelectedStyle] = useState<string>("");
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [maskDataUrl, setMaskDataUrl] = useState<string | null>(null);
  const [maskPrompt, setMaskPrompt] = useState<string | null>(null);

  const handleImageUpload = useCallback((file: File | null, preview: string) => {
    if (!file) {
      setUploadedImage(null);
      setUploadedFile(null);
      setGeneratedImages([]);
      setSelectedStyle("");
      setMaskDataUrl(null);
      return;
    }
    setUploadedImage(preview);
    setUploadedFile(file);
    setError(null);
  }, []);

  const handleMaskComplete = useCallback((maskData: string, prompt: string) => {
    setMaskDataUrl(maskData);
    setMaskPrompt(prompt);
  }, []);

  const handleStyleSelect = useCallback((styleId: string) => {
    setSelectedStyle(styleId);
    setError(null);
  }, []);

  const handleGenerate = useCallback(() => {
    if (!uploadedFile || !selectedStyle) {
      setError("Please upload an image and select a style");
      return () => {}; // Return empty cleanup function for early exit
    }

    setIsGenerating(true);
    setError(null);

    // Create AbortController for this request
    const abortController = new AbortController();

    // Start the async operation
    (async () => {
      try {
        // Call the actual API
        const formData = new FormData();
        formData.append("image", uploadedFile);
        formData.append("style", selectedStyle);
        if (maskDataUrl) {
          formData.append("mask", maskDataUrl);
        }
        if (maskPrompt) {
          formData.append("prompt", maskPrompt);
        }
        
        const response = await fetch("/interior/api/generate", {
          method: "POST",
          body: formData,
          signal: abortController.signal,
        });
        
        const data = await response.json();
        
        if (!response.ok) {
          throw new Error(data.error || "Failed to generate designs");
        }
        
        // Update the uploaded image if we get the original back
        if (data.originalImage) {
          setUploadedImage(data.originalImage);
        }
        
        setGeneratedImages(data.images);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          // Request was aborted, don't set error state
          return;
        }
        setError(err instanceof Error ? err.message : "Failed to generate designs. Please try again.");
        console.error("Generation error:", err);
      } finally {
        setIsGenerating(false);
      }
    })();

    // Return cleanup function immediately to allow caller to abort
    return () => {
      abortController.abort();
    };
  }, [uploadedFile, selectedStyle, maskDataUrl, maskPrompt]);

  const handleExport = useCallback(
    (format: "single" | "all") => {
      if (format === "single" && generatedImages.length > 0) {
        // Export the first image by default
        const a = document.createElement("a");
        a.href = generatedImages[0];
        a.download = "interior-design-4k.png";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
      // "all" export is handled in ExportOptions component
    },
    [generatedImages]
  );

  const handleShare = useCallback(() => {
    // Generate a shareable link
    const baseUrl = window.location.origin;
    const shareId = Math.random().toString(36).substring(7);
    const shareLink = `${baseUrl}/interior/share/${shareId}`;
    
    // Store design data for sharing (in production, this would be saved to backend)
    if (typeof window !== 'undefined') {
      const shareData = {
        id: shareId,
        originalImage: uploadedImage,
        generatedImage: generatedImages[0],
        style: selectedStyle,
        createdAt: new Date().toISOString()
      };
      localStorage.setItem(`share_${shareId}`, JSON.stringify(shareData));
    }
    
    return shareLink;
  }, [uploadedImage, generatedImages, selectedStyle]);

  return {
    uploadedImage,
    selectedStyle,
    generatedImages,
    isGenerating,
    error,
    maskDataUrl,
    maskPrompt,
    handleImageUpload,
    handleMaskComplete,
    handleStyleSelect,
    handleGenerate,
    handleExport,
    handleShare,
  };
}