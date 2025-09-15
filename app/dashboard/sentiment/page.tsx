"use client";

import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useSentiment } from "@/hooks/useSentiment";
import Link from "next/link";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

export default function SentimentPage() {
  const router = useRouter();
  const { brand, setBrand, isRunning, history, selectedId, setSelectedId, current, start } = useSentiment();

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="text-center">
        <h1 className="text-2xl sm:text-3xl font-bold">Sentiment Analysis</h1>
        <p className="text-sm text-muted-foreground">Ask AI engines for brand sentiment with citations</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-6">
        <div className="space-y-6">
          <Card className="p-4 sm:p-6">
            <div className="space-y-2">
              <Label htmlFor="brand">Brand</Label>
              <div className="flex gap-2 items-center">
                <Input id="brand" placeholder="e.g., codex cli" value={brand} onChange={e => setBrand(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') start(); }} />
                <Button onClick={start} disabled={!brand.trim() || isRunning}>{isRunning ? 'Running…' : 'Run'}</Button>
              </div>
              <p className="text-xs text-muted-foreground">Charges 10 credits per engine on success (up to 4 engines).</p>
            </div>
          </Card>

          {selectedId && (
            <Card className="p-4 sm:p-6">
              <div className="flex items-center gap-3 mb-3">
                <Badge variant={current?.report?.status === 'completed' ? 'secondary' : current?.report?.status === 'failed' ? 'destructive' : 'default'}>
                  {current?.report?.status?.[0]?.toUpperCase()}{current?.report?.status?.slice(1)}
                </Badge>
                <div className="text-sm text-muted-foreground truncate">{current?.report?.brand}</div>
                <Link href={`/dashboard/sentiment/${selectedId}`} className="underline text-primary ml-auto">Open details</Link>
              </div>
              {current?.report?.status === 'failed' && (
                <Alert variant="destructive" className="mb-3">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    {current?.report?.errorMessage || 'The sentiment report failed.'}
                  </AlertDescription>
                </Alert>
              )}
              {!current ? (
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, i) => (<Skeleton key={i} className="h-10 w-full" />))}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">Report is {current.report.status}. Click details to view results.</div>
              )}
            </Card>
          )}
        </div>

        <div className="lg:sticky lg:top-4 h-fit">
          <Card className="p-4">
            <h2 className="text-sm font-semibold mb-2">History</h2>
            <div className="space-y-1 max-h-[70vh] overflow-auto">
              {!history ? (
                Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-8" />)
              ) : history.length === 0 ? (
                <div className="text-sm text-muted-foreground">No reports yet.</div>
              ) : (
                history.map((h: any) => (
                  <button key={h.id} onClick={() => setSelectedId(h.id)} className={`w-full text-left px-2 py-2 rounded ${selectedId === (h.id as any) ? 'bg-muted' : 'hover:bg-muted/60'}`}>
                    <div className="flex items-center gap-2">
                      <Badge variant={h.status === 'completed' ? 'secondary' : h.status === 'failed' ? 'destructive' : 'outline'} className="capitalize">{h.status}</Badge>
                      <span className="truncate">{h.brand}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

