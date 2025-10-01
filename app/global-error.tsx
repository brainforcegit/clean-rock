"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { AlertTriangle } from "lucide-react";

// Root-level error UI. Catches unhandled errors anywhere in the app tree.
// Provides a friendly message and a shortcut back to the dashboard.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();

  return (
    <html lang="en">
      <body>
        <div className="min-h-[100dvh] flex items-center justify-center p-4">
          <Card className="w-full max-w-xl p-6">
            <div className="flex items-start gap-3">
              <div className="rounded-md p-2 bg-destructive/10 text-destructive">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h1 className="text-xl font-semibold text-foreground">Something went wrong</h1>
                <p className="text-sm text-muted-foreground">
                  An unexpected error occurred. You can try again or go back to your dashboard.
                </p>
              </div>
            </div>

            <Separator className="my-4" />

            <div className="flex flex-wrap gap-2">
              <Button
                variant="default"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    window.location.assign("/dashboard");
                  } else {
                    router.push("/dashboard");
                  }
                }}
              >
                Go to Dashboard
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    const selectors = [
                      'charla-widget .widget',
                      'charla-icon',
                      'charla-widget',
                      '.charla-launcher',
                      '[class*="widget"]'
                    ];

                    for (const selector of selectors) {
                      const element = document.querySelector(selector) as HTMLElement;
                      if (element) {
                        element.click();
                        return;
                      }
                    }
                  }
                }}
              >
                Contact Support
              </Button>
            </div>

            {process.env.NODE_ENV === "development" && (
              <div className="mt-6 rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
                <div className="font-medium mb-1">Debug Info</div>
                <pre className="whitespace-pre-wrap break-words">
                  {error?.message || "Unknown error"}
                </pre>
                {error?.digest && (
                  <div className="mt-2 opacity-80">Digest: {error.digest}</div>
                )}
              </div>
            )}
          </Card>
        </div>
      </body>
    </html>
  );
}
