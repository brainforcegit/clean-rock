"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { 
  TrendingUp, 
  Target, 
  Globe, 
  DollarSign, 
  BarChart3, 
  Headphones, 
  Zap,
  CheckCircle,
  ArrowRight,
  Play,
  Users,
  MousePointer,
  Eye,
  Clock,
  Shield,
  Star,
  Sparkles,
  Pause,
  Settings,
  Plus,
  Edit,
  Trash2,
  Activity,
  Calendar,
  MapPin,
  Smartphone,
  Monitor,
  RefreshCw,
  AlertCircle,
  TrendingDown,
  X
} from "lucide-react";
import { toast } from "@/components/hooks/use-toast";

interface Campaign {
  id: string;
  name: string;
  website: string;
  keywords: string[];
  status: 'active' | 'paused' | 'completed';
  dailyClicks: number;
  totalClicks: number;
  ctr: number;
  bounceRate: number;
  avgPosition: number;
  country: string;
  device: string;
  budget: number;
  spent: number;
  createdAt: string;
}

interface AnalyticsData {
  date: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export default function CTRPage() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [campaigns, setCampaigns] = useState<Campaign[]>([
    {
      id: '1',
      name: 'Local Coffee Shop Campaign',
      website: 'https://localcoffeeshop.com',
      keywords: ['coffee shop near me', 'best coffee', 'organic coffee'],
      status: 'active',
      dailyClicks: 85,
      totalClicks: 2547,
      ctr: 4.2,
      bounceRate: 32,
      avgPosition: 3.8,
      country: 'US',
      device: 'mixed',
      budget: 150,
      spent: 89.50,
      createdAt: '2024-01-15'
    },
    {
      id: '2',
      name: 'Dental Practice SEO',
      website: 'https://smiledental.com',
      keywords: ['dentist near me', 'dental cleaning', 'teeth whitening'],
      status: 'active',
      dailyClicks: 62,
      totalClicks: 1834,
      ctr: 3.7,
      bounceRate: 28,
      avgPosition: 4.2,
      country: 'US',
      device: 'mobile',
      budget: 200,
      spent: 134.20,
      createdAt: '2024-01-10'
    },
    {
      id: '3',
      name: 'Plumbing Services',
      website: 'https://quickplumbing.com',
      keywords: ['emergency plumber', 'plumbing repair', 'water heater'],
      status: 'paused',
      dailyClicks: 0,
      totalClicks: 892,
      ctr: 2.9,
      bounceRate: 45,
      avgPosition: 5.1,
      country: 'US',
      device: 'desktop',
      budget: 100,
      spent: 67.80,
      createdAt: '2024-01-05'
    }
  ]);

  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [isCreatingCampaign, setIsCreatingCampaign] = useState(false);
  const [newCampaign, setNewCampaign] = useState({
    name: '',
    website: '',
    keywords: '',
    dailyClicks: 50,
    bounceRate: 35,
    country: 'US',
    device: 'mixed',
    budget: 100
  });

  const [analyticsData] = useState<AnalyticsData[]>([
    { date: '2024-01-20', clicks: 89, impressions: 2156, ctr: 4.1, position: 3.8 },
    { date: '2024-01-19', clicks: 92, impressions: 2234, ctr: 4.2, position: 3.7 },
    { date: '2024-01-18', clicks: 87, impressions: 2089, ctr: 4.2, position: 3.9 },
    { date: '2024-01-17', clicks: 94, impressions: 2298, ctr: 4.1, position: 3.6 },
    { date: '2024-01-16', clicks: 91, impressions: 2187, ctr: 4.2, position: 3.8 },
    { date: '2024-01-15', clicks: 88, impressions: 2134, ctr: 4.1, position: 3.9 },
    { date: '2024-01-14', clicks: 85, impressions: 2067, ctr: 4.1, position: 4.0 }
  ]);

