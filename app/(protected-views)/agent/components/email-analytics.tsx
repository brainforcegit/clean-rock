"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Clock, 
  MousePointer, 
  MessageCircle, 
  Timer,
  ChevronUp,
  ChevronDown
} from "lucide-react";

export function EmailAnalytics() {
  // Simplified analytics data - only the essentials for email agent
  const stats = {
    clickThroughRate: 23.4, // CTR percentage
    successfulReplyRate: 74, // percentage of emails that got positive responses
    timeSaved: 8.5, // hours saved this week
    weeklyGrowth: {
      ctr: 12, // percent change
      replyRate: 8,
      timeSaved: 15
    }
  };
  
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Email Agent Analytics</h2>
        <p className="text-muted-foreground">Key performance metrics for your automated email responses</p>
      </div>
      
      {/* Essential Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          title="Click-Through Rate" 
          value={`${stats.clickThroughRate}%`} 
          icon={<MousePointer className="h-6 w-6 text-blue-500" />}
          description="Recipients who clicked links in your emails"
          trend={stats.weeklyGrowth.ctr}
          trendLabel="vs last week"
        />
        
        <StatCard 
          title="Successful Reply Rate" 
          value={`${stats.successfulReplyRate}%`} 
          icon={<MessageCircle className="h-6 w-6 text-green-500" />}
          description="Emails that received positive responses"
          trend={stats.weeklyGrowth.replyRate}
          trendLabel="vs last week"
        />
        
        <StatCard 
          title="Time Saved" 
          value={`${stats.timeSaved}h`} 
          icon={<Timer className="h-6 w-6 text-purple-500" />}
          description="Time saved this week by automation"
          trend={stats.weeklyGrowth.timeSaved}
          trendLabel="vs last week"
        />
      </div>
      

    </div>
  );
}

// Simplified stat card component
function StatCard({ 
  title, 
  value, 
  icon, 
  description,
  trend,
  trendLabel
}: { 
  title: string; 
  value: string;
  icon: React.ReactNode;
  description: string;
  trend: number;
  trendLabel: string;
}) {
  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex justify-between items-start mb-4">
          <div className="bg-muted rounded-full p-3">
            {icon}
          </div>
          <div className={`flex items-center text-sm ${trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {trend >= 0 ? (
              <ChevronUp className="h-4 w-4 mr-1" />
            ) : (
              <ChevronDown className="h-4 w-4 mr-1" />
            )}
            <span>{Math.abs(trend)}%</span>
          </div>
        </div>
        
        <div>
          <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
          <p className="text-3xl font-bold mb-2">{value}</p>
          <p className="text-sm text-muted-foreground">{description}</p>
          <p className="text-xs text-muted-foreground mt-1">{trendLabel}</p>
        </div>
      </CardContent>
    </Card>
  );
} 