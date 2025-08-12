"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Info, Lock, Save, Sparkles, FileText, ChevronDown, ChevronUp } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/auth-context";
import { cn } from "@/lib/utils";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

export default function CitationPromptSettings() {
  const { user } = useAuth();
  const [titlePrompt, setTitlePrompt] = useState("");
  const [descriptionPrompt, setDescriptionPrompt] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  
  // Check if user is premium
  const isPremium = user?.is_premium || 
    (user?.subscription?.plan && user.subscription.plan.toLowerCase() !== 'free');

  const handleSave = async () => {
    if (!isPremium) return;
    
    setIsSaving(true);
    // TODO: Implement save logic to backend
    setTimeout(() => {
      setIsSaving(false);
    }, 1000);
  };

  return (
    <Card className={cn(
      "shadow-sm border-gray-100 mb-8",
      !isPremium && "opacity-75"
    )}>
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger className="w-full">
          <CardHeader className="py-4 px-5 pb-3 hover:bg-gray-50/50 transition-colors">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <FileText className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <CardTitle className="text-lg font-semibold">Citation AI Prompts</CardTitle>
                  <CardDescription className="text-sm mt-0.5 text-left">
                    Customize AI-generated citation content
                  </CardDescription>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!isPremium && (
                  <Badge variant="secondary" className="bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 border-0">
                    <Lock className="h-3 w-3 mr-1" />
                    Premium
                  </Badge>
                )}
                {isOpen ? <ChevronUp className="h-4 w-4 text-gray-400" /> : <ChevronDown className="h-4 w-4 text-gray-400" />}
              </div>
            </div>
          </CardHeader>
        </CollapsibleTrigger>
        
        <CollapsibleContent>
          <CardContent className="px-5 pb-5 space-y-4">
        {!isPremium ? (
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-white/50 to-white z-10 rounded-lg" />
            <div className="blur-[2px] pointer-events-none">
              <PromptFields 
                titlePrompt={titlePrompt}
                descriptionPrompt={descriptionPrompt}
                setTitlePrompt={setTitlePrompt}
                setDescriptionPrompt={setDescriptionPrompt}
                disabled={true}
              />
            </div>
            <div className="absolute inset-0 flex items-center justify-center z-20">
              <div className="bg-white/95 backdrop-blur-sm rounded-lg p-6 shadow-lg border border-gray-100 max-w-sm text-center">
                <Sparkles className="h-8 w-8 text-blue-600 mx-auto mb-3" />
                <h3 className="font-semibold text-gray-900 mb-2">Unlock Citation AI</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Customize how AI creates your citations
                </p>
                <Button 
                  onClick={() => {
                    // TODO: Trigger Crisp chat with message about citation prompts access
                    if (typeof window !== 'undefined' && (window as any).$crisp) {
                      (window as any).$crisp.push(['do', 'chat:open']);
                      (window as any).$crisp.push(['do', 'message:send', ['text', 'I want access to Citation AI Prompts!']]);
                    }
                  }}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                >
                  I want access!
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <PromptFields 
              titlePrompt={titlePrompt}
              descriptionPrompt={descriptionPrompt}
              setTitlePrompt={setTitlePrompt}
              setDescriptionPrompt={setDescriptionPrompt}
              disabled={false}
            />
            <Button 
              onClick={handleSave}
              disabled={isSaving}
              className="w-full"
              size="sm"
            >
              {isSaving ? (
                <>
                  <div className="size-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Citation Prompts
                </>
              )}
            </Button>
          </>
        )}
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  );
}

interface PromptFieldsProps {
  titlePrompt: string;
  descriptionPrompt: string;
  setTitlePrompt: (value: string) => void;
  setDescriptionPrompt: (value: string) => void;
  disabled: boolean;
}

function PromptFields({ titlePrompt, descriptionPrompt, setTitlePrompt, setDescriptionPrompt, disabled }: PromptFieldsProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700 flex items-center gap-1">
          Citation Title Prompt
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Info className="h-3 w-3 text-gray-400" />
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <p className="text-xs">Guide AI for citation titles</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </label>
        <Textarea
          placeholder="Create compelling titles that highlight expertise..."
          value={titlePrompt}
          onChange={(e) => setTitlePrompt(e.target.value)}
          disabled={disabled}
          className="min-h-[80px] text-sm resize-none focus:ring-1 focus:ring-blue-500 border-gray-200"
        />
      </div>
      
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700 flex items-center gap-1">
          Citation Description Prompt
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <Info className="h-3 w-3 text-gray-400" />
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <p className="text-xs">Guide AI for citation descriptions</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </label>
        <Textarea
          placeholder="Write detailed descriptions emphasizing local presence..."
          value={descriptionPrompt}
          onChange={(e) => setDescriptionPrompt(e.target.value)}
          disabled={disabled}
          className="min-h-[80px] text-sm resize-none focus:ring-1 focus:ring-blue-500 border-gray-200"
        />
      </div>
    </div>
  );
}