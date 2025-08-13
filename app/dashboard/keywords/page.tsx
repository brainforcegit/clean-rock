"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { 
  Search, 
  Upload, 
  Hash, 
  TrendingUp, 
  TrendingDown,
  Building2,
  Calendar,
  BarChart3,
  Filter,
  Plus
} from "lucide-react";
import { getRankingColor, getSearchEngineColor } from "@/lib/ranking-utils";

interface KeywordGroup {
  id: string;
  name: string;
  keywordsCount: number;
  createdAt: string;
  avgRanking: number;
}

interface Keyword {
  id: string;
  keyword: string;
  group: string;
  avgRanking: number;
  previousRanking?: number;
  brandsTracking: number;
  lastUpdated: string;
  searchEngines: {
    chatgpt: number;
    perplexity: number;
    claude: number;
    gemini: number;
  };
}

const dummyGroups: KeywordGroup[] = [
  {
    id: "1",
    name: "AI Tools",
    keywordsCount: 45,
    createdAt: "2024-01-15",
    avgRanking: 2.3
  },
  {
    id: "2", 
    name: "Enterprise Software",
    keywordsCount: 67,
    createdAt: "2024-01-10",
    avgRanking: 3.1
  },
  {
    id: "3",
    name: "Marketing Automation",
    keywordsCount: 23,
    createdAt: "2024-01-20",
    avgRanking: 1.8
  }
];

const dummyKeywords: Keyword[] = [
  {
    id: "1",
    keyword: "AI automation tools",
    group: "AI Tools",
    avgRanking: 1.8,
    previousRanking: 2.1,
    brandsTracking: 3,
    lastUpdated: "2 hours ago",
    searchEngines: { chatgpt: 1, perplexity: 2, claude: 2, gemini: 2 }
  },
  {
    id: "2",
    keyword: "enterprise software solutions",
    group: "Enterprise Software", 
    avgRanking: 3.2,
    previousRanking: 3.0,
    brandsTracking: 5,
    lastUpdated: "2 hours ago",
    searchEngines: { chatgpt: 3, perplexity: 4, claude: 3, gemini: 3 }
  },
  {
    id: "3",
    keyword: "business process automation",
    group: "AI Tools",
    avgRanking: 2.5,
    previousRanking: 3.2,
    brandsTracking: 2,
    lastUpdated: "3 hours ago",
    searchEngines: { chatgpt: 2, perplexity: 1, claude: 4, gemini: 3 }
  }
];

