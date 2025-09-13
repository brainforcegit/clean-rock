"use client";

import { useParams } from "next/navigation";
import { useQuery } from "convex/react";
import { api } from "@/../convex/_generated/api";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

export default function SentimentDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const user = useCurrentConvexUser();
  const data = useQuery(api.brandSentiment.getReport as any, user?._id && id ? { reportId: id as any, userId: user._id } : "skip");
  const logs = useQuery(api.brandSentiment.getLogs as any, user?._id && id ? { reportId: id as any, userId: user._id, limit: 50 } : "skip");

  const status = data?.report?.status;
  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold">{data?.report?.brand || 'Sentiment Report'}</h1>
        {status && <Badge variant={status === 'completed' ? 'secondary' : status === 'failed' ? 'destructive' : 'default'} className="capitalize">{status}</Badge>}
      </div>
      {data?.report?.status === 'failed' && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {data?.report?.errorMessage || 'The sentiment report failed.'}
          </AlertDescription>
        </Alert>
      )}
      {Array.isArray(logs) && logs.length > 0 && (
        <Card className="p-4 sm:p-6">
          <h2 className="text-lg font-semibold mb-2">Logs</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Engine</TableHead>
                <TableHead>Step</TableHead>
                <TableHead>Level</TableHead>
                <TableHead>Message</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((l: any, idx: number) => (
                <TableRow key={idx}>
                  <TableCell className="whitespace-nowrap text-xs">{new Date(l.createdAt).toLocaleTimeString()}</TableCell>
                  <TableCell className="capitalize text-xs">{l.engine || '—'}</TableCell>
                  <TableCell className="text-xs">{l.step}</TableCell>
                  <TableCell className="text-xs capitalize">{l.level}</TableCell>
                  <TableCell className="text-xs truncate max-w-[520px]">{l.message}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {!data ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (<Skeleton key={i} className="h-10 w-full" />))}
        </div>
      ) : (
        <>
          <Card className="p-4 sm:p-6">
            <h2 className="text-lg font-semibold mb-2">Engine Sentiment</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Engine</TableHead>
                  <TableHead>Label</TableHead>
                  <TableHead>Confidence</TableHead>
                  <TableHead>First Citation</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data.sentiments || []).map((s: any, idx: number) => (
                  <TableRow key={idx}>
                    <TableCell className="capitalize">{s.engine}</TableCell>
                    <TableCell>
                      <Badge variant={s.sentimentLabel === 'positive' ? 'secondary' : s.sentimentLabel === 'negative' ? 'destructive' : 'outline'} className="capitalize">
                        {s.sentimentLabel}
                      </Badge>
                    </TableCell>
                    <TableCell>{Math.round((s.confidence || 0) * 100)}%</TableCell>
                    <TableCell className="truncate max-w-[400px]">
                      {s.citations?.[0]?.url ? (
                        <a href={s.citations[0].url} target="_blank" rel="noopener noreferrer" className="underline text-primary">{s.citations[0].title || s.citations[0].url}</a>
                      ) : '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <Card className="p-4 sm:p-6">
            <h2 className="text-lg font-semibold mb-2">Engine Reviews</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Engine</TableHead>
                  <TableHead>Count</TableHead>
                  <TableHead>First Review</TableHead>
                  <TableHead>First Citation</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data.reviews || []).map((r: any, idx: number) => (
                  <TableRow key={idx}>
                    <TableCell className="capitalize">{r.engine}</TableCell>
                    <TableCell>{Array.isArray(r.items) ? r.items.length : 0}</TableCell>
                    <TableCell className="truncate max-w-[480px]">{r.items?.[0]?.review || '—'}</TableCell>
                    <TableCell className="truncate max-w-[400px]">
                      {r.citations?.[0]?.url ? (
                        <a href={r.citations[0].url} target="_blank" rel="noopener noreferrer" className="underline text-primary">{r.citations[0].title || r.citations[0].url}</a>
                      ) : '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </>
      )}
    </div>
  );
}
