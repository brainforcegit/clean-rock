"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  Search, 
  Plus, 
  Building2, 
  Globe, 
  TrendingUp, 
  TrendingDown,
  ScanLine,
  Hash
} from "lucide-react";
import { getRankingColor } from "@/lib/ranking-utils";

interface Brand {
  id: string;
  name: string;
  website: string;
  logo?: string;
  keywordsCount: number;
  avgRanking: number;
  lastScan: string;
  rankingChange: number;
  status: "active" | "paused" | "scanning";
}

const dummyBrands: Brand[] = [
  {
    id: "1",
    name: "TechCorp",
    website: "techcorp.com",
    logo: "/api/placeholder/40/40",
    keywordsCount: 45,
    avgRanking: 2.3,
    lastScan: "2 hours ago",
    rankingChange: 0.2,
    status: "active"
  },
  {
    id: "2",
    name: "StartupAI",
    website: "startupai.io",
    keywordsCount: 23,
    avgRanking: 3.7,
    lastScan: "5 hours ago",
    rankingChange: -0.1,
    status: "scanning"
  },
  {
    id: "3",
    name: "DataFlow Solutions",
    website: "dataflow.com",
    keywordsCount: 67,
    avgRanking: 1.8,
    lastScan: "1 day ago",
    rankingChange: 0.5,
    status: "active"
  },
  {
    id: "4",
    name: "CloudTech",
    website: "cloudtech.co",
    keywordsCount: 34,
    avgRanking: 4.2,
    lastScan: "3 days ago",
    rankingChange: -0.3,
    status: "paused"
  },
  {
    id: "5",
    name: "DigitalEdge",
    website: "digitaledge.net",
    keywordsCount: 56,
    avgRanking: 2.9,
    lastScan: "6 hours ago",
    rankingChange: 0.1,
    status: "active"
  },
  {
    id: "6",
    name: "InnovateLabs",
    website: "innovatelabs.com",
    keywordsCount: 78,
    avgRanking: 1.5,
    lastScan: "4 hours ago",
    rankingChange: 0.3,
    status: "active"
  }
];

export default function BrandsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [brands] = useState(dummyBrands);

  const filteredBrands = brands.filter(brand =>
    brand.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    brand.website.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusColor = (status: Brand["status"]) => {
    switch (status) {
      case "active": return "bg-green-500/10 text-green-600 border-green-500/20";
      case "scanning": return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "paused": return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      default: return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-light">Brands</h1>
          <p className="text-sm text-muted-foreground font-light">
            Manage and track your client brands
          </p>
        </div>
        <Button asChild variant="accent" className="h-9 text-sm font-light">
          <Link href="/dashboard/brands/new">
            <Plus className="h-4 w-4 mr-2" />
            Add Brand
          </Link>
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search brands..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 h-9 text-sm font-light"
        />
      </div>

      {/* Brands Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredBrands.map((brand) => (
          <Link key={brand.id} href={`/dashboard/brands/${brand.id}`}>
            <Card className="cursor-pointer transition-all hover:shadow-md hover:bg-accent/5">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={brand.logo} alt={brand.name} />
                      <AvatarFallback className="text-sm font-light bg-primary/10 text-primary">
                        {brand.name.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-base font-light">{brand.name}</CardTitle>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground font-light">
                        <Globe className="h-3 w-3" />
                        {brand.website}
                      </div>
                    </div>
                  </div>
                  <Badge 
                    variant="outline" 
                    className={`text-xs font-light ${getStatusColor(brand.status)}`}
                  >
                    {brand.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <Hash className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                    <span className="text-muted-foreground font-light whitespace-nowrap">Keywords:</span>
                    <span className="font-light">{brand.keywordsCount}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <ScanLine className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                    <span className="text-muted-foreground font-light whitespace-nowrap">Last scan:</span>
                    <span className="font-light">{brand.lastScan}</span>
                  </div>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-muted/30 rounded-md">
                  <div>
                    <p className="text-xs text-muted-foreground font-light">Avg. Ranking</p>
                    <p className="text-lg font-light">{brand.avgRanking}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    {brand.rankingChange > 0 ? (
                      <TrendingUp className="h-4 w-4 text-green-600" />
                    ) : brand.rankingChange < 0 ? (
                      <TrendingDown className="h-4 w-4 text-red-600" />
                    ) : null}
                    <span className={`text-sm font-light ${
                      brand.rankingChange > 0 ? 'text-green-600' : 
                      brand.rankingChange < 0 ? 'text-red-600' : 
                      'text-muted-foreground'
                    }`}>
                      {brand.rankingChange > 0 ? '+' : ''}{brand.rankingChange}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {filteredBrands.length === 0 && (
        <div className="text-center py-12">
          <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-light text-muted-foreground">No brands found</h3>
          <p className="text-sm text-muted-foreground font-light mb-4">
            {searchQuery ? 'Try adjusting your search terms' : 'Get started by adding your first brand'}
          </p>
          <Button asChild variant="accent" className="h-9 text-sm font-light">
            <Link href="/dashboard/brands/new">
              <Plus className="h-4 w-4 mr-2" />
              Add Brand
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}