"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Inbox,
  Send,
  History,
  BarChart3,
  Settings,
  Mail,
  PlusCircle,
  Brain,
  User,
  MessageSquare,
  Clock,
  Zap,
  AlertCircle,
  Target,
  Briefcase,
  Users,
  MoreHorizontal,
  Search,
  Archive,
  Filter,
  X,
  Save,
  FileUp,
  Upload,
  File,
  Trash2,
  CheckCircle2,
  Play,
  Link2,
  AlertTriangle,
  Circle,
  BarChart4,
  MessageCircle,
  Timer,
  Gauge,
  FolderOpen,
  Dot,
  Activity,
  TrendingUp,
  Cog,
  Loader2,
  FileText
} from "lucide-react";
import { EmailInbox } from "./components/email-inbox";
import { EmailDrafts } from "./components/email-drafts";
// import { EmailAnalytics } from "./components/email-analytics";
import { EmailSettings } from "./components/email-settings";
import { EmailLearning } from "./components/email-learning";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import Link from "next/link";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileUpload } from "./components/file-upload";
import {
  EmailAgentService,
  ReplyObjective,
  EmailCampaign,
  PaginatedEmailCampaignList,
  PaginatedReplyObjectiveList,
  EmailCampaignObjectiveAssignRequest,
  EmailCampaignObjectiveRemoveRequest
} from "@/lib/api";
import { useToast } from "@/components/hooks/use-toast";
import { BetaAccessModal } from "@/components/ui/beta-access-modal";
import { useAuth } from "@/contexts/auth-context";

interface FileObject {
  id: string;
  name: string;
  type: string;
  size: string;
  url: string;
}

// Extend the API types with UI-specific fields
interface UIObjective extends Omit<ReplyObjective, 'id'> {
  id: string; // Convert to string for UI consistency
  description: string; // Extracted from data field
  campaignCount: number;
  instructions?: string;
  resources?: string[]; // Changed to array
}

interface UICampaign extends Omit<EmailCampaign, 'id'> {
  id: string; // Convert to string for UI consistency  
  status: string;
  objectiveName?: string;
  // The default_objective field is now available in EmailCampaign API response
  assignedObjectiveId?: number | null;
}

interface SetupTask {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  required: boolean;
  action: string;
  href?: string;
}

