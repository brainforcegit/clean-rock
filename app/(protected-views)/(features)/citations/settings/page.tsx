"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Info, Sparkles } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/auth-context";

export default function CitationsSettingsPage() {
  const { user } = useAuth();
  const [citationPrompt, setCitationPrompt] = useState("");

  const handleUnlockAccess = () => {
    // Trigger Crisp chat with message about citations prompt settings access
    if (typeof window !== 'undefined' && (window as any).$crisp) {
      (window as any).$crisp.push(['do', 'chat:open']);
      (window as any).$crisp.push(['do', 'message:send', ['text', 'I want early access to AI Prompt Settings for Citations!']]);
    }
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Citations Settings</h1>
        <p className="text-gray-600">Customize how AI generates your business descriptions and keywords for citations</p>
      </div>

      <Card className="shadow-sm border-gray-100">
        <CardHeader className="py-4 px-5 pb-3">
          <div className="flex items-center gap-2">
            <CardTitle className="text-lg font-semibold">AI Prompt Settings</CardTitle>
            <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded font-medium">new</span>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="h-4 w-4 text-gray-400" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-sm">Customize AI prompts for citations content generation</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <CardDescription className="text-sm mt-1">
            Control how AI generates content for your citations
          </CardDescription>
        </CardHeader>
        
        <CardContent className="px-5 pb-5 space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-700 flex items-center gap-1">
              Citations Prompt
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-3 w-3 text-gray-400" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <p className="text-xs">Guide AI when creating your citations content</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </label>
            <Textarea
              placeholder="Focus on local expertise, years of service, unique value propositions..."
              value={citationPrompt}
              onChange={(e) => setCitationPrompt(e.target.value)}
              disabled={true}
              className="min-h-[80px] text-sm resize-none focus:ring-1 focus:ring-blue-500 border-gray-200 bg-gray-50"
            />
          </div>

          <Button 
            onClick={handleUnlockAccess}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
            size="sm"
          >
            <Sparkles className="h-4 w-4 mr-2" />
            Unlock early access
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}