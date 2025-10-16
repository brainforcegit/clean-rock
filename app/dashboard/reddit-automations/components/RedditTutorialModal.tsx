"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { X, Play } from "lucide-react";

interface RedditTutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function RedditTutorialModal({
  isOpen,
  onClose,
}: RedditTutorialModalProps) {
  const [showVideo, setShowVideo] = useState(false);

  const handleWatchTutorial = () => {
    setShowVideo(true);
  };

  const handleClose = () => {
    setShowVideo(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Play className="h-5 w-5 text-primary" />
            Reddit Boost Tutorial
          </DialogTitle>
          <DialogDescription>
            Learn how to maximize your Reddit engagement with our platform
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {!showVideo ? (
            <div className="space-y-4">
              <div className="text-center space-y-4">
                <h3 className="text-lg font-semibold">
                  Welcome to Reddit Boost! 🚀
                </h3>
                <p className="text-muted-foreground">
                  Watch this quick tutorial to learn how to find trending Reddit threads 
                  and engage with AI-powered replies to boost your visibility.
                </p>
                <div className="aspect-video w-full max-w-2xl mx-auto bg-muted rounded-lg flex items-center justify-center">
                  <div className="text-center space-y-3">
                    <div className="w-16 h-16 mx-auto rounded-full bg-primary/20 flex items-center justify-center">
                      <Play className="h-8 w-8 text-primary" />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Tutorial video ready to watch
                    </p>
                    <Button onClick={handleWatchTutorial} className="gap-2">
                      <Play className="h-4 w-4" />
                      Watch Tutorial
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold">
                  Reddit Boost Tutorial
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleClose}
                  className="h-8 w-8 p-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              
              <div className="aspect-video w-full overflow-hidden rounded-lg bg-muted">
                <iframe
                  src="https://www.youtube.com/embed/foGu33uS4No?si=7kqjc552GIEL3kwD&controls=1&modestbranding=1&rel=0"
                  title="Reddit Boost Tutorial"
                  className="h-full w-full"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              
              <div className="space-y-3">
                <h4 className="font-semibold">What you'll learn:</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                    How to discover trending Reddit threads for your keywords
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                    Creating engaging AI-powered replies
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                    Tracking your Reddit engagement and results
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                    Using advanced features like upvote boosting
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