  const handleCreateCampaign = () => {
    if (!newCampaign.name || !newCampaign.website || !newCampaign.keywords) {
      toast({
        title: "Error",
        description: "Please fill in all required fields.",
        variant: "destructive"
      });
      return;
    }

    const campaign: Campaign = {
      id: Date.now().toString(),
      name: newCampaign.name,
      website: newCampaign.website,
      keywords: newCampaign.keywords.split('\n').filter(k => k.trim()),
      status: 'active',
      dailyClicks: newCampaign.dailyClicks,
      totalClicks: 0,
      ctr: 0,
      bounceRate: newCampaign.bounceRate,
      avgPosition: 0,
      country: newCampaign.country,
      device: newCampaign.device,
      budget: newCampaign.budget,
      spent: 0,
      createdAt: new Date().toISOString().split('T')[0]
    };

    setCampaigns([...campaigns, campaign]);
    setNewCampaign({
      name: '',
      website: '',
      keywords: '',
      dailyClicks: 50,
      bounceRate: 35,
      country: 'US',
      device: 'mixed',
      budget: 100
    });
    setIsCreatingCampaign(false);
    setActiveTab('dashboard');

    toast({
      title: "Campaign Created!",
      description: "Your CTR manipulation campaign is now active.",
    });
  };

  const toggleCampaignStatus = (campaignId: string) => {
    setCampaigns(campaigns.map(campaign => 
      campaign.id === campaignId 
        ? { ...campaign, status: campaign.status === 'active' ? 'paused' : 'active' }
        : campaign
    ));
    
    const campaign = campaigns.find(c => c.id === campaignId);
    toast({
      title: campaign?.status === 'active' ? "Campaign Paused" : "Campaign Activated",
      description: campaign?.status === 'active' 
        ? "Traffic generation has been paused." 
        : "Traffic generation has been resumed.",
    });
  };

  const deleteCampaign = (campaignId: string) => {
    setCampaigns(campaigns.filter(campaign => campaign.id !== campaignId));
    toast({
      title: "Campaign Deleted",
      description: "The campaign has been permanently removed.",
    });
  };

  const getTotalStats = () => {
    const activeCampaigns = campaigns.filter(c => c.status === 'active');
    return {
      totalCampaigns: campaigns.length,
      activeCampaigns: activeCampaigns.length,
      totalClicks: campaigns.reduce((sum, c) => sum + c.totalClicks, 0),
      avgCTR: campaigns.length > 0 ? campaigns.reduce((sum, c) => sum + c.ctr, 0) / campaigns.length : 0,
      totalSpent: campaigns.reduce((sum, c) => sum + c.spent, 0)
    };
  };

  const stats = getTotalStats();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container max-w-7xl mx-auto py-6 px-4">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">CTR Manipulation Dashboard</h1>
              <p className="text-gray-600">Manage your SERP click-through rate campaigns</p>
            </div>
            <Button 
              onClick={() => setIsCreatingCampaign(true)}
              className="bg-gray-900 hover:bg-gray-800 text-white"
            >
              <Plus className="mr-2 h-4 w-4" />
              New Campaign
            </Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 max-w-2xl bg-gray-100">
            <TabsTrigger value="dashboard" className="data-[state=active]:bg-white data-[state=active]:text-gray-900">Dashboard</TabsTrigger>
            <TabsTrigger value="campaigns" className="data-[state=active]:bg-white data-[state=active]:text-gray-900">Campaigns</TabsTrigger>
            <TabsTrigger value="analytics" className="data-[state=active]:bg-white data-[state=active]:text-gray-900">Analytics</TabsTrigger>
            <TabsTrigger value="settings" className="data-[state=active]:bg-white data-[state=active]:text-gray-900">Settings</TabsTrigger>
          </TabsList>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
              <Card className="border-gray-200 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Total Campaigns</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">{stats.totalCampaigns}</div>
                  <p className="text-xs text-gray-500">{stats.activeCampaigns} active</p>
                </CardContent>
              </Card>
              
              <Card className="border-gray-200 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Total Clicks</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">{stats.totalClicks.toLocaleString()}</div>
                  <p className="text-xs text-gray-700">+12% this week</p>
                </CardContent>
              </Card>
              
