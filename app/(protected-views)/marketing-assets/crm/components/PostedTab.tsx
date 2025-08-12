import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Calendar, Hash, FileText, Link2, CheckCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface PostedItem {
  id: string;
  content: string;
  platform: string;
  url?: string;
  postedAt: number;
  format: string;
  metrics?: {
    views?: number;
    likes?: number;
    shares?: number;
  };
}

export function PostedTab() {
  // TODO: Fetch from actual data source
  const postedItems: PostedItem[] = [];

  const formatFormat = (format: string) => {
    return format.split("_").map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(" ");
  };

  const getPlatformColor = (platform: string) => {
    switch (platform.toLowerCase()) {
      case "twitter":
        return "bg-blue-500";
      case "linkedin":
        return "bg-blue-700";
      case "facebook":
        return "bg-blue-600";
      case "instagram":
        return "bg-pink-500";
      default:
        return "bg-gray-500";
    }
  };

  return (
    <div className="space-y-4">
      <ScrollArea className="h-[calc(100vh-300px)]">
        {postedItems.length === 0 ? (
          <div className="text-center py-12">
            <CheckCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No posted content yet.</p>
            <p className="text-sm text-muted-foreground mt-2">
              Mark generated content as posted to track it here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {postedItems.map((item) => {
              const wordCount = item.content.split(/\s+/).filter(Boolean).length;

              return (
                <Card key={item.id} className="relative">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`w-2 h-2 rounded-full ${getPlatformColor(item.platform)}`} />
                        <span className="text-sm font-medium">{item.platform}</span>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {formatFormat(item.format)}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mt-2">
                      <Calendar className="h-3 w-3" />
                      {formatDistanceToNow(item.postedAt, { addSuffix: true })}
                    </div>
                  </CardHeader>

                  <CardContent>
                    <p className="text-sm text-muted-foreground line-clamp-4 mb-3">
                      {item.content}
                    </p>

                    <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
                      <span className="flex items-center gap-1">
                        <Hash className="h-3 w-3" />
                        {wordCount} words
                      </span>
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 hover:text-primary"
                        >
                          <Link2 className="h-3 w-3" />
                          View post
                        </a>
                      )}
                    </div>

                    {item.metrics && (
                      <div className="flex items-center gap-3 text-xs">
                        {item.metrics.views && (
                          <span>{item.metrics.views.toLocaleString()} views</span>
                        )}
                        {item.metrics.likes && (
                          <span>{item.metrics.likes.toLocaleString()} likes</span>
                        )}
                        {item.metrics.shares && (
                          <span>{item.metrics.shares.toLocaleString()} shares</span>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}