"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { 
  ArrowLeft, 
  Target,
  Users,
  MessageSquare,
  Zap,
  Save,
  Trash2,
  ChevronDown,
  ChevronRight,
  FileText,
  Info,
  Plus,
  X
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/components/hooks/use-toast";
import { EmailAgentService, ReplyObjective } from "@/lib/api";
import Link from "next/link";

interface Objective {
  id: string;
  name: string;
  description: string;
  campaignCount: number;
  instructions?: string;
  resources?: string[];
}

export default function EditObjectivePage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const objectiveId = params?.id as string;
  
  const [objective, setObjective] = useState<Objective | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Add state for optional sections visibility
  const [showDescription, setShowDescription] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [showResources, setShowResources] = useState(false);
  
  // Function to add a new resource field
  const addResource = () => {
    if (!objective) return;
    setObjective(prev => ({
      ...prev!,
      resources: [...(prev!.resources || []), ""]
    }));
  };
  
  // Function to remove a resource field
  const removeResource = (index: number) => {
    if (!objective) return;
    setObjective(prev => ({
      ...prev!,
      resources: (prev!.resources || []).filter((_, i) => i !== index)
    }));
  };
  
  // Function to update a specific resource
  const updateResource = (index: number, value: string) => {
    if (!objective) return;
    setObjective(prev => ({
      ...prev!,
      resources: (prev!.resources || []).map((resource, i) => i === index ? value : resource)
    }));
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
  
  // Helper function to extract resources from objective data - now returns array
  const extractResourcesFromData = (data: any): string[] => {
    console.log('Extracting resources from data:', data);
    
    if (!data) return [""];
    
    // If data is already an object
    if (typeof data === 'object' && data !== null) {
      const resources = data.resources;
      if (Array.isArray(resources)) {
        return resources.length > 0 ? resources : [""];
      } else if (typeof resources === 'string' && resources.trim()) {
        // Handle legacy single string resources
        return [resources];
      }
      return [""];
    }
    
    // If data is a string, try to parse it
    if (typeof data === 'string') {
      try {
        const parsed = JSON.parse(data);
        const resources = parsed.resources;
        if (Array.isArray(resources)) {
          return resources.length > 0 ? resources : [""];
        } else if (typeof resources === 'string' && resources.trim()) {
          // Handle legacy single string resources
          return [resources];
        }
        return [""];
      } catch (error) {
        console.warn('Failed to parse data as JSON:', data, error);
        return [""];
      }
    }
    
    return [""];
  };
  
  // Load objective data
  useEffect(() => {
    const loadObjective = async () => {
      setIsLoading(true);
      setError(null);
      try {
        console.log('Loading objective with ID:', objectiveId);
        const response = await EmailAgentService.emailAgentObjectivesRetrieve(parseInt(objectiveId));
        console.log('API response for objective:', response);
        
        // Transform API data to match UI interface
        const transformedObjective: Objective = {
          id: response.id.toString(),
          name: response.name,
          description: extractDescriptionFromData(response.data) || "",
          campaignCount: 0, // TODO: Get actual campaign count from campaigns API
          instructions: extractInstructionsFromData(response.data) || "",
          resources: extractResourcesFromData(response.data)
        };
        
        console.log('Transformed objective for editing:', transformedObjective);
        setObjective(transformedObjective);
        
        // Show sections that have content
        setShowDescription(!!transformedObjective.description);
        setShowInstructions(!!transformedObjective.instructions);
        setShowResources(transformedObjective.resources?.some(resource => resource.trim()) || false);
      } catch (error) {
        console.error("Failed to load objective:", error);
        setError("Failed to load objective. Please try again.");
        toast({
          title: "Error",
          description: "Failed to load objective. Please try again.",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    if (objectiveId) {
      loadObjective();
    }
  }, [objectiveId, toast]);
  
  // Add effect to keep showing sections that have content
  useEffect(() => {
    if (objective) {
      setShowDescription(!!objective.description);
      setShowInstructions(!!objective.instructions);
      setShowResources(objective.resources?.some(resource => resource.trim()) || false);
    }
  }, [objective?.description, objective?.instructions, objective?.resources]);
  
  // Function to update objective
  const handleUpdateObjective = async () => {
    if (!objective) return;
    
    if (!objective.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Please fill in the required field (Name).",
        variant: "destructive"
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // Filter out empty resources and prepare data for API
      const filteredResources = (objective.resources || []).filter(resource => resource.trim());
      
      const objectiveData = {
        name: objective.name.trim()
      };

      console.log('Updating objective with data:', objectiveData);

      // Update objective via API using partial update
      const response = await EmailAgentService.emailAgentObjectivesPartialUpdate(parseInt(objective.id), objectiveData);
      
      console.log('Objective updated successfully:', response);
      console.log('Updated data field:', response.data);
      
      // Verify the update
      if (response.id) {
        console.log('Verifying update by fetching ID:', response.id);
        const verifyResponse = await EmailAgentService.emailAgentObjectivesRetrieve(response.id);
        console.log('Verification response:', verifyResponse);
      }
      
      toast({
        title: "Objective Updated",
        description: `"${objective.name}" has been successfully updated.`
      });
      
    } catch (error: any) {
      console.error("Failed to update objective - Full error:", error);
      
      // Better error logging
      if (error.body) {
        console.error("Error body:", error.body);
      }
      if (error.response) {
        console.error("Error response:", error.response);
      }
      if (error.status) {
        console.error("Error status:", error.status);
      }
      
      // More detailed error message
      let errorMessage = "Failed to update objective. ";
      if (error.body?.detail) {
        errorMessage += error.body.detail;
      } else if (error.body?.message) {
        errorMessage += error.body.message;
      } else if (error.message) {
        errorMessage += error.message;
      } else {
        errorMessage += "Please try again.";
      }
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  // Function to delete objective
  const handleDeleteObjective = async () => {
    if (!objective) return;
    
    setIsSubmitting(true);
    
    try {
      // Delete objective via API
      await EmailAgentService.emailAgentObjectivesDestroy(parseInt(objective.id));
      
      toast({
        title: "Objective Deleted",
        description: `"${objective.name}" has been successfully deleted.`
      });
      
      // Navigate back to objectives list
      router.push("/agent?tab=objectives");
    } catch (error) {
      console.error("Failed to delete objective:", error);
      toast({
        title: "Error",
        description: "Failed to delete objective. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  if (isLoading) {
    return (
      <div className="container mx-auto p-6 max-w-4xl flex items-center justify-center h-96">
        <div className="text-center">
          <svg className="animate-spin h-10 w-10 text-blue-600 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-gray-600">Loading objective...</p>
        </div>
      </div>
    );
  }
  
  if (error || !objective) {
    return (
      <div className="container mx-auto p-6 max-w-4xl">
        <div className="flex items-center mb-6">
          <Link href="/agent?tab=objectives" className="mr-4">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Error</h1>
            <p className="text-muted-foreground">{error || "Objective not found"}</p>
          </div>
        </div>
        
        <Card className="border shadow-sm p-6 text-center">
          <p className="mb-4 text-gray-600">The requested objective could not be found or loaded.</p>
          <Link href="/agent?tab=objectives">
            <Button>Return to Objectives</Button>
          </Link>
        </Card>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="flex items-center mb-6">
        <Link href="/agent?tab=objectives" className="mr-4">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Edit Objective</h1>
          <p className="text-muted-foreground">Update details for this campaign objective</p>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700">
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure you want to delete this objective?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the objective
                and any associated data.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction 
                className="bg-red-600 hover:bg-red-700"
                onClick={handleDeleteObjective}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      
      <Card className="border shadow-sm">
        <CardHeader className="border-b">
          <CardTitle>Objective Details</CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 gap-6">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input 
                id="name" 
                value={objective.name}
                onChange={(e) => setObjective({...objective, name: e.target.value})}
                placeholder="e.g., Customer Onboarding"
              />
            </div>
            
            {/* Optional Description Field - Collapsible */}
            <div className="border rounded-md">
              <button
                type="button"
                className="flex items-center justify-between w-full p-3 text-left"
                onClick={() => setShowDescription(!showDescription)}
              >
                <div className="flex items-center">
                  <Info className="h-4 w-4 mr-2 text-gray-500" />
                  <span className="font-medium">Description</span>
                  <span className="text-gray-400 text-xs ml-2">(optional)</span>
                </div>
                {showDescription ? (
                  <ChevronDown className="h-4 w-4 text-gray-500" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-gray-500" />
                )}
              </button>
              {showDescription && (
                <div className="p-3 pt-0">
                  <Textarea 
                    id="description" 
                    value={objective.description}
                    onChange={(e) => setObjective({...objective, description: e.target.value})}
                    placeholder="Briefly describe this objective"
                    className="h-20 mt-2"
                  />
                </div>
              )}
            </div>
            
            {/* Optional Instructions Field - Collapsible */}
            <div className="border rounded-md">
              <button
                type="button"
                className="flex items-center justify-between w-full p-3 text-left"
                onClick={() => setShowInstructions(!showInstructions)}
              >
                <div className="flex items-center">
                  <FileText className="h-4 w-4 mr-2 text-gray-500" />
                  <span className="font-medium">Instructions</span>
                  <span className="text-gray-400 text-xs ml-2">(optional)</span>
                </div>
                {showInstructions ? (
                  <ChevronDown className="h-4 w-4 text-gray-500" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-gray-500" />
                )}
              </button>
              {showInstructions && (
                <div className="p-3 pt-0">
                  <Textarea 
                    id="instructions" 
                    value={objective.instructions || ""}
                    onChange={(e) => setObjective({...objective, instructions: e.target.value})}
                    placeholder="Provide instructions for campaigns with this objective"
                    className="h-20 mt-2"
                  />
                </div>
              )}
            </div>
            
            {/* Optional Resources Field - Collapsible - Now with multiple fields */}
            <div className="border rounded-md">
              <button
                type="button"
                className="flex items-center justify-between w-full p-3 text-left"
                onClick={() => setShowResources(!showResources)}
              >
                <div className="flex items-center">
                  <MessageSquare className="h-4 w-4 mr-2 text-gray-500" />
                  <span className="font-medium">Resources</span>
                  <span className="text-gray-400 text-xs ml-2">(optional)</span>
                </div>
                {showResources ? (
                  <ChevronDown className="h-4 w-4 text-gray-500" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-gray-500" />
                )}
              </button>
              {showResources && (
                <div className="p-3 pt-0">
                  <p className="text-xs text-gray-500 mb-3">Add reference materials or conversation examples</p>
                  <div className="space-y-3">
                    {(objective.resources || [""]).map((resource, index) => (
                      <div key={index} className="flex gap-2">
                        <Textarea
                          value={resource}
                          onChange={(e) => updateResource(index, e.target.value)}
                          placeholder={`Resource ${index + 1} - Add conversation text, links, or reference material...`}
                          className="flex-1 min-h-[60px] text-sm"
                        />
                        {(objective.resources || [""]).length > 1 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => removeResource(index)}
                            className="h-[60px] w-10 flex-shrink-0"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addResource}
                      className="w-full mt-2"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Another Resource
                    </Button>
                  </div>
                </div>
              )}
            </div>
            
            {objective.campaignCount > 0 && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-md">
                <p className="text-amber-800 text-sm flex items-center">
                  <Target className="h-4 w-4 mr-2" />
                  This objective is used by {objective.campaignCount} {objective.campaignCount === 1 ? 'campaign' : 'campaigns'}.
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      
      <div className="flex justify-end mt-6 space-x-4">
        <Button variant="outline" onClick={() => router.push("/agent?tab=objectives")}>
          Cancel
        </Button>
        <Button 
          className="bg-blue-600 hover:bg-blue-700"
          onClick={handleUpdateObjective}
          disabled={!objective.name || isSubmitting}
        >
          {isSubmitting ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Changes
            </>
          )}
        </Button>
      </div>
    </div>
  );
}  