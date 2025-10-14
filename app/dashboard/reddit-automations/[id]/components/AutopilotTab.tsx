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
  Activity,
  Clock,
  TrendingUp,
  Zap,
  Info,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { Id } from "../../../../../convex/_generated/dataModel";
import {
  useAutopilotStatus,
  useToggleAutopilot,
  useAutopilotActivity,
  useAutopilotLogs,
} from "../../logic/useAutopilot";
import { useUpdateBusinessDescription } from "../../logic/useRedditAutomations";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
import { Card } from "@/components/ui/card";
import CheckStatusButton from "./CheckStatusButton";

const getLogIcon = (step: string | undefined) => {
  switch (step) {
    case "published":
      return CheckCircle;
    case "error":
      return XCircle;
    case "warning":
      return AlertTriangle;
    default:
      return Info;
  }
};

interface AutopilotTabProps {
  project: {
    _id: string;
    name: string;
    description?: string;
    customWritingInstructions?: string;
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

  const [displayedLog, setDisplayedLog] = React.useState<any | null>(null);
  const [isFadingOut, setIsFadingOut] = React.useState(false);

  const timelineLogs = autopilotLogs || [];

  React.useEffect(() => {
    if (timelineLogs.length > 0) {
      const newLog = timelineLogs[0];
      if (!displayedLog || newLog._id !== displayedLog._id) {
        setIsFadingOut(true);
        const fadeOutTimer = setTimeout(() => {
          setDisplayedLog(newLog);
          setIsFadingOut(false);
        }, 500); // Fade out for 500ms
        return () => clearTimeout(fadeOutTimer);
      }
    } else if (timelineLogs.length === 0) {
      setDisplayedLog(null);
    }
  }, [timelineLogs]);

  const handleToggleAutopilot = async (enabled: boolean) => {
    if (!userId) return;

    if (enabled && (!project.description || project.description.trim() === "")) {
      setShowBusinessModal(true);
      return;
    }

    // Always show confirmation modal when enabling
    if (enabled) {
      setIsModalOpen(true);
      return;
    }

    // Disable directly (no confirmation needed)
    setIsToggling(true);
    try {
      await toggleAutopilot({
        userId,
        projectId,
        enabled,
      });
      toast.success("Autopilot disabled");
    } catch (error) {
      toast.error("Failed to update autopilot");
    } finally {
      setIsToggling(false);
    }
  };

  const handleSaveBusinessDescription = async (data: { description: string; customWritingInstructions: string | undefined }) => {
    if (!convexUser || !projectId) {
      throw new Error("Missing required data");
    }

    await updateBusinessDescription({
      projectId,
      userId: convexUser._id,
      description: data.description,
      customWritingInstructions: data.customWritingInstructions,
    });

    setIsModalOpen(true);
  };

  const resolveTimestamp = (...candidates: Array<unknown>): number | null => {
    for (const candidate of candidates) {
      if (candidate === undefined || candidate === null) {
        continue;
      }

      if (candidate instanceof Date) {
        const time = candidate.getTime();
        if (!Number.isNaN(time) && time > 0) {
          return time;
        }
        continue;
      }

      if (typeof candidate === "number" && Number.isFinite(candidate) && candidate > 0) {
        const value = Math.abs(candidate);
        if (value > 1e13) {
          return value / 1000;
        }
        return value < 1e12 ? value * 1000 : value;
      }

      if (typeof candidate === "string") {
        const trimmed = candidate.trim();
        if (!trimmed) {
          continue;
        }

        const parsedIso = Date.parse(trimmed);
        if (!Number.isNaN(parsedIso) && parsedIso > 0) {
          return parsedIso;
        }

        const numeric = Number(trimmed.replace(/[^\d.-]/g, ""));
        if (!Number.isNaN(numeric) && numeric > 0) {
          const absolute = Math.abs(numeric);
          if (absolute > 1e13) {
            return absolute / 1000;
          }
          return absolute < 1e12 ? absolute * 1000 : absolute;
        }
      }
    }

    return null;
  };

  const formatRelativeTime = (...candidates: Array<unknown>): string => {
    const timestamp = resolveTimestamp(...candidates);
    if (!timestamp) {
      return "moments ago";
    }

    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) {
      return "moments ago";
    }

    return formatDistanceToNow(date, { addSuffix: true }).replace(/^about\s+/i, "");
  };

  const formatStepLabel = (value?: string | null) => {
    if (!value) return "Event";
    return value
      .split("_")
      .filter(Boolean)
      .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
      .join(" ");
  };

  // Loading state
  if (!autopilotStatus) {
    return (
      <TabsContent value="autopilot" className="mt-3 space-y-6">
        <div className="border border-border overflow-hidden h-[700px] max-h-[700px] flex items-center justify-center rounded-none bg-card">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground font-sans tracking-tight">Loading autopilot...</p>
          </div>
        </div>
      </TabsContent>
    );
  }

  const { project: projectData, stats } = autopilotStatus;
  const isEnabled = projectData.autopilot;

  const publishedActivity =
    autopilotActivity?.filter((item) => item.commentStatus === "published") || [];

