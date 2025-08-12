"use client";

import { useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MessageSquareText } from "lucide-react";

// Add type declaration for Tally
declare global {
  interface Window {
    Tally?: {
      loadEmbeds: () => void;
    };
  }
}

export function FeedbackForm({ className = "" }: { className?: string }) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  
  // Set up the Tally embed
  useEffect(() => {
    // Load the Tally embed script
    const script = document.createElement("script");
    script.src = "https://tally.so/widgets/embed.js";
    script.async = true;
    document.body.appendChild(script);
    
    return () => {
      document.body.removeChild(script);
    };
  }, []);

  // Initialize Tally when component loads
  useEffect(() => {
    if (window.Tally) {
      window.Tally.loadEmbeds();
    }
  }, []);
  
  return (
    <div className={`mt-8 ${className}`}>
      <Card className="border border-gray-100 shadow-sm overflow-hidden">
        <CardHeader className="py-2 px-3 flex flex-row items-center bg-gray-50 border-b">
          <MessageSquareText className="h-3 w-3 text-gray-500 mr-2" />
          <CardTitle className="text-xs font-medium text-gray-600">FEEDBACK (we read ALL of it!) </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-hidden">
          <iframe 
            ref={iframeRef}
            data-tally-src="https://tally.so/embed/mB59p7?alignLeft=1&hideTitle=1&transparentBackground=1&dynamicHeight=1" 
            width="100%" 
            height="120" 
            frameBorder="0" 
            marginHeight={0} 
            marginWidth={0} 
            title="Quick Feedback"
            style={{ border: 0 }}
            loading="lazy"
          ></iframe>
        </CardContent>
      </Card>
    </div>
  );
} 