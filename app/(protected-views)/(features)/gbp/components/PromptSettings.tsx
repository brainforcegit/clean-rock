"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Info, Sparkles } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/contexts/auth-context";
import { useGbpStore } from "../store/gbpStore";
import { GmbService } from "@/lib/api";
import type { CustomPromptRequestRequest } from "@/lib/api/generated/models/CustomPromptRequestRequest";
import type { GenerateCustomPostRequestRequest } from "@/lib/api/generated/models/GenerateCustomPostRequestRequest";
import { useToast } from "@/components/hooks/use-toast";

export default function PromptSettings() {
  const { user } = useAuth();
  const [gbpPrompt, setGbpPrompt] = useState("");
  const { selectedLocationId } = useGbpStore();
  const { toast } = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [previewText, setPreviewText] = useState<string | null>(null);
  const [remainingPreviews, setRemainingPreviews] = useState<number | null>(null);

  const handleUnlockAccess = () => {
    // Trigger Crisp chat with message about prompt settings access
    if (typeof window !== 'undefined' && (window as any).$crisp) {
      (window as any).$crisp.push(['do', 'chat:open']);
      (window as any).$crisp.push(['do', 'message:send', ['text', 'I want early access to AI Prompt Settings for GBP!']]);
    }
  };

  const handleSavePrompt = async () => {
    if (!selectedLocationId) {
      toast({ title: 'Select a location', description: 'Choose a GBP location first.', variant: 'destructive' });
      return;
    }
    if (!gbpPrompt.trim()) {
      toast({ title: 'Empty prompt', description: 'Please write a prompt to save.', variant: 'destructive' });
      return;
    }
    try {
      setIsSaving(true);
      const body: CustomPromptRequestRequest = { custom_prompt: gbpPrompt.trim() };
      await GmbService.gmbLocationsSetCustomPromptCreate(String(selectedLocationId), body);
      toast({ title: 'Saved', description: 'Custom prompt saved for this location.' });
    } catch (error: any) {
      console.error('Failed to save custom prompt:', error);
      toast({ title: 'Error', description: 'Could not save prompt. Try again.', variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const handlePreview = async () => {
    if (!selectedLocationId) {
      toast({ title: 'Select a location', description: 'Choose a GBP location first.', variant: 'destructive' });
      return;
    }
    if (!gbpPrompt.trim()) {
      toast({ title: 'Empty prompt', description: 'Please write a prompt to preview.', variant: 'destructive' });
      return;
    }
    try {
      setIsPreviewing(true);
      const body: GenerateCustomPostRequestRequest = { custom_prompt: gbpPrompt.trim() };
      const resp = await GmbService.gmbLocationsGenerateCustomPostPreviewCreate(String(selectedLocationId), body);
      setPreviewText(resp.content);
      if (typeof resp.remaining_previews === 'number') setRemainingPreviews(resp.remaining_previews);
      toast({ title: 'Preview generated', description: `Remaining previews today: ${resp.remaining_previews}` });
    } catch (error: any) {
      console.error('Failed to generate preview:', error);
      const msg = error?.body?.message || 'Daily preview limit reached or server error.';
      toast({ title: 'Preview failed', description: msg, variant: 'destructive' });
    } finally {
      setIsPreviewing(false);
    }
  };

  return (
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
                <p className="text-sm">Customize AI prompts for GBP content generation</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <CardDescription className="text-sm mt-1">
          Control AI content for your business
        </CardDescription>
      </CardHeader>
      
      <CardContent className="px-5 pb-5 space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700 flex items-center gap-1">
            GBP Prompt
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="h-3 w-3 text-gray-400" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-xs">Guide AI when creating your GBP content</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </label>
          <Textarea
            placeholder="Focus on customer benefits and local community..."
            value={gbpPrompt}
            onChange={(e) => setGbpPrompt(e.target.value)}
            disabled={false}
            className="min-h-[80px] text-sm resize-none focus:ring-1 focus:ring-blue-500 border-gray-200 bg-gray-50"
          />
        </div>

        <div className="flex gap-2">
          <Button 
            onClick={handleSavePrompt}
            className="w-1/2 bg-blue-600 hover:bg-blue-700"
            size="sm"
            disabled={isSaving}
            title={!selectedLocationId ? 'Select a location first' : ''}
          >
            {isSaving ? 'Saving...' : 'Save Prompt'}
          </Button>
          <Button 
            onClick={handlePreview}
            className="w-1/2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700"
            size="sm"
            disabled={isPreviewing}
            title={!selectedLocationId ? 'Select a location first' : ''}
          >
            <Sparkles className="h-4 w-4 mr-2" />
            {isPreviewing ? 'Generating...' : 'Preview Post'}
          </Button>
        </div>

        {previewText && (
          <div className="mt-3 p-3 border border-gray-200 rounded bg-white">
            <div className="text-xs text-gray-500 mb-2">
              {remainingPreviews !== null ? `${remainingPreviews} previews left today` : ''}
            </div>
            <div className="text-sm whitespace-pre-wrap">{previewText}</div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}