  return (
    <TabsContent value="autopilot" className="mt-5">
      <div className="font-sans tracking-tight max-w-7xl mx-auto text-card-foreground space-y-3">
        {/* Compact system info */}
        <div className="w-full rounded-lg border border-border bg-muted/40 px-4 py-3">
          <p className="text-xs text-muted-foreground text-center">
            Autopilot monitors all of your Reddit posts, drafts contextual product mentions, and publishes every five minutes.
          </p>
        </div>

        {/* Enhanced Stats Header with Bigger Toggle */}
        <div className="border border-border rounded-none overflow-hidden bg-card/50">
          <div className="grid grid-cols-12 divide-x divide-border">
            <div className="col-span-3 p-6 text-center">
              <div className="text-xs text-muted-foreground uppercase tracking-tight mb-1">Status</div>
              <div className={`text-xl font-bold tracking-tight ${isEnabled ? 'text-success' : 'text-muted-foreground'}`}>
                {isEnabled ? "Activated" : "Inactive"}
              </div>
              <div className="text-xs text-muted-foreground tracking-tight mt-1">
                {isEnabled ? "Running every 5m" : "Awaiting activation"}
              </div>
            </div>
            <div className="col-span-3 p-6 text-center">
              <div className="text-xs text-muted-foreground uppercase tracking-tight mb-1">Cost Rate</div>
              <div className="text-xl font-bold tracking-tight text-card-foreground">20</div>
              <div className="text-xs text-muted-foreground tracking-tight mt-1">credits per reply</div>
            </div>
            <div className="col-span-3 p-6 text-center">
              <div className="text-xs text-muted-foreground uppercase tracking-tight mb-1">Balance</div>
              <div className="text-xl font-bold tracking-tight text-card-foreground">{convexUser?.currentCycleCreditsAvailable || 0}</div>
              <div className="text-xs text-muted-foreground tracking-tight mt-1">available credits</div>
            </div>
            <div className="col-span-3 p-6 flex flex-col items-center justify-center relative">
              {/* <div className="text-xs text-muted-foreground uppercase tracking-tight mb-3">Autopilot Control</div> */}

              {/* Enhanced toggle with bigger size and stronger highlight */}
              <div className={`relative p-4 rounded-xl border-2 transition-all duration-300 ${
                isEnabled
                  ? "bg-success/20 border-success/50 shadow-lg shadow-success/20"
                  : "bg-primary/10 border-primary/20 hover:border-primary/30"
              }`}>
                <div className="flex flex-col items-center gap-2">
                  <Switch
                    checked={isEnabled}
                    onCheckedChange={(checked) => handleToggleAutopilot(checked)}
                    disabled={isToggling}
                    className={`data-[state=unchecked]:bg-primary/40 data-[state=checked]:bg-success scale-125 ${
                      isEnabled ? 'shadow-lg shadow-success/30' : 'shadow-sm'
                    }`}
                  />
                  {isToggling && (
                    <div className="flex items-center gap-2 text-xs text-success font-medium tracking-tight">
                      <Loader2 className="h-3 w-3 animate-spin" />
                      Updating...
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

        {/* Activity overview */}
        <div className="border border-border rounded-none bg-card">
          <div className="px-6 py-3 border-b border-border bg-black/10 dark:bg-white/10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-card-foreground">Activity feed</span>
              </div>
              <span className="text-xs text-muted-foreground">Live status</span>
            </div>
          </div>

          <div className="grid grid-cols-1 divide-y divide-border md:grid-cols-3 md:divide-y-0 md:divide-x">
            {/* Recent activity */}
            <div className="md:col-span-2 flex min-h-[112px] items-center justify-center p-4">
              {timelineLogs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <h4 className="mb-2 text-base font-semibold text-card-foreground">No recent activity</h4>
                  <p className="max-w-xs text-sm text-muted-foreground">
                    Autopilot is monitoring your sources. Activity logs will appear here as events occur.
                  </p>
                </div>
              ) : (
                <div className="relative flex h-full w-full items-center justify-center">
                  {displayedLog ? (
                    <Card
                      key={displayedLog._id || displayedLog.step}
                      className={`absolute w-full rounded-lg border-none shadow-none transition-all duration-500 ease-in-out ${
                        isFadingOut ? "opacity-0 -translate-y-4" : "opacity-100 translate-y-0"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {React.createElement(getLogIcon(displayedLog.step), {
                          className: "mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-muted-foreground",
                        })}
                        <div className="flex-1">
                          <div className="flex items-center justify-between gap-3">
                            <Badge variant="secondary" className="rounded-full px-2 py-0.5 text-xs">
                              {formatStepLabel(displayedLog.step)}
                            </Badge>
                            <p className="text-xs text-muted-foreground">
                              {formatRelativeTime(displayedLog.createdAt)}
                            </p>
                          </div>
                          <p className="mt-1 text-sm leading-tight text-card-foreground">{displayedLog.message}</p>
                        </div>
                      </div>
                    </Card>
                  ) : null}
                </div>
              )}
            </div>

            {/* Performance stats */}
            <div className="p-4">
              <p className="mb-1 text-xs text-muted-foreground">Performance metrics</p>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Queued</span>
                  <span className="text-sm font-semibold text-card-foreground">{stats.total.none}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Submitted</span>
                  <span className="text-sm font-semibold text-card-foreground">{stats.total.sent}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Published</span>
                  <span className="text-sm font-semibold text-card-foreground">{stats.total.published}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Errors</span>
                  <span className="text-sm font-semibold text-red-600 dark:text-red-400">{stats.total.error}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Published comments */}
        <div className="border border-border rounded-none bg-card">
          <div className="px-6 py-4 border-b border-border bg-black/10 dark:bg-white/10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-card-foreground">Published comments</span>
              </div>
              <span className="text-xs text-muted-foreground">{publishedActivity.length} total</span>
            </div>
          </div>

          <div className="max-h-[600px] overflow-auto">
            {publishedActivity.length > 0 ? (
              <div className="divide-y divide-border">
                {publishedActivity.map((item) => (
                  <div key={`${item.type}-${item._id}`} className="transition-colors hover:bg-muted/30 px-4 py-3">
                    <div className="flex items-center justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <Badge variant="secondary" className="px-2 py-0.5 text-xs rounded-md">
                            {item.type === "serp" ? item.subredditPrefixed : `r/${item.subreddit}`}
                          </Badge>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <CheckCircle className="h-3 w-3" />
                            Published
                            <span className="ml-2 text-[11px] text-muted-foreground">(May take 1–5 minutes to appear)</span>
                          </div>
                          <CheckStatusButton
                            table={
                              item.type === "serp"
                                ? "redditThreads"
                                : "realtimeRedditPosts"
                            }
                            id={item._id}
                            commentStatus={item.commentStatus}
                            orderId={item.orderId}
                            commentService={item.commentService}
                            size="sm"
                            showLabel={false}
                          />
                        </div>

                        <h4 className="truncate text-xs font-medium text-card-foreground mb-1">{item.title}</h4>

                        <p className="line-clamp-2 text-sm mb-1 italic text-muted-foreground dark:text-white/80">
                          "{item.aiReply || "No reply content available"}"
                        </p>

                        <span className="text-xs text-muted-foreground">
                          {formatRelativeTime(
                            item.displayTimestamp,
                            item.createdTime,
                            "discoveredAt" in item ? item.discoveredAt : undefined,
                            "redditCreatedUtc" in item ? item.redditCreatedUtc : undefined,
                            "createdUtc" in item ? item.createdUtc : undefined
                          )}
                        </span>
                      </div>

                      <div className="flex-shrink-0">
                        <Button variant="ghost" size="icon" asChild className="h-7 w-7 rounded-md">
                          <a href={item.url} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
                <Bot className="h-12 w-12 text-muted-foreground" />
                <div className="space-y-3">
                  <h3 className="text-lg font-medium text-card-foreground">No published comments yet</h3>
                  <p className="mx-auto max-w-md text-sm text-muted-foreground">
                    {isEnabled
                      ? "System is processing posts from your sources. Published replies will appear here shortly."
                      : "Enable autopilot to start generating and publishing AI-powered comments automatically."}
                  </p>
                  {!isEnabled && (
                    <Button onClick={() => setIsModalOpen(true)} disabled={isToggling} className="mt-2">
                      {isToggling ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Activating...
                        </>
                      ) : (
                        <>
                          <Zap className="mr-2 h-4 w-4" />
                          Enable Autopilot
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

      {/* Confirmation Modal - Compact */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-semibold">
              <Bot className="h-4 w-4" />
              Enable Autopilot
            </DialogTitle>
            <DialogDescription>
              Kick off AI replies for “{project.name}”. Autopilot will run on a cadence and charge credits only when a reply is published.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-sm">
            <div className="rounded-md border border-border bg-muted/40 p-3">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Frequency</span>
                <span className="font-medium text-card-foreground">Every 5 minutes</span>
              </div>
            </div>
            <div className="rounded-md border border-border bg-muted/40 p-3">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Credit cost per reply</span>
                <span className="font-medium text-card-foreground">20 credits</span>
              </div>
            </div>
            <div className="rounded-md border border-border bg-muted/40 p-3">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Current balance</span>
                <span className="font-medium text-card-foreground">{convexUser?.currentCycleCreditsAvailable || 0} credits</span>
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setIsModalOpen(false)} disabled={isToggling}>
              Cancel
            </Button>
            <Button
              onClick={async () => {
                if (!userId) return;
                setIsModalOpen(false);
                setIsToggling(true);
                try {
                  await toggleAutopilot({
                    userId,
                    projectId,
                    enabled: true,
                  });
                  toast.success("Autopilot enabled");
                } catch (error) {
                  toast.error("Failed to update autopilot");
                } finally {
                  setIsToggling(false);
                }
              }}
              disabled={isToggling}
              className="gap-2"
            >
              {isToggling ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Enabling…
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4" />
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
        initialDescription={project.description || ""}
        initialCustomWritingInstructions={project.customWritingInstructions || ""}
      />
    </TabsContent>
  );
}
