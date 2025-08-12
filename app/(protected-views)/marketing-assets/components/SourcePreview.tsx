"use client";

import { useState } from "react";
import { Doc } from "@/convex/_generated/dataModel";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Eye, Youtube, Twitter, Globe, FileText, Calendar, Heart, MessageCircle, Repeat2, BarChart3, Users } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface SourcePreviewProps {
  source: Doc<"sources"> | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger?: React.ReactNode;
}

export function SourcePreview({ source, open, onOpenChange, trigger }: SourcePreviewProps) {
  if (!source) return null;

  const getSourceIcon = () => {
    if (source.metadata?.youtubeVideoId) {
      return <Youtube className="h-5 w-5" />;
    }
    if (source.metadata?.twitterType) {
      return <Twitter className="h-5 w-5" />;
    }
    if (source.type === "url") {
      return <Globe className="h-5 w-5" />;
    }
    if (source.type === "text") {
      return <FileText className="h-5 w-5" />;
    }
    return <FileText className="h-5 w-5" />;
  };

  const getSourceTypeLabel = () => {
    if (source.metadata?.youtubeVideoId) {
      return "YouTube Video";
    }
    if (source.metadata?.twitterType === "profile") {
      return "Twitter Profile";
    }
    if (source.metadata?.twitterType === "tweet") {
      return "Twitter Tweet";
    }
    if (source.type === "url") {
      return "Web Page";
    }
    if (source.type === "text") {
      return "Text Content";
    }
    return "Source";
  };

  const renderYouTubeContent = () => {
    if (!source.metadata?.transcriptText) {
      return <p className="text-muted-foreground">No transcript available</p>;
    }

    const segments = source.metadata.transcript || [];
    
    return (
      <Tabs defaultValue="full" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="full">Full Transcript</TabsTrigger>
          <TabsTrigger value="segments">Timestamped Segments</TabsTrigger>
        </TabsList>
        <TabsContent value="full" className="space-y-4">
          <div className="rounded-lg bg-muted/50 p-4">
            <p className="whitespace-pre-wrap text-sm">{source.metadata.transcriptText}</p>
          </div>
        </TabsContent>
        <TabsContent value="segments" className="space-y-2">
          {segments.map((segment: any, index: number) => (
            <div key={index} className="flex gap-3 rounded-lg border p-3">
              <Badge variant="secondary" className="h-fit">
                {segment.startTimeText || formatTimestamp(parseInt(segment.startMs) / 1000)}
              </Badge>
              <p className="text-sm flex-1">{segment.text}</p>
            </div>
          ))}
        </TabsContent>
      </Tabs>
    );
  };

  const renderTwitterProfileContent = () => {
    const tweets = source.metadata?.twitterTweets || [];
    const userData = source.metadata?.twitterUserData;
    
    return (
      <div className="space-y-6">
        {/* Profile Stats */}
        {userData && (
          <Card className="p-4">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex-1">
                <h4 className="font-semibold">{userData?.name || source.metadata?.title}</h4>
                <p className="text-sm text-muted-foreground">@{userData?.handle || source.url?.split('/').pop()}</p>
              </div>
              <div className="flex gap-4 text-sm">
                <div className="text-center">
                  <p className="font-semibold">{userData?.followers?.toLocaleString() || 0}</p>
                  <p className="text-muted-foreground">Followers</p>
                </div>
                <div className="text-center">
                  <p className="font-semibold">{tweets.length}</p>
                  <p className="text-muted-foreground">Tweets</p>
                </div>
              </div>
            </div>
            {userData?.description && (
              <p className="text-sm text-muted-foreground">{userData.description}</p>
            )}
          </Card>
        )}

        {/* Tweets */}
        <div className="space-y-4">
          <h4 className="font-semibold">Recent Tweets ({tweets.length})</h4>
          {tweets.length === 0 ? (
            <p className="text-muted-foreground">No tweets found</p>
          ) : (
            tweets.map((tweet: any, index: number) => (
              <Card key={index} className="p-4 space-y-3">
                <p className="text-sm whitespace-pre-wrap">{tweet.text}</p>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Heart className="h-4 w-4" />
                    {tweet.stats?.likes?.toLocaleString() || 0}
                  </span>
                  <span className="flex items-center gap-1">
                    <Repeat2 className="h-4 w-4" />
                    {tweet.stats?.retweets?.toLocaleString() || 0}
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageCircle className="h-4 w-4" />
                    {tweet.stats?.replies?.toLocaleString() || 0}
                  </span>
                  {tweet.stats?.views && (
                    <span className="flex items-center gap-1">
                      <BarChart3 className="h-4 w-4" />
                      {tweet.stats.views.toLocaleString()}
                    </span>
                  )}
                </div>
                {tweet.created_at && (
                  <p className="text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(tweet.created_at), { addSuffix: true })}
                  </p>
                )}
              </Card>
            ))
          )}
        </div>
      </div>
    );
  };

  const renderTwitterTweetContent = () => {
    const tweet = source.metadata?.twitterTweetData;
    
    if (!tweet) {
      return <p className="text-muted-foreground">No tweet data available</p>;
    }

    return (
      <Card className="p-6 space-y-4">
        <div className="space-y-3">
          <div className="flex items-start justify-between">
            <div>
              <h4 className="font-semibold">{source.metadata?.twitterUserData?.name || "Unknown Author"}</h4>
              <p className="text-sm text-muted-foreground">@{source.metadata?.twitterHandle || "unknown"}</p>
            </div>
            {tweet.created_at && (
              <p className="text-sm text-muted-foreground">
                {formatDistanceToNow(new Date(tweet.created_at), { addSuffix: true })}
              </p>
            )}
          </div>
          
          <p className="text-base whitespace-pre-wrap">{tweet.text}</p>
          
          <div className="flex items-center gap-6 pt-2">
            <span className="flex items-center gap-2 text-sm">
              <Heart className="h-4 w-4 text-red-500" />
              <span className="font-medium">{tweet.stats?.likes?.toLocaleString() || 0}</span>
            </span>
            <span className="flex items-center gap-2 text-sm">
              <Repeat2 className="h-4 w-4 text-green-500" />
              <span className="font-medium">{tweet.stats?.retweets?.toLocaleString() || 0}</span>
            </span>
            <span className="flex items-center gap-2 text-sm">
              <MessageCircle className="h-4 w-4 text-blue-500" />
              <span className="font-medium">{tweet.stats?.replies?.toLocaleString() || 0}</span>
            </span>
            {tweet.stats?.views && (
              <span className="flex items-center gap-2 text-sm">
                <BarChart3 className="h-4 w-4 text-purple-500" />
                <span className="font-medium">{tweet.stats.views.toLocaleString()}</span>
              </span>
            )}
          </div>
        </div>
      </Card>
    );
  };

  const renderUrlContent = () => {
    const hasContent = source.content || source.metadata?.description;
    
    if (!hasContent) {
      return (
        <div className="text-center py-8 space-y-4">
          <Globe className="h-12 w-12 mx-auto text-muted-foreground" />
          <div className="space-y-2">
            <p className="text-muted-foreground">No content has been scraped from this URL yet</p>
            <p className="text-sm text-muted-foreground">URL: {source.url}</p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {source.metadata?.description && (
          <Card className="p-4">
            <p className="text-sm text-muted-foreground mb-1">Description</p>
            <p className="text-sm">{source.metadata.description}</p>
          </Card>
        )}
        {source.content && (
          <Card className="p-4">
            <p className="text-sm text-muted-foreground mb-2">Page Content</p>
            <div className="prose prose-sm max-w-none">
              <p className="whitespace-pre-wrap">{source.content}</p>
            </div>
          </Card>
        )}
      </div>
    );
  };

  const renderTextContent = () => {
    if (!source.content) {
      return <p className="text-muted-foreground">No text content available</p>;
    }

    return (
      <Card className="p-4">
        <div className="prose prose-sm max-w-none">
          <p className="whitespace-pre-wrap">{source.content}</p>
        </div>
      </Card>
    );
  };

  const renderContent = () => {
    if (source.metadata?.youtubeVideoId) {
      return renderYouTubeContent();
    }
    if (source.metadata?.twitterType === "profile") {
      return renderTwitterProfileContent();
    }
    if (source.metadata?.twitterType === "tweet") {
      return renderTwitterTweetContent();
    }
    if (source.type === "url") {
      return renderUrlContent();
    }
    if (source.type === "text") {
      return renderTextContent();
    }
    return <p className="text-muted-foreground">Unknown source type</p>;
  };

  return (
    <>
      {trigger}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {getSourceIcon()}
              {source.metadata?.title || source.url || "Source Preview"}
            </DialogTitle>
            <DialogDescription className="flex items-center gap-2">
              <Badge variant="secondary">{getSourceTypeLabel()}</Badge>
              {source._creationTime && (
                <span className="text-xs">
                  Added {formatDistanceToNow(new Date(source._creationTime), { addSuffix: true })}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="flex-1 mt-4">
            <div className="pr-4">
              {renderContent()}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </>
  );
}

function formatTimestamp(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
}