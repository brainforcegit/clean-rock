"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ArrowLeft, Building2, Hash, Calendar, Play } from "lucide-react";

interface Brand {
  id: string;
  name: string;
  logo?: string;
  keywordsCount: number;
}

interface KeywordGroup {
  id: string;
  name: string;
  keywordsCount: number;
}

const dummyBrands: Brand[] = [
  { id: "1", name: "TechCorp", keywordsCount: 45 },
  { id: "2", name: "StartupAI", keywordsCount: 23 },
  { id: "3", name: "DataFlow Solutions", keywordsCount: 67 },
  { id: "4", name: "CloudTech", keywordsCount: 34 },
  { id: "5", name: "InnovateLabs", keywordsCount: 78 }
];

const dummyKeywordGroups: KeywordGroup[] = [
  { id: "1", name: "AI Tools", keywordsCount: 45 },
  { id: "2", name: "Enterprise Software", keywordsCount: 67 },
  { id: "3", name: "Marketing Automation", keywordsCount: 23 }
];

export default function NewScanPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [scanType, setScanType] = useState<"brand" | "keyword" | "">("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedKeywordGroup, setSelectedKeywordGroup] = useState("");
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState("");
  const [searchEngines, setSearchEngines] = useState({
    chatgpt: true,
    perplexity: true,
    claude: true,
    gemini: true
  });

  const handleSearchEngineChange = (engine: string, checked: boolean) => {
    setSearchEngines(prev => ({ ...prev, [engine]: checked }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      router.push('/dashboard/scans');
    }, 2000);
  };

  const getSelectedTarget = () => {
    if (scanType === "brand" && selectedBrand) {
      const brand = dummyBrands.find(b => b.id === selectedBrand);
      return brand ? { name: brand.name, count: brand.keywordsCount, type: "brand" } : null;
    }
    if (scanType === "keyword" && selectedKeywordGroup) {
      const group = dummyKeywordGroups.find(g => g.id === selectedKeywordGroup);
      return group ? { name: group.name, count: group.keywordsCount, type: "keyword group" } : null;
    }
    return null;
  };

  const selectedTarget = getSelectedTarget();

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => router.back()}
          className="h-8 w-8 p-0"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-light">Schedule New Scan</h1>
          <p className="text-sm text-muted-foreground font-light">
            Configure a new scan to track AI search rankings
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-light">Scan Configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                  Scan Type <span className="text-primary">*</span>
                </Label>
                <Select onValueChange={(value: "brand" | "keyword") => setScanType(value)} required>
                  <SelectTrigger className="h-9 text-sm font-light">
                    <SelectValue placeholder="Select scan type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="brand" className="text-sm font-light">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4" />
                        Brand Scan
                      </div>
                    </SelectItem>
                    <SelectItem value="keyword" className="text-sm font-light">
                      <div className="flex items-center gap-2">
                        <Hash className="h-4 w-4" />
                        Keyword Group Scan
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {scanType === "brand" && (
                <div className="space-y-2">
                  <Label className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                    Select Brand <span className="text-primary">*</span>
                  </Label>
                  <Select onValueChange={setSelectedBrand} required>
                    <SelectTrigger className="h-9 text-sm font-light">
                      <SelectValue placeholder="Choose a brand" />
                    </SelectTrigger>
                    <SelectContent>
                      {dummyBrands.map((brand) => (
                        <SelectItem key={brand.id} value={brand.id} className="text-sm font-light">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarImage src={brand.logo} alt={brand.name} />
                              <AvatarFallback className="text-xs font-light bg-primary/10 text-primary">
                                {brand.name.slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <span>{brand.name}</span>
                            <Badge variant="outline" className="text-xs font-light ml-auto">
                              {brand.keywordsCount} keywords
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {scanType === "keyword" && (
                <div className="space-y-2">
                  <Label className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                    Select Keyword Group <span className="text-primary">*</span>
                  </Label>
                  <Select onValueChange={setSelectedKeywordGroup} required>
                    <SelectTrigger className="h-9 text-sm font-light">
                      <SelectValue placeholder="Choose a keyword group" />
                    </SelectTrigger>
                    <SelectContent>
                      {dummyKeywordGroups.map((group) => (
                        <SelectItem key={group.id} value={group.id} className="text-sm font-light">
                          <div className="flex items-center gap-2">
                            <Hash className="h-4 w-4" />
                            <span>{group.name}</span>
                            <Badge variant="outline" className="text-xs font-light ml-auto">
                              {group.keywordsCount} keywords
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {selectedTarget && (
                <div className="p-4 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground font-light mb-2">Selected Target:</p>
                  <div className="flex items-center gap-3">
                    {selectedTarget.type === "brand" ? (
                      <Building2 className="h-5 w-5 text-muted-foreground" />
                    ) : (
                      <Hash className="h-5 w-5 text-muted-foreground" />
                    )}
                    <div>
                      <p className="text-sm font-light">{selectedTarget.name}</p>
                      <p className="text-xs text-muted-foreground font-light">
                        {selectedTarget.count} keywords will be scanned
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-light">Search Engines</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Label className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                Select AI Search Engines to Scan
              </Label>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries({
                  chatgpt: "ChatGPT",
                  perplexity: "Perplexity",
                  claude: "Claude",
                  gemini: "Gemini"
                }).map(([engine, label]) => (
                  <div key={engine} className="flex items-center space-x-2">
                    <Checkbox
                      id={engine}
                      checked={searchEngines[engine as keyof typeof searchEngines]}
                      onCheckedChange={(checked) => handleSearchEngineChange(engine, checked as boolean)}
                    />
                    <Label htmlFor={engine} className="text-sm font-light">
                      {label}
                    </Label>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-light">Schedule Options</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="recurring"
                  checked={isRecurring}
                  onCheckedChange={(checked) => setIsRecurring(checked as boolean)}
                />
                <Label htmlFor="recurring" className="text-sm font-light">
                  Make this a recurring scan
                </Label>
              </div>

              {isRecurring && (
                <div className="space-y-2">
                  <Label className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                    Frequency
                  </Label>
                  <Select onValueChange={setRecurringFrequency}>
                    <SelectTrigger className="h-9 text-sm font-light">
                      <SelectValue placeholder="Select frequency" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hourly" className="text-sm font-light">Every Hour</SelectItem>
                      <SelectItem value="daily" className="text-sm font-light">Daily</SelectItem>
                      <SelectItem value="weekly" className="text-sm font-light">Weekly</SelectItem>
                      <SelectItem value="monthly" className="text-sm font-light">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="p-3 bg-muted/30 rounded-md">
                <div className="flex items-center gap-2 mb-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs font-light text-muted-foreground">Schedule Summary</span>
                </div>
                <p className="text-sm font-light">
                  {isRecurring 
                    ? `Recurring scan ${recurringFrequency ? `(${recurringFrequency})` : "(frequency not set)"}`
                    : "One-time scan"}
                </p>
                <p className="text-xs text-muted-foreground font-light">
                  Will start immediately after creation
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              className="h-9 text-sm font-light"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="accent"
              disabled={isLoading || !scanType || (!selectedBrand && !selectedKeywordGroup)}
              className="h-9 text-sm font-light"
            >
              <Play className="h-4 w-4 mr-2" />
              {isLoading ? "Creating Scan..." : "Start Scan"}
            </Button>
            </div>
          </form>
        </div>

        {/* Information Panel */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-light">Scan Types</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3 text-sm font-light">
                <div className="p-3 bg-muted/30 rounded-md">
                  <div className="flex items-center gap-2 mb-2">
                    <Building2 className="h-4 w-4 text-primary" />
                    <p className="font-medium">Brand Scan</p>
                  </div>
                  <p className="text-muted-foreground text-xs">Scans all keywords associated with a specific brand across all AI search engines.</p>
                </div>
                <div className="p-3 bg-muted/30 rounded-md">
                  <div className="flex items-center gap-2 mb-2">
                    <Hash className="h-4 w-4 text-primary" />
                    <p className="font-medium">Keyword Group Scan</p>
                  </div>
                  <p className="text-muted-foreground text-xs">Scans a specific group of keywords to see which brands rank for them.</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-light">AI Search Engines</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2 text-sm font-light">
                <div className="flex items-center justify-between">
                  <span className="text-green-600">ChatGPT</span>
                  <span className="text-muted-foreground">OpenAI</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-blue-600">Perplexity</span>
                  <span className="text-muted-foreground">AI Search</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-orange-600">Claude</span>
                  <span className="text-muted-foreground">Anthropic</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-purple-600">Gemini</span>
                  <span className="text-muted-foreground">Google</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {selectedTarget && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-light">Scan Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Target:</span>
                    <span className="font-light">{selectedTarget.name}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Keywords:</span>
                    <span className="font-light">{selectedTarget.count}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Engines:</span>
                    <span className="font-light">{Object.values(searchEngines).filter(Boolean).length}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Type:</span>
                    <span className="font-light">{isRecurring ? 'Recurring' : 'One-time'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}