"use client";

import React, { useState } from "react";
import { TabsContent } from "@/components/ui/tabs";
import ProjectOverviewCard from "./ProjectOverviewCard";
import RedditThreadsList from "./RedditThreadsList";
import ThreadDetails from "./ThreadDetails";

interface Thread {
  id: string;
  title: string;
  subreddit: string;
  ranking: number;
  keyword: string;
  upvotes: number;
  comments: number;
  created: number;
  author: string;
}

interface SerpMonitorTabProps {
  project: {
    keywords?: string[];
    domains?: string[];
    keywordSource: "domain_extraction" | "manual_entry";
  };
}

export default function SerpMonitorTab({ project }: SerpMonitorTabProps) {
  const [selectedThread, setSelectedThread] = useState<string | null>(null);

  const mockThreads: Thread[] = [
    {
      id: "1",
      title: "Best SEO tools for 2024?",
      subreddit: "r/SEO",
      ranking: 3,
      keyword: "best seo tool",
      upvotes: 142,
      comments: 67,
      created: Date.now() - 86400000,
      author: "u/digitalmarketer",
    },
    {
      id: "2",
      title: "Looking for affordable SEO software recommendations",
      subreddit: "r/smallbusiness",
      ranking: 7,
      keyword: "seo software",
      upvotes: 89,
      comments: 34,
      created: Date.now() - 172800000,
      author: "u/entrepreneur23",
    },
    {
      id: "3",
      title: "Comparison: Ahrefs vs SEMrush vs which is better?",
      subreddit: "r/marketing",
      ranking: 2,
      keyword: "seo tool comparison",
      upvotes: 203,
      comments: 98,
      created: Date.now() - 259200000,
      author: "u/seoexpert",
    },
  ];

  const mockSearchVolume =
    project.keywords?.reduce((total, keyword) => {
      return total + Math.floor(Math.random() * 5000) + 500;
    }, 0) || 0;

  return (
    <TabsContent value="serp-monitor" className="mt-3 space-y-6">
      <ProjectOverviewCard
        project={project}
        mockSearchVolume={mockSearchVolume}
        mockThreadsCount={mockThreads.length}
      />

      <div className="border overflow-hidden h-[700px] max-h-[700px]">
        <div className="grid grid-cols-10 h-full">
          <div className="col-span-3 border-r overflow-hidden">
            <RedditThreadsList
              threads={mockThreads}
              selectedThread={selectedThread}
              onThreadSelect={setSelectedThread}
            />
          </div>

          <div className="col-span-7 overflow-hidden">
            <ThreadDetails
              selectedThread={selectedThread}
              threads={mockThreads}
            />
          </div>
        </div>
      </div>
    </TabsContent>
  );
}