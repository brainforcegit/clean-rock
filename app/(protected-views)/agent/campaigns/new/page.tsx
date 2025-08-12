"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { 
  ArrowLeft, 
  Target, 
  Mail, 
  Calendar, 
  Users, 
  Settings,
  FileText,
  ChevronRight,
  Info,
  Send,
  Save
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";

interface Objective {
  id: string;
  name: string;
  description: string;
  category: string;
  campaignCount: number;
  goal: string;
  instructions?: string;
  conversions?: number;
  conversionTarget?: number;
}

export default function NewCampaign() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const objectiveId = searchParams.get('objective');
  
  const [activeTab, setActiveTab] = useState("details");
  const [objectives, setObjectives] = useState<Objective[]>([
    {
      id: "obj-1",
      name: "Customer Onboarding",
      description: "Welcome new customers and guide them through initial setup",
      category: "engagement",
      campaignCount: 3,
      goal: "Increase product adoption by 20%"
    },
    {
      id: "obj-2",
      name: "Product Feedback",
      description: "Collect feedback from customers who recently purchased our products",
      category: "feedback",
      campaignCount: 1,
      goal: "Gather feedback from at least 40% of new customers"
    },
    {
      id: "obj-3",
      name: "Re-engagement",
      description: "Re-engage customers who haven't interacted with our service in 60+ days",
      category: "retention",
      campaignCount: 2,
      goal: "Regain 15% of dormant customers"
    },
    {
      id: "obj-4",
      name: "Product Announcement",
      description: "Announce new product features and updates to existing customers",
      category: "promotion",
      campaignCount: 1,
      goal: "Achieve 50% open rate and 10% click-through rate"
    }
  ]);
  
  const [campaign, setCampaign] = useState({
    name: "",
    description: "",
    objective: objectiveId || "",
    audience: "",
    emailContent: "",
    sendingSchedule: "immediate",
    additionalInstructions: "",
    status: "draft"
  });
  
  // Find the selected objective
  const selectedObjective = objectives.find(obj => obj.id === campaign.objective) || null;
  
  // Go to next tab
  const goToNextTab = () => {
    if (activeTab === "details") setActiveTab("audience");
    else if (activeTab === "audience") setActiveTab("content");
    else if (activeTab === "content") setActiveTab("schedule");
  };
  
  // Go to previous tab
  const goToPreviousTab = () => {
    if (activeTab === "schedule") setActiveTab("content");
    else if (activeTab === "content") setActiveTab("audience");
    else if (activeTab === "audience") setActiveTab("details");
  };
  
  // Submit campaign
  const submitCampaign = () => {
    console.log("Campaign submitted:", campaign);
    router.push("/agent");
  };
  
  // Check if current tab is valid
  const isCurrentTabValid = () => {
    if (activeTab === "details") {
      return campaign.name.trim() !== "" && campaign.objective !== "";
    } else if (activeTab === "audience") {
      return campaign.audience.trim() !== "";
    } else if (activeTab === "content") {
      return campaign.emailContent.trim() !== "";
    }
    return true;
  };
  
  // Save as draft
  const saveAsDraft = () => {
    console.log("Campaign saved as draft:", campaign);
    router.push("/agent");
  };
  
  return (
    <div className="container max-w-6xl mx-auto p-6">
      <div className="flex items-center mb-2">
        <Button variant="ghost" className="gap-1" onClick={() => router.push("/agent")}>
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </Button>
      </div>
      
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Mail className="h-7 w-7 text-blue-600" />
            Create New Campaign
          </h1>
          <p className="text-muted-foreground">Set up a new email campaign with a clear objective</p>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" onClick={saveAsDraft}>
            <Save className="mr-2 h-4 w-4" />
            Save as Draft
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="col-span-1">
          <div className="sticky top-6">
            <Card>
              <CardHeader>
                <CardTitle>Campaign Setup</CardTitle>
                <CardDescription>Complete these steps to create your campaign</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="space-y-1">
                  <button 
                    className={`w-full flex items-center gap-3 p-4 text-left transition-colors ${
                      activeTab === "details" ? "bg-blue-50 border-l-4 border-blue-600" : "hover:bg-gray-50"
                    }`}
                    onClick={() => setActiveTab("details")}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      activeTab === "details" ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-600"
                    }`}>
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-medium">1. Campaign Details</p>
                      <p className="text-xs text-muted-foreground">Name and objective</p>
                    </div>
                  </button>
                  
                  <button 
                    className={`w-full flex items-center gap-3 p-4 text-left transition-colors ${
                      activeTab === "audience" ? "bg-blue-50 border-l-4 border-blue-600" : "hover:bg-gray-50"
                    }`}
                    onClick={() => setActiveTab("audience")}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      activeTab === "audience" ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-600"
                    }`}>
                      <Users className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-medium">2. Target Audience</p>
                      <p className="text-xs text-muted-foreground">Who will receive emails</p>
                    </div>
                  </button>
                  
                  <button 
                    className={`w-full flex items-center gap-3 p-4 text-left transition-colors ${
                      activeTab === "content" ? "bg-blue-50 border-l-4 border-blue-600" : "hover:bg-gray-50"
                    }`}
                    onClick={() => setActiveTab("content")}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      activeTab === "content" ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-600"
                    }`}>
                      <Mail className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-medium">3. Email Content</p>
                      <p className="text-xs text-muted-foreground">Message and design</p>
                    </div>
                  </button>
                  
                  <button 
                    className={`w-full flex items-center gap-3 p-4 text-left transition-colors ${
                      activeTab === "schedule" ? "bg-blue-50 border-l-4 border-blue-600" : "hover:bg-gray-50"
                    }`}
                    onClick={() => setActiveTab("schedule")}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                      activeTab === "schedule" ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-600"
                    }`}>
                      <Calendar className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="font-medium">4. Sending Schedule</p>
                      <p className="text-xs text-muted-foreground">When to send</p>
                    </div>
                  </button>
                </div>
              </CardContent>
            </Card>
            
            {selectedObjective && (
              <Card className="mt-4">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Target className="h-5 w-5 text-blue-500" />
                    Selected Objective
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <p className="font-medium">{selectedObjective.name}</p>
                    <p className="text-sm text-muted-foreground">{selectedObjective.description}</p>
                    <div className="mt-2 pt-2 border-t">
                      <p className="text-sm font-medium">Goal</p>
                      <p className="text-sm text-muted-foreground">{selectedObjective.goal}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
        
        <div className="col-span-2">
          <Card className="border shadow-sm">
            <CardContent className="pt-6">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsContent value="details">
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-semibold mb-1">Campaign Details</h2>
                      <p className="text-muted-foreground text-sm">
                        Give your campaign a name and select its objective
                      </p>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="campaign-name">Campaign Name</Label>
                        <Input 
                          id="campaign-name" 
                          placeholder="e.g., Welcome Series for New Customers"
                          value={campaign.name}
                          onChange={(e) => setCampaign({...campaign, name: e.target.value})}
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="campaign-description">Description</Label>
                        <Textarea 
                          id="campaign-description" 
                          placeholder="Briefly describe the purpose of this campaign"
                          value={campaign.description}
                          onChange={(e) => setCampaign({...campaign, description: e.target.value})}
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="campaign-objective">Campaign Objective</Label>
                        <Select 
                          value={campaign.objective}
                          onValueChange={(value) => {
                            setCampaign({...campaign, objective: value});
                            // Auto-fill instructions if available
                            const selectedObj = objectives.find(obj => obj.id === value);
                            if (selectedObj && selectedObj.instructions) {
                              setCampaign(prev => ({
                                ...prev, 
                                objective: value,
                                additionalInstructions: selectedObj.instructions || ""
                              }));
                            }
                          }}
                        >
                          <SelectTrigger id="campaign-objective">
                            <SelectValue placeholder="Select an objective" />
                          </SelectTrigger>
                          <SelectContent>
                            {objectives.map((objective) => (
                              <SelectItem key={objective.id} value={objective.id}>
                                {objective.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-gray-500">
                          <Link href="/agent?tab=objectives" className="text-blue-600 hover:underline">
                            Manage objectives
                          </Link>
                        </p>
                      </div>

                      {/* Additional Instructions */}
                      {campaign.objective && (
                        <div className="space-y-2">
                          <Label htmlFor="campaign-instructions">Campaign Instructions</Label>
                          <Textarea 
                            id="campaign-instructions" 
                            placeholder="Additional instructions for this campaign"
                            value={campaign.additionalInstructions}
                            onChange={(e) => setCampaign({...campaign, additionalInstructions: e.target.value})}
                            rows={4}
                          />
                          <p className="text-xs text-gray-500">
                            These instructions are pre-filled from the objective but can be customized for this specific campaign.
                          </p>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex justify-end">
                      <Button 
                        className="bg-blue-600 hover:bg-blue-700"
                        onClick={goToNextTab}
                        disabled={!isCurrentTabValid()}
                      >
                        <span>Next: Target Audience</span>
                        <ChevronRight className="ml-2 h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </TabsContent>
                
                <TabsContent value="audience">
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-semibold mb-1">Target Audience</h2>
                      <p className="text-muted-foreground text-sm">
                        Define who should receive this campaign
                      </p>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="campaign-audience">Audience Description</Label>
                        <Textarea 
                          id="campaign-audience" 
                          placeholder="Describe your target audience (e.g., 'All customers who signed up in the last 30 days')"
                          className="min-h-[200px]"
                          value={campaign.audience}
                          onChange={(e) => setCampaign({...campaign, audience: e.target.value})}
                        />
                      </div>
                      
                      <Alert className="bg-blue-50 border-blue-200">
                        <Info className="h-4 w-4 text-blue-500" />
                        <AlertDescription className="text-blue-700">
                          In a real implementation, you can integrate with your CRM system to select specific segments or import a list of contacts.
                        </AlertDescription>
                      </Alert>
                    </div>
                    
                    <div className="flex justify-between">
                      <Button 
                        variant="outline"
                        onClick={goToPreviousTab}
                      >
                        Back: Campaign Details
                      </Button>
                      <Button 
                        className="bg-blue-600 hover:bg-blue-700"
                        onClick={goToNextTab}
                        disabled={!isCurrentTabValid()}
                      >
                        <span>Next: Email Content</span>
                        <ChevronRight className="ml-2 h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </TabsContent>
                
                <TabsContent value="content">
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-semibold mb-1">Email Content</h2>
                      <p className="text-muted-foreground text-sm">
                        Create the content for your email campaign
                      </p>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="email-content">Email Content</Label>
                        <Textarea 
                          id="email-content" 
                          placeholder="Create your email content here. In a full implementation, this would be a rich text editor."
                          className="min-h-[300px]"
                          value={campaign.emailContent}
                          onChange={(e) => setCampaign({...campaign, emailContent: e.target.value})}
                        />
                      </div>
                      
                      <Alert className="bg-blue-50 border-blue-200">
                        <Info className="h-4 w-4 text-blue-500" />
                        <AlertDescription className="text-blue-700">
                          In a full implementation, this would include a visual email builder with templates, or integration with an email design tool.
                        </AlertDescription>
                      </Alert>
                    </div>
                    
                    <div className="flex justify-between">
                      <Button 
                        variant="outline"
                        onClick={goToPreviousTab}
                      >
                        Back: Target Audience
                      </Button>
                      <Button 
                        className="bg-blue-600 hover:bg-blue-700"
                        onClick={goToNextTab}
                        disabled={!isCurrentTabValid()}
                      >
                        <span>Next: Sending Schedule</span>
                        <ChevronRight className="ml-2 h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </TabsContent>
                
                <TabsContent value="schedule">
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-semibold mb-1">Sending Schedule</h2>
                      <p className="text-muted-foreground text-sm">
                        Determine when to send your campaign
                      </p>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="p-5 rounded-lg border bg-gray-50">
                        <h3 className="text-base font-medium mb-1">Campaign Status</h3>
                        <p className="text-sm text-gray-600 mb-4">
                          Select the status for this campaign
                        </p>
                        <RadioGroup 
                          value={campaign.status}
                          onValueChange={(value) => setCampaign({...campaign, status: value})}
                          className="space-y-3"
                        >
                          <div className="flex items-start space-x-2 p-3 border bg-white rounded-md hover:bg-blue-50 cursor-pointer">
                            <RadioGroupItem value="draft" id="status-draft" className="mt-1" />
                            <div className="space-y-1">
                              <Label htmlFor="status-draft" className="font-medium cursor-pointer">Draft</Label>
                              <p className="text-sm text-muted-foreground">
                                Save as draft to continue editing later
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-start space-x-2 p-3 border bg-white rounded-md hover:bg-blue-50 cursor-pointer">
                            <RadioGroupItem value="approved" id="status-approved" className="mt-1" />
                            <div className="space-y-1">
                              <Label htmlFor="status-approved" className="font-medium cursor-pointer">Approved</Label>
                              <p className="text-sm text-muted-foreground">
                                Mark as approved and ready to send
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-start space-x-2 p-3 border bg-white rounded-md hover:bg-blue-50 cursor-pointer">
                            <RadioGroupItem value="sent" id="status-sent" className="mt-1" />
                            <div className="space-y-1">
                              <Label htmlFor="status-sent" className="font-medium cursor-pointer">Sent</Label>
                              <p className="text-sm text-muted-foreground">
                                Proceed to send the campaign based on schedule
                              </p>
                            </div>
                          </div>
                        </RadioGroup>
                      </div>

                      <div className="p-5 rounded-lg border bg-gray-50">
                        <h3 className="text-base font-medium mb-1">Sending Schedule</h3>
                        <p className="text-sm text-gray-600 mb-4">
                          Choose when the campaign should be sent
                        </p>
                        <RadioGroup 
                          value={campaign.sendingSchedule}
                          onValueChange={(value) => setCampaign({...campaign, sendingSchedule: value})}
                          className="space-y-3"
                        >
                          <div className="flex items-start space-x-2 p-3 border bg-white rounded-md hover:bg-blue-50 cursor-pointer">
                            <RadioGroupItem value="immediate" id="immediate" className="mt-1" />
                            <div className="space-y-1">
                              <Label htmlFor="immediate" className="font-medium cursor-pointer">Send immediately</Label>
                              <p className="text-sm text-muted-foreground">
                                The campaign will be sent as soon as you publish it
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex items-start space-x-2 p-3 border bg-white rounded-md hover:bg-blue-50 cursor-pointer">
                            <RadioGroupItem value="scheduled" id="scheduled" className="mt-1" />
                            <div className="space-y-1">
                              <Label htmlFor="scheduled" className="font-medium cursor-pointer">Schedule for later</Label>
                              <p className="text-sm text-muted-foreground">
                                Choose a specific date and time to send this campaign
                              </p>
                              <Input type="datetime-local" className="mt-2" disabled={campaign.sendingSchedule !== "scheduled"} />
                            </div>
                          </div>
                        </RadioGroup>
                      </div>
                    </div>
                    
                    <div className="flex justify-between">
                      <Button 
                        variant="outline"
                        onClick={goToPreviousTab}
                      >
                        Back: Email Content
                      </Button>
                      <Button 
                        className="bg-blue-600 hover:bg-blue-700"
                        onClick={submitCampaign}
                      >
                        <Send className="mr-2 h-4 w-4" />
                        {campaign.status === "draft" ? "Save as Draft" : 
                         campaign.status === "approved" ? "Approve Campaign" : 
                         campaign.sendingSchedule === "immediate" ? "Send Now" : "Schedule Campaign"}
                      </Button>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
} 