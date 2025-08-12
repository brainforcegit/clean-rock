"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Edit, 
  Clock, 
  Calendar, 
  Send, 
  Trash, 
  Plus, 
  FileEdit,
  Sparkles,
  MessageSquare,
  ChevronRight
} from "lucide-react";

// Mock draft data
const mockDrafts = [
  {
    id: "d1",
    subject: "Proposal for Website Redesign",
    recipient: "client@example.com",
    preview: "As discussed in our meeting last week, I'm pleased to present our proposal for redesigning your company website...",
    created: "Today, 10:23 AM",
    scheduled: null,
    aiGenerated: true
  },
  {
    id: "d2",
    subject: "Meeting Follow-up: Project Timeline",
    recipient: "team@company.org",
    preview: "Thank you for attending yesterday's meeting. Here's a summary of what we discussed regarding the project timeline and next steps...",
    created: "Yesterday",
    scheduled: "Tomorrow, 9:00 AM",
    aiGenerated: true
  },
  {
    id: "d3",
    subject: "Invoice #INV-2023-005",
    recipient: "accounting@client.com",
    preview: "Please find attached the invoice for our services provided during the month of May 2023. Payment is due within 30 days...",
    created: "May 31, 2023",
    scheduled: null,
    aiGenerated: false
  }
];