export default function EmailAgent() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [isCheckingAccounts, setIsCheckingAccounts] = useState(false);
  const searchParams = useSearchParams();

  // Auth hook to get user information
  const { user } = useAuth();

  // Toast hook
  const { toast } = useToast();

  // Beta modal state
  const [showBetaModal, setShowBetaModal] = useState(false);

  // Objectives state with loading and error handling - using UI type
  const [objectives, setObjectives] = useState<UIObjective[]>([]);
  const [loadingObjectives, setLoadingObjectives] = useState(false);
  const [objectivesError, setObjectivesError] = useState<string | null>(null);

  // Campaigns state with loading and error handling - using UI type
  const [campaigns, setCampaigns] = useState<UICampaign[]>([]);
  const [loadingCampaigns, setLoadingCampaigns] = useState(false);
  const [campaignsError, setCampaignsError] = useState<string | null>(null);

  // Objective assignment dialog state
  const [assignObjectiveDialog, setAssignObjectiveDialog] = useState<{
    isOpen: boolean;
    campaignId: string | null;
    campaignName: string;
    currentObjectiveId: number | null | undefined;
  }>({
    isOpen: false,
    campaignId: null,
    campaignName: "",
    currentObjectiveId: null
  });
  const [selectedObjectiveForAssignment, setSelectedObjectiveForAssignment] = useState<string>("");
  const [isAssigningObjective, setIsAssigningObjective] = useState(false);

  // Setup tasks that users need to complete
  const [setupTasks, setSetupTasks] = useState<SetupTask[]>([
    {
      id: "email-connection",
      title: "Connect Instantly",
      description: "Link your Gmail or Outlook account to enable automatic email processing",
      completed: false,
      required: true,
      action: "Connect Now"
    },
    {
      id: "objectives",
      title: "Create Campaign Objectives",
      description: "Define at least one objective to guide your email agent's responses",
      completed: false,
      required: true,
      action: "Create Objective",
      href: "/agent/objectives/new"
    }
  ]);

  // Function to fetch objectives from API
  const fetchObjectives = async () => {
    setLoadingObjectives(true);
    setObjectivesError(null);
    try {
      const response: PaginatedReplyObjectiveList = await EmailAgentService.emailAgentObjectivesList();
      const apiObjectives = response.results || [];

      // Transform API data to match UI interface
      const transformedObjectives: UIObjective[] = apiObjectives.map((obj: ReplyObjective) => {
        // Calculate actual campaign count by checking how many campaigns use this objective
        const campaignCount = campaigns.filter(campaign => 
          campaign.assignedObjectiveId === obj.id
        ).length;

        return {
          ...obj,
          id: obj.id.toString(),
          description: extractDescriptionFromData(obj.data) || "",
          campaignCount,
          instructions: extractInstructionsFromData(obj.data) || "",
          resources: extractResourcesFromData(obj.data) || []
        };
      });

      console.log(`✅ Loaded ${transformedObjectives.length} objectives`);
      setObjectives(transformedObjectives);

      // Update setup task completion status
      setSetupTasks(prevTasks =>
        prevTasks.map(task =>
          task.id === "objectives"
            ? { ...task, completed: transformedObjectives.length > 0 }
            : task
        )
      );
    } catch (error) {
      console.error('❌ Failed to fetch objectives:', error);
      setObjectivesError('Failed to load objectives. Please try again.');
      toast({
        title: "Error",
        description: "Failed to load objectives. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoadingObjectives(false);
    }
  };

  // Helper function to extract description from objective data
  const extractDescriptionFromData = (data: any): string => {
    console.log('Extracting description from data:', data);

    if (!data) return "";

    // If data is already an object
    if (typeof data === 'object' && data !== null) {
      return data.description || "";
    }

    // If data is a string, try to parse it
    if (typeof data === 'string') {
      try {
        const parsed = JSON.parse(data);
        return parsed.description || "";
      } catch (error) {
        console.warn('Failed to parse data as JSON:', data, error);
        return "";
      }
    }

    return "";
  };

  // Helper function to extract instructions from objective data
  const extractInstructionsFromData = (data: any): string => {
    console.log('Extracting instructions from data:', data);

    if (!data) return "";

    // If data is already an object
    if (typeof data === 'object' && data !== null) {
      return data.instructions || "";
    }

    // If data is a string, try to parse it
    if (typeof data === 'string') {
      try {
        const parsed = JSON.parse(data);
        return parsed.instructions || "";
      } catch (error) {
        console.warn('Failed to parse data as JSON:', data, error);
        return "";
      }
    }

    return "";
  };

  // Helper function to extract resources from objective data
  const extractResourcesFromData = (data: any): string[] => {
    console.log('Extracting resources from data:', data);

    if (!data) return [];

    // If data is already an object
    if (typeof data === 'object' && data !== null) {
      const resources = data.resources;
      if (Array.isArray(resources)) {
        return resources;
      } else if (typeof resources === 'string' && resources.trim()) {
        // Handle legacy single string resources by converting to array
        return [resources];
      }
      return [];
    }

    // If data is a string, try to parse it
    if (typeof data === 'string') {
      try {
        const parsed = JSON.parse(data);
        const resources = parsed.resources;
        if (Array.isArray(resources)) {
          return resources;
        } else if (typeof resources === 'string' && resources.trim()) {
          // Handle legacy single string resources by converting to array
          return [resources];
        }
        return [];
      } catch (error) {
        console.warn('Failed to parse data as JSON:', data, error);
        return [];
      }
    }

    return [];
  };

  // Function to check connected accounts and update setup tasks
  const checkConnectedAccounts = async () => {
    setIsCheckingAccounts(true);
    try {
      const response = await EmailAgentService.emailAgentAccountsList();
      const hasConnectedAccounts = response.results && response.results.length > 0;

      setSetupTasks(prevTasks =>
        prevTasks.map(task =>
          task.id === "email-connection"
            ? { ...task, completed: hasConnectedAccounts }
            : task
        )
      );
    } catch (error) {
      console.error('Failed to check connected accounts:', error);
    } finally {
      setIsCheckingAccounts(false);
    }
  };

  // Function to delete an objective
  const handleDeleteObjective = async (id: string) => {
    try {
      await EmailAgentService.emailAgentObjectivesDestroy(parseInt(id));

      // Remove from local state
      setObjectives(objectives.filter(obj => obj.id !== id));

      toast({
        title: "Objective Deleted",
        description: "The objective has been successfully deleted."
      });

      // Update setup task completion status
      const remainingObjectives = objectives.filter(obj => obj.id !== id);
      setSetupTasks(prevTasks =>
        prevTasks.map(task =>
          task.id === "objectives"
            ? { ...task, completed: remainingObjectives.length > 0 }
            : task
        )
      );
    } catch (error) {
      console.error('Failed to delete objective:', error);
      toast({
        title: "Error",
        description: "Failed to delete objective. Please try again.",
        variant: "destructive"
      });
    }
  };

  // Check connected accounts on component mount and when switching to dashboard tab
  useEffect(() => {
    if (activeTab === "dashboard") {
      checkConnectedAccounts();
    }
  }, [activeTab]);

  // Fetch objectives on initial component mount for setup progress and cache for later use
  useEffect(() => {
    fetchObjectives();
  }, []);
  // Only fetch objectives again if we're on objectives tab and don't have data yet
  useEffect(() => {
    if (activeTab === "objectives" && objectives.length === 0 && !loadingObjectives) {
      fetchObjectives();
    }
  }, [activeTab]);

  // Fetch campaigns when switching to campaigns tab or when objectives are loaded
  useEffect(() => {
    if (activeTab === "campaigns") {
      fetchCampaigns();
    }
  }, [activeTab]); // Removed objectives dependency to prevent repetitive calls

  // Simple function to handle navigation to objectives with refresh
  const handleObjectivesNavigation = () => {
    setActiveTab("objectives");
    // Only fetch if we don't have data or if there was an error
    if (objectives.length === 0 || objectivesError) {
      setTimeout(() => {
        fetchObjectives();
      }, 100);
    }
  };

  // Function to force refresh objectives data
  const handleRefreshObjectives = () => {
    fetchObjectives();
  };

  // Function to force refresh campaigns data
  const handleRefreshCampaigns = () => {
    fetchCampaigns();
  };

  // Handle initial URL tab parameter only
  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && activeTab === "dashboard") {
      setActiveTab(tab);
    }
  }, [searchParams]);

  // Calculate setup progress
  const completedRequired = setupTasks.filter(task => task.required && task.completed).length;
  const totalRequired = setupTasks.filter(task => task.required).length;
  const setupProgress = totalRequired > 0 ? Math.round((completedRequired / totalRequired) * 100) : 0;
  const isSetupComplete = completedRequired === totalRequired;

  // Skeleton component for loading state
  const SetupTaskSkeleton = () => (
    <Card className="animate-pulse">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-4 flex-1">
            <div className="mt-1 rounded-full p-1 bg-gray-200 w-7 h-7"></div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <div className="h-4 bg-gray-200 rounded w-32"></div>
                <div className="h-5 bg-gray-200 rounded w-16"></div>
              </div>
              <div className="h-3 bg-gray-200 rounded w-3/4 mt-2"></div>
            </div>
          </div>
          <div className="ml-4">
            <div className="h-8 bg-gray-200 rounded w-24"></div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  // Function to handle switching to settings tab
  const handleConnectClick = () => {
    setActiveTab("settings");
  };

  // Show beta modal on page load (but not for specific user)
  useEffect(() => {
    // Don't show popup for wpeter+devin@vt.edu
    if (user?.email === "wpeter+devin@vt.edu") {
      return;
    }
    
    const timer = setTimeout(() => {
      setShowBetaModal(true);
    }, 1000); // Show after 1 second

    return () => clearTimeout(timer);
  }, [user?.email]);

  // Function to fetch campaigns from API
  const fetchCampaigns = async () => {
    setLoadingCampaigns(true);
    setCampaignsError(null);
    try {
      const response: PaginatedEmailCampaignList = await EmailAgentService.emailAgentCampaignsList();
      const apiCampaigns = response.results || [];

      // Transform API data to match UI interface
      const transformedCampaigns: UICampaign[] = apiCampaigns.map((campaign: EmailCampaign) => {
        // Extract objective information from default_objective if it exists
        let objectiveName = "";
        let assignedObjectiveId = null;
        let status = "draft";

        if (campaign.default_objective) {
          objectiveName = campaign.default_objective.name || "";
          assignedObjectiveId = campaign.default_objective.id;
          status = "active"; // Campaign is active if it has an objective
        }

        return {
          ...campaign,
          id: campaign.id.toString(),
          status,
          objectiveName,
          assignedObjectiveId
        };
      });

      console.log(`✅ Loaded ${transformedCampaigns.length} campaigns`);
      setCampaigns(transformedCampaigns);
    } catch (error) {
      console.error('❌ Failed to fetch campaigns:', error);
      setCampaignsError('Failed to load campaigns. Please try again.');
      toast({
        title: "Error",
        description: "Failed to load campaigns. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoadingCampaigns(false);
    }
  };

  // Function to update objective campaign counts based on current campaigns
  const updateObjectiveCampaignCounts = () => {
    setObjectives(prevObjectives => 
      prevObjectives.map(objective => {
        const campaignCount = campaigns.filter(campaign => 
          campaign.assignedObjectiveId === parseInt(objective.id)
        ).length;
        
        return {
          ...objective,
          campaignCount
        };
      })
    );
  };

  // Function to assign objective to campaign
  const handleAssignObjective = async () => {
    if (!assignObjectiveDialog.campaignId || !selectedObjectiveForAssignment) {
      return;
    }

    setIsAssigningObjective(true);
    try {
      const campaignId = parseInt(assignObjectiveDialog.campaignId);
      const objectiveId = parseInt(selectedObjectiveForAssignment);

      // Call the assign objective API with the correct payload
      const response: EmailCampaign = await EmailAgentService.emailCampaignAssignObjective({
        campaign_id: campaignId,
        objective_id: objectiveId,
      });

      console.log('✅ Assignment successful. API response:', response);

      // Update local state
      setCampaigns(prevCampaigns =>
        prevCampaigns.map(campaign => {
          if (campaign.id === assignObjectiveDialog.campaignId) {
            const objective = objectives.find(obj => obj.id === selectedObjectiveForAssignment);
            return {
              ...campaign,
              objectiveName: objective?.name || "",
              status: "active",
              assignedObjectiveId: objectiveId
            };
          }
          return campaign;
        })
      );

      // Update objective campaign counts
      setTimeout(() => {
        updateObjectiveCampaignCounts();
      }, 100);

      toast({
        title: "Objective Assigned",
        description: `Successfully assigned objective to ${assignObjectiveDialog.campaignName}.`
      });

      // Close dialog and reset state
      setAssignObjectiveDialog({
        isOpen: false,
        campaignId: null,
        campaignName: "",
        currentObjectiveId: null
      });
      setSelectedObjectiveForAssignment("");
    } catch (error) {
      console.error('Failed to assign objective:', error);
      toast({
        title: "Error",
        description: "Failed to assign objective. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsAssigningObjective(false);
    }
  };

  // Function to remove objective from campaign
  const handleRemoveObjective = async (campaignId: string) => {
    try {
      const campaign = campaigns.find(c => c.id === campaignId);
      if (!campaign?.assignedObjectiveId) {
        console.error('No objective assigned to this campaign');
        return;
      }

      // Use the new service with the correct payload structure
      const requestPayload: EmailCampaignObjectiveRemoveRequest = {
        campaign_id: parseInt(campaignId)
      };

      await EmailAgentService.emailCampaignRemoveObjective(requestPayload);

      // Update local state
      setCampaigns(prevCampaigns =>
        prevCampaigns.map(campaign => {
          if (campaign.id === campaignId) {
            return {
              ...campaign,
              objectiveName: "",
              status: "draft",
              assignedObjectiveId: null
            };
          }
          return campaign;
        })
      );

      // Update objective campaign counts
      setTimeout(() => {
        updateObjectiveCampaignCounts();
      }, 100);

      toast({
        title: "Objective Removed",
        description: "Successfully removed objective from campaign."
      });
    } catch (error) {
      console.error('Failed to remove objective:', error);
      toast({
        title: "Error",
        description: "Failed to remove objective. Please try again.",
        variant: "destructive"
      });
    }
  };

  // Update objective campaign counts when campaigns change
  useEffect(() => {
    if (campaigns.length > 0 && objectives.length > 0) {
      updateObjectiveCampaignCounts();
    }
  }, [campaigns]);

  return (
    <div className="container mx-auto p-4 sm:p-6 max-w-7xl">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <div className="w-full overflow-x-auto">
          <TabsList className="grid grid-cols-5 w-full min-w-[500px] sm:max-w-4xl">
            <TabsTrigger value="dashboard" className="flex items-center gap-2 text-xs sm:text-sm">
              <CheckCircle2 className="h-4 w-4" />
              <span className="hidden sm:inline">Dashboard</span>
              <span className="sm:hidden">Dashboard</span>
            </TabsTrigger>
            <TabsTrigger value="campaigns" className="flex items-center gap-2 text-xs sm:text-sm">
              <FolderOpen className="h-4 w-4" />
              <span className="hidden sm:inline">Campaigns</span>
              <span className="sm:hidden">Campaigns</span>
            </TabsTrigger>
            <TabsTrigger value="inbox" className="flex items-center gap-2 text-xs sm:text-sm">
              <Inbox className="h-4 w-4" />
              <span className="hidden sm:inline">Inbox</span>
              <span className="sm:hidden">Inbox</span>
            </TabsTrigger>
            <TabsTrigger value="objectives" className="flex items-center gap-2 text-xs sm:text-sm">
              <Circle className="h-4 w-4" />
              <span className="hidden sm:inline">Objectives</span>
              <span className="sm:hidden">Objectives</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2 text-xs sm:text-sm">
              <Cog className="h-4 w-4" />
              <span className="hidden sm:inline">Settings</span>
              <span className="sm:hidden">Settings</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="dashboard" className="space-y-6">
          {/* Conditionally show analytics first if setup is complete */}
          {isSetupComplete && (
            <div className="space-y-6">
              
              
              {/* <EmailAnalytics /> */}
              
              {/* Separator between analytics and setup when both are shown */}
              <div className="border-t pt-8">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                  <div>
                    <h2 className="text-xl sm:text-2xl font-bold">Email Agent Setup</h2>
                    <p className="text-muted-foreground text-sm sm:text-base">Your email agent configuration and status</p>
                  </div>
                  <div className="text-left sm:text-right">
                    <div className="text-sm text-muted-foreground flex items-center gap-2">
                      Setup Status
                      {isCheckingAccounts && (
                        <Loader2 className="h-3 w-3 animate-spin text-blue-600" />
                      )}
                    </div>
                    <div className="text-xl sm:text-2xl font-bold text-green-600">
                      {isCheckingAccounts ? "..." : `${setupProgress}% Complete`}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          
          {/* Setup section - always shown, but with different styling based on completion */}
          {!isSetupComplete && (
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold">Email Agent Setup</h2>
                <p className="text-muted-foreground text-sm sm:text-base">Complete these steps to start using your AI email assistant</p>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-sm text-muted-foreground flex items-center gap-2">
                  Setup Progress
                  {isCheckingAccounts && (
                    <Loader2 className="h-3 w-3 animate-spin text-blue-600" />
                  )}
                </div>
                <div className="text-xl sm:text-2xl font-bold text-blue-600">
                  {isCheckingAccounts ? "..." : `${setupProgress}%`}
                </div>
              </div>
            </div>
          )}

          {!isSetupComplete && (
            <Alert className="border-amber-200 bg-amber-50">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertTitle className="text-amber-800">Setup Required</AlertTitle>
              <AlertDescription className="text-amber-700">
                Complete the required setup tasks below to activate your email agent.
              </AlertDescription>
            </Alert>
          )}

          {isSetupComplete && (
            <Alert className="border-green-200 bg-green-50">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertTitle className="text-green-800">Setup Complete!</AlertTitle>
              <AlertDescription className="text-green-700">
                Your email agent is ready to start processing emails automatically.
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            {isCheckingAccounts ? (
              // Show skeleton loading state while checking accounts
              <>
                <SetupTaskSkeleton />
                <SetupTaskSkeleton />
              </>
            ) : (
              // Show actual setup tasks
              setupTasks.map((task) => (
                <Card key={task.id} className={`transition-all ${task.completed ? 'bg-green-50 border-green-200' : 'hover:shadow-md'}`}>
                  <CardContent className="p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                      <div className="flex items-start gap-3 sm:gap-4 flex-1">
                        <div className={`mt-1 rounded-full p-1 ${task.completed ? 'bg-green-100' : task.required ? 'bg-red-100' : 'bg-gray-100'}`}>
                          {task.completed ? (
                            <CheckCircle2 className="h-5 w-5 text-green-600" />
                          ) : task.required ? (
                            <AlertCircle className="h-5 w-5 text-red-600" />
                          ) : (
                            <Timer className="h-5 w-5 text-gray-600" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
                            <h3 className="font-semibold text-sm sm:text-base">{task.title}</h3>
                            <div className="flex gap-2">
                              {task.required && !task.completed && (
                                <Badge variant="destructive" className="text-xs">Required</Badge>
                              )}
                              {task.completed && (
                                <Badge className="bg-green-100 text-green-800 hover:bg-green-100 text-xs">Completed</Badge>
                              )}
                            </div>
                          </div>
                          <p className="text-muted-foreground text-xs sm:text-sm">{task.description}</p>
                        </div>
                      </div>
                      <div className="flex justify-end sm:ml-4">
                        {task.id === "email-connection" ? (
                          // Special handling for email connection task
                          task.completed ? (
                            <Button variant="outline" size="sm" onClick={handleConnectClick} className="text-xs sm:text-sm">
                              View Settings
                            </Button>
                          ) : (
                            <Button variant="default" size="sm" onClick={handleConnectClick} className="text-xs sm:text-sm">
                              {task.action}
                            </Button>
                          )
                        ) : (
                          // Default handling for other tasks
                          task.href ? (
                            <Link href={task.href}>
                              <Button variant={task.completed ? "outline" : "default"} size="sm" className="text-xs sm:text-sm">
                                {task.action}
                              </Button>
                            </Link>
                          ) : (
                            <Button variant={task.completed ? "outline" : "default"} size="sm" className="text-xs sm:text-sm">
                              {task.action}
                            </Button>
                          )
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          {/* Show analytics below setup when setup is not complete */}
          {!isSetupComplete && (
            <div className="border-t pt-8 space-y-6">
              <div>
                <h2 className="text-2xl font-bold">Email Agent Analytics</h2>
                <p className="text-muted-foreground">Preview of key performance metrics (available after setup)</p>
              </div>
              
              {/* <EmailAnalytics /> */}
            </div>
          )}

          {/* Demo CTA at bottom */}
          <div className="mt-8 pt-6 border-t">
            <div className="text-center space-y-3">
              <p className="text-sm text-muted-foreground">
                Want to see how it works before setting up?
              </p>
              <Button variant="outline" className="gap-2">
                <Play className="h-4 w-4" />
                View Demo
              </Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="campaigns" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold">Email Campaigns</h2>
              <p className="text-muted-foreground text-sm sm:text-base">Manage your automated email campaigns from connected providers</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefreshCampaigns}
                disabled={loadingCampaigns}
                className="text-xs sm:text-sm"
              >
                {loadingCampaigns ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  'Refresh'
                )}
              </Button>
            </div>
          </div>

          {/* Loading State */}
          {loadingCampaigns && (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div className="h-5 bg-gray-200 rounded w-32"></div>
                      <div className="h-6 bg-gray-200 rounded w-16"></div>
                    </div>
                    <div className="h-4 bg-gray-200 rounded w-24 mb-3"></div>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="h-8 bg-gray-200 rounded"></div>
                      <div className="h-8 bg-gray-200 rounded"></div>
                      <div className="h-8 bg-gray-200 rounded"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Error State */}
          {campaignsError && !loadingCampaigns && (
            <Alert className="border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertTitle className="text-red-800">Error Loading Campaigns</AlertTitle>
              <AlertDescription className="text-red-700">
                {campaignsError}
                <Button
                  variant="outline"
                  size="sm"
                  className="ml-2"
                  onClick={handleRefreshCampaigns}
                >
                  Try Again
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {/* Empty State */}
          {!loadingCampaigns && !campaignsError && campaigns.length === 0 && (
            <div className="text-center py-12">
              <FolderOpen className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No campaigns found</h3>
              <p className="text-gray-500 mb-6 max-w-md mx-auto text-sm sm:text-base">
                Your campaigns from connected email providers will appear here. Make sure you have connected your email accounts in Settings.
              </p>
              <Button variant="outline" onClick={() => setActiveTab("settings")}>
                <Settings className="mr-2 h-4 w-4" />
                Go to Settings
              </Button>
            </div>
          )}

          {/* Campaigns List */}
          {!loadingCampaigns && !campaignsError && campaigns.length > 0 && (
            <div className="space-y-4">
              {/* Mobile-friendly campaign cards */}
              <div className="block sm:hidden space-y-4">
                {campaigns.map((campaign) => (
                  <Link key={campaign.id} href={`/agent/campaigns/${campaign.id}`} className="block">
                    <Card className="hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-3">
                          <h3 className="font-medium text-sm">{campaign.name}</h3>
                          <Badge className={`border-0 text-xs ${campaign.status === 'active'
                              ? 'bg-green-100 text-green-800 hover:bg-green-100'
                              : 'bg-amber-100 text-amber-800 hover:bg-amber-100'
                            }`}>
                            {campaign.status === 'active' ? 'Active' : 'Draft'}
                          </Badge>
                        </div>
                        {campaign.objectiveName ? (
                          <div className="flex items-center gap-1 mb-3">
                            <Circle className="h-3 w-3 text-gray-600" />
                            <span className="text-xs text-gray-600">{campaign.objectiveName}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 mb-3">
                            <AlertCircle className="h-3 w-3 text-amber-600" />
                            <span className="text-xs text-amber-600">No objective assigned</span>
                          </div>
                        )}
                        <div className="grid grid-cols-2 gap-4 text-center">
                          <div>
                            <p className="text-xs text-muted-foreground">Created</p>
                            <p className="text-sm font-medium">{new Date(campaign.created_at).toLocaleDateString()}</p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Updated</p>
                            <p className="text-sm font-medium">{new Date(campaign.updated_at).toLocaleDateString()}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>

              {/* Desktop table view */}
              <div className="hidden sm:block rounded-md border overflow-x-auto">
                <div className="grid grid-cols-12 bg-gray-50 py-3 px-4 text-sm font-medium text-gray-500 min-w-[800px]">
                  <div className="col-span-3">Name</div>
                  <div className="col-span-3">Objective</div>
                  <div className="col-span-1 text-center">Status</div>
                  <div className="col-span-2 text-center">Created</div>
                  <div className="col-span-2 text-center">Updated</div>
                  <div className="col-span-1 text-right">Actions</div>
                </div>

                <div className="divide-y min-w-[800px]">
                  {campaigns.map((campaign) => (
                    <div key={campaign.id} className="grid grid-cols-12 items-center py-4 px-4 hover:bg-gray-50 transition-colors">
                      <div className="col-span-3">
                        <Link href={`/agent/campaigns/${campaign.id}`} className="font-medium hover:text-blue-600">
                          {campaign.name}
                        </Link>
                      </div>
                      <div className="col-span-3 text-gray-600">
                        {campaign.objectiveName ? (
                          <div className="flex items-center gap-1">
                            <Circle className="h-3.5 w-3.5 text-gray-600" />
                            <span>{campaign.objectiveName}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                            <span className="text-amber-600">No objective assigned</span>
                          </div>
                        )}
                      </div>
                      <div className="col-span-1 text-center">
                        <Badge className={`border-0 ${campaign.status === 'active'
                            ? 'bg-green-100 text-green-800 hover:bg-green-100'
                            : 'bg-amber-100 text-amber-800 hover:bg-amber-100'
                          }`}>
                          {campaign.status === 'active' ? 'Active' : 'Draft'}
                        </Badge>
                      </div>
                      <div className="col-span-2 text-center text-sm">
                        {new Date(campaign.created_at).toLocaleDateString()}
                      </div>
                      <div className="col-span-2 text-center text-sm">
                        {new Date(campaign.updated_at).toLocaleDateString()}
                      </div>
                      <div className="col-span-1 flex justify-end">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link href={`/agent/campaigns/${campaign.id}`}>
                                View Details
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {campaign.assignedObjectiveId ? (
                              <>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setAssignObjectiveDialog({
                                      isOpen: true,
                                      campaignId: campaign.id,
                                      campaignName: campaign.name,
                                      currentObjectiveId: campaign.assignedObjectiveId
                                    });
                                    setSelectedObjectiveForAssignment(campaign.assignedObjectiveId?.toString() || "");
                                  }}
                                >
                                  <Target className="mr-2 h-4 w-4" /> Change Objective
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleRemoveObjective(campaign.id)}
                                  className="text-red-600"
                                >
                                  <X className="mr-2 h-4 w-4" /> Remove Objective
                                </DropdownMenuItem>
                              </>
                            ) : (
                              <DropdownMenuItem
                                onClick={() => {
                                  setAssignObjectiveDialog({
                                    isOpen: true,
                                    campaignId: campaign.id,
                                    campaignName: campaign.name,
                                    currentObjectiveId: null
                                  });
                                  setSelectedObjectiveForAssignment("");
                                }}
                              >
                                <Target className="mr-2 h-4 w-4" /> Assign Objective
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="inbox" className="space-y-4">
          <EmailInbox />
        </TabsContent>

        <TabsContent value="objectives" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold">Campaign Objectives</h2>
              <p className="text-muted-foreground text-sm sm:text-base">Define goals for your email campaigns</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <Link href="/agent/objectives/new">
                <Button className="bg-blue-600 hover:bg-blue-700 text-xs sm:text-sm w-full sm:w-auto">
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Create New Objective
                </Button>
              </Link>
            </div>
          </div>

          {/* Loading State */}
          {loadingObjectives && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader className="pb-2 space-y-2">
                    <div className="h-6 bg-gray-200 rounded w-20"></div>
                    <div className="h-5 bg-gray-200 rounded w-32"></div>
                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                  </CardHeader>
                  <CardContent className="pt-0 pb-3">
                    <div className="space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-full"></div>
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Error State */}
          {objectivesError && !loadingObjectives && (
            <Alert className="border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertTitle className="text-red-800">Error Loading Objectives</AlertTitle>
              <AlertDescription className="text-red-700">
                {objectivesError}
                <Button
                  variant="outline"
                  size="sm"
                  className="ml-2"
                  onClick={handleObjectivesNavigation}
                >
                  Try Again
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {/* Empty State */}
          {!loadingObjectives && !objectivesError && objectives.length === 0 && (
            <div className="text-center py-12">
              <Target className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No objectives yet</h3>
              <p className="text-gray-500 mb-6 max-w-md mx-auto text-sm sm:text-base">
                Create your first campaign objective to start guiding your email agent's responses.
              </p>
              <Link href="/agent/objectives/new">
                <Button className="bg-blue-600 hover:bg-blue-700">
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Create Your First Objective
                </Button>
              </Link>
            </div>
          )}

          {/* Objectives Grid */}
          {!loadingObjectives && !objectivesError && objectives.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {objectives.map(objective => (
                <Link
                  key={objective.id}
                  href={`/agent/objectives/${objective.id}`}
                  className="block"
                >
                  <Card className="border shadow-sm hover:shadow-md transition-shadow cursor-pointer h-full">
                    <CardHeader className="pb-2 space-y-2">
                      <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100 border-0 w-fit flex items-center gap-1">
                        <Target className="h-3 w-3" />
                        <span>Objective</span>
                      </Badge>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-sm sm:text-base">{objective.name}</CardTitle>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={(e) => e.preventDefault()}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem asChild>
                              <Link href={`/agent/objectives/${objective.id}`} onClick={(e) => e.stopPropagation()}>
                                <Cog className="mr-2 h-4 w-4" /> Edit Objective
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-red-600"
                              onClick={(e) => {
                                e.preventDefault();
                                handleDeleteObjective(objective.id);
                              }}
                            >
                              <Trash2 className="mr-2 h-4 w-4" /> Delete Objective
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                      {objective.description && (
                        <CardDescription className="line-clamp-2 text-xs sm:text-sm">{objective.description}</CardDescription>
                      )}
                    </CardHeader>
                    <CardContent className="pt-0 pb-3">
                      <div className="space-y-2 text-xs sm:text-sm">
                        {objective.instructions && (
                          <div className="flex items-start gap-2">
                            <div className="mt-0.5">
                              <FileText className="h-4 w-4 text-blue-600" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium">Instructions</p>
                              <p className="text-muted-foreground break-words line-clamp-3">{objective.instructions}</p>
                            </div>
                          </div>
                        )}
                        {objective.resources && objective.resources.length > 0 && (
                          <div className="flex items-start gap-2">
                            <div className="mt-0.5">
                              <MessageCircle className="h-4 w-4 text-blue-600" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium">Resources ({objective.resources.length})</p>
                              <div className="text-muted-foreground text-xs space-y-1">
                                {objective.resources.slice(0, 2).map((resource, index) => (
                                  <p key={index} className="line-clamp-2 break-words">
                                    {index + 1}. {resource}
                                  </p>
                                ))}
                                {objective.resources.length > 2 && (
                                  <p className="text-gray-400 italic">
                                    +{objective.resources.length - 2} more resource{objective.resources.length - 2 !== 1 ? 's' : ''}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                        <div className="flex items-start gap-2">
                          <div className="mt-0.5">
                            <FolderOpen className="h-4 w-4 text-blue-600" />
                          </div>
                          <div>
                            <p className="font-medium">Active Campaigns</p>
                            <p className="text-muted-foreground">{objective.campaignCount} {objective.campaignCount === 1 ? 'campaign' : 'campaigns'}</p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <EmailSettings />
        </TabsContent>
      </Tabs>

      {/* Objective Assignment Dialog */}
      <Dialog open={assignObjectiveDialog.isOpen} onOpenChange={(open) => {
        if (!open) {
          setAssignObjectiveDialog({
            isOpen: false,
            campaignId: null,
            campaignName: "",
            currentObjectiveId: null
          });
          setSelectedObjectiveForAssignment("");
        }
      }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {assignObjectiveDialog.currentObjectiveId ? 'Change' : 'Assign'} Campaign Objective
            </DialogTitle>
            <DialogDescription>
              {assignObjectiveDialog.currentObjectiveId
                ? `Change the objective for "${assignObjectiveDialog.campaignName}"`
                : `Assign an objective to "${assignObjectiveDialog.campaignName}" to guide the AI's responses.`
              }
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="objective-select">Select Objective</Label>
              <Select
                value={selectedObjectiveForAssignment}
                onValueChange={setSelectedObjectiveForAssignment}
              >
                <SelectTrigger id="objective-select">
                  <SelectValue placeholder="Choose an objective" />
                </SelectTrigger>
                <SelectContent>
                  {objectives.map((objective) => (
                    <SelectItem key={objective.id} value={objective.id}>
                      <div className="flex items-center gap-2">
                        <Target className="h-4 w-4" />
                        <span>{objective.name}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {objectives.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No objectives available.
                  <Link href="/agent/objectives/new" className="text-blue-600 hover:underline ml-1">
                    Create one first
                  </Link>
                </p>
              )}
            </div>

            {selectedObjectiveForAssignment && (
              <div className="p-3 bg-blue-50 rounded-md border border-blue-100">
                {(() => {
                  const selectedObj = objectives.find(obj => obj.id === selectedObjectiveForAssignment);
                  if (!selectedObj) return null;

                  return (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100 border-0">
                          <Target className="h-3 w-3 mr-1" />
                          Objective
                        </Badge>
                      </div>
                      <p className="text-sm font-medium">{selectedObj.name}</p>
                      {selectedObj.description && (
                        <p className="text-sm text-gray-600">{selectedObj.description}</p>
                      )}
                      {selectedObj.instructions && (
                        <div className="pt-2 border-t border-blue-200">
                          <p className="text-sm font-medium text-blue-800">Instructions</p>
                          <p className="text-sm text-blue-700">{selectedObj.instructions}</p>
                        </div>
                      )}
                      {selectedObj.resources && selectedObj.resources.length > 0 && (
                        <div className="pt-2 border-t border-blue-200">
                          <p className="text-sm font-medium text-blue-800">Resources ({selectedObj.resources.length})</p>
                          <div className="text-sm text-blue-700 space-y-1">
                            {selectedObj.resources.slice(0, 3).map((resource, index) => (
                              <p key={index} className="line-clamp-2">
                                {index + 1}. {resource}
                              </p>
                            ))}
                            {selectedObj.resources.length > 3 && (
                              <p className="text-blue-600 italic">
                                +{selectedObj.resources.length - 3} more resource{selectedObj.resources.length - 3 !== 1 ? 's' : ''}
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setAssignObjectiveDialog({
                  isOpen: false,
                  campaignId: null,
                  campaignName: "",
                  currentObjectiveId: null
                });
                setSelectedObjectiveForAssignment("");
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleAssignObjective}
              disabled={!selectedObjectiveForAssignment || isAssigningObjective}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isAssigningObjective ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {assignObjectiveDialog.currentObjectiveId ? 'Changing...' : 'Assigning...'}
                </>
              ) : (
                <>
                  <Target className="mr-2 h-4 w-4" />
                  {assignObjectiveDialog.currentObjectiveId ? 'Change Objective' : 'Assign Objective'}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Beta Access Modal */}
      <BetaAccessModal
        isOpen={showBetaModal}
        onClose={() => setShowBetaModal(false)}
        title="LocalAgent is currently in beta."
        subtitle="AI-powered email agent that helps you manage and respond to customer inquiries automatically."
        description="Get early access to our intelligent email automation system that learns from your business and provides personalized responses."
        actionText="Get Access"
        crispMessage="I want access to LocalAgent 🙏"
        onAction={() => {
          console.log('User requested access to LocalAgent beta');
        }}
      />
    </div>
  );
}                