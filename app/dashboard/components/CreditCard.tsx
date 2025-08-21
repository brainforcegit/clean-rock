"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { TrendingUp, Users, MapPin, Coins } from "lucide-react";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

export function CreditCardComponent() {
  const convexUser = useCurrentConvexUser();
  const router = useRouter();
  
  if (!convexUser) return null;

  const creditsUsed = convexUser.currentCycleCreditsConsumed || 0;
  const creditsAvailable = convexUser.currentCycleCreditsAvailable || 0;
  const totalCredits = creditsUsed + creditsAvailable;
  
  const isFreeTier = !convexUser.subscriptionTier || convexUser.subscriptionTier === "free";

  const handleCardClick = () => {
    router.push('/dashboard/billing');
  };

  const handleTrackerClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    router.push('/dashboard/billing?tab=tracker');
  };

  return (
    <TooltipProvider>
      <div className="py-1">
        <Card
          className="bg-blue-50/30 dark:bg-blue-900/10 border border-blue-200/50 dark:border-blue-700/30 rounded-lg cursor-pointer hover:bg-blue-50/50 dark:hover:bg-blue-900/20 transition-colors animate-fadeIn"
          onClick={handleCardClick}
        >
          <CardContent className="p-3">
            <div className="">
              <Tooltip>
                <TooltipTrigger asChild>
                  <div
                    className="group flex items-center justify-between cursor-pointer hover:bg-blue-100/70 dark:hover:bg-blue-800/40 rounded-md py-1.5 px-2 -mx-2 transition-all duration-200 hover:shadow-sm"
                    onClick={handleTrackerClick}
                  >
                    <div className="flex items-center gap-2 text-sm">
                      <TrendingUp className="size-3 text-blue-500 group-hover:text-blue-600 transition-colors" />
                      <span className="text-gray-600 dark:text-gray-400 group-hover:text-gray-800 dark:group-hover:text-gray-200 transition-colors font-medium">AI Tracker</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center gap-1">
                        <Coins className="size-3 text-yellow-600" />
                        <span className="text-xs text-gray-900 dark:text-gray-100 font-medium group-hover:text-blue-700 dark:group-hover:text-blue-300 transition-colors">
                          {creditsAvailable.toLocaleString()}
                        </span>
                      </div>
                      {!isFreeTier && (
                        <div className="text-[10px] px-1 py-0.5 rounded font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                          PRO
                        </div>
                      )}
                    </div>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="top" sideOffset={8} alignOffset={10} className="text-[10px] px-2 py-1 bg-gray-800/95 text-white border-0 shadow-lg rounded-md">
                  <p>Track AI search engine rankings</p>
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <div
                    className="group flex items-center justify-between cursor-pointer hover:bg-blue-100/70 dark:hover:bg-blue-800/40 rounded-md py-1.5 px-2 -mx-2 transition-all duration-200 hover:shadow-sm"
                  >
                    <div className="flex items-center gap-2 text-sm">
                      <MapPin className="size-3 text-blue-500 group-hover:text-blue-600 transition-colors" />
                      <span className="text-gray-600 dark:text-gray-400 group-hover:text-gray-800 dark:group-hover:text-gray-200 transition-colors font-medium">Analytics</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {!isFreeTier && (
                        <div className="text-[10px] px-1 py-0.5 rounded font-medium bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                          PRO
                        </div>
                      )}
                    </div>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="top" sideOffset={8} alignOffset={10} className="text-[10px] px-2 py-1 bg-gray-800/95 text-white border-0 shadow-lg rounded-md">
                  <p>Advanced ranking analytics and insights</p>
                </TooltipContent>
              </Tooltip>
            </div>

            <div className="mt-1 pt-2 border-t border-gray-200 dark:border-gray-700">
              <Button
                onClick={() => {
                  router.push('/dashboard/billing');
                }}
                size="sm"
                variant={isFreeTier ? "default" : "secondary"}
                className={cn(
                  "w-full text-xs",
                  isFreeTier ? "bg-blue-600 hover:bg-blue-700 text-white" : ""
                )}
              >
                {isFreeTier ? "Upgrade Plan" : "Manage Plan"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </TooltipProvider>
  );
}
