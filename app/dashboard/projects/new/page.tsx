"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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
import { ArrowLeft, Globe, Building2, X, Loader2, RefreshCw, Play, Zap, AlertCircle } from "lucide-react";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { toast } from "sonner";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { getAllCountries, getPopularCountries, getCountryDisplayName } from "../../../lib/countries";
import { DiscountBanner } from "../../../components/DiscountBanner";
import CreateScanForm from "../[id]/components/CreateScanForm";
// @ts-ignore
import CreateProjectAndScanForm from "../[id]/components/CreateProjectAndScanForm";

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
  const searchParams = useSearchParams();
  const user = useCurrentConvexUser();
  const createProject = useMutation(api.projects.createProject);
  
  // Check for demo mode from URL params
  const [isDemoMode, setIsDemoMode] = useState(false);
  
  // Check for test_mode=2 parameter
  const testModeParam = searchParams.get('test_mode') === '2';
  
  // Check URL params for demo mode and test_mode=2
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('demo') === 'true') {
      setIsDemoMode(true);
      // Pre-fill form with demo data
      setForm({
        name: "Demo Company",
        website: "https://demo-company.com",
        logo: "https://via.placeholder.com/64x64/3b82f6/ffffff?text=DC",
        description: "A demo company to showcase AI search ranking tracking capabilities",
        keywords: ["AI tools", "business software", "productivity", "demo"],
        testMode: true,
        country: "United States",
        city: "New York"
      });
    } else if (testModeParam) {
      // Auto-fill with Ahrefs test data when test_mode=2 (same as test mode toggle)
      setWebsiteInput("https://ahrefs.com");
      setForm({
        name: "Ahrefs",
        website: "ahrefs.com/seo-tools",
        logo: "https://ahrefs.com/favicon.ico",
        description: "Ahrefs is a comprehensive SEO toolset that helps marketers grow their search traffic, research their competitors and dominate their niche.",
        keywords: ["SEO tools", "backlink analysis", "keyword research", "competitor analysis", "site audit"],
        testMode: true,
        country: "United States",
        city: "New York"
      });
      setKeywordInput(["SEO tools", "backlink analysis", "keyword research", "competitor analysis", "site audit"].join(", "));
      setManuallyEdited({ name: false, description: false });
    }
  }, [testModeParam]);
  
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
  const [isShowingScanDialog, setIsShowingScanDialog] = useState(false);
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null);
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
    testMode: testModeParam, // Enable test mode by default if test_mode=2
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
        // Extract domain name from URL when metadata fetch fails
        let domainName = '';
        try {
          const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`);
          domainName = urlObj.hostname.replace(/^www\./, '').split('.')[0];
          // Capitalize first letter
          domainName = domainName.charAt(0).toUpperCase() + domainName.slice(1);
        } catch (e) {
          // If URL parsing fails, use a generic name
          domainName = 'New Project';
        }

        setForm(prev => ({
          ...prev,
          website: url,
          // Only set name if user hasn't manually edited it
          name: manuallyEdited.name ? prev.name : domainName
        }));

        // Show user-friendly error message
        if (data.error) {
          toast.error(data.error, {
            description: data.suggestion || 'Using domain name as project name. You can edit it manually.'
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
        website: "ahrefs.com/seo-tools",
        logo: "https://ahrefs.com/favicon.ico",
        description: "Ahrefs is a comprehensive SEO toolset that helps marketers grow their search traffic, research their competitors and dominate their niche.",
        keywords: ["SEO tools", "backlink analysis", "keyword research", "competitor analysis", "site audit"],
        testMode: true,
        country: "United States",
        city: "New York"
      }));
      setKeywordInput(["SEO tools", "backlink analysis", "keyword research", "competitor analysis", "site audit"].join(", "));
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
      setKeywordInput("");
      setManuallyEdited({ name: false, description: false });
    }
  };

  // Parse comma-separated keywords into unique, trimmed list
  const parseKeywords = (value: string) => {
    const parts = value
      .split(",")
      .map(k => k.trim())
      .filter(k => k.length > 0);
    const seen = new Set<string>();
    const unique: string[] = [];
    for (const p of parts) {
      if (!seen.has(p)) {
        seen.add(p);
        unique.push(p);
      }
    }
    return unique;
  };

  const removeKeyword = (keyword: string) => {
    setForm(prev => {
      const updated = prev.keywords.filter(k => k !== keyword);
      setKeywordInput(updated.join(", "));
      return { ...prev, keywords: updated };
    });
  };

  // Keep input text and array in sync on change
  const handleKeywordsChange = (value: string) => {
    setKeywordInput(value);
    setForm(prev => ({
      ...prev,
      keywords: parseKeywords(value)
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user?._id) {
      toast.error('Please log in to create a project');
      return;
    }

    if (!websiteInput) {
      toast.error('Please enter a website URL');
      return;
    }

    if (!form.name) {
      toast.error('Unable to fetch project name from website. Please try again or use test mode.');
      return;
    }

    // If test mode, show the scan creation demo instead of creating project immediately
    if (form.testMode) {
      setIsShowingScanDemo(true);
      return;
    }

    // Open scan dialog with form data (project will be created when scan is submitted)
    setIsShowingScanDialog(true);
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
    <div className="space-y-0 pb-24">
      {/* Discount Banner - always show for now */}
      {/* <DiscountBanner /> */}
      
      <div className="p-4 sm:p-6 md:px-10 space-y-6">
        {/* Unified Banner - No Credits / Test Mode */}
        {user && user.currentCycleCreditsAvailable === 0 && (
          <div className={`rounded-lg p-4 ${form.testMode ? 'test-mode-banner dark:border-white' : 'bg-warning/10 border border-warning/20'}`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${form.testMode ? 'bg-primary/10' : 'bg-warning/10'}`}>
                {form.testMode ? (
                  <Zap className="w-4 h-4 text-primary dark:text-white" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-warning" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className={`font-medium ${form.testMode ? 'text-primary dark:text-white' : 'text-warning-foreground'}`}>
                  {form.testMode ? "Test Mode Active" : "No credits available"}
                </h3>
                <p className={`text-xs md:text-sm break-words ${form.testMode ? 'text-primary/80 dark:text-white' : 'text-warning-foreground/80'}`}>
                  {form.testMode 
                    ? "Using Ahrefs sample data - no credits will be used for scans" 
                    : "Enable Test Mode or upgrade to create projects"
                  }
                </p>
              </div>
            </div>
             <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
               {/* Test Mode Toggle */}
               <div className={`flex items-center space-x-2 p-3 rounded-lg shadow-sm bg-secondary/20 border ${form.testMode ? 'border-primary dark:border-white bg-primary/20' : 'border-border'} min-w-0`}>
                 <Switch
                   id="testModeToggle"
                   checked={form.testMode}
                   onCheckedChange={handleTestModeToggle}
                   className="data-[state=checked]:bg-primary data-[state=unchecked]:bg-primary/20 flex-shrink-0"
                 />
                 <Label
                   htmlFor="testModeToggle"
                   className="text-sm font-medium text-foreground dark:text-white whitespace-nowrap"
                 >
                   <Zap className="h-4 w-4 inline mr-1 text-primary dark:text-white" />
                   Test Mode
                 </Label>
               </div>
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
            <h1 className="text-xl md:text-2xl font-normal">Add New Project</h1>
            <p className="text-xs md:text-sm text-muted-foreground font-normal">
              Add a project to start tracking its AI search rankings
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <div className="w-full max-w-4xl mx-auto lg:mx-0">
          <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-normal">Project Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Website URL - First field */}
              <div className="space-y-1">
                <Label htmlFor="website-url" className="text-sm font-medium text-foreground">
                  Website URL
                </Label>
                <div className="relative">
                  <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="website-url"
                    placeholder="https://example.com"
                    value={websiteInput}
                    onChange={(e) => setWebsiteInput(e.target.value)}
                    className="pl-10 pr-10 h-10 text-sm font-normal"
                    required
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
                      className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0"
                      title="Refetch website information"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  For brand tracking: enter domain (e.g., ahrefs.com). For URL tracking: enter full URL (e.g., amazon.com/dp/B08XYZ123)
                </p>
              </div>

              {/* Keywords Section - Second field */}
              <div className="space-y-2">
                <Label htmlFor="keywords" className="text-sm font-medium text-foreground">
                  Keywords
                </Label>
                <div className="relative">
                  <Input
                    id="keywords"
                    placeholder="Enter keywords, separated by commas"
                    value={keywordInput}
                    onChange={(e) => handleKeywordsChange(e.target.value)}
                    className="h-10 text-sm font-normal"
                  />
                  {/* Keywords displayed with wrapping */}
                  {form.keywords.length > 0 && (
                    <div className="my-3 flex flex-wrap gap-1">
                      {form.keywords.map((keyword, index) => (
                        <Badge
                          key={index}
                          variant="outline"
                          className="text-xs bg-accent/5 border-accent/40 font-normal pl-2 pr-1 py-0 h-6 inline-flex items-center"
                        >
                          {keyword}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeKeyword(keyword)}
                            className="h-4 w-4 p-0 ml-1 hover:bg-transparen"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Compact Preview */}
              {(form.name || form.logo) && (
                <div className="p-3 bg-muted/30 rounded-md">
                  <div className="flex items-center gap-2">
                    {form.logo ? (
                      <div className="h-8 shrink-0 flex items-center">
                        <img 
                          src={form.logo} 
                          alt={form.name}
                          className="h-8 max-w-[60px] object-contain rounded"
                        />
                      </div>
                    ) : (
                      <Avatar className="h-8 w-8 rounded">
                        <AvatarFallback className="text-xs font-normal bg-primary/10 text-primary rounded">
                          {form.name ? form.name.slice(0, 2).toUpperCase() : 'PR'}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-normal truncate">{form.name || 'Project Name'}</p>
                      {form.website && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground font-normal">
                          <Globe className="h-3 w-3" />
                          <span className="truncate">{form.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

           <div className="flex gap-3">
             <Button
               type={user?.currentCycleCreditsAvailable === 0 && !form.testMode ? "button" : "submit"}
               variant="default"
               disabled={isLoading || !websiteInput || !form.name || isFetchingMetadata}
               className={`h-9 text-sm font-normal ${user?.currentCycleCreditsAvailable === 0 && !form.testMode ? 'bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary shadow-lg hover:shadow-xl transform hover:scale-[1.02] transition-all duration-200' : ''}`}
               onClick={user?.currentCycleCreditsAvailable === 0 && !form.testMode ? () => router.push('/dashboard/billing') : undefined}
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
               ) : user?.currentCycleCreditsAvailable === 0 ? (
                 'Upgrade Plan'
               ) : (
                 <>
                   <Play className="h-4 w-4 mr-2" />
                   Create First Scan
                 </>
               )}
             </Button>
             </div>
          </form>
        </div>
      </div>

      {/* Test Mode Scan Demo Modal */}
      <Dialog open={isShowingScanDemo} onOpenChange={setIsShowingScanDemo}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Test Project</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Test Mode Banner */}
            <div className="p-3 test-mode-banner rounded-md">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="test-mode text-xs flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  Test Mode
                </Badge>
                <span className="text-sm text-primary dark:text-primary-foreground">Demo project - no real data or credits used</span>
              </div>
            </div>

            {/* Project Details */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium text-sm">Project</h4>
                <p className="text-sm text-gray-600">{form.name}</p>
              </div>
              <div>
                <h4 className="font-medium text-sm">Keywords</h4>
                <p className="text-sm text-gray-600">{form.keywords.length} keywords</p>
              </div>
              <div>
                <h4 className="font-medium text-sm">AI Search Engines</h4>
                <p className="text-sm text-gray-600">ChatGPT, Perplexity, Claude, Gemini, Google Organic, Google AI Overviews</p>
              </div>

            </div>

            {/* Credits Section */}
            <div className="border-t pt-4">
              <div className="flex flex-row justify-end gap-x-2 items-end">
                <div>
                  <h4 className="font-medium text-sm mb-1">Credits Required:</h4>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-bold dark:text-primary-foreground">0</span>
                </div>
              </div>
            </div>
          </div>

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
                "Create Test Project"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Create First Scan Dialog */}
      <Dialog open={isShowingScanDialog} onOpenChange={setIsShowingScanDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Your First Scan</DialogTitle>
          </DialogHeader>

          {user?._id && (
            <CreateProjectAndScanForm
              projectData={form}
              userId={user._id as any}
              onClose={() => setIsShowingScanDialog(false)}
              onSuccess={(projectId: string) => {
                setIsShowingScanDialog(false);
                router.push(`/dashboard/projects/${projectId}`);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}
