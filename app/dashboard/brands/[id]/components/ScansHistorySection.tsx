"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getRankingColor, formatDate } from "@/lib/ranking-utils";

import { Scan } from "./types";

interface ScansHistorySectionProps {
  scans: Scan[];
  timeFilter: string;
  setTimeFilter: (value: string) => void;
}

export default function ScansHistorySection({ scans, timeFilter, setTimeFilter }: ScansHistorySectionProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-light">Recent Scans</CardTitle>
            <p className="text-sm text-muted-foreground font-light">
              History of scans performed for this brand
            </p>
          </div>
          <Select value={timeFilter} onValueChange={setTimeFilter}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
              <SelectItem value="1y">Last year</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="font-light">Type</TableHead>
              <TableHead className="font-light">Status</TableHead>
              <TableHead className="font-light">Keywords</TableHead>
              <TableHead className="font-light">Avg Ranking</TableHead>
              <TableHead className="font-light">Started</TableHead>
              <TableHead className="font-light">Duration</TableHead>
              <TableHead className="font-light">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {scans.map((scan) => (
              <TableRow key={scan.id}>
                <TableCell>
                  <Badge variant="outline" className="text-xs font-light">
                    {scan.type}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge 
                    variant="outline" 
                    className={`text-xs font-light ${
                      scan.status === "completed" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                      scan.status === "running" ? "bg-blue-500/10 text-blue-400 border-blue-500/20" :
                      "bg-rose-500/10 text-rose-400 border-rose-500/20"
                    }`}
                  >
                    {scan.status}
                  </Badge>
                </TableCell>
                <TableCell className="font-light">{scan.keywordsScanned}</TableCell>
                <TableCell>
                  <Badge 
                    variant="outline" 
                    className={`text-xs font-light ${getRankingColor(scan.avgRanking)}`}
                  >
                    #{scan.avgRanking}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground font-light">{formatDate(scan.startedAt)}</TableCell>
                <TableCell className="text-muted-foreground font-light">
                  {scan.completedAt ? "15 min" : "Running..."}
                </TableCell>
                <TableCell>
                  <Button 
                    asChild
                    variant="outline" 
                    size="sm" 
                    className="h-7 text-xs font-light"
                  >
                    <Link href={`/dashboard/scans/${scan.id}`}>
                      View Details
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}