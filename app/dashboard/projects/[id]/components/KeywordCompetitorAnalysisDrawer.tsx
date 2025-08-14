"use client";

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getRankingColor } from "@/lib/ranking-utils";
import { useKeywordDrawerStore } from "@/store/keywordDrawerStore";

// Mock data for keyword competitors (this would come from props or API in real implementation)
const mockKeywordCompetitors = {
  "AI automation tools": [
    { company: "TechCorp", avgRanking: 1.2, chatgpt: 1, perplexity: 2, claude: 1, gemini: 1 },
    { company: "AutomateAI", avgRanking: 2.8, chatgpt: 3, perplexity: 2, claude: 3, gemini: 3 },
    { company: "FlowTech", avgRanking: 4.1, chatgpt: 4, perplexity: 5, claude: 4, gemini: 3 },
    { company: "SmartSys", avgRanking: 5.2, chatgpt: 6, perplexity: 4, claude: 5, gemini: 6 },
  ],
  "enterprise software solutions": [
    { company: "TechCorp", avgRanking: 2.0, chatgpt: 1, perplexity: 3, claude: 2, gemini: 2 },
    { company: "EnterprisePro", avgRanking: 1.5, chatgpt: 2, perplexity: 1, claude: 1, gemini: 2 },
    { company: "BusinessFlow", avgRanking: 3.2, chatgpt: 3, perplexity: 4, claude: 3, gemini: 3 },
  ],
  "business process automation": [
    { company: "TechCorp", avgRanking: 1.2, chatgpt: 2, perplexity: 1, claude: 1, gemini: 1 },
    { company: "ProcessAI", avgRanking: 3.0, chatgpt: 3, perplexity: 3, claude: 3, gemini: 3 },
    { company: "WorkflowPro", avgRanking: 4.5, chatgpt: 5, perplexity: 4, claude: 4, gemini: 5 },
  ],
  "workflow optimization": [
    { company: "TechCorp", avgRanking: 3.0, chatgpt: 4, perplexity: 2, claude: 3, gemini: 3 },
    { company: "OptimizeFlow", avgRanking: 2.2, chatgpt: 2, perplexity: 3, claude: 2, gemini: 2 },
    { company: "EfficiencyAI", avgRanking: 4.8, chatgpt: 5, perplexity: 5, claude: 4, gemini: 5 },
  ],
  "digital transformation": [
    { company: "TechCorp", avgRanking: 1.5, chatgpt: 1, perplexity: 1, claude: 2, gemini: 1 },
    { company: "TransformCorp", avgRanking: 2.8, chatgpt: 3, perplexity: 2, claude: 3, gemini: 3 },
    { company: "DigitalFirst", avgRanking: 3.5, chatgpt: 4, perplexity: 3, claude: 3, gemini: 4 },
  ],
};

export default function KeywordCompetitorAnalysisDrawer() {
  const { isOpen, selectedKeyword, competitors, closeDrawer } = useKeywordDrawerStore();

  // Use provided competitors or fall back to mock data
  const competitorData = competitors || 
    (selectedKeyword ? mockKeywordCompetitors[selectedKeyword as keyof typeof mockKeywordCompetitors] : null);

  return (
    <Sheet open={isOpen} onOpenChange={closeDrawer}>
      <SheetContent className="w-[50vw] sm:max-w-none px-10">
        <SheetHeader className="px-0">
          <SheetTitle className="text-lg font-light">
            Companies ranking for "{selectedKeyword}"
          </SheetTitle>
        </SheetHeader>
        <div className="mt-6 space-y-4">
          {selectedKeyword && competitorData && (
            <>
              <div className="text-sm text-muted-foreground font-light">
                Average rankings across all AI search engines
              </div>
              <div className="space-y-3">
                {competitorData.map((competitor: any, idx: number) => (
                  <Card key={idx} className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                          <span className="text-xs font-medium text-primary">
                            {competitor.company.slice(0, 2).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium">{competitor.company}</p>
                          <p className="text-xs text-muted-foreground">
                            Avg. Ranking: #{competitor.avgRanking}
                          </p>
                        </div>
                      </div>
                      <Badge 
                        variant="outline" 
                        className={`${getRankingColor(competitor.avgRanking)}`}
                      >
                        #{competitor.avgRanking}
                      </Badge>
                    </div>
                    
                    <div className="grid grid-cols-4 gap-3 text-xs">
                      <div className="text-center">
                        <p className="text-muted-foreground mb-2 font-light">ChatGPT</p>
                        <Badge variant="outline" className={`text-xs font-light px-2 py-1 ${getRankingColor(competitor.chatgpt)}`}>
                          #{competitor.chatgpt}
                        </Badge>
                      </div>
                      <div className="text-center">
                        <p className="text-muted-foreground mb-2 font-light">Perplexity</p>
                        <Badge variant="outline" className={`text-xs font-light px-2 py-1 ${getRankingColor(competitor.perplexity)}`}>
                          #{competitor.perplexity}
                        </Badge>
                      </div>
                      <div className="text-center">
                        <p className="text-muted-foreground mb-2 font-light">Claude</p>
                        <Badge variant="outline" className={`text-xs font-light px-2 py-1 ${getRankingColor(competitor.claude)}`}>
                          #{competitor.claude}
                        </Badge>
                      </div>
                      <div className="text-center">
                        <p className="text-muted-foreground mb-2 font-light">Gemini</p>
                        <Badge variant="outline" className={`text-xs font-light px-2 py-1 ${getRankingColor(competitor.gemini)}`}>
                          #{competitor.gemini}
                        </Badge>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}