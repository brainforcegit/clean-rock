"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Globe, Building2, Plus, X, Loader2, RefreshCw } from "lucide-react";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { toast } from "sonner";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";

interface NewProjectForm {
  name: string;
  website: string;
  logo: string;
  description: string;
  keywords: string[];
}

export default function NewProjectPage() {
  const router = useRouter();
  const user = useCurrentConvexUser();
  const createProject = useMutation(api.projects.createProject);
  
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingMetadata, setIsFetchingMetadata] = useState(false);
  const [keywordInput, setKeywordInput] = useState("");
  const [websiteInput, setWebsiteInput] = useState("");
  const [manuallyEdited, setManuallyEdited] = useState({
    name: false,
    description: false
  });
  const [form, setForm] = useState<NewProjectForm>({
    name: "",
    website: "",
    logo: "",
    description: "",
    keywords: []
  });

  // Debounced website metadata fetching
  useEffect(() => {
    const timer = setTimeout(() => {
      if (websiteInput && websiteInput !== form.website) {
        // Reset manual edit flags when URL changes to a different domain
        try {
          const getDomain = (url: string) => {
            if (!url) return '';
            const normalized = url.includes('://') ? url : `https://${url}`;
            return new URL(normalized).hostname;
          };
          
          const currentDomain = getDomain(form.website);
          const newDomain = getDomain(websiteInput);
          
          if (currentDomain !== newDomain) {
            setManuallyEdited({ name: false, description: false });
          }
        } catch (e) {
          // If URL parsing fails, reset anyway
          setManuallyEdited({ name: false, description: false });
        }
        
        fetchWebsiteMetadata(websiteInput);
      }
    }, 1000); // Wait 1 second after user stops typing

    return () => clearTimeout(timer);
  }, [websiteInput]);

  const fetchWebsiteMetadata = async (url: string) => {
    setIsFetchingMetadata(true);
    try {
      const response = await fetch('/api/fetch-website-metadata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });

      const data = await response.json();
      
      if (response.ok) {
        setForm(prev => ({
          ...prev,
          // Only update if user hasn't manually edited these fields
          name: manuallyEdited.name ? prev.name : (data.name || ''),
          website: data.website || url,
          logo: data.logo || '',
          description: manuallyEdited.description ? prev.description : (data.description || '')
        }));
        toast.success('Website information fetched successfully');
      } else {
        console.error('Failed to fetch metadata:', data);
        // Still update the website field even if metadata fetch fails
        setForm(prev => ({ ...prev, website: url }));
        
        // Show user-friendly error message
        if (data.error) {
          toast.error(data.error, {
            description: data.suggestion || 'You can still enter the details manually'
          });
        }
      }
    } catch (error) {
      console.error('Error fetching metadata:', error);
      // Still update the website field even if metadata fetch fails
      setForm(prev => ({ ...prev, website: url }));
      toast.error('Unable to fetch website information', {
        description: 'You can still enter the details manually'
      });
    } finally {
      setIsFetchingMetadata(false);
    }
  };

  const handleInputChange = (field: keyof NewProjectForm, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
    
    // Track if user manually edited name or description
    if (field === 'name' || field === 'description') {
      setManuallyEdited(prev => ({ ...prev, [field]: true }));
    }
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
    
    if (!user?._id) {
      toast.error('Please log in to create a project');
      return;
    }
    
    setIsLoading(true);
    
    try {
      const projectId = await createProject({
        userId: user._id,
        name: form.name,
        website: form.website || undefined,
        logo: form.logo || undefined,
        description: form.description || `AI search ranking tracking for ${form.name}`,
        keywords: form.keywords
      });

      toast.success('Project created successfully!');
      router.push(`/dashboard/projects/${projectId}`);
    } catch (error) {
      console.error('Error creating project:', error);
      toast.error('Failed to create project. Please try again.');
      setIsLoading(false);
    }
  };

  const refetchMetadata = () => {
    if (websiteInput) {
      fetchWebsiteMetadata(websiteInput);
    }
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
                <Label htmlFor="website" className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                  Website URL
                </Label>
                <div className="relative">
                  <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="website"
                    placeholder="e.g., techcorp.com or https://techcorp.com"
                    value={websiteInput}
                    onChange={(e) => setWebsiteInput(e.target.value)}
                    className="pl-10 pr-10 h-9 text-sm font-light"
                  />
                  {isFetchingMetadata && (
                    <Loader2 className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground animate-spin" />
                  )}
                  {!isFetchingMetadata && websiteInput && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={refetchMetadata}
                      className="absolute right-1 top-1/2 transform -translate-y-1/2 h-7 w-7 p-0"
                      title="Refetch website information"
                    >
                      <RefreshCw className="h-3 w-3" />
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground font-light">
                  Enter a website URL to automatically fetch project information
                </p>
              </div>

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
                <p className="text-xs text-muted-foreground font-light">
                  {form.name ? 'You can customize the project name' : 'Auto-filled from website or enter manually'}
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
                <p className="text-xs text-muted-foreground font-light">
                  {form.description && websiteInput ? 'Auto-filled from website meta description' : 'Helps AI engines understand your brand better'}
                </p>
              </div>

              {/* Preview */}
              {(form.name || form.logo) && (
                <div className="p-4 bg-muted/30 rounded-md">
                  <p className="text-xs text-muted-foreground font-light mb-2">Preview:</p>
                  <div className="flex items-center gap-3">
                    {form.logo ? (
                      <div className="h-10 shrink-0 flex items-center">
                        <img 
                          src={form.logo} 
                          alt={form.name}
                          className="h-10 max-w-[80px] object-contain rounded-lg"
                        />
                      </div>
                    ) : (
                      <Avatar className="h-10 w-10 rounded-lg">
                        <AvatarFallback className="text-sm font-light bg-primary/10 text-primary rounded-lg">
                          {form.name ? form.name.slice(0, 2).toUpperCase() : 'PR'}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div>
                      <p className="text-sm font-light">{form.name || 'Project Name'}</p>
                      {form.website && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground font-light">
                          <Globe className="h-3 w-3" />
                          {form.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                        </div>
                      )}
                    </div>
                  </div>
                  {form.description && (
                    <p className="text-xs text-muted-foreground font-light mt-2 line-clamp-2">
                      {form.description}
                    </p>
                  )}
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
              disabled={isLoading || !form.name || isFetchingMetadata}
              className="h-9 text-sm font-light"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating Project...
                </>
              ) : (
                'Create Project'
              )}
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
                    <p className="font-medium">Enter Website URL</p>
                    <p className="text-muted-foreground">We'll automatically fetch the logo, name, and description from the website.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-medium text-primary">2</span>
                  </div>
                  <div>
                    <p className="font-medium">Customize Details</p>
                    <p className="text-muted-foreground">Review and adjust the auto-filled information as needed.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-medium text-primary">3</span>
                  </div>
                  <div>
                    <p className="font-medium">Add Keywords</p>
                    <p className="text-muted-foreground">Start with 5-10 relevant keywords. You can always add more later or upload a CSV file.</p>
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