"use client";

import React from "react";
import { TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Bot,
  ExternalLink,
  Loader2,
  CheckCircle,
  Play,
  Pause,
  Activity
} from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { Id } from "../../../../../convex/_generated/dataModel";
import {
  useAutopilotStatus,
  useToggleAutopilot,
  useAutopilotActivity,
  useAutopilotLogs
} from "../../logic/useAutopilot";
import { useUpdateBusinessDescription } from "../../logic/useRedditAutomations";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import BusinessDescriptionModal from "../../components/BusinessDescriptionModal";

interface AutopilotTabProps {
  project: {
    _id: string;
    name: string;
    description?: string;
    status: string;
    totalRedditThreads?: number;
    totalComments?: number;
  };
}

export default function AutopilotTab({ project }: AutopilotTabProps) {
  const convexUser = useCurrentConvexUser();
  const projectId = project._id as Id<"redditAutomationProjects">;
  const userId = convexUser?._id;

  const autopilotStatus = useAutopilotStatus(projectId, userId);
  const toggleAutopilot = useToggleAutopilot();
  const autopilotActivity = useAutopilotActivity(projectId, userId);
  const autopilotLogs = useAutopilotLogs(projectId, userId, 3);
  const updateBusinessDescription = useUpdateBusinessDescription();

  const [isToggling, setIsToggling] = React.useState(false);
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [showBusinessModal, setShowBusinessModal] = React.useState(false);

  const handleToggleAutopilot = async (enabled: boolean) => {
    if (!userId) return;

    // Check if enabling autopilot and business description is missing
    if (enabled && (!project.description || project.description.trim() === "")) {
      setShowBusinessModal(true);
      return;
    }

    setIsToggling(true);
    try {
      await toggleAutopilot({
        userId,
        projectId,
        enabled,
      });
      toast.success(enabled ? "Autopilot enabled" : "Autopilot disabled");
    } catch (error) {
      toast.error("Failed to update autopilot");
    } finally {
      setIsToggling(false);
    }
  };

  const handleSaveBusinessDescription = async (description: string) => {
    if (!convexUser || !projectId) {
      throw new Error("Missing required data");
    }

    await updateBusinessDescription({
      projectId,
      userId: convexUser._id,
      description,
    });

    // After saving business description, show the autopilot confirmation modal
    setIsModalOpen(true);
  };

  const timelineLogs = autopilotLogs || [];

  // Loading state
  if (!autopilotStatus) {
    return (
      <TabsContent value="autopilot" className="mt-3 space-y-6">
        <div className="border overflow-hidden h-[700px] max-h-[700px] flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Loading autopilot...</p>
          </div>
        </div>
      </TabsContent>
    );
  }

  const { project: projectData, stats } = autopilotStatus;
  const isEnabled = projectData.autopilot;

  // Only show published posts in the table
  const publishedActivity = autopilotActivity?.filter(item => item.autopilotStatus === "published") || [];

  return (
    <TabsContent value="autopilot" className="mt-5 space-y-6">
      {/* Autopilot Control & Info Card */}
      <div className="w-full rounded-none border-0 p-0">
        <div className="p-0">
          <div className="grid grid-cols-3 divide-x border">
            <div className="p-4 space-y-1">
              <div className="flex items-center gap-1">
                <Bot className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                  Autopilot Status
                </span>
              </div>
              <div className="text-2xl font-bold">
                {isEnabled ? "Active" : "Inactive"}
              </div>
              <div className="text-xs text-muted-foreground">
                {isEnabled ? "running every 5 minutes" : "currently disabled"}
              </div>
            </div>

            <div className="p-4 space-y-1">
              <div className="flex items-center gap-1">
                <Activity className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                  Credit Cost
                </span>
              </div>
              <div className="text-2xl font-bold">20</div>
              <div className="text-xs text-muted-foreground">
                per published comment
              </div>
            </div>

            <div className="p-4 space-y-1 relative">
              <div className="flex items-center gap-1 justify-between">
                <div className="flex items-center gap-1">
                  <CheckCircle className="h-3 w-3 text-muted-foreground" />
                  <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                    Toggle Control
                  </span>
                </div>
                <div className={`px-3 py-1.5 rounded-lg transition-colors ${
                  isEnabled
                    ? 'bg-primary/20 text-primary'
                    : 'bg-primary/10 text-primary/70'
                }`}>
                  <Switch
                    checked={isEnabled}
                    onCheckedChange={(checked) => {
                      handleToggleAutopilot(checked);
                    }}
                    disabled={isToggling}
                    className="scale-125"
                  />
                </div>
              </div>
              <div className="text-2xl font-bold">
                {isEnabled ? "ON" : "OFF"}
              </div>
              <div className="text-xs text-muted-foreground">
                {isToggling ? "updating..." : isEnabled ? "click to toggle off" : "click to toggle on"}
              </div>
            </div>
          </div>

          <div className="border-t border-l border-r border-b">
            <div className="flex">
              <div className="bg-gray-100 dark:bg-gray-800 px-4 py-1.5 border-r flex items-center justify-center min-w-[80px]">
                <span className="text-xs font-semibold uppercase font-mono text-black/80 dark:text-white/90">
                  Description
                </span>
              </div>
              <div className="flex flex-1 px-3 py-1.5 items-center">
                <span className="text-xs text-muted-foreground">
                  Auto-generates AI replies and submits them to Reddit posts from Discover and Reddit Signals tabs
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Compressed Progress Report */}
      <div className="flex items-center justify-center gap-4 flex-wrap">
        {timelineLogs.length === 0 ? (
          <div className="bg-muted/30 border rounded-lg px-6 py-2 flex items-center gap-2 text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span className="text-xs">Waiting for autopilot activity...</span>
          </div>
        ) : (
          timelineLogs.length > 0 && (
            <>
              {timelineLogs.slice(0, 1).map((log, index) => {
                const isError = log.level === "error";
                const isLatest = index === 0;
                const stepLabel = (log.step || "autopilot_event").replace(/_/g, " ");

                return (
                  <div
                    key={`${log._id || `${log.step}-${index}`}`}
                    className="bg-background border rounded-lg px-6 py-2 text-xs animate-in fade-in slide-in-from-top-2 duration-500 max-w-md"
                  >
                    <div className="w-full">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium uppercase tracking-wide text-muted-foreground text-[10px]">
                          {stepLabel}
                        </span>
                        {isLatest && !isError && (
                          <Loader2 className="h-3 w-3 animate-spin text-primary flex-shrink-0" />
                        )}
                        {log.emulationMode && (
                          <Badge variant="outline" className="text-[9px] uppercase tracking-wide px-1 py-0 h-4">
                            Emulation
                          </Badge>
                        )}
                      </div>
                      <p className="text-muted-foreground text-xs leading-tight">
                        {log.message}
                      </p>
                      <p className="text-[10px] text-muted-foreground/70">
                        {formatDistanceToNow(new Date(log.createdAt))} ago
                      </p>
                    </div>
                  </div>
                );
              })}
            </>
          )
        )}

        {/* Stats badges - in same row */}
        <div className="flex gap-2">
          <div className="bg-muted/30 px-2 py-1 rounded-full text-xs font-medium">
            {stats.total.none} pending
          </div>
          <div className="bg-blue-500/10 text-blue-600 px-2 py-1 rounded-full text-xs font-medium">
            {stats.total.sent} sent
          </div>
          <div className="bg-green-500/10 text-green-600 px-2 py-1 rounded-full text-xs font-medium">
            {stats.total.published} published
          </div>
        </div>
      </div>

      {/* Published Posts Table */}
      <div className="border rounded-none overflow-hidden h-[400px] max-h-[400px]">
        {publishedActivity.length > 0 ? (
          <div className="overflow-auto h-full">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Post</TableHead>
                  <TableHead>Subreddit</TableHead>
                  <TableHead>AI Reply</TableHead>
                  <TableHead>Published</TableHead>
                  <TableHead>Link</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {publishedActivity.map((item) => (
                  <TableRow key={`${item.type}-${item._id}`}>
                    <TableCell className="align-top">
                        <div className="font-medium whitespace-pre-wrap break-words">
                          {item.title}
                        </div>
                      <div className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(item.displayTimestamp ?? item.createdTime))} ago
                      </div>
                    </TableCell>
                    <TableCell className="align-top whitespace-nowrap">
                      <Badge variant="outline" className="text-xs">
                        {item.type === "serp" ? item.subredditPrefixed : `r/${item.subreddit}`}
                      </Badge>
                    </TableCell>
                    <TableCell className="align-top">
                      {item.aiReply ? (
                        <div className="text-xs text-muted-foreground whitespace-pre-wrap break-words">
                          {item.aiReply}
                        </div>
                      ) : (
                        <div className="text-xs text-muted-foreground italic">
                          No reply
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="align-top">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-3 w-3 text-muted-foreground" />
                        <span className="text-xs">Published</span>
                      </div>
                    </TableCell>
                    <TableCell className="align-top">
                      <Button variant="ghost" size="sm" asChild>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 h-auto"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full space-y-4 p-8">
            <Bot className="h-16 w-16 text-muted-foreground" />
            <div className="text-center space-y-2">
              <p className="font-medium">No Published Comments Yet</p>
              <p className="text-sm text-muted-foreground max-w-md">
                {isEnabled
                  ? "Autopilot is active. Published comments will appear here once posts are processed and successfully submitted (runs every 5 minutes)."
                  : "Enable autopilot to start automatic processing. Published comments will appear here."}
              </p>
            </div>
            {!isEnabled && (
              <Button
                onClick={() => setIsModalOpen(true)}
                disabled={isToggling}
                className="flex items-center gap-2"
              >
                {isToggling ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Enabling...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    Enable Autopilot
                  </>
                )}
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Autopilot Confirmation Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Bot className="h-5 w-5" />
              Enable Autopilot
            </DialogTitle>
            <DialogDescription>
              Start automated AI reply generation for "{project.name}"
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Autopilot Details */}
            <div className="space-y-3">
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-sm text-muted-foreground">Frequency</span>
                <span className="text-sm font-medium">Every 5 minutes</span>
              </div>

              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-sm text-muted-foreground">Credit cost per reply</span>
                <span className="text-sm font-medium">20 credits</span>
              </div>

              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-sm text-muted-foreground">Your current balance</span>
                <span className="text-sm font-medium">
                  {convexUser?.currentCycleCreditsAvailable || 0} credits
                </span>
              </div>

              <div className="flex justify-between items-center py-2">
                <span className="text-sm text-muted-foreground">Comments you can afford</span>
                <span className="text-sm font-medium">
                  {Math.floor((convexUser?.currentCycleCreditsAvailable || 0) / 20)} comments
                </span>
              </div>
            </div>

            {/* Info about what will happen */}
            <Alert>
              <Bot className="h-4 w-4" />
              <AlertDescription>
                Autopilot will automatically scan posts from your Discover and Reddit Signals tabs, generate relevant AI replies, and submit them to Reddit.
                You'll be charged 20 credits only for successful publications.
              </AlertDescription>
            </Alert>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setIsModalOpen(false)}
              disabled={isToggling}
            >
              Cancel
            </Button>
            <Button
              onClick={async () => {
                setIsModalOpen(false);
                await handleToggleAutopilot(true);
              }}
              disabled={isToggling}
              className="gap-2"
            >
              {isToggling ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Enabling...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  Enable Autopilot
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Business Description Modal */}
      <BusinessDescriptionModal
        isOpen={showBusinessModal}
        onClose={() => setShowBusinessModal(false)}
        onSave={handleSaveBusinessDescription}
        projectName={project.name}
      />
    </TabsContent>
  );
}