export function EmailDrafts() {
  const [drafts, setDrafts] = useState(mockDrafts);
  const [selectedDraft, setSelectedDraft] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("all");
  const [editMode, setEditMode] = useState(false);
  
  // Find the selected draft
  const currentDraft = drafts.find(draft => draft.id === selectedDraft);
  
  // Filter drafts based on active tab
  const filteredDrafts = activeTab === "all" 
    ? drafts 
    : activeTab === "ai" 
      ? drafts.filter(draft => draft.aiGenerated) 
      : drafts.filter(draft => draft.scheduled !== null);
  
  // Toggle edit mode
  const toggleEditMode = () => {
    setEditMode(!editMode);
  };
  
  // Delete a draft
  const deleteDraft = (draftId: string) => {
    setDrafts(drafts.filter(draft => draft.id !== draftId));
    if (selectedDraft === draftId) {
      setSelectedDraft(null);
      setEditMode(false);
    }
  };
  
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Drafts List */}
      <Card className="lg:col-span-1">
        <CardHeader className="px-4 py-3 space-y-0">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg">Drafts</CardTitle>
              <CardDescription>
                {filteredDrafts.length} drafts
              </CardDescription>
            </div>
            <Button size="sm" className="gap-1">
              <Plus className="h-4 w-4" />
              New Draft
            </Button>
          </div>
          
          <Tabs 
            defaultValue="all" 
            value={activeTab}
            onValueChange={setActiveTab}
            className="mt-3"
          >
            <TabsList className="grid grid-cols-3 w-full">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="ai">AI Generated</TabsTrigger>
              <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        
        <CardContent className="p-0">
          <ScrollArea className="h-[calc(100vh-350px)]">
            {filteredDrafts.length > 0 ? (
              <div className="divide-y">
                {filteredDrafts.map((draft) => (
                  <div
                    key={draft.id}
                    className={`p-3 cursor-pointer transition-colors hover:bg-muted/50 ${
                      selectedDraft === draft.id ? "bg-muted" : ""
                    }`}
                    onClick={() => {
                      setSelectedDraft(draft.id);
                      setEditMode(false);
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 pt-1">
                        {draft.aiGenerated ? (
                          <Sparkles className="h-4 w-4 text-blue-500" />
                        ) : (
                          <FileEdit className="h-4 w-4 text-gray-500" />
                        )}
                      </div>
                      
                      <div className="flex-grow min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium truncate">
                            {draft.subject}
                          </p>
                        </div>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          To: {draft.recipient}
                        </p>
                        <p className="text-xs text-muted-foreground truncate mt-1 pr-4">
                          {draft.preview}
                        </p>
                        
                        <div className="flex items-center mt-2 gap-2">
                          <div className="flex items-center text-xs text-muted-foreground">
                            <Clock className="h-3 w-3 mr-1" />
                            {draft.created}
                          </div>
                          
                          {draft.scheduled && (
                            <Badge variant="outline" className="text-xs py-0 px-2 h-5">
                              <Calendar className="h-3 w-3 mr-1" />
                              {draft.scheduled}
                            </Badge>
                          )}
                          
                          {draft.aiGenerated && (
                            <Badge variant="secondary" className="text-xs py-0 px-2 h-5 bg-blue-50 text-blue-600 hover:bg-blue-100">
                              AI Generated
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-40 text-center p-4">
                <div>
                  <MessageSquare className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm font-medium">No drafts found</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {activeTab === "all" 
                      ? "You don't have any draft emails yet" 
                      : activeTab === "ai" 
                        ? "No AI-generated drafts found" 
                        : "No scheduled drafts found"}
                  </p>
                </div>
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Draft Editor */}
      <Card className="lg:col-span-2">
        {selectedDraft ? (
          <>
            <CardHeader className="px-6 py-4 border-b flex flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="text-xl">
                  {editMode ? "Edit Draft" : "Draft Email"}
                </CardTitle>
                <CardDescription>
                  Created {currentDraft?.created}
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={toggleEditMode}
                >
                  {editMode ? (
                    <>
                      <ChevronRight className="mr-2 h-4 w-4" />
                      Preview
                    </>
                  ) : (
                    <>
                      <Edit className="mr-2 h-4 w-4" />
                      Edit
                    </>
                  )}
                </Button>
                <Button 
                  variant="destructive" 
                  size="sm"
                  onClick={() => deleteDraft(currentDraft?.id || "")}
                >
                  <Trash className="mr-2 h-4 w-4" />
                  Delete
                </Button>
              </div>
            </CardHeader>
            
            <CardContent className="px-6 py-4">
              {editMode ? (
                <div className="space-y-4">
                  <div>
                    <label htmlFor="recipient" className="block text-sm font-medium mb-1">
                      Recipient
                    </label>
                    <Input 
                      id="recipient" 
                      type="email" 
                      defaultValue={currentDraft?.recipient}
                      placeholder="Email address"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="subject" className="block text-sm font-medium mb-1">
                      Subject
                    </label>
                    <Input 
                      id="subject" 
                      defaultValue={currentDraft?.subject}
                      placeholder="Email subject"
                    />
                  </div>
                  
                  <div>
                    <label htmlFor="body" className="block text-sm font-medium mb-1">
                      Message
                    </label>
                    <Textarea 
                      id="body" 
                      defaultValue={currentDraft?.preview + "\n\nLorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat."}
                      placeholder="Email content"
                      className="min-h-[200px]"
                    />
                  </div>
                  
                  <div className="flex justify-end space-x-2 pt-4">
                    <Button variant="outline">
                      <Calendar className="mr-2 h-4 w-4" />
                      Schedule
                    </Button>
                    <Button>
                      <Send className="mr-2 h-4 w-4" />
                      Send
                    </Button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <span className="text-sm font-medium">To:</span>
                        <span className="text-sm ml-2">{currentDraft?.recipient}</span>
                      </div>
                      
                      {currentDraft?.scheduled && (
                        <Badge variant="outline" className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          Scheduled for {currentDraft?.scheduled}
                        </Badge>
                      )}
                    </div>
                    
                    <div className="mb-2">
                      <span className="text-sm font-medium">Subject:</span>
                      <span className="text-sm ml-2">{currentDraft?.subject}</span>
                    </div>
                    
                    {currentDraft?.aiGenerated && (
                      <Badge variant="secondary" className="bg-blue-50 text-blue-600 hover:bg-blue-100">
                        <Sparkles className="h-3 w-3 mr-1" />
                        Generated by AI
                      </Badge>
                    )}
                  </div>
                  
                  <Separator className="my-4" />
                  
                  <div className="prose prose-sm max-w-none">
                    <p>{currentDraft?.preview}</p>
                    <p>
                      Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor 
                      incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud 
                      exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
                    </p>
                    <p>
                      Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu 
                      fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in 
                      culpa qui officia deserunt mollit anim id est laborum.
                    </p>
                    <p>
                      Best regards,<br />
                      [Your Name]
                    </p>
                  </div>
                  
                  <div className="flex justify-end space-x-2 mt-6 pt-4 border-t">
                    <Button 
                      variant="outline"
                      className="gap-1" 
                      onClick={toggleEditMode}
                    >
                      <Edit className="h-4 w-4" />
                      Edit
                    </Button>
                    <Button variant="outline">
                      <Calendar className="mr-2 h-4 w-4" />
                      Schedule
                    </Button>
                    <Button>
                      <Send className="mr-2 h-4 w-4" />
                      Send
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </>
        ) : (
          <div className="h-[calc(100vh-300px)] flex items-center justify-center">
            <div className="text-center">
              <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium">No draft selected</h3>
              <p className="text-muted-foreground mt-2 max-w-md">
                Select a draft from the list to view or edit its contents.
              </p>
              <Button className="mt-4">
                <Plus className="mr-2 h-4 w-4" />
                Create New Draft
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
} 