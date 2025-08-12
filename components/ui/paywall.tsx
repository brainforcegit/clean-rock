"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

interface PaywallProps {
  title: string;
  description: string;
  loomEmbedUrl: string;
  ctaText: string;
  secondaryText?: string;
  onCtaClick: () => void;
  onClose?: () => void;
  onSecondaryClick?: () => void;
}

export function Paywall({
  title,
  description,
  loomEmbedUrl,
  ctaText,
  secondaryText = "Not Now",
  onCtaClick,
  onClose,
  onSecondaryClick,
}: PaywallProps) {
  const [isOpen, setIsOpen] = useState(true);

  const handleClose = () => {
    setIsOpen(false);
    if (onClose) onClose();
  };

  const handleSecondaryClick = () => {
    if (onSecondaryClick) onSecondaryClick();
    else handleClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="relative max-w-md w-full bg-white rounded-lg shadow-lg overflow-hidden">
        {onClose && (
          <button
            onClick={handleClose}
            className="absolute right-4 top-4 text-gray-500 hover:text-gray-700 z-10"
          >
            <X size={20} />
          </button>
        )}

        <div className="p-6 pb-0">
          <h2 className="text-xl font-bold mb-2">{title}</h2>
          <p className="text-gray-600 mb-4">{description}</p>
        </div>

        <div className="aspect-video w-full overflow-hidden">
          <iframe
            src={loomEmbedUrl}
            frameBorder="0"
            allowFullScreen
            className="w-full h-full"
          ></iframe>
        </div>

        <div className="p-6 pt-4 space-y-3">
          <Button 
            onClick={onCtaClick}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
          >
            {ctaText}
          </Button>
          
          {secondaryText && (
            <Button
              variant="ghost"
              onClick={handleSecondaryClick}
              className="w-full text-gray-600"
            >
              {secondaryText}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
} 