"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { sanitizeEmailBody } from "@/lib/email-utils";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { 
  Search, 
  RefreshCw, 
  Star, 
  MessageSquare, 
  Archive, 
  Zap,
  Send,
  Save,
  ChevronDown,
  Filter,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  Briefcase,
  Check
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/hooks/use-toast";
import { 
  EmailAgentService,
  type Conversation,
  type Message,
  type PaginatedMessageList,
  type AiResponseStatusEnum,
  type DirectionEnum,
  ThreadMessageList,
  ThreadMessageSendRequest,
  type ThreadMessage
} from "@/lib/api/generated";

interface ThreadFilters {
  is_read?: boolean;
  is_starred?: boolean;
  is_archived?: boolean;
  campaign?: number;
  waiting_for_reply?: boolean;
}

export function EmailInbox() {
  const { toast } = useToast();
  
  // State for threads (conversations)
  const [threads, setThreads] = useState<Conversation[]>([]);
  const [selectedThread, setSelectedThread] = useState<Conversation | null>(null);
  const [threadsLoading, setThreadsLoading] = useState(false);
  const [threadsError, setThreadsError] = useState<string | null>(null);
  
  // State for campaigns
  const [campaigns, setCampaigns] = useState<Array<{ id: number; name: string; count?: number; objective_id?: number }>>([]);
  const [campaignsLoading, setCampaignsLoading] = useState(false);
  
  // State for messages in selected thread
  const [messages, setMessages] = useState<ThreadMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [archivedCount, setArchivedCount] = useState(0);
  const itemsPerPage = 20;
  
  // Filter and search state
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<ThreadFilters>({});
  const [showArchived, setShowArchived] = useState(false);
  const [showAllThreads, setShowAllThreads] = useState(false);
  const [selectedFilterName, setSelectedFilterName] = useState("Inbox");
  
  const [activeTab, setActiveTab] = useState("action-required");
  
  // Reply functionality state
  const [replyContent, setReplyContent] = useState("");
  const [isGeneratingResponse, setIsGeneratingResponse] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isReplying, setIsReplying] = useState(false);
  const [showFloatingActions, setShowFloatingActions] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    
    // Update filters by preserving existing state and only modifying the waiting_for_reply property
    if (value === "action-required") {
      setFilters(prev => ({ ...prev, waiting_for_reply: true }));
    } else if (value === "all-replies") {
      setFilters(prev => ({ ...prev, waiting_for_reply: false }));
    } else if (value === "all-emails") {
      // Remove waiting_for_reply filter to show all emails regardless of reply status
      setFilters(prev => {
        const { waiting_for_reply, ...rest } = prev;
        return rest;
      });
    }
  };

  // Fetch campaigns
  const fetchCampaigns = useCallback(async () => {
    setCampaignsLoading(true);
    try {
      const response = await EmailAgentService.emailAgentCampaignsList();
      const campaignsList = (response.results || []).map(campaign => ({
        id: campaign.id,
        name: campaign.name,
        count: 0, // Will be calculated when threads are loaded
        objective_id: campaign.default_objective?.id // Extract the ID from the objective object
      }));
      setCampaigns(campaignsList);
    } catch (error) {
      console.error('Failed to fetch campaigns:', error);
      // Don't show error toast for campaigns as it's not critical
    } finally {
      setCampaignsLoading(false);
    }
  }, []);

  // Check if a filter is currently selected
  const isFilterSelected = (filterType: string, filterValue?: any) => {
    switch (filterType) {
      case 'all':
        return showAllThreads;
      case 'unread':
        return filters.is_read === false && !showArchived && !showAllThreads;
      case 'starred':
        return filters.is_starred === true && !showArchived && !showAllThreads;
      case 'archived':
        return showArchived && !showAllThreads;
      case 'campaign':
        return filters.campaign === filterValue && !showArchived && !showAllThreads;
      default:
        return false;
    }
  };

  // Calculate campaign counts based on current threads (memoized to prevent re-renders)
  const campaignsWithCounts = useMemo(() => {
    // Ensure threads is always an array
    const threadsArray = Array.isArray(threads) ? threads : [];
    
    return campaigns.map(campaign => ({
      ...campaign,
      count: threadsArray.filter(thread => thread.campaign === campaign.id).length
    }));
  }, [campaigns, threads]);

  // Get campaign name by ID
  const getCampaignName = useCallback((campaignId: number) => {
    const campaign = campaigns.find(c => c.id === campaignId);
    return campaign?.name || null;
  }, [campaigns]);

  // Get objective ID for a thread based on its campaign
  const getThreadObjectiveId = useCallback((thread: Conversation) => {
    const campaign = campaigns.find(c => c.id === thread.campaign);
    return campaign?.objective_id || undefined;
  }, [campaigns]);

  // Fetch threads with pagination and filters
  const fetchThreads = useCallback(async () => {
    setThreadsLoading(true);
    setThreadsError(null);
    
    try {
      const response = await EmailAgentService.emailAgentThreadsList();
      
      console.log("Raw API response:", response);
      
      let threadData: { results?: Array<Conversation>; count?: number } = { results: [], count: 0 };
      
      // Handle different possible response structures
      if (Array.isArray(response)) {
        if (response.length > 0 && response[0]) {
          // Standard expected structure: array with first element containing results
          threadData = response[0];
        } else {
          // Direct array of conversations
          threadData = { results: response as any, count: response.length };
        }
      } else if (response && typeof response === 'object') {
        // Direct object with results (alternative structure)
        if ('results' in response) {
          threadData = response as any;
        }
      }
      
      console.log("Processed thread data:", threadData);
      console.log("Threads results:", threadData.results);
      console.log("Thread count:", threadData.results?.length || 0);
      
      const threads = threadData.results || [];
      
      // Sort threads by created_at date (latest first)
      const sortedThreads = threads.sort((a, b) => {
        const dateA = new Date(a.created_at || 0).getTime();
        const dateB = new Date(b.created_at || 0).getTime();
        return dateB - dateA; // Descending order (latest first)
      });
      
      // Separate archived and non-archived threads for counting
      const nonArchivedThreads = sortedThreads.filter(thread => !thread.is_archived);
      const archivedThreads = sortedThreads.filter(thread => thread.is_archived);
      
      setThreads(sortedThreads);
      setTotalCount(nonArchivedThreads.length);
      setArchivedCount(archivedThreads.length);
      
      console.log("State updated - total threads:", sortedThreads.length);
      console.log("Non-archived threads:", nonArchivedThreads.length);
      console.log("Archived threads:", archivedThreads.length);
    } catch (error) {
      console.error('Failed to fetch threads:', error);
      setThreadsError('Failed to load email threads');
      setThreads([]);
      toast({
        title: "Error",
        description: "Failed to load email threads. Please try again.",
        variant: "destructive"
      });
    } finally {
      setThreadsLoading(false);
    }
  }, [toast]);

  // Fetch messages for a specific thread
  const fetchMessages = useCallback(async (threadId: number) => {
    setMessagesLoading(true);
    try {
      const response: ThreadMessageList = await EmailAgentService.conversationMessages(threadId);
      console.log("messages response:");
      console.log(response);
      // Use messages from the response - assuming the API filters by thread internally
      setMessages(response.messages || []);
    } catch (error) {
      console.error('Failed to fetch messages:', error);
      toast({
        title: "Error", 
        description: "Failed to load messages for this thread.",
        variant: "destructive"
      });
    } finally {
      setMessagesLoading(false);
    }
  }, [toast]);

  // Filter threads based on search query and filters
  const filteredThreads = useMemo(() => {
    // Ensure threads is always an array
    const threadsArray = Array.isArray(threads) ? threads : [];
    
    return threadsArray.filter(thread => {
      const matchesSearch = searchQuery === "" || 
        thread.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        thread.sender_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        thread.contact_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        thread.preview?.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesFilters = 
        (filters.is_read === undefined || thread.is_read === filters.is_read) &&
        (filters.is_starred === undefined || thread.is_starred === filters.is_starred) &&
        (filters.is_archived === undefined || thread.is_archived === filters.is_archived) &&
        (filters.campaign === undefined || thread.campaign === filters.campaign) &&
        (filters.waiting_for_reply === undefined || thread.waiting_for_reply === filters.waiting_for_reply);
      
      // Updated logic: "All Threads" shows only non-archived threads
      const matchesArchived = showAllThreads ? !thread.is_archived : (showArchived ? thread.is_archived : !thread.is_archived);
      
      return matchesSearch && matchesFilters && matchesArchived;
    });
  }, [threads, searchQuery, filters, showArchived, showAllThreads]);

  // Frontend pagination logic
  const paginatedThreads = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredThreads.slice(startIndex, endIndex);
  }, [filteredThreads, currentPage, itemsPerPage]);

  // Update total pages when filtered threads change
  useEffect(() => {
    const totalPages = Math.ceil(filteredThreads.length / itemsPerPage);
    setTotalPages(totalPages);
    
    // Reset to page 1 if current page is beyond total pages
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1);
    }
  }, [filteredThreads.length, currentPage, itemsPerPage]);

  // Handle thread selection
  const handleSelectThread = async (thread: Conversation) => {
    setSelectedThread(thread);
    
    // Check if AI draft is ready and populate reply content
    if (thread.ai_response_status === 'ready' && thread.ai_response_draft) {
      setReplyContent(thread.ai_response_draft);
      setIsReplying(true);
    } else {
      setReplyContent("");
      setIsReplying(false);
    }
    
    // Mark thread as read if it wasn't already
    if (!thread.is_read) {
      try {
        await EmailAgentService.emailAgentThreadsPartialUpdate(thread.id, { is_read: true });
        setThreads(prev => prev.map(t => 
          t.id === thread.id ? { ...t, is_read: true } : t
        ));
      } catch (error) {
        console.error('Failed to mark thread as read:', error);
      }
    }
    
    // Fetch messages for this thread
    await fetchMessages(thread.id);
  };

  // Toggle star status
  const toggleStar = async (thread: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const newStarred = !thread.is_starred;
      await EmailAgentService.emailAgentThreadsPartialUpdate(thread.id, { 
        is_starred: newStarred 
      });
      
      setThreads(prev => prev.map(t => 
        t.id === thread.id ? { ...t, is_starred: newStarred } : t
      ));
      
      if (selectedThread?.id === thread.id) {
        setSelectedThread({ ...thread, is_starred: newStarred });
      }
    } catch (error) {
      console.error('Failed to toggle star:', error);
      toast({
        title: "Error",
        description: "Failed to update star status.",
        variant: "destructive"
      });
    }
  };

  // Archive thread
  const archiveThread = async (thread: Conversation) => {
    try {
      await EmailAgentService.conversationToggleArchive(thread.id, {
        contact_email: thread.contact_email || '',
        is_archived: !thread.is_archived
      });
      
      setThreads(prev => prev.map(t => 
        t.id === thread.id ? { ...t, is_archived: true } : t
      ));
      
      if (selectedThread?.id === thread.id) {
        setSelectedThread(null);
      }
      
      toast({
        title: "Thread Archived",
        description: "The conversation has been archived."
      });
    } catch (error) {
      console.error('Failed to archive thread:', error);
      toast({
        title: "Error",
        description: "Failed to archive thread.",
        variant: "destructive"
      });
    }
  };

  // Generate AI response
  const generateAIResponse = async () => {
    if (!selectedThread) return;
    
    setIsGeneratingResponse(true);
    try {
      // Call the actual API to generate AI response
      const responseData = await EmailAgentService.conversationSuggestReply(
        selectedThread.id,
      );
      
      // Check if AI response was generated successfully
      if (responseData.success) {
        // Refetch the thread details to get the updated ai_response_draft
        const updatedThread = await EmailAgentService.emailAgentThreadsRetrieve(selectedThread.id);
        
        // Update the selected thread with the fresh data
        setSelectedThread(updatedThread);
        
        // Update the thread in the threads list as well
        setThreads(prev => prev.map(t => 
          t.id === selectedThread.id ? updatedThread : t
        ));
        
        // If the AI response draft is ready, populate the reply content
        if (updatedThread.ai_response_draft) {
          setReplyContent(updatedThread.ai_response_draft);
          setIsReplying(true);
        }
        
        toast({
          title: "AI Response Generated",
          description: "Your AI-generated response is ready for review."
        });
      } else {
        throw new Error(responseData.message || "No AI response generated");
      }
    } catch (error) {
      console.error('Failed to generate AI response:', error);
      
      // Update status to error
      if (selectedThread) {
        await EmailAgentService.emailAgentThreadsPartialUpdate(selectedThread.id, {
          ai_response_status: 'error' as AiResponseStatusEnum
        });
      }
      
      toast({
        title: "Error",
        description: "Failed to generate AI response. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsGeneratingResponse(false);
    }
  };

  // Send reply
  const sendReply = async () => {
    if (!selectedThread || !replyContent.trim()) return;
    
    setIsSending(true);
    try {
      // Send the reply using the new conversation service
      await EmailAgentService.conversationSendMessage(
        selectedThread.id,
        {
          body: replyContent,
          objective_id: getThreadObjectiveId(selectedThread) // Use the thread's campaign's objective_id
        } as ThreadMessageSendRequest
      );
      
      // Refresh messages to show the sent reply
      await fetchMessages(selectedThread.id);
      
      // Clear AI response draft
      await EmailAgentService.emailAgentThreadsPartialUpdate(selectedThread.id, {
        ai_response_draft: null,
        ai_response_status: undefined
      });
      
      // Update local state
      setSelectedThread(prev => prev ? {
        ...prev,
        ai_response_draft: null,
        ai_response_status: undefined
      } : null);
      
      setReplyContent("");
      setIsReplying(false);
      
      toast({
        title: "Reply Sent",
        description: "Your reply has been sent successfully."
      });
    } catch (error) {
      console.error('Failed to send reply:', error);
      toast({
        title: "Error",
        description: "Failed to send reply. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSending(false);
    }
  };

  // Save draft
  const saveDraft = async () => {
    if (!selectedThread || !replyContent.trim()) return;
    
    try {
      await EmailAgentService.emailAgentThreadsPartialUpdate(selectedThread.id, {
        ai_response_draft: replyContent
      });
      
      toast({
        title: "Draft Saved",
        description: "Your draft has been saved."
      });
    } catch (error) {
      console.error('Failed to save draft:', error);
      toast({
        title: "Error",
        description: "Failed to save draft.",
        variant: "destructive"
      });
    }
  };

  // Format timestamp
  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffInMs = now.getTime() - date.getTime();
    const diffInHours = diffInMs / (1000 * 60 * 60);
    const diffInDays = diffInMs / (1000 * 60 * 60 * 24);
    
    if (diffInHours < 1) {
      return `${Math.floor(diffInMs / (1000 * 60))} minutes ago`;
    } else if (diffInHours < 24) {
      return `${Math.floor(diffInHours)} hours ago`;
    } else if (diffInDays < 7) {
      return `${Math.floor(diffInDays)} days ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setShowFloatingActions(!entry.isIntersecting),
      { threshold: 0.25 }
    );
    
    if (messagesEndRef.current) {
      observer.observe(messagesEndRef.current);
    }
    
    return () => observer.disconnect();
  }, [messages]);

  // Initial load and filter application
  useEffect(() => {
    fetchThreads();
    fetchCampaigns();
  }, [fetchThreads, fetchCampaigns]);

  // Apply initial filter based on default active tab
  useEffect(() => {
    if (activeTab === "action-required") {
      setFilters(prev => ({ ...prev, waiting_for_reply: true }));
    } else if (activeTab === "all-replies") {
      setFilters(prev => ({ ...prev, waiting_for_reply: false }));
    } else if (activeTab === "all-emails") {
      // Remove waiting_for_reply filter to show all emails regardless of reply status
      setFilters(prev => {
        const { waiting_for_reply, ...rest } = prev;
        return rest;
      });
    }
  }, []); // Empty dependency array to run only on mount

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Email List */}
      <Card className="lg:col-span-1">
        <CardHeader className="px-4 py-3 space-y-3">
          <div className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg">
                {showAllThreads ? "All Threads" : showArchived ? "Archived" : "Inbox"}
              </CardTitle>
              <CardDescription>
                {filteredThreads.length} {showArchived && !showAllThreads ? "archived " : ""}threads
                {(() => {
                  const baseCount = showArchived ? archivedCount : (showAllThreads ? totalCount + archivedCount : totalCount);
                  return filteredThreads.length !== baseCount && (
                    <span className="text-xs text-muted-foreground ml-1">
                      (filtered from {baseCount} total{showAllThreads ? `, ${archivedCount} archived` : ""})
                    </span>
                  );
                })()}
              </CardDescription>
            </div>
            <div className="flex space-x-1">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8">
                    <Filter className="h-4 w-4 mr-1" />
                    {selectedFilterName}
                    <ChevronDown className="h-3 w-3 ml-1" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => {
                    setFilters({});
                    setShowArchived(false);
                    setShowAllThreads(true);
                    setSelectedFilterName("All Threads");
                  }}>
                    <div className="flex items-center justify-between w-full">
                      <span>All Threads</span>
                      {isFilterSelected('all') && <Check className="h-4 w-4 text-green-600" />}
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => {
                    setFilters({ is_read: false });
                    setShowArchived(false);
                    setShowAllThreads(false);
                    setSelectedFilterName("Unread Only");
                  }}>
                    <div className="flex items-center justify-between w-full">
                      <span>Unread Only</span>
                      {isFilterSelected('unread') && <Check className="h-4 w-4 text-green-600" />}
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => {
                    setFilters({ is_starred: true });
                    setShowArchived(false);
                    setShowAllThreads(false);
                    setSelectedFilterName("Starred Only");
                  }}>
                    <div className="flex items-center justify-between w-full">
                      <span>Starred Only</span>
                      {isFilterSelected('starred') && <Check className="h-4 w-4 text-green-600" />}
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => {
                    setFilters({ is_archived: false });
                    setShowArchived(false);
                    setShowAllThreads(false);
                    setSelectedFilterName("Inbox");
                  }}>
                    <div className="flex items-center justify-between w-full">
                      <span>Inbox</span>
                      {isFilterSelected('inbox') && <Check className="h-4 w-4 text-green-600" />}
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => {
                    setFilters({ is_archived: true });
                    setShowArchived(true);
                    setShowAllThreads(false);
                    setSelectedFilterName("Archived");
                  }}>
                    <div className="flex items-center justify-between w-full">
                      <span>Archived</span>
                      {isFilterSelected('archived') && <Check className="h-4 w-4 text-green-600" />}
                    </div>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {campaignsWithCounts.map((campaign) => (
                    <DropdownMenuItem key={campaign.id} onClick={() => {
                      setFilters({ campaign: campaign.id });
                      setShowArchived(false);
                      setShowAllThreads(false);
                      setSelectedFilterName(campaign.name);
                    }}>
                      <div className="flex items-center justify-between w-full">
                        <span>{campaign.name}</span>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="text-xs">
                            {campaign.count}
                          </Badge>
                          {isFilterSelected('campaign', campaign.id) && <Check className="h-4 w-4 text-green-600" />}
                        </div>
                      </div>
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => {
                    setFilters({});
                    setShowArchived(false);
                    setShowAllThreads(false);
                    setSelectedFilterName("Clear Filters");
                  }}>
                    <div className="flex items-center justify-between w-full">
                      <span>Clear Filters</span>
                      {isFilterSelected('clear') && <Check className="h-4 w-4 text-green-600" />}
                    </div>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => fetchThreads()}
                disabled={threadsLoading}
                className="h-8"
              >
                <RefreshCw className={`h-4 w-4 ${threadsLoading ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </div>
          
          <Tabs defaultValue="action-required" value={activeTab} onValueChange={handleTabChange} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="action-required">Action Required</TabsTrigger>
              <TabsTrigger value="all-replies">All Replies</TabsTrigger>
              <TabsTrigger value="all-emails">All Emails</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent className="p-0">
          <div className="px-4 py-2">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search emails..."
                className="pl-8"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          
          <Separator />
          
          {threadsError ? (
            <div className="p-4 text-center text-red-500">
              <p>{threadsError}</p>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => fetchThreads()}
                className="mt-2"
              >
                Try Again
              </Button>
            </div>
          ) : threadsLoading ? (
            <div className="p-4 text-center">
              <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2" />
              <p>Loading threads...</p>
            </div>
          ) : (
            <ScrollArea className="h-[calc(100vh-350px)]">
              {/* Debug info */}
            
              <div className="divide-y">
                {filteredThreads.length === 0 ? (
                  <div className="p-4 text-center text-muted-foreground">
                    <p>No threads found</p>
                    <p className="text-xs mt-1">
                      {threads.length === 0 ? "No threads loaded from API" : "All threads filtered out"}
                    </p>
                    <p className="text-xs text-blue-600 mt-1">
                      Page {currentPage} of {totalPages} | Showing {paginatedThreads.length} of {filteredThreads.length} filtered threads
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Pagination info */}
                    <div className="p-2 bg-blue-50 text-xs text-blue-700 border-b">
                      Page {currentPage} of {totalPages} | Showing {paginatedThreads.length} of {filteredThreads.length} threads
                    </div>
                    {paginatedThreads.map((thread) => (
                      <div
                        key={thread.id}
                        className={`p-3 cursor-pointer transition-colors hover:bg-muted/50 ${
                          selectedThread?.id === thread.id ? "bg-muted" : ""
                        } ${!thread.is_read ? "bg-blue-50/50" : ""}`}
                        onClick={() => handleSelectThread(thread)}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-shrink-0 flex items-center justify-center">
                            <button 
                              onClick={(e) => toggleStar(thread, e)}
                              className="text-muted-foreground hover:text-yellow-500"
                            >
                              <Star 
                                className={`h-4 w-4 ${thread.is_starred ? "fill-yellow-400 text-yellow-400" : ""}`} 
                              />
                            </button>
                          </div>
                          <div className="flex-grow min-w-0">
                            <div className="flex items-center justify-between">
                              <p className={`text-sm font-medium truncate ${!thread.is_read ? "font-semibold" : ""}`}>
                                {thread.sender_name}
                              </p>
                              <span className="text-xs text-muted-foreground whitespace-nowrap ml-2">
                                {formatTimestamp(thread.created_at)}
                              </span>
                            </div>
                            <p className={`text-sm truncate mt-0.5 ${!thread.is_read ? "font-medium" : ""}`}>
                              {thread.subject || "(No Subject)"}
                            </p>
                            <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5 pr-2">
                              {thread.preview}
                            </p>
                            <div className="flex items-center gap-1 mt-1 flex-wrap">
                              {thread.is_archived && (
                                <Badge variant="outline" className="text-xs bg-black/80 text-white whitespace-nowrap">
                                  Archived
                                </Badge>
                              )}
                              {thread.ai_response_status === 'ready' && (
                                <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-300 font-medium whitespace-nowrap">
                                  <Zap className="h-3 w-3 mr-1" />
                                  Draft Ready
                                </Badge>
                              )}
                              {thread.ai_response_status === 'generating' && (
                                <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-300 font-medium whitespace-nowrap">
                                  <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                                  Generating...
                                </Badge>
                              )}
                              {thread.ai_response_status === 'error' && (
                                <Badge variant="outline" className="text-xs bg-red-50 text-red-700 border-red-300 font-medium whitespace-nowrap">
                                  Draft Error
                                </Badge>
                              )}
                              {getCampaignName(thread.campaign) && (
                                <Badge variant="outline" className="text-xs bg-purple-50 text-purple-600 border-purple-200 whitespace-nowrap">
                                  <Briefcase className="h-3 w-3 mr-1" />
                                  {getCampaignName(thread.campaign)}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="p-4 border-t">
                  <div className="flex items-center justify-between">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage <= 1}
                    >
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Previous
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      Page {currentPage} of {totalPages} ({filteredThreads.length} total)
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage >= totalPages}
                    >
                      Next
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </div>
              )}
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Email Viewer & Response Generator */}
      <Card className="lg:col-span-2">
        {selectedThread ? (
          <>
            <CardHeader className="px-6 py-4 border-b">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div>
                  <CardTitle className="text-xl font-semibold mb-1">
                    {selectedThread.subject || "(No Subject)"}
                  </CardTitle>
                  <div className="text-sm text-gray-600">
                    <div>From: <span className="font-medium">{selectedThread.sender_name}</span></div>
                    <div>To: me</div>
                    <div className="text-xs text-gray-500 mt-1">
                      {formatTimestamp(selectedThread.created_at)}
                    </div>
                  </div>
                </div>
                <div className="flex items-start justify-end gap-2">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        Move to <ChevronDown className="h-4 w-4 ml-1" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => toggleStar(selectedThread, {} as React.MouseEvent)}>
                        {selectedThread.is_starred ? "Remove Star" : "Add Star"}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => archiveThread(selectedThread)}>
                        Archive Thread
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-6 py-4">
              {/* Messages */}
              <div className="mb-6">
                {messagesLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <RefreshCw className="h-6 w-6 animate-spin mr-2" />
                    <span>Loading messages...</span>
                  </div>
                ) : messages.length > 0 ? (
                  <div className="space-y-2 p-4">
                    {messages.map((message) => (
                      <div 
                        key={message.id}
                        className={cn(
                          "flex",
                          message.direction === 'IN' ? "justify-start" : "justify-end"
                        )}
                      >
                        <div className={cn(
                          "max-w-xs lg:max-w-md px-4 py-2 rounded-2xl",
                          message.direction === 'IN' 
                            ? "bg-gray-200 text-gray-900" 
                            : "bg-blue-500 text-white ml-auto"
                        )}>
                          <div 
                            className="text-sm leading-relaxed"
                            dangerouslySetInnerHTML={{ 
                              __html: sanitizeEmailBody(message.body) 
                            }}
                          />
                          <div className={cn(
                            "text-xs mt-1 opacity-70",
                            message.direction === 'IN' ? "text-gray-600" : "text-blue-100"
                          )}>
                            {formatTimestamp(message.timestamp)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>No messages in this thread yet.</p>
                  </div>
                )}
              </div>

              <div ref={messagesEndRef} />

              {/* Reply Section */}
              <div className="border-t pt-4 relative">
                {!isReplying ? (
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      onClick={generateAIResponse}
                      disabled={isGeneratingResponse}
                      className="bg-white"
                    >
                      {isGeneratingResponse ? (
                        <>
                          <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Zap className="mr-2 h-4 w-4" />
                          Generate AI Response
                        </>
                      )}
                    </Button>
                    <Button 
                      variant="outline"
                      onClick={() => {
                        setIsReplying(true);
                        if (selectedThread.ai_response_draft) {
                          setReplyContent(selectedThread.ai_response_draft);
                        }
                      }}
                      className="bg-white"
                    >
                      Reply
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="border rounded-lg bg-gray-50">
                      <Textarea
                        className="w-full min-h-[150px] text-sm border-0 bg-transparent resize-none focus:ring-0"
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                        placeholder="Type your reply here..."
                      />
                    </div>
                    <div className="flex justify-between">
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={saveDraft}>
                          <Save className="mr-2 h-3 w-3" />
                          Save Draft
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => {
                          setIsReplying(false);
                          setReplyContent("");
                        }}>
                          Cancel
                        </Button>
                      </div>
                      <Button size="sm" onClick={sendReply} disabled={isSending || !replyContent.trim()}>
                        {isSending ? (
                          <>
                            <RefreshCw className="mr-2 h-3 w-3 animate-spin" />
                            Sending...
                          </>
                        ) : (
                          <>
                            <Send className="mr-2 h-3 w-3" />
                            Send Reply
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}

                {/* Floating Action Buttons */}
                {showFloatingActions && !isReplying && (
                  <div className="fixed bottom-6 right-6 flex flex-col gap-2 z-50">
                    <Button 
                      onClick={generateAIResponse}
                      disabled={isGeneratingResponse}
                      className="h-14 shadow-lg hover:shadow-xl transition-shadow bg-white border border-gray-200 text-gray-900 hover:bg-gray-50"
                    >
                      <Zap className="h-5 w-5" />
                    </Button>
                    <Button 
                      onClick={() => {
                        setIsReplying(true);
                        if (selectedThread.ai_response_draft) {
                          setReplyContent(selectedThread.ai_response_draft);
                        }
                      }}
                      className="h-14 shadow-lg hover:shadow-xl transition-shadow bg-white border border-gray-200 text-gray-900 hover:bg-gray-50"
                    >
                      <MessageSquare className="h-5 w-5" />
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </>
        ) : (
          <div className="h-[calc(100vh-300px)] flex items-center justify-center">
            <div className="text-center">
              <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium">No thread selected</h3>
              <p className="text-muted-foreground mt-2 max-w-md">
                Select an email thread from the inbox to view its messages and compose replies.
              </p>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}                                                                                                                                                                                                                                                                                                                                                                                                                                                                