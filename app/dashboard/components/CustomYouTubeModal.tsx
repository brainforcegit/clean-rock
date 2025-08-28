"use client";

import React, { useEffect } from "react";
import { Button } from "../../components/ui/button";
import { X } from "lucide-react";

interface CustomYouTubeModalProps {
  isOpen: boolean;
  onClose: () => void;
  videoUrl: string;
  title?: string;
}

export default function CustomYouTubeModal({ 
  isOpen, 
  onClose, 
  videoUrl, 
  title = "Intro Video" 
}: CustomYouTubeModalProps) {
  // Extract video ID from YouTube URL
  const getVideoId = (url: string) => {
    const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const match = url.match(regex);
    return match ? match[1] : null;
  };

  const videoId = getVideoId(videoUrl);
  
  // Handle escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen || !videoId) {
    return null;
  }

  // Create embed URL with autoplay and start time
  const embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`;

  return (
    <div className="fixed inset-0 z-50">
      {/* Backdrop with dim effect - clicking closes modal */}
      <div 
        className="absolute inset-0 bg-black/90 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal content */}
      <div className="relative z-10 flex items-center justify-center min-h-screen p-8">
        <div className="relative">
          {/* Close button - positioned absolutely over the video */}
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="absolute -top-12 -right-2 z-20 h-10 w-10 p-0 rounded-full bg-black/50 hover:bg-black/70 text-white border border-white/20"
          >
            <X className="h-5 w-5" />
          </Button>
          
          {/* Video container - no background, just the video */}
          <div 
            className="w-[90vw] max-w-[1200px] aspect-video shadow-2xl rounded-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <iframe
              src={embedUrl}
              title={title}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      </div>
    </div>
  );
}