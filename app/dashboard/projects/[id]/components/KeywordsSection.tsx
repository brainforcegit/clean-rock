"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Filter, TrendingUp, TrendingDown, Edit3, Upload } from "lucide-react";
import { getRankingColor } from "@/lib/ranking-utils";
import KeywordsTable from "./KeywordsTable";

import { Keyword } from "./types";

interface KeywordsSectionProps {
  keywords: Keyword[];
  timeFilter: string;
  setTimeFilter: (value: string) => void;
  isOverviewMode?: boolean;
}


export default function KeywordsSection({ keywords, timeFilter, setTimeFilter, isOverviewMode = false }: KeywordsSectionProps) {
  const [editingKeywords, setEditingKeywords] = useState(false);
  const [keywordText, setKeywordText] = useState("");
  const [csvFile, setCsvFile] = useState<File | null>(null);

  const handleKeywordSave = () => {
    // TODO: Implement keyword save logic
    setEditingKeywords(false);
    setKeywordText("");
  };

  const handleCsvUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'text/csv') {
      setCsvFile(file);
      // TODO: Implement CSV processing logic
    }
  };

  const getChangeIndicator = (change: number) => {
    if (change > 0) return { icon: <TrendingUp className="h-3 w-3" />, color: "text-emerald-500", text: `+${change}` };
    if (change < 0) return { icon: <TrendingDown className="h-3 w-3" />, color: "text-rose-500", text: `${change}` };
    return { icon: null, color: "text-muted-foreground", text: "—" };
  };

  const displayedKeywords = isOverviewMode ? keywords.slice(0, 10) : keywords;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-light">Keyword Rankings</CardTitle>
            <div className="flex gap-2">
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
              {!isOverviewMode && (
                <>
                  <Button variant="outline" size="sm" className="h-8 text-xs font-light">
                    <Filter className="h-3 w-3 mr-1" />
                    Filter
                  </Button>
                  <Dialog open={editingKeywords} onOpenChange={setEditingKeywords}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" className="h-8 text-xs font-light">
                        <Edit3 className="h-3 w-3 mr-1" />
                        Edit Keywords
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>Edit Keywords</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="keywords">Keywords (comma-separated)</Label>
                          <Textarea
                            id="keywords"
                            placeholder="AI automation tools, enterprise software, digital transformation..."
                            value={keywordText}
                            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setKeywordText(e.target.value)}
                            rows={6}
                            className="mt-2"
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            Separate keywords with commas. Each line will be treated as a separate keyword.
                          </p>
                        </div>
                        
                        <div>
                          <Label htmlFor="csv-upload">Or upload CSV file</Label>
                          <Input
                            id="csv-upload"
                            type="file"
                            accept=".csv"
                            onChange={handleCsvUpload}
                            className="mt-2"
                          />
                          {csvFile && (
                            <p className="text-xs text-green-600 mt-1">
                              File selected: {csvFile.name}
                            </p>
                          )}
                        </div>
                        
                        <div className="flex gap-2 pt-4">
                          <Button onClick={handleKeywordSave} className="flex-1">
                            Save Keywords
                          </Button>
                          <Button 
                            variant="outline" 
                            onClick={() => setEditingKeywords(false)}
                            className="flex-1"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                  <Button variant="outline" size="sm" className="h-8 text-xs font-light">
                    <Plus className="h-3 w-3 mr-1" />
                    Add Keywords
                  </Button>
                </>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <KeywordsTable 
            keywords={displayedKeywords}
            maxRows={isOverviewMode ? 10 : undefined}
          />
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-light">Top Performing Keywords</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5">
          {displayedKeywords
            .sort((a, b) => a.currentRanking - b.currentRanking)
            .slice(0, isOverviewMode ? 3 : 5)
            .map((keyword, index) => (
              <div key={keyword.id} className="flex items-center justify-between p-2.5 bg-muted/20 rounded-lg">
                <div className="flex items-center gap-3">
                  <Badge 
                    variant="outline" 
                    className={`text-xs font-light ${
                      index === 0 ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                      index === 1 ? 'bg-slate-500/10 text-slate-400 border-slate-500/20' :
                      index === 2 ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' :
                      getRankingColor(keyword.currentRanking)
                    }`}
                  >
                    #{keyword.currentRanking}
                  </Badge>
                  <p className="text-sm font-light">{keyword.keyword}</p>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  {getChangeIndicator(keyword.positionChange).icon}
                  <span>{getChangeIndicator(keyword.positionChange).text}</span>
                </div>
              </div>
            ))}
        </CardContent>
      </Card>

    </div>
  );
}