export default function KeywordsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [groupSearchQuery, setGroupSearchQuery] = useState("");
  const [groups, setGroups] = useState(dummyGroups);
  const [keywords] = useState(dummyKeywords);
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");

  const filteredKeywords = keywords.filter(keyword =>
    keyword.keyword.toLowerCase().includes(searchQuery.toLowerCase()) ||
    keyword.group.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredGroups = groups.filter(group =>
    group.name.toLowerCase().includes(groupSearchQuery.toLowerCase())
  );

  const getRankingTrend = (current: number, previous?: number) => {
    if (!previous) return null;
    if (current < previous) return "up";
    if (current > previous) return "down";
    return "same";
  };

  const handleCreateGroup = () => {
    if (newGroupName.trim()) {
      const newGroup: KeywordGroup = {
        id: String(groups.length + 1),
        name: newGroupName.trim(),
        keywordsCount: 0,
        createdAt: new Date().toISOString().split('T')[0],
        avgRanking: 0
      };
      setGroups([...groups, newGroup]);
      setNewGroupName("");
      setIsCreateGroupOpen(false);
    }
  };


  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-light">Keywords</h1>
          <p className="text-sm text-muted-foreground font-light">
            Manage and analyze keyword performance across AI search engines
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm" className="h-8 text-xs font-light">
            <Link href="/dashboard/keywords/upload">
              <Upload className="h-3 w-3 mr-1" />
              Upload CSV
            </Link>
          </Button>
          <Button 
            variant="accent" 
            size="sm" 
            onClick={() => setIsCreateGroupOpen(true)}
            className="h-8 text-xs font-light"
          >
            <Plus className="h-3 w-3 mr-1" />
            New Group
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Total Keywords</p>
                <p className="text-2xl font-light">{keywords.length}</p>
              </div>
              <Hash className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Keyword Groups</p>
                <p className="text-2xl font-light">{groups.length}</p>
              </div>
              <BarChart3 className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Avg Ranking</p>
                <p className="text-2xl font-light">2.5</p>
              </div>
              <TrendingUp className="h-5 w-5 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-light uppercase tracking-wide">Active Brands</p>
                <p className="text-2xl font-light">12</p>
              </div>
              <Building2 className="h-5 w-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="keywords" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="keywords" className="text-sm font-light">All Keywords</TabsTrigger>
          <TabsTrigger value="groups" className="text-sm font-light">Keyword Groups</TabsTrigger>
        </TabsList>

        <TabsContent value="keywords">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-light">Keywords Performance</CardTitle>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="h-8 text-xs font-light">
                    <Filter className="h-3 w-3 mr-1" />
                    Filter
                  </Button>
                </div>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search keywords..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-9 text-sm font-light"
                />
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="font-light">Keyword</TableHead>
                    <TableHead className="font-light">Group</TableHead>
                    <TableHead className="font-light">Avg Ranking</TableHead>
                    <TableHead className="font-light">Trend</TableHead>
                    <TableHead className="font-light">Brands</TableHead>
                    <TableHead className="font-light">Search Engines</TableHead>
                    <TableHead className="font-light">Last Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredKeywords.map((keyword) => {
                    const trend = getRankingTrend(keyword.avgRanking, keyword.previousRanking);
                    return (
                      <TableRow key={keyword.id} className="cursor-pointer hover:bg-muted/30">
                        <TableCell className="font-light">
                          <Link href={`/dashboard/keywords/${keyword.id}`} className="hover:text-primary">
                            {keyword.keyword}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs font-light">
                            {keyword.group}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-light">#{keyword.avgRanking}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {trend === "up" && <TrendingUp className="h-4 w-4 text-green-600" />}
                            {trend === "down" && <TrendingDown className="h-4 w-4 text-red-600" />}
                            {trend === "same" && <span className="text-muted-foreground">—</span>}
                            {keyword.previousRanking && (
                              <span className={`text-xs font-light ${
                                trend === "up" ? 'text-green-600' : 
                                trend === "down" ? 'text-red-600' : 
                                'text-muted-foreground'
                              }`}>
                                {keyword.previousRanking}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="font-light">{keyword.brandsTracking}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {Object.entries(keyword.searchEngines).slice(0, 2).map(([engine, ranking]) => (
                              <Badge 
                                key={engine} 
                                variant="outline" 
                                className={`text-xs font-light ${getSearchEngineColor(engine)}`}
                              >
                                #{ranking}
                              </Badge>
                            ))}
                            {Object.keys(keyword.searchEngines).length > 2 && (
                              <Badge variant="outline" className="text-xs font-light">
                                +{Object.keys(keyword.searchEngines).length - 2}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground font-light">{keyword.lastUpdated}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="groups">
          <Card className="mb-4">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-light">Keyword Groups</CardTitle>
                <Dialog open={isCreateGroupOpen} onOpenChange={setIsCreateGroupOpen}>
                  <DialogTrigger asChild>
                    <Button variant="accent" size="sm" className="h-8 text-xs font-light">
                      <Plus className="h-3 w-3 mr-1" />
                      New Group
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle className="text-lg font-light">Create New Keyword Group</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="groupName" className="text-sm font-light">Group Name</Label>
                        <Input
                          id="groupName"
                          placeholder="Enter group name..."
                          value={newGroupName}
                          onChange={(e) => setNewGroupName(e.target.value)}
                          className="h-9 text-sm font-light"
                          onKeyPress={(e) => e.key === 'Enter' && handleCreateGroup()}
                        />
                      </div>
                      <div className="flex gap-2 justify-end">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => setIsCreateGroupOpen(false)}
                          className="h-8 text-xs font-light"
                        >
                          Cancel
                        </Button>
                        <Button 
                          variant="accent" 
                          size="sm" 
                          onClick={handleCreateGroup}
                          disabled={!newGroupName.trim()}
                          className="h-8 text-xs font-light"
                        >
                          Create Group
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
              <div className="relative mt-4">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search groups..."
                  value={groupSearchQuery}
                  onChange={(e) => setGroupSearchQuery(e.target.value)}
                  className="pl-10 h-9 text-sm font-light"
                />
              </div>
            </CardHeader>
          </Card>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredGroups.map((group) => (
              <Link key={group.id} href={`/dashboard/keywords/groups/${group.id}`}>
                <Card className="cursor-pointer transition-all hover:shadow-md hover:bg-accent/5">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-light">{group.name}</CardTitle>
                    <Badge variant="outline" className="text-xs font-light">
                      {group.keywordsCount} keywords
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground font-light">Created</span>
                    </div>
                    <span className="text-sm font-light">{group.createdAt}</span>
                  </div>
                  
                  <div className="flex items-center justify-between p-3 bg-muted/30 rounded-md">
                    <div>
                      <p className="text-xs text-muted-foreground font-light">Avg. Ranking</p>
                      <p className="text-lg font-light">#{group.avgRanking}</p>
                    </div>
                    <TrendingUp className="h-4 w-4 text-green-600" />
                  </div>
                </CardContent>
                </Card>
              </Link>
            ))}
            
            {/* Add New Group Card */}
            <Dialog>
              <DialogTrigger asChild>
                <Card className="border-dashed border-2 cursor-pointer transition-all hover:border-primary/50 hover:bg-accent/5">
                  <CardContent className="flex flex-col items-center justify-center h-full p-6 text-center">
                    <div className="rounded-full bg-muted/50 p-3 mb-3">
                      <Hash className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <h3 className="text-sm font-light text-muted-foreground">Create New Group</h3>
                    <p className="text-xs text-muted-foreground font-light mt-1">
                      Upload CSV or create manually
                    </p>
                  </CardContent>
                </Card>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="text-lg font-light">Create New Keyword Group</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="groupName2" className="text-sm font-light">Group Name</Label>
                    <Input
                      id="groupName2"
                      placeholder="Enter group name..."
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      className="h-9 text-sm font-light"
                      onKeyPress={(e) => e.key === 'Enter' && handleCreateGroup()}
                    />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setNewGroupName("")}
                      className="h-8 text-xs font-light"
                    >
                      Cancel
                    </Button>
                    <Button 
                      variant="accent" 
                      size="sm" 
                      onClick={handleCreateGroup}
                      disabled={!newGroupName.trim()}
                      className="h-8 text-xs font-light"
                    >
                      Create Group
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}