"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, Upload, FileText, Download, X, Check, TrendingUp, Target, BarChart3, Clock } from "lucide-react";

interface ParsedKeyword {
  keyword: string;
  category?: string;
  priority?: string;
}

export default function UploadKeywordsPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [parsedKeywords, setParsedKeywords] = useState<ParsedKeyword[]>([]);
  const [step, setStep] = useState<"upload" | "preview" | "complete">("upload");

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === "text/csv") {
      setCsvFile(file);
      parseCSV(file);
    }
  };

  const parseCSV = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const lines = content.split('\n').filter(line => line.trim());
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      
      const keywords: ParsedKeyword[] = lines.slice(1).map(line => {
        const values = line.split(',').map(v => v.trim());
        const keyword: ParsedKeyword = { keyword: values[0] };
        
        // Try to map common column names
        headers.forEach((header, index) => {
          if (header.includes('category') || header.includes('group')) {
            keyword.category = values[index];
          }
          if (header.includes('priority') || header.includes('importance')) {
            keyword.priority = values[index];
          }
        });
        
        return keyword;
      }).filter(k => k.keyword); // Remove empty rows
      
      setParsedKeywords(keywords);
      setStep("preview");
    };
    reader.readAsText(file);
  };

  const removeKeyword = (index: number) => {
    setParsedKeywords(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      setStep("complete");
    }, 2000);
  };

  const downloadTemplate = () => {
    const csvContent = "keyword,category,priority\nAI automation tools,AI Tools,High\nmachine learning platform,AI Tools,Medium\nbusiness intelligence,Enterprise Software,High";
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'keywords_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const SideContent = () => (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-light">Quick Tips</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <div className="p-3 bg-muted/30 rounded-md">
              <p className="text-xs font-light">
                <strong>Pro Tip:</strong> Use specific, long-tail keywords for better ranking opportunities.
              </p>
            </div>
            <div className="p-3 bg-muted/30 rounded-md">
              <p className="text-xs font-light">
                <strong>Best Practice:</strong> Group related keywords together for easier management.
              </p>
            </div>
            <div className="p-3 bg-muted/30 rounded-md">
              <p className="text-xs font-light">
                <strong>Reminder:</strong> Review keywords regularly to maintain relevance.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );

  if (step === "complete") {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => router.push('/dashboard/keywords')}
            className="h-8 w-8 p-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-light">Upload Complete</h1>
            <p className="text-sm text-muted-foreground font-light">
              Keywords uploaded successfully
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Card>
              <CardContent className="p-8 text-center">
                <div className="rounded-full bg-green-500/10 p-4 w-16 h-16 mx-auto mb-4">
                  <Check className="h-8 w-8 text-green-600" />
                </div>
                <h2 className="text-xl font-light mb-2">Keywords Added Successfully</h2>
                <p className="text-muted-foreground font-light mb-6">
                  {parsedKeywords.length} keywords have been added to the "{groupName}" group
                </p>
                <div className="flex gap-3 justify-center">
                  <Button 
                    variant="outline" 
                    onClick={() => router.push('/dashboard/keywords')}
                    className="h-9 text-sm font-light"
                  >
                    View Keywords
                  </Button>
                  <Button 
                    variant="accent" 
                    onClick={() => {
                      setStep("upload");
                      setCsvFile(null);
                      setParsedKeywords([]);
                      setGroupName("");
                    }}
                    className="h-9 text-sm font-light"
                  >
                    Upload More
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
          <div className="lg:col-span-1">
            <SideContent />
          </div>
        </div>
      </div>
    );
  }

  if (step === "preview") {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setStep("upload")}
            className="h-8 w-8 p-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-light">Preview Keywords</h1>
            <p className="text-sm text-muted-foreground font-light">
              Review and confirm your keywords before importing
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-3 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-light">Import Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center p-4 bg-muted/30 rounded-md">
                    <p className="text-2xl font-light">{parsedKeywords.length}</p>
                    <p className="text-xs text-muted-foreground font-light">Keywords</p>
                  </div>
                  <div className="text-center p-4 bg-muted/30 rounded-md">
                    <p className="text-2xl font-light">{csvFile?.name}</p>
                    <p className="text-xs text-muted-foreground font-light">File</p>
                  </div>
                  <div className="text-center p-4 bg-muted/30 rounded-md">
                    <p className="text-2xl font-light">{groupName || "Unnamed"}</p>
                    <p className="text-xs text-muted-foreground font-light">Group</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="groupName" className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                    Group Name <span className="text-primary">*</span>
                  </Label>
                  <Input
                    id="groupName"
                    placeholder="e.g., AI Tools Keywords"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    className="h-9 text-sm font-light"
                    required
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-light">Keywords Preview</CardTitle>
                  <Badge variant="outline" className="text-xs font-light">
                    {parsedKeywords.length} keywords
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="font-light">Keyword</TableHead>
                      <TableHead className="font-light">Category</TableHead>
                      <TableHead className="font-light">Priority</TableHead>
                      <TableHead className="font-light w-16">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsedKeywords.slice(0, 20).map((keyword, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-light">{keyword.keyword}</TableCell>
                        <TableCell>
                          {keyword.category && (
                            <Badge variant="outline" className="text-xs font-light">
                              {keyword.category}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {keyword.priority && (
                            <Badge 
                              variant="outline" 
                              className={`text-xs font-light ${
                                keyword.priority?.toLowerCase() === 'high' ? 'bg-red-500/10 text-red-600 border-red-500/20' :
                                keyword.priority?.toLowerCase() === 'medium' ? 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20' :
                                'bg-green-500/10 text-green-600 border-green-500/20'
                              }`}
                            >
                              {keyword.priority}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeKeyword(index)}
                            className="h-6 w-6 p-0 hover:bg-red-500/10 hover:text-red-600"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {parsedKeywords.length > 20 && (
                  <p className="text-xs text-muted-foreground font-light mt-2 text-center">
                    Showing first 20 keywords. All {parsedKeywords.length} keywords will be imported.
                  </p>
                )}
              </CardContent>
            </Card>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setStep("upload")}
                className="h-9 text-sm font-light"
              >
                Back to Upload
              </Button>
              <Button
                variant="accent"
                onClick={handleSubmit}
                disabled={isLoading || !groupName.trim()}
                className="h-9 text-sm font-light"
              >
                {isLoading ? "Importing..." : `Import ${parsedKeywords.length} Keywords`}
              </Button>
            </div>
          </div>
          <div className="lg:col-span-1">
            <SideContent />
          </div>
        </div>
      </div>
    );
  }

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
          <h1 className="text-2xl font-light">Upload Keywords</h1>
          <p className="text-sm text-muted-foreground font-light">
            Import keywords from CSV file to create a new keyword group
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-light">CSV File Upload</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div 
                className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="rounded-full bg-muted/50 p-3 w-12 h-12 mx-auto mb-4">
                  <Upload className="h-6 w-6 text-muted-foreground" />
                </div>
                <h3 className="text-sm font-light mb-1">
                  {csvFile ? csvFile.name : "Click to upload CSV file"}
                </h3>
                <p className="text-xs text-muted-foreground font-light">
                  Supports CSV files with keywords, categories, and priorities
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>

              <div className="flex items-center justify-between p-3 bg-muted/30 rounded-md">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-light">Need a template?</span>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={downloadTemplate}
                  className="h-7 text-xs font-light"
                >
                  <Download className="h-3 w-3 mr-1" />
                  Download Template
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-light">CSV Format Guidelines</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <h4 className="text-sm font-light">Required Columns:</h4>
                <ul className="text-xs text-muted-foreground font-light space-y-1 ml-4">
                  <li>• <strong>keyword</strong> - The search term to track</li>
                </ul>
              </div>
              <div className="space-y-2">
                <h4 className="text-sm font-light">Optional Columns:</h4>
                <ul className="text-xs text-muted-foreground font-light space-y-1 ml-4">
                  <li>• <strong>category/group</strong> - Category for organizing keywords</li>
                  <li>• <strong>priority</strong> - Priority level (High, Medium, Low)</li>
                </ul>
              </div>
              <div className="p-3 bg-muted/30 rounded-md">
                <p className="text-xs font-light">
                  <strong>Example:</strong> keyword,category,priority
                  <br />
                  AI automation tools,AI Tools,High
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
        <div className="lg:col-span-1">
          <SideContent />
        </div>
      </div>
    </div>
  );
}