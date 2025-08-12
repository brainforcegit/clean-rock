import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Pencil, ChevronRight, Tag, X } from "lucide-react";
import { GMBLocationWithResource, GmbService } from "@/lib/api/generated";
import type { CustomPromptRequestRequest } from "@/lib/api/generated";
import type { GenerateCustomPostRequestRequest } from "@/lib/api/generated";
import { toast } from "@/components/hooks/use-toast";
import { useGbpStore } from "../store/gbpStore";

interface LocationCardProps {
  location: GMBLocationWithResource;
}

export default function LocationCard({ location }: LocationCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [title, setTitle] = useState(location.title);
  const [businessDescription, setBusinessDescription] = useState(location.business_description || '');
  const [keywords, setKeywords] = useState(location.keywords || '');
  const [keywordInput, setKeywordInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [gbpPrompt, setGbpPrompt] = useState(location.custom_post_prompt || "");
  const [isSavingPrompt, setIsSavingPrompt] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [previewText, setPreviewText] = useState<string | null>(null);
  const [remainingPreviews, setRemainingPreviews] = useState<number | null>(null);

  // Subtle hint text for prompt ideas
  const templateHint = "Templates: Promotion, Event, Pro Tip, Community";

  const hasOptionalSetup = !businessDescription || !keywords;

  const { setSelectedLocationId } = useGbpStore();

  const handleToggleExpand = () => {
    const next = !isExpanded;
    setIsExpanded(next);
    if (next) {
      // store the selected location id for other components (e.g., PromptSettings)
      setSelectedLocationId(location.location_id);
    }
  };

  const handleAddKeyword = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && keywordInput.trim()) {
      const keyword = keywordInput.trim();
      const updatedKeywords = keywords ? `${keywords}, ${keyword}` : keyword;
      setKeywords(updatedKeywords);
      setKeywordInput('');
    }
  };

  const handleRemoveKeyword = (keywordToRemove: string) => {
    const keywordList = keywords.split(',').map(k => k.trim());
    const filteredKeywords = keywordList.filter(k => k !== keywordToRemove).join(', ');
    setKeywords(filteredKeywords);
  };

  const handleSaveLocationData = async (e: React.MouseEvent) => {
    e.stopPropagation();

    try {
      setSaving(true);
      
      await GmbService.gmbLocationsUpdateDetailsPartialUpdate(location.location_id, {
        title: title,
        business_description: businessDescription,
        keywords: keywords
      })
      

      toast({
        title: "Location updated",
        description: "Location information has been updated successfully."
      });
      setSaving(false);
    }
    catch (error) {
      console.error('Error saving location data:', error);
      toast({
        title: "Error",
        description: "Failed to save location information. Please try again."
      });
      setSaving(false);
    }
    finally{
      setIsExpanded(false);
    }
    

  };

  const handleSavePrompt = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!gbpPrompt.trim()) {
      toast({ title: "Empty prompt", description: "Please write a prompt to save.", variant: "destructive" });
      return;
    }
    try {
      setIsSavingPrompt(true);
      const body: CustomPromptRequestRequest = { custom_prompt: gbpPrompt.trim() };
      await GmbService.gmbLocationsSetCustomPromptCreate(String(location.location_id), body);
      toast({ title: "Saved", description: "Custom prompt saved for this location." });
    } catch (error: any) {
      console.error("Failed to save custom prompt:", error);
      toast({ title: "Error", description: "Could not save prompt. Try again.", variant: "destructive" });
    } finally {
      setIsSavingPrompt(false);
    }
  };

  const handlePreview = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!gbpPrompt.trim()) {
      toast({ title: "Empty prompt", description: "Please write a prompt to preview.", variant: "destructive" });
      return;
    }
    try {
      setIsPreviewing(true);
      const body: GenerateCustomPostRequestRequest = { custom_prompt: gbpPrompt.trim() };
      const resp = await GmbService.gmbLocationsGenerateCustomPostPreviewCreate(String(location.location_id), body);
      setPreviewText(resp.content);
      if (typeof (resp as any).remaining_previews === "number") setRemainingPreviews((resp as any).remaining_previews);
      toast({ title: "Preview generated", description: `Remaining previews today: ${(resp as any).remaining_previews}` });
    } catch (error: any) {
      console.error("Failed to generate preview:", error);
      const msg = error?.body?.error || "Daily preview limit reached or server error.";
      toast({ title: "Preview failed", description: msg, variant: "destructive" });
    } finally {
      setIsPreviewing(false);
    }
  };


  return (
    <div className={`rounded-md border overflow-hidden transition-all duration-300 ${isExpanded ? 'border-blue-600' : 'border-gray-300'}`}>
      <div
        className={`p-3 flex items-start justify-between cursor-pointer ${isExpanded ? 'bg-blue-50/50' : 'bg-gray-50/50'}`}
        onClick={handleToggleExpand}
      >
        <div className="flex items-start justify-between w-full gap-2">
          <div className="flex-1">
            <div className="font-medium">{location.title}</div>
            <div className="text-sm text-gray-500">
              {location.address || location.phone || ''}
              {businessDescription && (
                <div className="mt-2 text-xs text-gray-600">
                  {businessDescription}
                </div>
              )}
            </div>
            
            <div className="mt-4 flex flex-wrap gap-1">
              {keywords && keywords.split(',').map((keyword, index) => (
                keyword.trim() && (
                  <Badge key={index} variant="outline" className="text-xs px-3">
                    {keyword.trim()}
                  </Badge>
                )
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {hasOptionalSetup && (
              <Badge variant="outline" className="bg-white border-orange-200 text-gray-600 flex items-center gap-1 px-2 py-1 h-6">
                <Pencil className="h-3 w-3" />
                Optional setup
              </Badge>
            )}
            <ChevronRight className={`h-5 w-5 text-gray-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="p-4 bg-blue-50/50 border-t border-gray-100">
          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor={`title-${location.resource_name}`} className="block text-sm font-medium">
                Location Name
              </label>
              <Input
                id={`title-${location.resource_name}`}
                placeholder="Enter location name..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label htmlFor={`business-description-${location.resource_name}`} className="block text-sm font-medium">
                Business Description
              </label>
              <Textarea
                id={`business-description-${location.resource_name}`}
                placeholder="Describe this location, services, and unique selling points..."
                value={businessDescription}
                onChange={(e) => setBusinessDescription(e.target.value)}
                className="min-h-[100px]"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor={`custom-prompt-${location.resource_name}`} className="block text-sm font-medium">
                Custom Prompt (applies to GBP posts)
              </label>
              <p className="text-xs text-gray-400 mt-1">{templateHint}</p>
              <Textarea
                id={`custom-prompt-${location.resource_name}`}
                placeholder="Focus on customer benefits and local community..."
                value={gbpPrompt}
                onChange={(e) => setGbpPrompt(e.target.value)}
                className="min-h-[80px] text-sm"
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={handleSavePrompt} disabled={isSavingPrompt}>
                  {isSavingPrompt ? "Saving..." : "Save Prompt"}
                </Button>
                <Button size="sm" onClick={handlePreview} disabled={isPreviewing} variant="secondary">
                  {isPreviewing ? "Generating..." : "Preview Post"}
                </Button>
              </div>
              {previewText && (
                <div className="mt-3 p-3 border border-gray-200 rounded bg-white">
                  <div className="text-xs text-gray-500 mb-2">
                    {remainingPreviews !== null ? `${remainingPreviews} previews left today` : ""}
                  </div>
                  <div className="text-sm whitespace-pre-wrap">{previewText}</div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor={`keywords-${location.resource_name}`} className="text-sm font-medium flex items-center">
                <Tag className="h-4 w-4 mr-1.5" /> Keywords
              </label>
              <div className="flex flex-col gap-2">
                <Input
                  id={`keywords-${location.resource_name}`}
                  placeholder="Add keywords (press Enter)..."
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  onKeyDown={handleAddKeyword}
                />
                {keywords && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {keywords.split(',').map((keyword, index) => (
                      keyword.trim() && (
                        <Badge key={index} variant="default" className="px-3 py-1 flex items-center gap-2">
                          {keyword.trim()}
                          <X 
                            className="h-4 w-4 cursor-pointer hover:text-white" 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveKeyword(keyword.trim());
                            }} 
                          />
                        </Badge>
                      )
                    ))}
                  </div>
                )}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Add keywords related to this location that you want to rank for
              </p>
            </div>

            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={handleSaveLocationData}
                disabled={saving}
                className={`${saving ? 'animate-pulse cursor-not-allowed' : ''}`}
              >
                {saving ? 'Saving...' : 'Save Information'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}  