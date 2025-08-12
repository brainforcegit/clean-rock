"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  ArrowLeft, 
  Target,
  Users,
  MessageSquare,
  Zap,
  Save,
  ChevronDown,
  ChevronRight,
  FileText,
  Info,
  Plus,
  X
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/hooks/use-toast";
import { EmailAgentService, ReplyObjective } from "@/lib/api";
import Link from "next/link";

export default function NewObjectivePage() {
  const router = useRouter();
  const { toast } = useToast();
  
  const [objective, setObjective] = useState({
    name: "",
    description: "",
    instructions: "",
    resources: [""] // Changed to array
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Add state for optional sections visibility
  const [showDescription, setShowDescription] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [showResources, setShowResources] = useState(false);
  
  // Function to add a new resource field
  const addResource = () => {
    setObjective(prev => ({
      ...prev,
      resources: [...prev.resources, ""]
    }));
  };
  
  // Function to remove a resource field
  const removeResource = (index: number) => {
    setObjective(prev => ({
      ...prev,
      resources: prev.resources.filter((_, i) => i !== index)
    }));
  };
  
  // Function to update a specific resource
  const updateResource = (index: number, value: string) => {
    setObjective(prev => ({
      ...prev,
      resources: prev.resources.map((resource, i) => i === index ? value : resource)
    }));
  };
  
  // Function to create objective
  const handleCreateObjective = async () => {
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
      const filteredResources = objective.resources.filter(resource => resource.trim());
      
      const objectiveData = {
        name: objective.name.trim()
      };

      console.log('Creating objective with data:', objectiveData);

      // Create objective via API
      const response = await EmailAgentService.emailAgentObjectivesCreate(objectiveData);
      
      console.log('Objective created successfully:', response);
      console.log('Response ID:', response.id);
      console.log('Response data field:', response.data);
      
      // Verify the objective was created by fetching it
      if (response.id) {
        console.log('Verifying objective creation by fetching ID:', response.id);
        const verifyResponse = await EmailAgentService.emailAgentObjectivesRetrieve(response.id);
        console.log('Verification response:', verifyResponse);
      }
      
      toast({
        title: "Objective Created",
        description: `"${objective.name}" has been successfully created with ID: ${response.id}`
      });
      
      // Remove the redirect - let users stay on this page
      // setTimeout(() => {
      //   router.push("/agent?tab=objectives");
      // }, 500);
      
    } catch (error: any) {
      console.error("Failed to create objective - Full error:", error);
      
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
      let errorMessage = "Failed to create objective. ";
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
  
  // Add effect to show sections that have content
  useEffect(() => {
    setShowDescription(!!objective.description);
    setShowInstructions(!!objective.instructions);
    setShowResources(objective.resources.some(resource => resource.trim()));
  }, [objective.description, objective.instructions, objective.resources]);
  
  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="flex items-center mb-6">
        <Link href="/agent?tab=objectives" className="mr-4">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Create New Objective</h1>
          <p className="text-muted-foreground">Define a goal for your email campaigns</p>
        </div>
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
                    value={objective.instructions}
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
                    {objective.resources.map((resource, index) => (
                      <div key={index} className="flex gap-2">
                        <Textarea
                          value={resource}
                          onChange={(e) => updateResource(index, e.target.value)}
                          placeholder={`Resource ${index + 1} - Add conversation text, links, or reference material...`}
                          className="flex-1 min-h-[60px] text-sm"
                        />
                        {objective.resources.length > 1 && (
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
          </div>
        </CardContent>
      </Card>
      
      <div className="flex justify-end mt-6 space-x-4">
        <Button variant="outline" onClick={() => router.push("/agent?tab=objectives")}>
          Cancel
        </Button>
        <Button 
          className="bg-blue-600 hover:bg-blue-700"
          onClick={handleCreateObjective}
          disabled={!objective.name || isSubmitting}
        >
          {isSubmitting ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Creating...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Create Objective
            </>
          )}
        </Button>
      </div>
    </div>
  );
}    