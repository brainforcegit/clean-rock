"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "convex/react";
// Removed tabs import - using single page layout
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ProjectHeader from "./components/ProjectHeader";
import KeywordsSection from "./components/KeywordsSection";
import KeywordCompetitorAnalysisModal from "./components/KeywordCompetitorAnalysisModal";
import CompactScansList from "./components/CompactScansList";
import ScansPreview from "./components/ScansPreview";
import { api } from "../../../../convex/_generated/api";
import { Id } from "../../../../convex/_generated/dataModel";
import { useCurrentConvexUser } from "@/hooks/useCurrentConvexUser";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CreditCard, Hash, ArrowLeft, Loader2, Globe, Building2, X, RefreshCw, Play, Zap, AlertCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import { getAllCountries, getPopularCountries, getCountryDisplayName } from "../../../lib/countries";
import CreateScanForm from "./components/CreateScanForm";
// @ts-ignore
import CreateProjectAndScanForm from "./components/CreateProjectAndScanForm";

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





export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const idOrSlug = params.id as string;
  const user = useCurrentConvexUser();

  // Check for test_mode parameter
  const testMode = searchParams.get('test_mode') === '2';
  
  // State for creating a new project when slug is "demo"
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [isShowingScanDialog, setIsShowingScanDialog] = useState(false);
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
    keywords: [],
    testMode: false,
    country: "United States",
    city: "New York"
  });

  const createProject = useMutation(api.projects.createProject);

  // Handle test_mode=2 parameter for demo route
  useEffect(() => {
    if (testMode && idOrSlug === "demo") {
      // Auto-fill with demo data when test_mode=2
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
      setWebsiteInput("https://demo-company.com");
      setKeywordInput(["AI tools", "business software", "productivity", "demo"].join(", "));
      setManuallyEdited({ name: false, description: false });
    }
  }, [testMode, idOrSlug]);

  // Determine if this is a demo route or a regular project ID
  const isDemoRoute = idOrSlug === "demo";
  
  // For demo route, we don't need to fetch project data
  // For regular routes, try to determine if it's an ID or slug
  const isLikelyId = idOrSlug.length > 10 && /^[a-zA-Z0-9]+$/.test(idOrSlug);
  const projectId = isLikelyId ? idOrSlug as Id<"projects"> : null;

  // Fetch real project data from Convex (only if it's likely an ID)
  const project = useQuery(
    api.projects.getProject,
    user?._id && projectId ? { projectId, userId: user._id } : "skip"
  );

  // If it's not an ID, try to find project by name/slug
  const allProjects = useQuery(
    api.projects.getUserProjects,
    user?._id && !projectId ? { userId: user._id } : "skip"
  );

  // Find project by name matching the slug (if not an ID)
  const projectBySlug = !projectId && allProjects ? 
    allProjects.find(p => 
      p.name.toLowerCase().replace(/[^a-z0-9]/g, '-') === idOrSlug.toLowerCase()
    ) : null;

  // Use either the fetched project or the found project by slug
  const finalProject = project || projectBySlug;

  // Fetch project scans for upcoming scheduled scans (only for real projects)
  const scans = useQuery(
    api.projectScans.getProjectScans,
    user?._id && finalProject ? { projectId: finalProject._id, userId: user._id } : "skip"
  );

  // Fetch project scan runs for recent activity (only for real projects)
  const scanRuns = useQuery(
    api.projectScanRuns.getProjectScanRuns,
    user?._id && finalProject ? { projectId: finalProject._id, userId: user._id } : "skip"
  );

  // If this is a demo route, show the project creation form
  if (isDemoRoute) {
    return (
      <div className="space-y-0 pb-24">
        <div className="p-4 sm:p-6 md:px-10 space-y-6">
          {/* Test Mode Banner */}
          {testMode && (
            <div className="rounded-lg bg-primary/10 border border-primary/20 p-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                    <Zap className="w-4 h-4 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-medium text-primary">
                      Test Mode Active
                    </h3>
                    <p className="text-xs md:text-sm text-primary/80 break-words">
                      Demo project pre-filled - no credits will be used for scans
                    </p>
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
                <h1 className="text-xl md:text-2xl font-normal">Your First AI Tracker Scan</h1>
                <p className="text-xs md:text-sm text-muted-foreground font-normal">
                  {testMode ? "Demo project ready to test" : "Add a project to start tracking its AI search rankings"}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6">
            <div className="w-full max-w-4xl mx-auto lg:mx-0">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg font-normal">Project Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Website URL */}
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
                    </div>
                  </div>

                  {/* Keywords Section */}
                  <div className="space-y-2">
                    <Label htmlFor="keywords" className="text-sm font-medium text-foreground">
                      Keywords
                    </Label>
                    <div className="relative">
                      <Input
                        id="keywords"
                        placeholder="Enter keywords, separated by commas"
                        value={keywordInput}
                        onChange={(e) => {
                          setKeywordInput(e.target.value);
                          const keywords = e.target.value.split(",").map(k => k.trim()).filter(k => k.length > 0);
                          setForm(prev => ({ ...prev, keywords }));
                        }}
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
                                onClick={() => {
                                  const updated = form.keywords.filter(k => k !== keyword);
                                  setForm(prev => ({ ...prev, keywords: updated }));
                                  setKeywordInput(updated.join(", "));
                                }}
                                className="h-4 w-4 p-0 ml-1 hover:bg-transparent"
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

              <div className="flex gap-3 mt-6">
                <Button
                  onClick={() => setIsShowingScanDialog(true)}
                  disabled={!websiteInput || !form.name}
                  className="h-9 text-sm font-normal"
                >
                  <Play className="h-4 w-4 mr-2" />
                  {testMode ? "Run Test Scan" : "Create First Scan"}
                </Button>
              </div>
            </div>
          </div>
        </div>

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
    );
  }

  // Loading state for regular projects - show loading while queries are pending
  const isLoading = user?._id && (
    (projectId && project === undefined) ||
    (!projectId && allProjects === undefined)
  );

  if (isLoading) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Loading project...</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="animate-pulse space-y-2">
              <div className="h-4 bg-muted rounded w-3/4"></div>
              <div className="h-4 bg-muted rounded w-1/2"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state - only show after loading is complete
  if (!finalProject) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Project not found</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              The project "{idOrSlug}" doesn't exist or you don't have access to it.
            </p>
            <div className="mt-4">
              <Button
                variant="outline"
                onClick={() => router.push('/dashboard/projects')}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Projects
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Test Mode Banner - Above everything */}
      {finalProject.testMode && (
        <div className="p-4 rounded-md test-mode-banner">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <Badge variant="outline" className="test-mode text-xs flex items-center gap-1 w-fit">
                Test Mode Project
              </Badge>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium break-words">
                  You're viewing sample data - no real API calls or credits used
                </p>
                <p className="text-xs opacity-80 mt-1 break-words">
                  This project contains demo rankings to help you explore the platform features
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="default" onClick={() => router.push('/dashboard/billing')} className="whitespace-nowrap">
                <CreditCard className="h-4 w-4 mr-2" />
                Upgrade Plan
              </Button>
            </div>
          </div>
        </div>
      )}
      
      <ProjectHeader project={finalProject} />
      
      {/* New layout: Keywords table at top, 2-column layout below */}
      <div className="space-y-6">
        {/* Keywords Table - Main focus at the top */}
        <KeywordsSection 
          isOverviewMode={false}
        />
        
        {/* Scans List */}
        <div>
          {scans && scanRuns ? (
            scans.length === 0 ? (
              <ScansPreview projectId={finalProject._id} />
            ) : (
              <CompactScansList 
                scans={scans}
                scanRuns={scanRuns}
                projectId={finalProject._id}
              />
            )
          ) : (
            <Card>
              <CardContent className="p-6">
                <div className="animate-pulse space-y-3">
                  <div className="h-4 bg-muted rounded w-1/3"></div>
                  <div className="h-3 bg-muted rounded w-1/2"></div>
                  <div className="h-3 bg-muted rounded w-2/3"></div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
      
      {/* Global Keyword Competitor Analysis Drawer */}
      <KeywordCompetitorAnalysisModal />
    </div>
  );
}
