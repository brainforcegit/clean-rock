import React from 'react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Link2, TrendingUp, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface BacklinkAnalysisProps {
  // Props for future implementation
}

function BacklinkAnalysisComponent({}: BacklinkAnalysisProps) {
  return (
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value="backlink-analysis" className="border border-neutral-200 rounded-lg">
        <AccordionTrigger className="px-4 hover:no-underline">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-primary-600" />
            <span className="font-medium text-neutral-900 text-sm">Backlink Analysis</span>
            <Badge variant="secondary" className="ml-2 text-xs bg-amber-50 text-amber-700 border-amber-200">
              Coming Soon
            </Badge>
          </div>
        </AccordionTrigger>
        <AccordionContent className="px-4">
          <div className="space-y-4 py-2">
            <div className="flex items-start gap-3 p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-lg border border-amber-200">
              <Sparkles className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
              <div className="space-y-2 flex-1">
                <p className="text-sm font-medium text-neutral-900">
                  Advanced Backlink Intelligence - Coming Soon
                </p>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  We're building powerful backlink analysis features to help you understand exactly how many quality backlinks you need to outrank your competitors.
                </p>
                <div className="space-y-2 mt-3">
                  <div className="flex items-center gap-2 text-xs text-neutral-700">
                    <TrendingUp className="h-3 w-3 text-amber-600" />
                    <span>Calculate backlinks needed to outrank competitors</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-neutral-700">
                    <TrendingUp className="h-3 w-3 text-amber-600" />
                    <span>Analyze competitor backlink profiles</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-neutral-700">
                    <TrendingUp className="h-3 w-3 text-amber-600" />
                    <span>Domain authority comparisons</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-neutral-700">
                    <TrendingUp className="h-3 w-3 text-amber-600" />
                    <span>Link quality and relevance scoring</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

export const BacklinkAnalysis = React.memo(BacklinkAnalysisComponent);