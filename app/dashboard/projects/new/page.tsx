"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ArrowLeft, Globe, Building2, Plus, X, Loader2, RefreshCw, Play, Zap, AlertCircle } from "lucide-react";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { toast } from "sonner";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { getAllCountries, getPopularCountries, getCountryDisplayName } from "../../../lib/countries";

interface NewProjectForm {
  name: string;
  website: string;
  logo: string;
  description: string;
  keywords: string[];
  testMode: boolean;
  country: string;
  city: string;
}

export default function NewProjectPage() {
  const router = useRouter();
  const user = useCurrentConvexUser();
  const createProject = useMutation(api.projects.createProject);
  
  // Get country data
  const popularCountries = getPopularCountries();
  const allCountriesData = getAllCountries();
  
  // Remove popular countries from all countries list to avoid duplication
  const otherCountries = allCountriesData.filter(countryName => !popularCountries.includes(countryName));
  
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingMetadata, setIsFetchingMetadata] = useState(false);
  const [keywordInput, setKeywordInput] = useState("");
  const [websiteInput, setWebsiteInput] = useState("");
  const [isShowingScanDemo, setIsShowingScanDemo] = useState(false);
  const [manuallyEdited, setManuallyEdited] = useState({
    name: false,
    description: false
  });
  const [form, setForm] = useState<NewProjectForm>({
    name: "",
    website: "",
    logo: "",
    description: "",
    keywords: [],
    testMode: false,
    country: "United States",
    city: "New York"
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

  const handleInputChange = (field: keyof NewProjectForm, value: string | boolean) => {
    setForm(prev => ({ ...prev, [field]: value }));
    
    // Track if user manually edited name or description
    if (field === 'name' || field === 'description') {
      setManuallyEdited(prev => ({ ...prev, [field]: true }));
    }
  };

  const handleTestModeToggle = (enabled: boolean) => {
    setForm(prev => ({ ...prev, testMode: enabled }));
    
    if (enabled) {
      // Auto-fill with Ahrefs.com test data
      setWebsiteInput("https://ahrefs.com");
      setForm(prev => ({
        ...prev,
        name: "Ahrefs",
        website: "https://ahrefs.com",
        logo: "https://ahrefs.com/favicon.ico",
        description: "Ahrefs is a comprehensive SEO toolset that helps marketers grow their search traffic, research their competitors and dominate their niche.",
        keywords: ["SEO tools", "backlink analysis", "keyword research", "competitor analysis", "site audit"],
        testMode: true,
        country: "United States",
        city: "New York"
      }));
      setManuallyEdited({ name: false, description: false });
      toast.success("Test mode enabled - Ahrefs data prefilled");
    } else {
      // Clear test data when disabling test mode
      setWebsiteInput("");
      setForm(prev => ({
        ...prev,
        name: "",
        website: "",
        logo: "",
        description: "",
        keywords: [],
        testMode: false,
        country: "United States",
        city: "New York"
      }));
      setManuallyEdited({ name: false, description: false });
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
    
    // If test mode, show the scan creation demo instead of creating project immediately
    if (form.testMode) {
      setIsShowingScanDemo(true);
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
        keywords: form.keywords,
        testMode: form.testMode || undefined,
        country: form.country,
        city: form.city
      });

      toast.success('Project created successfully!');
      router.push(`/dashboard/projects/${projectId}`);
    } catch (error) {
      console.error('Error creating project:', error);
      toast.error('Failed to create project. Please try again.');
      setIsLoading(false);
    }
  };

  const handleTestScanDemo = async () => {
    if (!user?._id) return;
    
    setIsLoading(true);
    
    try {
      // Create the test project
      const projectId = await createProject({
        userId: user._id,
        name: form.name,
        website: form.website || undefined,
        logo: form.logo || undefined,
        description: form.description || `AI search ranking tracking for ${form.name}`,
        keywords: form.keywords,
        testMode: true,
        country: form.country,
        city: form.city
      });

      // Close the demo modal
      setIsShowingScanDemo(false);
      
      // Navigate to the project page
      toast.success('Test project created with sample data!');
      router.push(`/dashboard/projects/${projectId}`);
    } catch (error) {
      console.error('Error creating test project:', error);
      toast.error('Failed to create test project. Please try again.');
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
      {/* No Credits Banner */}
      {user && user.currentCycleCreditsAvailable === 0 && !form.testMode && (
        <div className="p-4 rounded-md no-credits-banner">
          <div className="flex flex-row items-center justify-start gap-3">
            <AlertCircle className="h-5 w-5 mt-0.5 flex-shrink-0 no-credits-icon" />
            <div className="flex-1">
              <h3 className="text-md font-medium">No credits remaining</h3>
              <p className="text-sm mt-0">
                You don't have any credits in your account. Enable Test Mode to create projects with sample data, or 
                <Button variant="outline" className="px-2 h-6 text-sm rounded-xl mx-2" onClick={() => router.push('/dashboard/billing')}>
                  upgrade your plan
                </Button>
              </p>
            </div>
          </div>
        </div>
      )}
      
      <div className="flex items-center justify-between">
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
        
          <div className="flex flex-col items-end">
            <div className={`flex items-center space-x-2 p-3 rounded-lg shadow-sm test-mode-toggle ${form.testMode ? 'active' : ''}`}>
              <Switch
                id="testModeToggle"
                checked={form.testMode}
                onCheckedChange={handleTestModeToggle}
              />
              <Label 
                htmlFor="testModeToggle" 
                className="text-sm font-medium test-mode-toggle-label"
              >
                <Zap className="h-4 w-4 inline mr-1 test-mode-toggle-icon" />
                Test Mode
              </Label>
            </div>
          {form.testMode && (
            <span className="text-xs mt-1 font-medium test-mode-text-primary">
              (Sample data, no credits used)
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-6">
          {form.testMode && (
            <div className="mb-4 p-3 rounded-md test-mode-banner">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="test-mode text-xs flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  Test Mode
                </Badge>
                <span className="text-sm">Using Ahrefs sample data - no credits will be used for scans</span>
              </div>
            </div>
          )}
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="countryCode" className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                    Country <span className="text-primary">*</span>
                  </Label>
                  <Select value={form.country} onValueChange={(value) => handleInputChange('country', value)}>
                    <SelectTrigger className="h-9 text-sm font-light overflow-hidden">
                      <SelectValue placeholder="Select country" className="truncate w-full">
                        {form.country ? (
                          <span className="truncate block w-full" title={getCountryDisplayName(form.country)}>
                            {getCountryDisplayName(form.country)}
                          </span>
                        ) : (
                          "Select country"
                        )}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px] w-[var(--radix-select-trigger-width)] min-w-[200px] max-w-[400px]">
                      {/* Popular countries first */}
                      <div className="px-2 py-1 text-xs font-medium text-muted-foreground">Popular</div>
                      {popularCountries.map((countryName: string) => (
                        <SelectItem 
                          key={countryName} 
                          value={countryName}
                          className="truncate"
                        >
                          <span className="truncate" title={countryName}>
                            {getCountryDisplayName(countryName)}
                          </span>
                        </SelectItem>
                      ))}
                      
                      {/* Separator */}
                      <div className="border-t my-1"></div>
                      <div className="px-2 py-1 text-xs font-medium text-muted-foreground">All Countries</div>
                      
                      {/* All countries */}
                      {otherCountries.map((countryName: string) => (
                        <SelectItem 
                          key={countryName} 
                          value={countryName}
                          className="truncate"
                        >
                          <span className="truncate" title={countryName}>
                            {getCountryDisplayName(countryName)}
                          </span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground font-light">
                    Country for region-specific AI search results
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="city" className="text-xs font-light text-muted-foreground uppercase tracking-wide">
                    City
                  </Label>
                  <Input
                    id="city"
                    placeholder="e.g., New York, London, Tokyo"
                    value={form.city}
                    onChange={(e) => handleInputChange('city', e.target.value)}
                    className="h-9 text-sm font-light"
                  />
                  <p className="text-xs text-muted-foreground font-light">
                    City for localized search results (optional)
                  </p>
                </div>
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
              disabled={isLoading || !form.name || isFetchingMetadata}
              className="h-9 text-sm font-light"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating Project...
                </>
              ) : form.testMode ? (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Run Test Scan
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

      {/* Test Mode Scan Demo Modal */}
      <Dialog open={isShowingScanDemo} onOpenChange={setIsShowingScanDemo}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Test Scan</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {/* Test Mode Notification */}
            <div className="p-3 rounded-md test-mode-banner">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="test-mode text-xs flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  Test Mode
                </Badge>
                <span className="text-sm">Demo scan - no real data or credits used</span>
              </div>
            </div>

            {/* Demo Scan Details */}
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium">Project</Label>
                <div className="mt-1 p-2 bg-muted/30 rounded-md">
                  <div className="flex items-center gap-2">
                    {form.logo ? (
                      <img src={form.logo} alt={form.name} className="h-6 w-6 rounded" />
                    ) : (
                      <div className="h-6 w-6 bg-primary/10 rounded flex items-center justify-center">
                        <span className="text-xs font-medium text-primary">
                          {form.name.slice(0, 2).toUpperCase()}
                        </span>
                      </div>
                    )}
                    <span className="text-sm font-medium">{form.name}</span>
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">Keywords to Scan ({form.keywords.length})</Label>
                <div className="mt-1 p-2 bg-muted/30 rounded-md">
                  <div className="flex flex-wrap gap-1">
                    {form.keywords.slice(0, 5).map((keyword, index) => (
                      <Badge key={index} variant="secondary" className="text-xs">
                        {keyword}
                      </Badge>
                    ))}
                    {form.keywords.length > 5 && (
                      <Badge variant="outline" className="text-xs">
                        +{form.keywords.length - 5} more
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">AI Engines</Label>
                <div className="mt-1 p-2 bg-muted/30 rounded-md">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline" className="text-xs">ChatGPT</Badge>
                    <Badge variant="outline" className="text-xs">Claude</Badge>
                    <Badge variant="outline" className="text-xs">Gemini</Badge>
                    <Badge variant="outline" className="text-xs">Perplexity</Badge>
                  </div>
                </div>
              </div>

            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setIsShowingScanDemo(false)}
                disabled={isLoading}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={handleTestScanDemo}
                disabled={isLoading}
                className="flex-1"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Create Test Scan
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