              <Card className="border-gray-200 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Avg CTR</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">{stats.avgCTR.toFixed(1)}%</div>
                  <p className="text-xs text-gray-700">+0.3% vs last month</p>
                </CardContent>
              </Card>
              
              <Card className="border-gray-200 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Total Spent</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">${stats.totalSpent.toFixed(2)}</div>
                  <p className="text-xs text-gray-500">This month</p>
                </CardContent>
              </Card>
              
              <Card className="border-gray-200 shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-600">Cost per Click</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">${(stats.totalSpent / stats.totalClicks || 0).toFixed(3)}</div>
                  <p className="text-xs text-gray-700">20x cheaper</p>
                </CardContent>
              </Card>
            </div>

            {/* Active Campaigns */}
            <Card className="border-gray-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-gray-900">Active Campaigns</CardTitle>
                <CardDescription className="text-gray-600">Currently running CTR manipulation campaigns</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {campaigns.filter(c => c.status === 'active').map((campaign) => (
                    <div key={campaign.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg bg-white">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold text-gray-900">{campaign.name}</h3>
                          <Badge variant="default" className="bg-gray-900 text-white hover:bg-gray-800">
                            Active
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-600">
                          <div>
                            <span className="font-medium">Daily Clicks:</span> {campaign.dailyClicks}
                          </div>
                          <div>
                            <span className="font-medium">CTR:</span> {campaign.ctr}%
                          </div>
                          <div>
                            <span className="font-medium">Position:</span> #{campaign.avgPosition}
                          </div>
                          <div>
                            <span className="font-medium">Spent:</span> ${campaign.spent}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => toggleCampaignStatus(campaign.id)}
                          className="border-gray-300 hover:bg-gray-50"
                        >
                          <Pause className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setSelectedCampaign(campaign)}
                          className="border-gray-300 hover:bg-gray-50"
                        >
                          <Settings className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity */}
            <Card className="border-gray-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-gray-900">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-sm">
                    <div className="w-2 h-2 bg-gray-900 rounded-full"></div>
                    <span className="text-gray-600">2 minutes ago</span>
                    <span className="text-gray-900">Generated 5 clicks for "Local Coffee Shop Campaign"</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <div className="w-2 h-2 bg-gray-700 rounded-full"></div>
                    <span className="text-gray-600">8 minutes ago</span>
                    <span className="text-gray-900">CTR improved to 4.2% for "Dental Practice SEO"</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
                    <span className="text-gray-600">15 minutes ago</span>
                    <span className="text-gray-900">Campaign "Plumbing Services" was paused</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm">
                    <div className="w-2 h-2 bg-gray-900 rounded-full"></div>
                    <span className="text-gray-600">23 minutes ago</span>
                    <span className="text-gray-900">Generated 3 clicks for "Dental Practice SEO"</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Campaigns Tab */}
          <TabsContent value="campaigns" className="space-y-6">
            <div className="grid gap-6">
              {campaigns.map((campaign) => (
                <Card key={campaign.id} className="border-gray-200 shadow-sm">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-3 text-gray-900">
                          {campaign.name}
                          <Badge 
                            variant={campaign.status === 'active' ? 'default' : 'secondary'}
                            className={campaign.status === 'active' ? 'bg-gray-900 text-white hover:bg-gray-800' : 'bg-gray-200 text-gray-700'}
                          >
                            {campaign.status}
                          </Badge>
                        </CardTitle>
                        <CardDescription className="text-gray-600">{campaign.website}</CardDescription>
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => toggleCampaignStatus(campaign.id)}
                          className="border-gray-300 hover:bg-gray-50"
                        >
                          {campaign.status === 'active' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setSelectedCampaign(campaign)}
                          className="border-gray-300 hover:bg-gray-50"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => deleteCampaign(campaign.id)}
                          className="border-gray-300 hover:bg-gray-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Performance</h4>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Total Clicks:</span>
                            <span className="font-medium text-gray-900">{campaign.totalClicks.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">CTR:</span>
                            <span className="font-medium text-gray-900">{campaign.ctr}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Avg Position:</span>
                            <span className="font-medium text-gray-900">#{campaign.avgPosition}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Bounce Rate:</span>
                            <span className="font-medium text-gray-900">{campaign.bounceRate}%</span>
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Targeting</h4>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Country:</span>
                            <span className="font-medium text-gray-900">{campaign.country}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Device:</span>
                            <span className="font-medium text-gray-900 capitalize">{campaign.device}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Daily Clicks:</span>
                            <span className="font-medium text-gray-900">{campaign.dailyClicks}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Budget</h4>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Budget:</span>
                            <span className="font-medium text-gray-900">${campaign.budget}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Spent:</span>
                            <span className="font-medium text-gray-900">${campaign.spent}</span>
                          </div>
                          <div className="mt-2">
                            <Progress value={(campaign.spent / campaign.budget) * 100} className="h-2 bg-gray-200" />
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="font-medium text-gray-900 mb-2">Keywords</h4>
                        <div className="space-y-1">
                          {campaign.keywords.slice(0, 3).map((keyword, index) => (
                            <Badge key={index} variant="outline" className="text-xs border-gray-300 text-gray-700">
                              {keyword}
                            </Badge>
                          ))}
                          {campaign.keywords.length > 3 && (
                            <Badge variant="outline" className="text-xs border-gray-300 text-gray-700">
                              +{campaign.keywords.length - 3} more
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <Card className="border-gray-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-gray-900">Performance Analytics</CardTitle>
                <CardDescription className="text-gray-600">Last 7 days performance data</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Chart placeholder */}
                  <div className="h-64 bg-gray-100 rounded-lg flex items-center justify-center border border-gray-200">
                    <div className="text-center">
                      <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                      <p className="text-gray-500">Analytics chart would be rendered here</p>
                      <p className="text-sm text-gray-400">Integration with Chart.js or similar library</p>
                    </div>
                  </div>
                  
                  {/* Data table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-2 text-gray-900 font-medium">Date</th>
                          <th className="text-left py-2 text-gray-900 font-medium">Clicks</th>
                          <th className="text-left py-2 text-gray-900 font-medium">Impressions</th>
                          <th className="text-left py-2 text-gray-900 font-medium">CTR</th>
                          <th className="text-left py-2 text-gray-900 font-medium">Avg Position</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analyticsData.map((data, index) => (
                          <tr key={index} className="border-b border-gray-100">
                            <td className="py-2 text-gray-900">{data.date}</td>
                            <td className="py-2 text-gray-900">{data.clicks}</td>
                            <td className="py-2 text-gray-900">{data.impressions.toLocaleString()}</td>
                            <td className="py-2 text-gray-900">{data.ctr}%</td>
                            <td className="py-2 text-gray-900">#{data.position}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            <Card className="border-gray-200 shadow-sm">
              <CardHeader>
                <CardTitle className="text-gray-900">Global Settings</CardTitle>
                <CardDescription className="text-gray-600">Configure default settings for new campaigns</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label className="text-gray-900">Default Daily Clicks</Label>
                    <Input type="number" defaultValue="50" className="border-gray-300" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-gray-900">Default Bounce Rate (%)</Label>
                    <Input type="number" defaultValue="35" className="border-gray-300" />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-gray-900">Default Country</Label>
                    <Select defaultValue="US">
                      <SelectTrigger className="border-gray-300">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="US">United States</SelectItem>
                        <SelectItem value="UK">United Kingdom</SelectItem>
                        <SelectItem value="CA">Canada</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-gray-900">Default Device Mix</Label>
                    <Select defaultValue="mixed">
                      <SelectTrigger className="border-gray-300">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mixed">Mixed (70% Desktop, 30% Mobile)</SelectItem>
                        <SelectItem value="desktop">Desktop Only</SelectItem>
                        <SelectItem value="mobile">Mobile Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-gray-900">Auto-pause on budget limit</Label>
                      <p className="text-sm text-gray-500">Automatically pause campaigns when budget is reached</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-gray-900">Email notifications</Label>
                      <p className="text-sm text-gray-500">Receive email alerts for campaign status changes</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="text-gray-900">Safety mode</Label>
                      <p className="text-sm text-gray-500">Use conservative traffic patterns for maximum safety</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                </div>
                
                <Button className="w-full bg-gray-900 hover:bg-gray-800 text-white">Save Settings</Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Create Campaign Modal */}
        {isCreatingCampaign && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <Card className="w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto border-gray-200 shadow-xl">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-gray-900">Create New Campaign</CardTitle>
                    <CardDescription className="text-gray-600">Set up a new CTR manipulation campaign</CardDescription>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsCreatingCampaign(false)}
                    className="h-8 w-8 p-0 hover:bg-gray-100"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-gray-900">Campaign Name *</Label>
                    <Input
                      id="name"
                      placeholder="My SEO Campaign"
                      value={newCampaign.name}
                      onChange={(e) => setNewCampaign({...newCampaign, name: e.target.value})}
                      className="border-gray-300"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="website" className="text-gray-900">Website URL *</Label>
                    <Input
                      id="website"
                      placeholder="https://yourwebsite.com"
                      value={newCampaign.website}
                      onChange={(e) => setNewCampaign({...newCampaign, website: e.target.value})}
                      className="border-gray-300"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="keywords" className="text-gray-900">Keywords (one per line) *</Label>
                  <Textarea
                    id="keywords"
                    placeholder="coffee shop near me&#10;best coffee&#10;organic coffee"
                    rows={4}
                    value={newCampaign.keywords}
                    onChange={(e) => setNewCampaign({...newCampaign, keywords: e.target.value})}
                    className="border-gray-300"
                  />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="dailyClicks" className="text-gray-900">Daily Clicks</Label>
                    <Input
                      id="dailyClicks"
                      type="number"
                      value={newCampaign.dailyClicks}
                      onChange={(e) => setNewCampaign({...newCampaign, dailyClicks: parseInt(e.target.value)})}
                      className="border-gray-300"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="bounceRate" className="text-gray-900">Bounce Rate (%)</Label>
                    <Input
                      id="bounceRate"
                      type="number"
                      value={newCampaign.bounceRate}
                      onChange={(e) => setNewCampaign({...newCampaign, bounceRate: parseInt(e.target.value)})}
                      className="border-gray-300"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="budget" className="text-gray-900">Monthly Budget ($)</Label>
                    <Input
                      id="budget"
                      type="number"
                      value={newCampaign.budget}
                      onChange={(e) => setNewCampaign({...newCampaign, budget: parseInt(e.target.value)})}
                      className="border-gray-300"
                    />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-gray-900">Target Country</Label>
                    <Select value={newCampaign.country} onValueChange={(value) => setNewCampaign({...newCampaign, country: value})}>
                      <SelectTrigger className="border-gray-300">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="US">United States</SelectItem>
                        <SelectItem value="UK">United Kingdom</SelectItem>
                        <SelectItem value="CA">Canada</SelectItem>
                        <SelectItem value="AU">Australia</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-gray-900">Device Targeting</Label>
                    <Select value={newCampaign.device} onValueChange={(value) => setNewCampaign({...newCampaign, device: value})}>
                      <SelectTrigger className="border-gray-300">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mixed">Mixed (70% Desktop, 30% Mobile)</SelectItem>
                        <SelectItem value="desktop">Desktop Only</SelectItem>
                        <SelectItem value="mobile">Mobile Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="flex gap-3 pt-4">
                  <Button 
                    onClick={handleCreateCampaign}
                    className="flex-1 bg-gray-900 hover:bg-gray-800 text-white"
                  >
                    Create Campaign
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setIsCreatingCampaign(false)}
                    className="flex-1 border-gray-300 hover:bg-gray-50"
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
} 