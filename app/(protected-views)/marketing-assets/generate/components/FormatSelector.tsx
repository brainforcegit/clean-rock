"use client";

import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  Facebook, 
  Mail, 
  Twitter, 
  Youtube, 
  FileText,
  Sparkles,
  Instagram,
  Newspaper,
  Megaphone,
  ChevronDown
} from "lucide-react";

interface Format {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  popular?: boolean;
}

const formats: Format[] = [
  {
    id: "facebook_ad",
    label: "Facebook Ad",
    description: "Ad copy for Facebook & Instagram",
    icon: <Facebook className="h-4 w-4" />,
    popular: true,
  },
  {
    id: "cold_email",
    label: "Cold Email",
    description: "Outreach emails that get responses",
    icon: <Mail className="h-4 w-4" />,
    popular: true,
  },
  {
    id: "tweet_thread",
    label: "Tweet Thread",
    description: "Twitter threads that drive engagement",
    icon: <Twitter className="h-4 w-4" />,
    popular: true,
  },
  {
    id: "instagram_caption",
    label: "Instagram Caption",
    description: "Engaging captions for Instagram posts",
    icon: <Instagram className="h-4 w-4" />,
  },
  {
    id: "linkedin_post",
    label: "LinkedIn Post",
    description: "Professional content for LinkedIn",
    icon: <Newspaper className="h-4 w-4" />,
  },
  {
    id: "newsletter",
    label: "Newsletter",
    description: "Email newsletter content",
    icon: <Mail className="h-4 w-4" />,
  },
  {
    id: "youtube_script",
    label: "YouTube Script",
    description: "Scripts for engaging video content",
    icon: <Youtube className="h-4 w-4" />,
  },
  {
    id: "blog_post",
    label: "Blog Post",
    description: "Long-form blog content",
    icon: <FileText className="h-4 w-4" />,
  },
  {
    id: "swipe_file",
    label: "Swipe File",
    description: "Copy bullets and hooks for campaigns",
    icon: <FileText className="h-4 w-4" />,
  },
  {
    id: "value_prop",
    label: "Value Proposition",
    description: "Clear value propositions",
    icon: <Megaphone className="h-4 w-4" />,
  },
];

interface FormatSelectorProps {
  selectedFormats: string[];
  onFormatsChange: (formats: string[]) => void;
}

export function FormatSelector({ selectedFormats, onFormatsChange }: FormatSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  
  const toggleFormat = (formatId: string) => {
    if (selectedFormats.includes(formatId)) {
      onFormatsChange(selectedFormats.filter((f) => f !== formatId));
    } else {
      onFormatsChange([...selectedFormats, formatId]);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="w-full justify-between">
          <span className="flex items-center gap-2">
            <ChevronDown className="h-4 w-4" />
            More Formats
          </span>
          {selectedFormats.length > 4 && (
            <Badge variant="secondary" className="ml-2">
              +{selectedFormats.length - 4} selected
            </Badge>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Select Content Types</DialogTitle>
          <DialogDescription>
            Choose formats to generate. Select multiple options.
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4">
          <div className="flex items-center justify-between mb-4">
            <Label className="text-sm font-medium">
              {selectedFormats.length} of {formats.length} selected
            </Label>
            <button
              className="text-sm text-primary hover:underline"
              onClick={() => {
                if (selectedFormats.length === formats.length) {
                  onFormatsChange([]);
                } else {
                  onFormatsChange(formats.map((f) => f.id));
                }
              }}
            >
              {selectedFormats.length === formats.length ? "Deselect all" : "Select all"}
            </button>
          </div>

          <ScrollArea className="h-[280px] pr-4">
            <div className="space-y-2">
              {formats.map((format) => (
                <div
                  key={format.id}
                  className={`flex items-start space-x-3 p-3 rounded-lg border transition-colors cursor-pointer ${
                    selectedFormats.includes(format.id)
                      ? "border-primary bg-primary/5"
                      : "border-border hover:bg-accent/50"
                  }`}
                  onClick={() => toggleFormat(format.id)}
                >
                  <Checkbox
                    checked={selectedFormats.includes(format.id)}
                    onCheckedChange={() => toggleFormat(format.id)}
                    onClick={(e) => e.stopPropagation()}
                  />
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      {format.icon}
                      <Label className="font-medium cursor-pointer">
                        {format.label}
                      </Label>
                      {format.popular && (
                        <Badge variant="secondary" className="text-xs">
                          <Sparkles className="h-3 w-3 mr-1" />
                          Popular
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {format.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
        
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => setIsOpen(false)}>
            Cancel
          </Button>
          <Button onClick={() => setIsOpen(false)}>
            Apply Selection
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}