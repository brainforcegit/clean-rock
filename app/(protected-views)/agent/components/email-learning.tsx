"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  MessageSquare, 
  ChevronRight, 
  Send,
  Sparkles,
  Lightbulb,
  AlertCircle,
  ArrowRight
} from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface AnalysisResult {
  sentiment: string;
  tone: string;
  opportunities: string[];
  suggestions: string[];
}

export function EmailLearning() {
  const [userConversation, setUserConversation] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResults, setAnalysisResults] = useState<AnalysisResult | null>(null);
  
  // Mock analysis results
  const mockAnalysisResults: AnalysisResult = {
    sentiment: "Positive",
    tone: "Professional",
    opportunities: [
      "Customer mentioned interest in additional services",
      "Follow-up requested about pricing options",
      "Potential for upselling premium support"
    ],
    suggestions: [
      "Provide specific pricing information for requested services",
      "Include testimonials from similar clients",
      "Offer a discovery call to discuss requirements in detail"
    ]
  };
  
  const analyzeConversation = () => {
    if (!userConversation.trim()) {
      return;
    }
    
    setIsAnalyzing(true);
    
    // Simulate API call delay
    setTimeout(() => {
      setAnalysisResults(mockAnalysisResults);
      setIsAnalyzing(false);
    }, 1500);
  };
  
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Email History Analysis</h2>
        <p className="text-muted-foreground">
          Analyze past email conversations to improve future communications
        </p>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left side - Conversation input */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-blue-500" />
              Paste Your Conversation
            </CardTitle>
            <CardDescription>
              Paste an email thread to get insights and suggestions
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="conversation">Email Conversation</Label>
              <Textarea 
                id="conversation" 
                className="min-h-[300px]" 
                placeholder="Paste your email conversation here. Include both your messages and the recipient's replies for best results."
                value={userConversation}
                onChange={(e) => setUserConversation(e.target.value)}
              />
            </div>
            
            <Button 
              className="w-full bg-blue-600 hover:bg-blue-700"
              onClick={analyzeConversation}
              disabled={isAnalyzing || !userConversation.trim()}
            >
              {isAnalyzing ? (
                <>
                  <Sparkles className="mr-2 h-4 w-4 animate-pulse" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Analyze Conversation
                </>
              )}
            </Button>
          </CardContent>
        </Card>
        
        {/* Right side - Analysis results */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-amber-500" />
              Conversation Insights
            </CardTitle>
            <CardDescription>
              AI-powered analysis of your email conversation
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!analysisResults && !isAnalyzing ? (
              <div className="h-[300px] flex flex-col items-center justify-center text-center p-6">
                <Lightbulb className="h-12 w-12 text-gray-200 mb-4" />
                <h3 className="text-lg font-medium text-gray-500 mb-2">No conversation analyzed yet</h3>
                <p className="text-sm text-gray-400 max-w-md">
                  Paste an email conversation and click the analyze button to get insights and suggestions.
                </p>
              </div>
            ) : isAnalyzing ? (
              <div className="h-[300px] flex flex-col items-center justify-center text-center p-6">
                <Sparkles className="h-12 w-12 text-blue-200 mb-4 animate-pulse" />
                <h3 className="text-lg font-medium text-gray-500 mb-2">Analyzing your conversation</h3>
                <p className="text-sm text-gray-400 max-w-md">
                  Our AI is reviewing your email conversation and generating insights...
                </p>
              </div>
            ) : (
              <ScrollArea className="h-[300px] pr-4">
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="border rounded-lg p-3">
                      <p className="text-sm font-medium text-gray-500 mb-1">Sentiment</p>
                      <p className="text-lg font-semibold">{analysisResults?.sentiment}</p>
                    </div>
                    <div className="border rounded-lg p-3">
                      <p className="text-sm font-medium text-gray-500 mb-1">Tone</p>
                      <p className="text-lg font-semibold">{analysisResults?.tone}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="text-sm font-medium text-gray-700">Identified Opportunities</h3>
                    <ul className="space-y-2">
                      {analysisResults?.opportunities.map((item, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm">
                          <ChevronRight className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  
                  <div className="space-y-2">
                    <h3 className="text-sm font-medium text-gray-700">Response Suggestions</h3>
                    <ul className="space-y-2">
                      {analysisResults?.suggestions.map((item, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm">
                          <Send className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
      
      {/* How to interpret section */}
      <Card>
        <CardHeader>
          <CardTitle>How to Interpret Conversation Analysis</CardTitle>
          <CardDescription>
            Guidelines for understanding and applying conversation insights
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                  <MessageSquare className="h-4 w-4 text-blue-600" />
                </div>
                <h3 className="font-medium">Sentiment & Tone</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                These metrics indicate how your message was likely perceived. Adjust your tone to match the context and relationship with the recipient.
              </p>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center">
                  <Lightbulb className="h-4 w-4 text-green-600" />
                </div>
                <h3 className="font-medium">Opportunities</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                These are potential business leads or connection points identified in the conversation that you can leverage in your follow-up.
              </p>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-amber-100 flex items-center justify-center">
                  <Send className="h-4 w-4 text-amber-600" />
                </div>
                <h3 className="font-medium">Suggestions</h3>
              </div>
              <p className="text-sm text-muted-foreground">
                Actionable tips for your next message based on the conversation context and identified opportunities.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      {/* Tips section */}
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Pro Tip</AlertTitle>
        <AlertDescription>
          For the most accurate analysis, include the complete thread with all back-and-forth messages. 
          This helps the AI understand the full context of the conversation.
        </AlertDescription>
      </Alert>
    </div>
  );
} 