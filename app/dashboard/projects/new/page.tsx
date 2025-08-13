"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Globe, Building2, Plus, X } from "lucide-react";

interface NewProjectForm {
  name: string;
  website: string;
  description: string;
  keywords: string[];
}

export default function NewProjectPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [keywordInput, setKeywordInput] = useState("");
  const [form, setForm] = useState<NewProjectForm>({
    name: "",
    website: "",
    description: "",
    keywords: []
  });

  const handleInputChange = (field: keyof NewProjectForm, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const addKeyword = () => {
    if (keywordInput.trim() && !form.keywords.includes(keywordInput.trim())) {
      setForm(prev => ({
        ...prev,
        keywords: [...prev.keywords, keywordInput.trim()]
      }));
      setKeywordInput("");
    }
  };

  const removeKeyword = (keyword: string) => {
    setForm(prev => ({
      ...prev,
      keywords: prev.keywords.filter(k => k !== keyword)
    }));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addKeyword();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      router.push('/dashboard/projects');
    }, 2000);
  };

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
          <h1 className="text-2xl font-light">Add New Project</h1>
          <p className="text-sm text-muted-foreground font-light">
            Add a project to start tracking its AI search rankings
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-light">Project Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                  Project Name <span className="text-primary">*</span>
                </Label>
                <Input
                  id="name"
                  placeholder="e.g., TechCorp"
                  value={form.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className="h-9 text-sm font-light"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="website" className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                  Website <span className="text-primary">*</span>
                </Label>
                <div className="relative">
                  <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="website"
                    placeholder="e.g., techcorp.com"
                    value={form.website}
                    onChange={(e) => handleInputChange('website', e.target.value)}
                    className="pl-10 h-9 text-sm font-light"
                    required
                  />
                </div>
                <p className="text-xs text-muted-foreground font-light">
                  Project logo and information will be automatically fetched from the website
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description" className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                  Description
                </Label>
                <Textarea
                  id="description"
                  placeholder="Brief description of the project..."
                  value={form.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  className="text-sm font-light resize-none"
                  rows={3}
                />
              </div>

              {/* Preview */}
              {form.name && (
                <div className="p-4 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground font-light mb-2">Preview:</p>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="text-sm font-light bg-primary/10 text-primary">
                        {form.name.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-light">{form.name}</p>
                      {form.website && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground font-light">
                          <Globe className="h-3 w-3" />
                          {form.website}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-light">Keywords to Track</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="keywords" className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                  Add Keywords
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="keywords"
                    placeholder="e.g., AI automation tools"
                    value={keywordInput}
                    onChange={(e) => setKeywordInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    className="h-9 text-sm font-light"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addKeyword}
                    className="h-9 px-3"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground font-light">
                  Press Enter or click + to add keywords. You can also upload keywords from CSV later.
                </p>
              </div>

              {form.keywords.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-light text-muted-foreground">
                    Keywords ({form.keywords.length}):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {form.keywords.map((keyword, index) => (
                      <Badge 
                        key={index} 
                        variant="secondary" 
                        className="text-xs font-light pl-2 pr-1 py-1"
                      >
                        {keyword}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removeKeyword(keyword)}
                          className="h-4 w-4 p-0 ml-1 hover:bg-transparent"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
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
              disabled={isLoading || !form.name || !form.website}
              className="h-9 text-sm font-light"
            >
              {isLoading ? "Creating Project..." : "Create Project"}
            </Button>
            </div>
          </form>
        </div>

        {/* Preview/Help Section */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-light">Quick Tips</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3 text-sm font-light">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-medium text-primary">1</span>
                  </div>
                  <div>
                    <p className="font-medium">Project Information</p>
                    <p className="text-muted-foreground">Enter your project name and website. We'll automatically fetch the logo and basic information.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-medium text-primary">2</span>
                  </div>
                  <div>
                    <p className="font-medium">Add Keywords</p>
                    <p className="text-muted-foreground">Start with 5-10 relevant keywords. You can always add more later or upload a CSV file.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-medium text-primary">3</span>
                  </div>
                  <div>
                    <p className="font-medium">Start Tracking</p>
                    <p className="text-muted-foreground">Once created, you can immediately run scans to see your AI search rankings.</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {form.name && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-light">What's Next?</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <p className="text-sm font-light text-muted-foreground">After creating this project:</p>
                  <ul className="text-sm font-light space-y-1 text-muted-foreground">
                    <li>• Run your first scan to establish baseline rankings</li>
                    <li>• Set up recurring scans for continuous monitoring</li>
                    <li>• Upload additional keywords via CSV</li>
                    <li>• Track competitor performance</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}