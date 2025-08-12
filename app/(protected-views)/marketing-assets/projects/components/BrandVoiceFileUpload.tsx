"use client";

import { useCallback, useState } from "react";
import { Upload, FileText, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface BrandVoiceFileUploadProps {
  onFileContent: (content: { tone: string; examples: string[] }) => void;
  className?: string;
}

export function BrandVoiceFileUpload({ onFileContent, className }: BrandVoiceFileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const processFile = useCallback(async (file: File) => {
    if (file.type !== "text/plain") {
      alert("Upload .txt files only");
      return;
    }

    if (file.size > 100000) { // 100KB limit
      alert("File must be under 100KB");
      return;
    }

    const text = await file.text();
    const lines = text.split("\n").filter(line => line.trim());
    
    if (lines.length === 0) {
      alert("File is empty");
      return;
    }

    // First paragraph is the brand tone
    const tone = lines[0];
    
    // Remaining lines are examples (filter out empty lines)
    const examples = lines.slice(1).filter(line => line.trim());
    
    setFileName(file.name);
    onFileContent({ tone, examples });
  }, [onFileContent]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) {
      processFile(file);
    }
  }, [processFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  }, [processFile]);

  const clearFile = useCallback(() => {
    setFileName(null);
    onFileContent({ tone: "", examples: [] });
  }, [onFileContent]);

  return (
    <div className={className}>
      {fileName ? (
        <div className="flex items-center gap-2 p-3 border rounded-lg bg-muted/50">
          <FileText className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm flex-1">{fileName}</span>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={clearFile}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      ) : (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={cn(
            "border-2 border-dashed rounded-lg p-6 text-center transition-colors",
            isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/25",
            "hover:border-muted-foreground/50"
          )}
        >
          <Upload className="h-8 w-8 mx-auto mb-3 text-muted-foreground" />
          <p className="text-sm text-muted-foreground mb-2">
            Drop your .txt file or browse
          </p>
          <p className="text-xs text-muted-foreground mb-3">
            Format: tone (line 1), examples (lines 2+)
          </p>
          <input
            type="file"
            accept=".txt"
            onChange={handleFileSelect}
            className="hidden"
            id="brand-voice-file"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => document.getElementById("brand-voice-file")?.click()}
          >
            Choose File
          </Button>
        </div>
      )}
    </div>
  );
}