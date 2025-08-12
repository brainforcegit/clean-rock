"use client";

import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Doc } from "@/convex/_generated/dataModel";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/components/hooks/use-toast";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Loader2, 
  Send, 
  Copy, 
  X,
  User,
  Bot,
  CheckCircle,
  RefreshCw,
  Paperclip,
  FileText,
  Plus,
  Trash2,
  ChevronRight,
  Sparkles,
  ArrowRight,
  Settings,
  MessageSquare
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/auth-context";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface AssetChatSidebarProps {
  asset: {
    _id: string;
    format: string;
    content: string;
  } | null;
  isOpen: boolean;
  onClose: () => void;
  brandTone?: string;
  onAssetUpdate?: (newContent: string) => void;
}

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  attachedTemplates?: Array<{
    id: string;
    name: string;
    format: string;
  }>;
};

export function AssetChatSidebar({ asset, isOpen, onClose, brandTone, onAssetUpdate }: AssetChatSidebarProps) {
  const { toast } = useToast();
  const chatWithAsset = useAction(api.chat.chatWithAsset);
  const chatWithTemplates = useAction(api.chat.chatWithAssetAndTemplates);
  const updateAsset = useMutation(api.chat.updateAssetContent);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "initial",
      role: "assistant",
      content: "Ready to improve your content.\n\n• Modify tone or style\n• Request specific changes\n• Attach templates for reference\n• Convert between formats",
      timestamp: new Date(),
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [attachedTemplates, setAttachedTemplates] = useState<Doc<"templates">[]>([]);
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);

  // Fetch user's templates
  const { user } = useAuth();
  const templates = useQuery(api.templates.getTemplatesByOwner, 
    user?.email ? { ownerEmail: user.email } : "skip"
  );

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [input]);

  const handleSend = async () => {
    if (!input.trim() || isLoading || !asset) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
      attachedTemplates: attachedTemplates.map(t => ({
        id: t._id,
        name: t.name,
        format: t.format
      }))
    };

    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      let response;
      
      if (attachedTemplates.length > 0) {
        // Use enhanced chat with templates
        response = await chatWithTemplates({
          assetId: asset._id as any,
          message: userMessage.content,
          attachedTemplateIds: attachedTemplates.map(t => t._id as any),
          model: "gpt-4o",
          brandTone,
        });
      } else {
        // Use regular chat
        response = await chatWithAsset({
          assetId: asset._id as any,
          message: userMessage.content,
          model: "gpt-4o",
          brandTone,
        });
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: response.response,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      toast({
        title: "Failed to send message",
        description: "Please try again",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async (text: string, messageId: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(messageId);
    setTimeout(() => setCopiedId(null), 2000);
    toast({
      title: "Copied to clipboard",
      description: "The message has been copied",
    });
  };

  const applyChanges = async (content: string) => {
    if (!asset) return;
    
    try {
      await updateAsset({
        assetId: asset._id as any,
        newContent: content,
      });
      
      if (onAssetUpdate) {
        onAssetUpdate(content);
      }
      
      toast({
        title: "Content updated",
        description: "Your changes have been applied",
      });
    } catch (error) {
      toast({
        title: "Failed to update",
        description: "Please try again",
        variant: "destructive",
      });
    }
  };

  const attachTemplate = (template: Doc<"templates">) => {
    if (!attachedTemplates.find(t => t._id === template._id)) {
      setAttachedTemplates([...attachedTemplates, template]);
      setShowTemplateSelector(false);
    }
  };

  const detachTemplate = (templateId: string) => {
    setAttachedTemplates(attachedTemplates.filter(t => t._id !== templateId));
  };

  if (!isOpen) return null;

  return (
    <TooltipProvider>
      <div className={cn(
        "fixed right-0 top-0 h-screen w-[400px] bg-background border-l shadow-lg z-50",
        "flex flex-col transition-transform duration-300 ease-in-out",
        isOpen ? "translate-x-0" : "translate-x-full"
      )}>
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-primary" />
            <h2 className="font-semibold">Content Assistant</h2>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Current Asset Context */}
        {asset && (
          <div className="px-4 py-3 bg-muted/30 border-b">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium">
                  {asset.format.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ")}
                </span>
              </div>
              <Badge variant="secondary" className="text-xs">
                {asset.content.split(' ').length} words
              </Badge>
            </div>
          </div>
        )}

        {/* Attached Templates */}
        {attachedTemplates.length > 0 && (
          <div className="px-4 py-2 border-b bg-muted/20">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-muted-foreground">ATTACHED TEMPLATES</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs"
                onClick={() => setShowTemplateSelector(true)}
              >
                <Plus className="h-3 w-3 mr-1" />
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-1">
              {attachedTemplates.map(template => (
                <Badge key={template._id} variant="secondary" className="text-xs pr-1">
                  <FileText className="h-3 w-3 mr-1" />
                  {template.name}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-4 w-4 p-0 ml-1 hover:bg-transparent"
                    onClick={() => detachTemplate(template._id)}
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Messages */}
        <ScrollArea ref={scrollRef} className="flex-1 px-4">
          <div className="py-4 space-y-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "flex gap-3",
                  message.role === "user" && "flex-row-reverse"
                )}
              >
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className={cn(
                    "text-xs",
                    message.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                  )}>
                    {message.role === "user" ? <User className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                  </AvatarFallback>
                </Avatar>
                
                <div className={cn(
                  "flex-1 space-y-2",
                  message.role === "user" && "flex flex-col items-end"
                )}>
                  <div className={cn(
                    "rounded-lg px-3 py-2 max-w-[85%]",
                    message.role === "user" 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-muted"
                  )}>
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    
                    {message.attachedTemplates && message.attachedTemplates.length > 0 && (
                      <div className="mt-2 pt-2 border-t border-primary-foreground/20">
                        <div className="flex flex-wrap gap-1">
                          {message.attachedTemplates.map(t => (
                            <Badge key={t.id} variant="secondary" className="text-xs">
                              <FileText className="h-3 w-3 mr-1" />
                              {t.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {message.role === "assistant" && message.id !== "initial" && (
                    <div className="flex gap-1">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2"
                            onClick={() => copyToClipboard(message.content, message.id)}
                          >
                            {copiedId === message.id ? (
                              <CheckCircle className="h-3 w-3" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Copy</TooltipContent>
                      </Tooltip>
                      
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2"
                            onClick={() => applyChanges(message.content)}
                          >
                            <RefreshCw className="h-3 w-3" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Apply changes</TooltipContent>
                      </Tooltip>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3">
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-muted">
                    <Sparkles className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="bg-muted rounded-lg px-3 py-2 flex items-center gap-2">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  <span className="text-sm text-muted-foreground">Thinking...</span>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Template Selector Dropdown */}
        {showTemplateSelector && templates && (
          <div className="absolute bottom-[120px] left-4 right-4 bg-background border rounded-lg shadow-lg max-h-[200px] overflow-y-auto">
            <div className="p-2">
              <div className="text-xs font-medium text-muted-foreground px-2 py-1">SELECT TEMPLATE</div>
              {templates.map((template: Doc<"templates">) => (
                <Button
                  key={template._id}
                  variant="ghost"
                  className="w-full justify-start text-sm"
                  onClick={() => attachTemplate(template)}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  {template.name}
                  <Badge variant="outline" className="ml-auto text-xs">
                    {template.format}
                  </Badge>
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Input Area */}
        <div className="border-t p-4">
          <div className="flex items-end gap-2">
            <div className="flex-1 relative">
              <Textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask me anything about your content..."
                className="resize-none pr-10 min-h-[44px] max-h-[120px]"
                rows={1}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
              />
              <div className="absolute right-2 bottom-2 flex items-center gap-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0"
                      onClick={() => setShowTemplateSelector(!showTemplateSelector)}
                    >
                      <Paperclip className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Attach template</TooltipContent>
                </Tooltip>
              </div>
            </div>
            <Button 
              onClick={handleSend} 
              disabled={isLoading || !input.trim()}
              size="sm"
              className="h-[44px] px-3"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-muted-foreground">
              Press Enter to send • Shift+Enter for new line
            </p>
            {attachedTemplates.length === 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2 text-xs text-muted-foreground"
                onClick={() => setShowTemplateSelector(true)}
              >
                <Paperclip className="h-3 w-3 mr-1" />
                Attach template
              </Button>
            )}
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}