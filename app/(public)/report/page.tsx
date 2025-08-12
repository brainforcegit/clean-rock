"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cf } from "@/lib/cf"
import { 
  Award, 
  TrendingUp, 
  Building2, 
  Star, 
  Link as LinkIcon, 
  FileText, 
  Share2,
  ExternalLink,
  MapPin,
  Users,
  MessageSquare,
  Image as ImageIcon,
  Globe,
  Clock,
  CheckCircle2,
  Circle
} from 'lucide-react';
import { VerificationBadge } from '../components/VerificationBadge';

// Import the chart components
import {
  PieChart,
  Pie,
  Cell,
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

interface Task {
  id: string;
  icon: any;
  title: string;
  description: string;
  impact: "High" | "Medium" | "Low";
  difficulty: "Easy" | "Medium" | "Hard";
  timeframe: string;
}

const TodoCard = ({ 
  icon: Icon, 
  title, 
  description, 
  impact, 
  difficulty, 
  timeframe,
  isCompleted,
  onToggle
}: Task & { 
  isCompleted: boolean;
  onToggle: () => void;
}) => {
  return (
    <Card className={`border-l-4 ${impact === 'High' ? 'border-l-blue-600' : impact === 'Medium' ? 'border-l-blue-400' : 'border-l-gray-300'} border-t-0 border-r-0 border-b-0 shadow-sm hover:shadow-md transition-all bg-white ${isCompleted ? 'opacity-50' : ''}`}>
      <CardHeader className="pb-2">
        <div className="flex items-start gap-4">
          <div className="mt-1">
            <input 
              type="checkbox"
              checked={isCompleted}
              onChange={onToggle}
              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-600"
            />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <Icon className="h-5 w-5 text-blue-600" />
              <CardTitle className={`text-lg font-medium ${isCompleted ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                {title}
              </CardTitle>
            </div>
            <CardDescription className={`mt-1 ${isCompleted ? 'text-gray-400' : 'text-gray-500'}`}>
              {description}
            </CardDescription>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="secondary" className="bg-blue-50/30 text-blue-600">
                {timeframe}
              </Badge>
              <Badge variant="secondary" className="bg-blue-50/30 text-blue-600">
                {difficulty}
              </Badge>
            </div>
          </div>
          {impact === 'High' && (
            <Badge className="bg-blue-100 text-blue-700 shrink-0">
              High Impact
            </Badge>
          )}
        </div>
      </CardHeader>
    </Card>
  );
};

const BusinessInfo = () => {
  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Business Information</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Hotel Image */}
        <div className="relative w-full h-48 rounded-lg overflow-hidden">
          <img 
            src={cf("/images/marina-view.jpg")} 
            alt="Fairmont Pacific Rim Marina View" 
            className="object-cover w-full h-full"
          />
        </div>

        <div>
          <h3 className="text-sm font-medium text-gray-500">Business Name</h3>
          <p className="text-base text-gray-900">Fairmont Pacific Rim</p>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="secondary" className="bg-blue-50 text-blue-700">
              5-star hotel
            </Badge>
            <span className="text-sm text-gray-500">(4,928 reviews)</span>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium text-gray-500">Website</h3>
          <a href="https://www.fairmont.com/pacific-rim-vancouver/" target="_blank" rel="noopener noreferrer" className="text-base text-blue-600 hover:underline">
            fairmont.com/pacific-rim-vancouver
          </a>
        </div>

        <div>
          <h3 className="text-sm font-medium text-gray-500">Location</h3>
          <p className="text-base text-gray-900">1038 Canada Pl, Vancouver, BC V6C 0B9, Canada</p>
        </div>

        <div>
          <h3 className="text-sm font-medium text-gray-500">Google Business Profile</h3>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="bg-green-50 text-green-700">
              Verified
            </Badge>
            <span className="text-sm text-gray-500">Last updated 2 days ago</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default function ReportPage() {
  const [completedTasks, setCompletedTasks] = useState<string[]>([]);

  const improvements: Task[] = [
    {
      id: '1',
      icon: Building2,
      title: "Optimize Google Business Profile",
      description: "Ensure your business information is complete, accurate, and engaging",
      impact: "High",
      difficulty: "Easy",
      timeframe: "1-2 days"
    },
    {
      id: '2',
      icon: Star,
      title: "Generate More Reviews",
      description: "Implement a review generation strategy to increase positive reviews",
      impact: "High",
      difficulty: "Medium",
      timeframe: "Ongoing"
    },
    {
      id: '3',
      icon: LinkIcon,
      title: "Build Local Citations",
      description: "Create consistent business listings across local directories",
      impact: "Medium",
      difficulty: "Medium",
      timeframe: "2-4 weeks"
    },
    {
      id: '4',
      icon: FileText,
      title: "Create Local Content",
      description: "Develop content targeting local keywords and community interests",
      impact: "Medium",
      difficulty: "Medium",
      timeframe: "Ongoing"
    },
    {
      id: '5',
      icon: Share2,
      title: "Local Link Building",
      description: "Partner with local businesses and organizations for backlinks",
      impact: "High",
      difficulty: "Hard",
      timeframe: "2-3 months"
    },
    {
      id: '6',
      icon: MapPin,
      title: "Location Page Optimization",
      description: "Create and optimize dedicated pages for each service area",
      impact: "High",
      difficulty: "Medium",
      timeframe: "2-3 weeks"
    },
    {
      id: '7',
      icon: Users,
      title: "Community Engagement",
      description: "Participate in local events and community activities",
      impact: "Medium",
      difficulty: "Medium",
      timeframe: "Ongoing"
    },
    {
      id: '8',
      icon: MessageSquare,
      title: "Customer Q&A Management",
      description: "Actively monitor and respond to Q&A sections on your listings",
      impact: "Medium",
      difficulty: "Easy",
      timeframe: "Weekly"
    },
    {
      id: '9',
      icon: ImageIcon,
      title: "Visual Content Optimization",
      description: "Add high-quality, geo-tagged images to your listings",
      impact: "Medium",
      difficulty: "Easy",
      timeframe: "1-2 weeks"
    },
    {
      id: '10',
      icon: Globe,
      title: "Website Localization",
      description: "Optimize your website with local schema markup and keywords",
      impact: "High",
      difficulty: "Medium",
      timeframe: "2-4 weeks"
    },
    {
      id: '11',
      icon: Clock,
      title: "Regular Updates",
      description: "Keep your business information and posts fresh and current",
      impact: "Medium",
      difficulty: "Easy",
      timeframe: "Weekly"
    }
  ];

  const toggleTask = (taskId: string) => {
    setCompletedTasks(prev => 
      prev.includes(taskId) 
        ? prev.filter(id => id !== taskId)
        : [...prev, taskId]
    );
  };

  const highImpactTasks = improvements.filter(t => t.impact === "High");
  const mediumImpactTasks = improvements.filter(t => t.impact === "Medium");
  const lowImpactTasks = improvements.filter(t => t.impact === "Low");

  // Chart data
  const impactData = [
    { name: 'High Impact', value: highImpactTasks.length },
    { name: 'Medium Impact', value: mediumImpactTasks.length },
    { name: 'Low Impact', value: lowImpactTasks.length }
  ];

  const difficultyData = [
    { name: 'Easy', count: improvements.filter(t => t.difficulty === 'Easy').length },
    { name: 'Medium', count: improvements.filter(t => t.difficulty === 'Medium').length },
    { name: 'Hard', count: improvements.filter(t => t.difficulty === 'Hard').length }
  ];

  const COLORS = ['#2563eb', '#60a5fa', '#93c5fd'];

  // Additional chart data
  const keywordRankings = [
    { keyword: "luxury hotels vancouver", currentRank: 3, potential: 1 },
    { keyword: "5 star hotels vancouver", currentRank: 2, potential: 1 },
    { keyword: "waterfront hotels vancouver", currentRank: 4, potential: 2 },
    { keyword: "best hotels vancouver", currentRank: 5, potential: 2 },
    { keyword: "vancouver luxury accommodation", currentRank: 6, potential: 3 }
  ];

  const monthlyRevenue = [
    { name: 'Current', value: 850000 },
    { name: 'Potential', value: 1275000 }
  ];

  const keywordData = keywordRankings.map(k => ({
    name: k.keyword,
    current: k.currentRank,
    potential: k.potential
  }));

  return (
    <>
      <VerificationBadge />
      <div className="container mx-auto py-8 px-4 max-w-7xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Local SEO Action Plan
          </h1>
          <p className="text-base text-gray-500 max-w-2xl mx-auto">
            Track your progress and improve your local rankings with these actionable tasks
          </p>
        </div>

        {/* Main Content */}
        <div className="space-y-8">
          {/* Business Info and Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Business Info */}
            <div>
              <BusinessInfo />
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-2 gap-4 h-full">
              {/* Revenue Impact Card */}
              <Card>
                <CardHeader className="p-4">
                  <CardTitle className="text-sm">Revenue Impact</CardTitle>
                </CardHeader>
                <CardContent className="p-4 h-[160px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart data={monthlyRevenue} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <XAxis dataKey="name" tick={{fontSize: 10}} />
                      <YAxis 
                        tickFormatter={(value) => `$${(value/1000)}k`}
                        tick={{fontSize: 10}}
                      />
                      <Tooltip 
                        formatter={(value) => [`$${(Number(value)).toLocaleString()}`, "Revenue"]}
                      />
                      <Bar dataKey="value" fill="#2563eb">
                        {monthlyRevenue.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={index === 0 ? "#2563eb" : "#16a34a"} />
                        ))}
                      </Bar>
                    </RechartsBarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Keyword Rankings */}
              <Card>
                <CardHeader className="p-4">
                  <CardTitle className="text-sm">Top Keywords</CardTitle>
                </CardHeader>
                <CardContent className="p-4 h-[160px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart 
                      data={keywordData.slice(0, 3)}
                      margin={{ top: 5, right: 0, left: 0, bottom: 5 }}
                      layout="vertical"
                    >
                      <XAxis type="number" domain={[0, 10]} tick={{fontSize: 10}} />
                      <YAxis 
                        type="category" 
                        dataKey="name" 
                        width={80}
                        tick={{ fontSize: 10 }}
                      />
                      <Tooltip />
                      <Bar dataKey="current" fill="#93c5fd" name="Current" />
                      <Bar dataKey="potential" fill="#2563eb" name="Target" />
                    </RechartsBarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Task Distribution */}
              <Card>
                <CardHeader className="p-4">
                  <CardTitle className="text-sm">Task Impact</CardTitle>
                </CardHeader>
                <CardContent className="p-4 h-[160px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={impactData}
                        cx="50%"
                        cy="50%"
                        innerRadius={25}
                        outerRadius={35}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {impactData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Task Difficulty */}
              <Card>
                <CardHeader className="p-4">
                  <CardTitle className="text-sm">Task Difficulty</CardTitle>
                </CardHeader>
                <CardContent className="p-4 h-[160px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart data={difficultyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <XAxis dataKey="name" tick={{fontSize: 10}} />
                      <YAxis tick={{fontSize: 10}} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#2563eb" />
                    </RechartsBarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Progress Stats */}
          <div className="max-w-3xl mx-auto">
            <Card className="mb-8">
              <CardContent className="py-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-blue-600" />
                    <span className="text-lg font-medium">
                      {completedTasks.length} of {improvements.length} tasks completed
                    </span>
                  </div>
                  <div className="w-1/2">
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-600 transition-all duration-500" 
                        style={{ width: `${(completedTasks.length / improvements.length) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Tasks */}
          <div className="max-w-3xl mx-auto">
            <Tabs defaultValue="high" className="w-full">
              <TabsList className="mb-4">
                <TabsTrigger value="high" className="flex items-center gap-2">
                  <Circle className="h-3 w-3 fill-blue-600 text-blue-600" />
                  High Impact ({highImpactTasks.length})
                </TabsTrigger>
                <TabsTrigger value="medium" className="flex items-center gap-2">
                  <Circle className="h-3 w-3 fill-blue-400 text-blue-400" />
                  Medium Impact ({mediumImpactTasks.length})
                </TabsTrigger>
                <TabsTrigger value="low" className="flex items-center gap-2">
                  <Circle className="h-3 w-3 fill-gray-300 text-gray-300" />
                  Low Impact ({lowImpactTasks.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="high" className="space-y-4">
                {highImpactTasks.map((task) => (
                  <TodoCard 
                    key={task.id} 
                    {...task} 
                    isCompleted={completedTasks.includes(task.id)}
                    onToggle={() => toggleTask(task.id)}
                  />
                ))}
              </TabsContent>

              <TabsContent value="medium" className="space-y-4">
                {mediumImpactTasks.map((task) => (
                  <TodoCard 
                    key={task.id} 
                    {...task} 
                    isCompleted={completedTasks.includes(task.id)}
                    onToggle={() => toggleTask(task.id)}
                  />
                ))}
              </TabsContent>

              <TabsContent value="low" className="space-y-4">
                {lowImpactTasks.map((task) => (
                  <TodoCard 
                    key={task.id} 
                    {...task} 
                    isCompleted={completedTasks.includes(task.id)}
                    onToggle={() => toggleTask(task.id)}
                  />
                ))}
              </TabsContent>
            </Tabs>
          </div>

          {/* Call to Action */}
          <div className="max-w-3xl mx-auto mt-12 text-center">
            <Card className="border-0 shadow-sm bg-gradient-to-r from-blue-50/50 to-blue-50/30">
              <CardContent className="py-8">
                <h2 className="text-2xl font-bold text-gray-900 mb-4">
                  Ready to track your progress?
                </h2>
                <p className="text-gray-500 mb-6 max-w-2xl mx-auto">
                  Sign up to save your progress and get personalized recommendations.
                </p>
                <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                  Get Started <ExternalLink className="ml-2 h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
} 