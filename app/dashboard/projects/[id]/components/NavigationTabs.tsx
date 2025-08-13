"use client";

import { Hash, ScanLine, BarChart3 } from "lucide-react";
import { formatDate } from "@/lib/ranking-utils";

import { ProjectDetails } from "./types";

interface NavigationTabsProps {
  project: ProjectDetails;
  keywordsRef: React.RefObject<HTMLDivElement | null>;
  scansRef: React.RefObject<HTMLDivElement | null>;
  analyticsRef: React.RefObject<HTMLDivElement | null>;
  scrollToSection: (ref: React.RefObject<HTMLDivElement | null>) => void;
}

export default function NavigationTabs({ 
  project, 
  keywordsRef, 
  scansRef, 
  analyticsRef, 
  scrollToSection 
}: NavigationTabsProps) {
  return (
    <div className="flex items-center justify-between border-b border-border">
      <div className="flex">
        <button 
          onClick={() => scrollToSection(keywordsRef)}
          className="flex items-center gap-2 px-4 py-3 text-sm font-light text-muted-foreground hover:text-foreground"
        >
          <Hash className="h-4 w-4" />
          Keywords & Rankings
        </button>
        <button 
          onClick={() => scrollToSection(scansRef)}
          className="flex items-center gap-2 px-4 py-3 text-sm font-light text-muted-foreground hover:text-foreground"
        >
          <ScanLine className="h-4 w-4" />
          Scans History
        </button>
        <button 
          onClick={() => scrollToSection(analyticsRef)}
          className="flex items-center gap-2 px-4 py-3 text-sm font-light text-muted-foreground hover:text-foreground"
        >
          <BarChart3 className="h-4 w-4" />
          Analytics
        </button>
      </div>
      <div className="text-sm text-muted-foreground font-light px-4">
        Created {formatDate(project.createdAt)} • Last scan {formatDate(project.lastScan)}
      </div>
    </div>
  );
}