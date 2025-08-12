"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, 
  Target, 
  AlertCircle,
  MoreHorizontal,
  Clock,
  RefreshCw,
  Loader2,
  X,
  UserPlus,
  Sparkles,
  MessageCircle,
  Circle
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  EmailAgentService, 
  EmailCampaign, 
  ReplyObjective,
  PaginatedReplyObjectiveList,
  EmailCampaignObjectiveAssignRequest,
  EmailCampaignObjectiveRemoveRequest
} from "@/lib/api";
import { useToast } from "@/components/hooks/use-toast";

// Extend the API types with UI-specific fields
interface UICampaign extends EmailCampaign {
  status: string;
  objectiveName?: string;
  objectiveCategory?: string;
  objectiveGoal?: string;
  objectiveInstructions?: string;
  // The default_objective field is now available in EmailCampaign API response
  assignedObjectiveId?: number | null;
}

interface UIObjective extends Omit<ReplyObjective, 'id'> {
  id: string; // Convert to string for UI consistency
  description: string; // Extracted from data field
  category: string;
  goal: string;
  instructions?: string;
  resources?: string;
}

export default function CampaignDetailPage() {
  const router = useRouter();
  const params = useParams();
  const campaignId = params?.id as string;
  const { toast } = useToast();
  
  // State management with proper typing
  const [campaign, setCampaign] = useState<UICampaign | null>(null);
  const [objectives, setObjectives] = useState<UIObjective[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingObjectives, setLoadingObjectives] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Objective assignment dialog state
  const [assignObjectiveDialog, setAssignObjectiveDialog] = useState<{
    isOpen: boolean;
    currentObjectiveId: number | null | undefined;
  }>({
    isOpen: false,
    currentObjectiveId: null
  });
  const [selectedObjectiveForAssignment, setSelectedObjectiveForAssignment] = useState<string>("");
  const [isAssigningObjective, setIsAssigningObjective] = useState(false);

  // Helper functions for extracting data from objective data field
  const extractDataFromObjective = (data: any, field: string): string => {
    if (!data) return "";
    
    if (typeof data === 'object' && data !== null) {
      return data[field] || "";
    }
    
    if (typeof data === 'string') {
      try {
        const parsed = JSON.parse(data);
        return parsed[field] || "";
      } catch (error) {
        return "";
      }
    }
    
    return "";
  };

  // Function to fetch campaign data
  const fetchCampaign = async () => {
    setLoading(true);
    setError(null);
    try {
      const response: EmailCampaign = await EmailAgentService.emailAgentCampaignsRetrieve(parseInt(campaignId));
      
      // Transform API data to UI format and extract objective information from default_objective
      let objectiveName = "";
      let objectiveCategory = "";
      let objectiveGoal = "";
      let objectiveInstructions = "";
      let assignedObjectiveId = null;
      let status = "draft";

      if (response.default_objective) {
        objectiveName = response.default_objective.name || "";
        objectiveCategory = extractDataFromObjective(response.default_objective.data, 'category') || "engagement";
        objectiveGoal = extractDataFromObjective(response.default_objective.data, 'goal') || "No goal specified";
        objectiveInstructions = extractDataFromObjective(response.default_objective.data, 'instructions') || "";
        assignedObjectiveId = response.default_objective.id;
        status = "active"; // Campaign is active if it has an objective
      }

      const transformedCampaign: UICampaign = {
        ...response,
        status,
        objectiveName,
        objectiveCategory,
        objectiveGoal,
        objectiveInstructions,
        assignedObjectiveId
      };
      
      setCampaign(transformedCampaign);
    } catch (error) {
      console.error('Failed to fetch campaign:', error);
      setError('Failed to load campaign details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Function to fetch objectives
  const fetchObjectives = async () => {
    setLoadingObjectives(true);
    try {
      const response: PaginatedReplyObjectiveList = await EmailAgentService.emailAgentObjectivesList();
      const apiObjectives = response.results || [];
      
      // Transform API data to UI format
      const transformedObjectives: UIObjective[] = apiObjectives.map((obj: ReplyObjective) => ({
        ...obj,
        id: obj.id.toString(),
        description: extractDataFromObjective(obj.data, 'description'),
        category: extractDataFromObjective(obj.data, 'category') || "engagement",
        goal: extractDataFromObjective(obj.data, 'goal') || "No goal specified",
        instructions: extractDataFromObjective(obj.data, 'instructions'),
        resources: extractDataFromObjective(obj.data, 'resources')
      }));
      
      setObjectives(transformedObjectives);
    } catch (error) {
      console.error('Failed to fetch objectives:', error);
    } finally {
      setLoadingObjectives(false);
    }
  };

  // Function to assign objective to campaign
  const handleAssignObjective = async () => {
    if (!selectedObjectiveForAssignment) return;
    
    setIsAssigningObjective(true);
    try {
      const objectiveId = parseInt(selectedObjectiveForAssignment);
      
      // Use the new service with the correct payload structure
      const response: EmailCampaign = await EmailAgentService.emailCampaignAssignObjective({
        campaign_id: parseInt(campaignId),
        objective_id: objectiveId,
      });
      
      // Update local state
      const selectedObj = objectives.find(obj => obj.id === selectedObjectiveForAssignment);
      
      if (selectedObj && campaign) {
        const updatedCampaign: UICampaign = {
          ...campaign,
          assignedObjectiveId: objectiveId,
          objectiveName: selectedObj.name,
          objectiveCategory: selectedObj.category,
          objectiveGoal: selectedObj.goal,
          objectiveInstructions: selectedObj.instructions,
          status: "active"
        };
        
        setCampaign(updatedCampaign);
      }
      
      toast({
        title: "Objective Assigned",
        description: `Successfully assigned objective to ${campaign?.name}.`
      });
      
      setAssignObjectiveDialog({ isOpen: false, currentObjectiveId: null });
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
  const handleRemoveObjective = async () => {
    try {
      // Use the new service with the correct payload structure
      await EmailAgentService.emailCampaignRemoveObjective({
        campaign_id: parseInt(campaignId)
      });
      
      if (campaign) {
        const updatedCampaign: UICampaign = {
          ...campaign,
          assignedObjectiveId: null,
          objectiveName: undefined,
          objectiveCategory: undefined,
          objectiveGoal: undefined,
          objectiveInstructions: undefined,
          status: "draft"
        };
        
        setCampaign(updatedCampaign);
      }
      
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

  // Function to get category icon
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "engagement":
        return <UserPlus className="h-4 w-4" />;
      case "retention":
        return <Sparkles className="h-4 w-4" />;
      case "feedback":
        return <MessageCircle className="h-4 w-4" />;
      default:
        return <Circle className="h-4 w-4" />;
    }
  };

  // Function to get category label
  const getCategoryLabel = (category: string) => {
    switch (category) {
      case "engagement":
        return "Engagement";
      case "retention":
        return "Re-engagement";
      case "feedback":
        return "Feedback";
      default:
        return category.charAt(0).toUpperCase() + category.slice(1);
    }
  };

  // Function to get category styling
  const getCategoryColor = (category: string) => {
    switch (category) {
      case "engagement":
        return "bg-blue-100 text-blue-800 hover:bg-blue-100";
      case "retention":
        return "bg-purple-100 text-purple-800 hover:bg-purple-100";
      case "feedback":
        return "bg-green-100 text-green-800 hover:bg-green-100";
      default:
        return "bg-gray-100 text-gray-800 hover:bg-gray-100";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "draft":
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-100 border-0">Draft</Badge>;
      case "active":
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100 border-0">Active</Badge>;
      default:
        return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-100 border-0">{status}</Badge>;
    }
  };

  // Load data on component mount
  useEffect(() => {
    if (campaignId) {
      fetchCampaign();
      fetchObjectives();
    }
  }, [campaignId]);

  // Loading state
  if (loading) {
    return (
      <div className="container max-w-6xl mx-auto p-6 flex items-center justify-center h-64">
        <Loader2 className="h-6 w-6 text-blue-600 animate-spin mr-2" />
        <span>Loading campaign details...</span>
      </div>
    );
  }

  // Error state
  if (error || !campaign) {
    return (
      <div className="container max-w-6xl mx-auto p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            {error || "Campaign not found."} 
            <Link href="/agent?tab=campaigns" className="underline ml-2">Return to campaigns</Link>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container max-w-6xl mx-auto p-6">
      <div className="flex items-center mb-6">
        <Button variant="ghost" className="gap-1" onClick={() => router.push("/agent?tab=campaigns")}>
          <ArrowLeft className="h-4 w-4" />
          Back to Campaigns
        </Button>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Sidebar */}
        <div className="col-span-1">
          <Card className="border shadow-sm mb-6">
            <CardHeader className="pb-3">
              <div className="flex justify-between items-start">
                {getStatusBadge(campaign.status)}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {campaign.assignedObjectiveId ? (
                      <>
                        <DropdownMenuItem
                          onClick={() => {
                            setAssignObjectiveDialog({
                              isOpen: true,
                              currentObjectiveId: campaign.assignedObjectiveId
                            });
                            setSelectedObjectiveForAssignment(campaign.assignedObjectiveId?.toString() || "");
                          }}
                        >
                          <Target className="mr-2 h-4 w-4" /> Change Objective
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={handleRemoveObjective}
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
                            currentObjectiveId: null
                          });
                          setSelectedObjectiveForAssignment("");
                        }}
                      >
                        <Target className="mr-2 h-4 w-4" /> Assign Objective
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => {
                        fetchCampaign();
                        fetchObjectives();
                      }}
                    >
                      <RefreshCw className="mr-2 h-4 w-4" /> Refresh
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              <CardTitle>{campaign.name}</CardTitle>
              <CardDescription>Campaign ID: {campaign.provider_id}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Campaign Objective */}
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-1">Campaign Objective</h3>
                  {campaign.objectiveName ? (
                    <div className="p-3 rounded-md bg-blue-50 border border-blue-100">
                      <div className="flex items-start gap-2">
                        <Target className="h-4 w-4 text-blue-600 mt-0.5" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-medium">{campaign.objectiveName}</p>
                            {campaign.objectiveCategory && (
                              <Badge className={`${getCategoryColor(campaign.objectiveCategory)} border-0 text-xs`}>
                                {getCategoryLabel(campaign.objectiveCategory)}
                              </Badge>
                            )}
                          </div>
                          {campaign.objectiveGoal && (
                            <p className="text-sm text-gray-600 mt-1">{campaign.objectiveGoal}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-md bg-amber-50 border border-amber-100">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5" />
                        <div>
                          <p className="font-medium text-amber-800">No objective assigned</p>
                          <p className="text-sm text-amber-700 mt-1">
                            Assign an objective to guide the AI's responses for this campaign.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                
                {/* Campaign Details */}
                <div className="pt-2">
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Campaign Details</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Created</span>
                      <span>{new Date(campaign.created_at).toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Updated</span>
                      <span>{new Date(campaign.updated_at).toLocaleDateString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Status</span>
                      <span className="capitalize">{campaign.status}</span>
                    </div>
                  </div>
                </div>

                {/* Objective Instructions */}
                {campaign.objectiveInstructions && (
                  <div className="pt-2">
                    <h3 className="text-sm font-medium text-gray-500 mb-2">AI Instructions</h3>
                    <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-md">
                      {campaign.objectiveInstructions}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          {!campaign.assignedObjectiveId && (
            <Card className="border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="pb-4">
                <Button 
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  onClick={() => {
                    setAssignObjectiveDialog({
                      isOpen: true,
                      currentObjectiveId: null
                    });
                    setSelectedObjectiveForAssignment("");
                  }}
                >
                  <Target className="mr-2 h-4 w-4" />
                  Assign Objective
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Main Content */}
        <div className="col-span-2">
          <Card className="border shadow-sm">
            <CardHeader>
              <CardTitle>Campaign Overview</CardTitle>
              <CardDescription>
                View and manage your campaign details and objective assignment.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Status Information */}
              <div>
                <h3 className="text-lg font-medium mb-3">Campaign Status</h3>
                {campaign.status === "draft" && (
                  <Alert className="bg-amber-50 border-amber-200">
                    <AlertCircle className="h-4 w-4 text-amber-500" />
                    <AlertDescription className="text-amber-700">
                      This campaign is in draft status. Assign an objective to activate it for AI-powered email responses.
                    </AlertDescription>
                  </Alert>
                )}
                
                {campaign.status === "active" && (
                  <Alert className="bg-green-50 border-green-200">
                    <Target className="h-4 w-4 text-green-500" />
                    <AlertDescription className="text-green-700">
                      This campaign is active and ready to process emails using the assigned objective.
                    </AlertDescription>
                  </Alert>
                )}
              </div>

              {/* Campaign Information */}
              <div>
                <h3 className="text-lg font-medium mb-3">Campaign Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-gray-50 rounded-md">
                    <p className="text-sm text-gray-500 mb-1">Campaign Name</p>
                    <p className="font-medium">{campaign.name}</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-md">
                    <p className="text-sm text-gray-500 mb-1">Provider ID</p>
                    <p className="font-medium font-mono text-sm">{campaign.provider_id}</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-md">
                    <p className="text-sm text-gray-500 mb-1">Campaign Status</p>
                    <div className="flex items-center gap-2">
                      {getStatusBadge(campaign.status)}
                      {campaign.is_active !== undefined && (
                        <span className="text-sm text-gray-600">
                          ({campaign.is_active ? 'Active' : 'Inactive'} in provider)
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-md">
                    <p className="text-sm text-gray-500 mb-1">Provider</p>
                    <p className="font-medium capitalize">{campaign.provider || 'Not specified'}</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-md">
                    <p className="text-sm text-gray-500 mb-1">Created Date</p>
                    <p className="font-medium">{new Date(campaign.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}</p>
                  </div>
                  <div className="p-4 bg-gray-50 rounded-md">
                    <p className="text-sm text-gray-500 mb-1">Last Updated</p>
                    <p className="font-medium">{new Date(campaign.updated_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}</p>
                  </div>
                  {campaign.daily_limit && (
                    <div className="p-4 bg-gray-50 rounded-md">
                      <p className="text-sm text-gray-500 mb-1">Daily Limit</p>
                      <p className="font-medium">{campaign.daily_limit} emails/day</p>
                    </div>
                  )}
                  {campaign.is_evergreen !== undefined && (
                    <div className="p-4 bg-gray-50 rounded-md">
                      <p className="text-sm text-gray-500 mb-1">Campaign Type</p>
                      <p className="font-medium">{campaign.is_evergreen ? 'Evergreen' : 'One-time'}</p>
                    </div>
                  )}
                  {campaign.last_synced_at && (
                    <div className="p-4 bg-gray-50 rounded-md">
                      <p className="text-sm text-gray-500 mb-1">Last Synced</p>
                      <p className="font-medium">{new Date(campaign.last_synced_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Objective Details */}
              {campaign.objectiveName && (
                <div>
                  <h3 className="text-lg font-medium mb-3">Assigned Objective Details</h3>
                  <div className="p-6 bg-blue-50 rounded-lg border border-blue-100">
                    <div className="flex items-start gap-3 mb-4">
                      {campaign.objectiveCategory && getCategoryIcon(campaign.objectiveCategory)}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-semibold text-lg">{campaign.objectiveName}</h4>
                          {campaign.objectiveCategory && (
                            <Badge className={`${getCategoryColor(campaign.objectiveCategory)} border-0`}>
                              {getCategoryLabel(campaign.objectiveCategory)}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      {campaign.objectiveGoal && (
                        <div className="p-4 bg-white rounded-md border border-blue-200">
                          <h5 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
                            <Target className="h-4 w-4" />
                            Objective Goal
                          </h5>
                          <p className="text-gray-700">{campaign.objectiveGoal}</p>
                        </div>
                      )}
                      
                      {campaign.objectiveInstructions && (
                        <div className="p-4 bg-white rounded-md border border-blue-200">
                          <h5 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
                            <MessageCircle className="h-4 w-4" />
                            AI Instructions
                          </h5>
                          <p className="text-gray-700 whitespace-pre-wrap">{campaign.objectiveInstructions}</p>
                        </div>
                      )}
                      
                      <div className="flex justify-end pt-2 border-t border-blue-200">
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setAssignObjectiveDialog({
                                isOpen: true,
                                currentObjectiveId: campaign.assignedObjectiveId
                              });
                              setSelectedObjectiveForAssignment(campaign.assignedObjectiveId?.toString() || "");
                            }}
                            className="text-blue-700 border-blue-300 hover:bg-blue-100"
                          >
                            <Target className="mr-2 h-4 w-4" />
                            Change Objective
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleRemoveObjective}
                            className="text-red-600 border-red-300 hover:bg-red-50"
                          >
                            <X className="mr-2 h-4 w-4" />
                            Remove Objective
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              
              {/* No Objective Assigned */}
              {!campaign.objectiveName && (
                <div>
                  <h3 className="text-lg font-medium mb-3">Campaign Objective</h3>
                  <div className="p-6 bg-amber-50 rounded-lg border border-amber-200">
                    <div className="flex items-start gap-3 mb-4">
                      <AlertCircle className="h-6 w-6 text-amber-600 mt-0.5" />
                      <div className="flex-1">
                        <h4 className="font-semibold text-amber-900 mb-2">No Objective Assigned</h4>
                        <p className="text-amber-800 mb-4">
                          This campaign doesn't have an objective assigned yet. Assign an objective to guide the AI's responses and activate the campaign for automatic email processing.
                        </p>
                        <Button
                          onClick={() => {
                            setAssignObjectiveDialog({
                              isOpen: true,
                              currentObjectiveId: null
                            });
                            setSelectedObjectiveForAssignment("");
                          }}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          <Target className="mr-2 h-4 w-4" />
                          Assign Objective Now
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Objective Assignment Dialog */}
      <Dialog open={assignObjectiveDialog.isOpen} onOpenChange={(open) => {
        if (!open) {
          setAssignObjectiveDialog({ isOpen: false, currentObjectiveId: null });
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
                ? `Change the objective for "${campaign.name}"`
                : `Assign an objective to "${campaign.name}" to guide the AI's responses.`
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="objective-select">Select Objective</Label>
              {loadingObjectives ? (
                <div className="flex items-center justify-center py-4">
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  <span className="text-sm text-gray-500">Loading objectives...</span>
                </div>
              ) : (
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
                          {getCategoryIcon(objective.category)}
                          <span>{objective.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {objectives.length === 0 && !loadingObjectives && (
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
                        <Badge className={`${getCategoryColor(selectedObj.category)} border-0`}>
                          {getCategoryLabel(selectedObj.category)}
                        </Badge>
                      </div>
                      <p className="text-sm font-medium">{selectedObj.name}</p>
                      {selectedObj.description && (
                        <p className="text-sm text-gray-600">{selectedObj.description}</p>
                      )}
                      <div className="pt-2 border-t border-blue-200">
                        <p className="text-sm font-medium text-blue-800">Goal</p>
                        <p className="text-sm text-blue-700">{selectedObj.goal}</p>
                      </div>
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
                setAssignObjectiveDialog({ isOpen: false, currentObjectiveId: null });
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
    </div>
  );
}  