"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Building2, Hash, ScanLine, TrendingUp, AlertCircle } from "lucide-react";

export default function DashboardPage() {
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-light">Dashboard</h1>
          <p className="text-sm text-muted-foreground font-light">
            Overview of your AI search ranking performance
          </p>
        </div>
        <Button variant="accent" className="h-9 text-sm font-light">
          Run New Scan
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-light text-muted-foreground">
              Total Brands
            </CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-light">12</div>
            <p className="text-xs text-muted-foreground font-light">
              +2 from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-light text-muted-foreground">
              Keywords Tracked
            </CardTitle>
            <Hash className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-light">347</div>
            <p className="text-xs text-muted-foreground font-light">
              +23 from last week
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-light text-muted-foreground">
              Active Scans
            </CardTitle>
            <ScanLine className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-light">89</div>
            <p className="text-xs text-muted-foreground font-light">
              +12 from yesterday
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-light text-muted-foreground">
              Avg. Ranking
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-light">3.2</div>
            <p className="text-xs text-green-600 font-light">
              +0.3 improvement
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-light">Recent Scans</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              {
                brand: "TechCorp",
                keywords: 45,
                status: "completed",
                time: "2 hours ago",
                change: "+2"
              },
              {
                brand: "StartupAI",
                keywords: 23,
                status: "running",
                time: "Currently running",
                change: "-1"
              },
              {
                brand: "DataFlow",
                keywords: 67,
                status: "completed",
                time: "5 hours ago",
                change: "+5"
              }
            ].map((scan, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-muted/30 rounded-md">
                <div className="flex items-center gap-3">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-light">{scan.brand}</p>
                    <p className="text-xs text-muted-foreground font-light">
                      {scan.keywords} keywords
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <Badge 
                    variant={scan.status === "completed" ? "secondary" : "default"}
                    className="text-xs font-light"
                  >
                    {scan.status}
                  </Badge>
                  <p className="text-xs text-muted-foreground font-light mt-1">
                    {scan.time}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-light">Top Performing Keywords</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              {
                keyword: "AI automation tools",
                brand: "TechCorp",
                ranking: 1,
                change: "up"
              },
              {
                keyword: "machine learning platform",
                brand: "StartupAI",
                ranking: 2,
                change: "up"
              },
              {
                keyword: "data analytics software",
                brand: "DataFlow",
                ranking: 3,
                change: "down"
              },
              {
                keyword: "business intelligence",
                brand: "TechCorp",
                ranking: 4,
                change: "same"
              }
            ].map((item, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-muted/30 rounded-md">
                <div>
                  <p className="text-sm font-light">{item.keyword}</p>
                  <p className="text-xs text-muted-foreground font-light">
                    {item.brand}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs font-light">
                    #{item.ranking}
                  </Badge>
                  {item.change === "up" && (
                    <TrendingUp className="h-3 w-3 text-green-600" />
                  )}
                  {item.change === "down" && (
                    <AlertCircle className="h-3 w-3 text-red-600" />
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}