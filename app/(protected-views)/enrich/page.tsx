"use client";

import { Suspense, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { 
  ArrowUpRight, 
  TrendingUp, 
  Users, 
  DollarSign, 
  Settings as SettingsIcon, 
  Plus, 
  Zap, 
  Mail, 
  Globe, 
  Smartphone, 
  MoreHorizontal,
  CheckCircle,
  Play,
  AlertTriangle,
  AlertCircle,
  Clock,
  Database,
  Target,
  MousePointer,
  Timer,
  FileUp,
  Sparkles,
  Shield,
  BarChart3
} from "lucide-react";
import Link from "next/link";
import { LeadsList } from "@/app/(protected-views)/enrich/components/leads-list";

interface SetupTask {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  required: boolean;
  action: string;
  href?: string;
}

export default function EnrichPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <EnrichContent />
    </Suspense>
  );
}

function EnrichContent() {
  const [activeTab, setActiveTab] = useState("setup");
  
  // Setup tasks that users need to complete for lead enrichment
  const [setupTasks, setSetupTasks] = useState<SetupTask[]>([
    {
      id: "data-source",
      title: "Connect Data Source",
      description: "Link your CRM or lead database to start enriching contacts",
      completed: false,
      required: true,
      action: "Connect Now",
      href: "/enrich/settings#data-source"
    },
    {
      id: "enrichment-rules",
      title: "Configure Enrichment Rules", 
      description: "Set up which data points to enrich and quality thresholds",
      completed: false,
      required: true,
      action: "Configure Rules",
      href: "/enrich/settings#enrichment-rules"
    },
    {
      id: "recovery-templates",
      title: "Setup Recovery Templates",
      description: "Create email templates for lead recovery campaigns",
      completed: false,
      required: false,
      action: "Create Templates",
      href: "/enrich/settings#templates"
    },
    {
      id: "webhook-notifications",
      title: "Configure Notifications",
      description: "Set up alerts for successful enrichments and recovery responses",
      completed: true,
      required: false,
      action: "Review Settings",
      href: "/enrich/settings#notifications"
    }
  ]);
  
  // Calculate setup progress
  const completedRequired = setupTasks.filter(task => task.required && task.completed).length;
  const totalRequired = setupTasks.filter(task => task.required).length;
  const setupProgress = totalRequired > 0 ? Math.round((completedRequired / totalRequired) * 100) : 0;
  const isSetupComplete = completedRequired === totalRequired;

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 via-white to-gray-50">
      <div className="container mx-auto p-4 sm:p-6 max-w-7xl">
        {/* Enhanced header with visual appeal */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              Lead Enrichment Center
            </h1>
            <Link href="/leads/enrich">
              <Button className="bg-blue-600 hover:bg-blue-700 shadow-lg hover:shadow-xl transition-all">
                <FileUp className="h-4 w-4 mr-2" />
                Upload CSV
              </Button>
            </Link>
          </div>
          <p className="text-muted-foreground text-sm sm:text-base">
            Transform your leads with powerful enrichment and recovery tools
          </p>
        </div>

      {/* Progress indicator for setup */}
      {!isSetupComplete && (
        <div className="mb-6 p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-200">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <Shield className="h-5 w-5 text-amber-600" />
              <span className="font-medium text-amber-900">Setup Progress</span>
            </div>
            <span className="text-sm font-medium text-amber-700">{setupProgress}% Complete</span>
          </div>
          <Progress value={setupProgress} className="h-2 bg-amber-100" />
          <p className="text-xs text-amber-700 mt-2">
            Complete the required setup steps to unlock all features
          </p>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="w-full overflow-x-auto">
          <TabsList className="grid grid-cols-6 w-full min-w-[600px] sm:max-w-4xl bg-white border shadow-sm">
            <TabsTrigger value="setup" className="flex items-center gap-2 text-xs sm:text-sm data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700">
              <CheckCircle className="h-4 w-4" />
              <span className="hidden sm:inline">Setup</span>
              <span className="sm:hidden">Setup</span>
              {!isSetupComplete && (
                <div className="w-2 h-2 bg-amber-500 rounded-full animate-pulse ml-1" />
              )}
            </TabsTrigger>
            <TabsTrigger value="overview" className="flex items-center gap-2 text-xs sm:text-sm data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700">
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Overview</span>
              <span className="sm:hidden">Overview</span>
            </TabsTrigger>
            <TabsTrigger value="leads" className="flex items-center gap-2 text-xs sm:text-sm data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700">
              <Users className="h-4 w-4" />
              <span className="hidden sm:inline">Leads</span>
              <span className="sm:hidden">Leads</span>
            </TabsTrigger>
            <TabsTrigger value="enrichment" className="flex items-center gap-2 text-xs sm:text-sm data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700">
              <Sparkles className="h-4 w-4" />
              <span className="hidden sm:inline">Enrichment</span>
              <span className="sm:hidden">Enrich</span>
            </TabsTrigger>
            <TabsTrigger value="campaigns" className="flex items-center gap-2 text-xs sm:text-sm data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700">
              <Mail className="h-4 w-4" />
              <span className="hidden sm:inline">Campaigns</span>
              <span className="sm:hidden">Campaign</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2 text-xs sm:text-sm data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700">
              <SettingsIcon className="h-4 w-4" />
              <span className="hidden sm:inline">Settings</span>
              <span className="sm:hidden">Settings</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="setup" className="space-y-6 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold flex items-center">
                <Shield className="h-6 w-6 mr-2 text-blue-600" />
                Lead Enrichment Setup
              </h2>
              <p className="text-muted-foreground text-sm sm:text-base">Complete these steps to start enriching and recovering your leads</p>
            </div>
            <div className="text-left sm:text-right bg-blue-50 rounded-lg p-4">
              <div className="text-sm text-blue-600 font-medium">Setup Progress</div>
              <div className="text-2xl sm:text-3xl font-bold text-blue-700">{setupProgress}%</div>
            </div>
          </div>

          {!isSetupComplete && (
            <Alert className="border-amber-200 bg-amber-50">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertTitle className="text-amber-800">Setup Required</AlertTitle>
              <AlertDescription className="text-amber-700">
                Complete the required setup tasks below to activate lead enrichment.
              </AlertDescription>
            </Alert>
          )}

          {isSetupComplete && (
            <Alert className="border-green-200 bg-green-50">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertTitle className="text-green-800">Setup Complete!</AlertTitle>
              <AlertDescription className="text-green-700">
                Your lead enrichment system is ready to start processing leads automatically.
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-4">
            {setupTasks.map((task) => (
              <Card key={task.id} className={`transition-all duration-300 ${task.completed ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200' : 'hover:shadow-lg hover:scale-[1.02]'}`}>
                <CardContent className="p-4 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="flex items-start gap-3 sm:gap-4 flex-1">
                      <div className={`mt-1 rounded-full p-2 ${task.completed ? 'bg-green-100' : task.required ? 'bg-red-100' : 'bg-gray-100'} ${!task.completed && 'animate-pulse'}`}>
                        {task.completed ? (
                          <CheckCircle className="h-6 w-6 text-green-600" />
                        ) : task.required ? (
                          <AlertCircle className="h-6 w-6 text-red-600" />
                        ) : (
                          <Clock className="h-6 w-6 text-gray-600" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-1">
                          <h3 className="font-semibold text-sm sm:text-base">{task.title}</h3>
                          <div className="flex gap-2">
                            {task.required && !task.completed && (
                              <Badge variant="destructive" className="text-xs">Required</Badge>
                            )}
                            {task.completed && (
                              <Badge className="bg-green-100 text-green-800 hover:bg-green-100 text-xs">Completed</Badge>
                            )}
                          </div>
                        </div>
                        <p className="text-muted-foreground text-xs sm:text-sm">{task.description}</p>
                      </div>
                    </div>
                    <div className="flex justify-end sm:ml-4">
                      {task.href ? (
                        <Link href={task.href}>
                          <Button variant={task.completed ? "outline" : "default"} size="sm" className="text-xs sm:text-sm">
                            {task.action}
                          </Button>
                        </Link>
                      ) : (
                        <Button variant={task.completed ? "outline" : "default"} size="sm" className="text-xs sm:text-sm">
                          {task.action}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Demo CTA at bottom */}
          <div className="mt-8 pt-6 border-t">
            <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
              <CardContent className="p-6 text-center">
                <div className="mx-auto w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                  <Play className="h-6 w-6 text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold mb-2">See It In Action</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Watch a 2-minute demo to see how lead enrichment transforms your data
                </p>
                <Button className="bg-blue-600 hover:bg-blue-700">
                  <Play className="h-4 w-4 mr-2" />
                  Watch Demo
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="overview" className="space-y-6 animate-fadeIn">
          <OverviewView />
        </TabsContent>

        <TabsContent value="leads" className="space-y-4 animate-fadeIn">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-6 gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold flex items-center">
                <Users className="h-6 w-6 mr-2 text-blue-600" />
                Lead Management
              </h2>
              <p className="text-muted-foreground text-sm sm:text-base">View and manage your enriched leads</p>
            </div>
            <div className="flex gap-2">
              <Link href="/leads/enrich">
                <Button className="bg-blue-600 hover:bg-blue-700">
                  <FileUp className="mr-2 h-4 w-4" />
                  Upload CSV
                </Button>
              </Link>
              <Button variant="outline">
                <Plus className="mr-2 h-4 w-4" />
                Add Lead
              </Button>
            </div>
          </div>
          <LeadsList showRecovered={true} />
        </TabsContent>

        <TabsContent value="enrichment" className="space-y-6 animate-fadeIn">
          <EnrichmentView />
        </TabsContent>

        <TabsContent value="campaigns" className="space-y-6 animate-fadeIn">
          <CampaignsView />
        </TabsContent>

        <TabsContent value="settings" className="space-y-6 animate-fadeIn">
          <SettingsView />
        </TabsContent>
      </Tabs>
      </div>
    </div>
  );
}

function OverviewView() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold">Overview</h2>
          <p className="text-muted-foreground text-sm sm:text-base">Key metrics for your lead enrichment performance</p>
        </div>
      </div>

      {/* Essential Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <StatCard 
          title="Recovery Rate" 
          value="18.5%" 
          icon={<TrendingUp className="h-6 w-6 text-blue-500" />}
          description="Leads successfully recovered"
          trend={12}
          trendLabel="vs last month"
        />
        
        <StatCard 
          title="Enrichment Success" 
          value="94%" 
          icon={<Database className="h-6 w-6 text-green-500" />}
          description="Contacts successfully enriched"
          trend={8}
          trendLabel="vs last month"
        />
        
        <StatCard 
          title="Revenue Recovered" 
          value="$12,450" 
          icon={<DollarSign className="h-6 w-6 text-purple-500" />}
          description="Total revenue from recovered leads"
          trend={15}
          trendLabel="vs last month"
        />
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg sm:text-xl">Quick Actions</CardTitle>
          <CardDescription className="text-sm sm:text-base">Common tasks to manage your leads</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <ActionCard
              title="Enrich New Leads"
              description="Add contact information to recent leads"
              icon={<Zap className="h-5 w-5" />}
              badge="3 pending"
              href="/enrich?tab=enrichment"
              iconBgColor="bg-blue-50"
              iconTextColor="text-blue-600"
            />
            <ActionCard
              title="Review High-Value Leads"
              description="Focus on leads with highest potential"
              icon={<Target className="h-5 w-5" />}
              badge="8 leads"
              href="/enrich?tab=leads&filter=high-value"
              iconBgColor="bg-green-50"
              iconTextColor="text-green-600"
            />
            <ActionCard
              title="Create Recovery Campaign"
              description="Set up automated outreach sequence"
              icon={<Plus className="h-5 w-5" />}
              href="/enrich?tab=campaigns&action=new"
              iconBgColor="bg-purple-50"
              iconTextColor="text-purple-600"
            />
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <div>
              <CardTitle className="text-lg sm:text-xl">Recent Leads</CardTitle>
              <CardDescription className="text-sm sm:text-base">Latest leads processed by the system</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild className="w-full sm:w-auto">
              <Link href="/enrich?tab=leads">
                View all <ArrowUpRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <LeadsList showRecovered={false} limit={5} />
        </CardContent>
      </Card>
    </div>
  );
}

function EnrichmentView() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold">Contact Enrichment</h2>
          <p className="text-muted-foreground text-sm sm:text-base">Enhance your leads with additional contact information</p>
        </div>
        <Button variant="outline" className="w-full sm:w-auto">
          <Zap className="h-4 w-4 mr-2" />
          Enrich All Pending
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-blue-50 rounded-full p-3">
                <Zap className="h-6 w-6 text-blue-600" />
              </div>
              <div className="text-sm text-green-600 flex items-center">
                <TrendingUp className="h-4 w-4 mr-1" />
                23%
              </div>
            </div>
            <div>
              <p className="text-xs sm:text-sm font-medium text-muted-foreground mb-1">Total Enriched</p>
              <p className="text-2xl sm:text-3xl font-bold mb-2">156</p>
              <p className="text-xs sm:text-sm text-muted-foreground">+23 this week</p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-amber-50 rounded-full p-3">
                <Users className="h-6 w-6 text-amber-600" />
              </div>
              <div className="text-sm text-gray-600">
                Ready
              </div>
            </div>
            <div>
              <p className="text-xs sm:text-sm font-medium text-muted-foreground mb-1">Pending Enrichment</p>
              <p className="text-2xl sm:text-3xl font-bold mb-2">12</p>
              <p className="text-xs sm:text-sm text-muted-foreground">Ready to process</p>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="bg-green-50 rounded-full p-3">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <div className="text-sm text-green-600 flex items-center">
                <TrendingUp className="h-4 w-4 mr-1" />
                2%
              </div>
            </div>
            <div>
              <p className="text-xs sm:text-sm font-medium text-muted-foreground mb-1">Success Rate</p>
              <p className="text-2xl sm:text-3xl font-bold mb-2">94%</p>
              <p className="text-xs sm:text-sm text-muted-foreground">+2% improvement</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Enrichment Queue */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg sm:text-xl">Enrichment Queue</CardTitle>
          <CardDescription className="text-sm sm:text-base">Leads waiting for contact enrichment</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((item) => (
              <div key={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors gap-4">
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-gray-50 rounded-full flex items-center justify-center">
                    <Users className="h-5 w-5 text-gray-500" />
                  </div>
                  <div>
                    <h4 className="font-medium text-sm sm:text-base">Lead Batch #{item}</h4>
                    <p className="text-xs sm:text-sm text-muted-foreground">4 leads • Added 2 hours ago</p>
                  </div>
                </div>
                <div className="flex items-center justify-between sm:justify-end space-x-4">
                  <Badge variant="outline">Pending</Badge>
                  <Button size="sm" variant="outline" className="text-xs sm:text-sm">
                    Process Now
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function CampaignsView() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold">Recovery Campaigns</h2>
          <p className="text-muted-foreground text-sm sm:text-base">Automated sequences to recover abandoned leads</p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto">
          <Plus className="h-4 w-4 mr-2" />
          Create Campaign
        </Button>
      </div>

      {/* Campaign Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard 
          title="Active Campaigns" 
          value="8" 
          icon={<Mail className="h-6 w-6 text-blue-500" />}
          description="Currently running campaigns"
          trend={0}
          trendLabel="no change"
        />
        
        <StatCard 
          title="Avg. Open Rate" 
          value="24.5%" 
          icon={<MousePointer className="h-6 w-6 text-green-500" />}
          description="Average email open rate"
          trend={5}
          trendLabel="vs last month"
        />
        
        <StatCard 
          title="Leads Recovered" 
          value="127" 
          icon={<Users className="h-6 w-6 text-purple-500" />}
          description="Total leads recovered"
          trend={18}
          trendLabel="vs last month"
        />
        
        <StatCard 
          title="Revenue Recovered" 
          value="$18,450" 
          icon={<DollarSign className="h-6 w-6 text-amber-500" />}
          description="Total revenue from campaigns"
          trend={22}
          trendLabel="vs last month"
        />
      </div>

      {/* Active Campaigns */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg sm:text-xl">Active Campaigns</CardTitle>
          <CardDescription className="text-sm sm:text-base">Currently running recovery campaigns</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[
              { name: "SaaS Trial Recovery", status: "Active", leads: 24, recovered: 8, rate: "33%" },
              { name: "Cart Abandonment", status: "Active", leads: 156, recovered: 42, rate: "27%" },
              { name: "Enterprise Outreach", status: "Paused", leads: 8, recovered: 2, rate: "25%" }
            ].map((campaign, index) => (
              <div key={index} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors gap-4">
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center">
                    <Mail className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-medium text-sm sm:text-base">{campaign.name}</h4>
                    <p className="text-xs sm:text-sm text-muted-foreground">{campaign.leads} leads • {campaign.recovered} recovered</p>
                  </div>
                </div>
                <div className="flex items-center justify-between sm:justify-end space-x-4">
                  <div className="text-left sm:text-right">
                    <p className="font-medium text-sm sm:text-base">{campaign.rate}</p>
                    <p className="text-xs text-muted-foreground">recovery rate</p>
                  </div>
                  <Badge variant={campaign.status === "Active" ? "default" : "secondary"}>
                    {campaign.status}
                  </Badge>
                  <Button size="sm" variant="outline" className="text-xs sm:text-sm">
                    View Details
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SettingsView() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold">Settings</h2>
        <p className="text-muted-foreground text-sm sm:text-base">Configure your lead enrichment and recovery system</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Integrations */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg sm:text-xl">Integrations</CardTitle>
            <CardDescription className="text-sm sm:text-base">Connect your tools and services</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { name: "HubSpot", status: "Connected", icon: "🟠" },
              { name: "Salesforce", status: "Not Connected", icon: "🔷" },
              { name: "Slack", status: "Connected", icon: "💬" }
            ].map((integration, index) => (
              <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 flex items-center justify-center">
                    {integration.icon}
                  </div>
                  <span className="font-medium text-sm sm:text-base">{integration.name}</span>
                </div>
                <Badge variant={integration.status === "Connected" ? "default" : "outline"} className="text-xs">
                  {integration.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg sm:text-xl">Notifications</CardTitle>
            <CardDescription className="text-sm sm:text-base">Configure alert preferences</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h4 className="font-medium text-sm sm:text-base">Email Alerts</h4>
                <p className="text-xs sm:text-sm text-muted-foreground">Get notified of lead responses</p>
              </div>
              <Button variant="outline" size="sm" className="w-full sm:w-auto text-xs sm:text-sm">
                Configure
              </Button>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h4 className="font-medium text-sm sm:text-base">Slack Notifications</h4>
                <p className="text-xs sm:text-sm text-muted-foreground">Send alerts to Slack channel</p>
              </div>
              <Button variant="outline" size="sm" className="w-full sm:w-auto text-xs sm:text-sm">
                Configure
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Enhanced stat card component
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
    <Card className="hover:shadow-lg transition-all duration-300 hover:scale-[1.02] group animate-fadeIn">
      <CardContent className="p-6 relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-50 to-transparent rounded-full -mr-16 -mt-16 opacity-50 group-hover:scale-110 transition-transform duration-500" />
        
        <div className="flex justify-between items-start mb-4 relative z-10">
          <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-full p-3 group-hover:scale-110 transition-transform duration-300">
            {icon}
          </div>
          {trend !== 0 && (
            <div className={`flex items-center text-sm ${trend >= 0 ? 'text-green-600 bg-green-50' : 'text-red-600 bg-red-50'} px-2 py-1 rounded-full`}>
              {trend >= 0 ? (
                <TrendingUp className="h-4 w-4 mr-1" />
              ) : (
                <TrendingUp className="h-4 w-4 mr-1 rotate-180" />
              )}
              <span className="font-medium">{Math.abs(trend)}%</span>
            </div>
          )}
        </div>
        
        <div className="relative z-10">
          <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
          <p className="text-3xl font-bold mb-2 bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">{value}</p>
          <p className="text-sm text-muted-foreground">{description}</p>
          <p className="text-xs text-muted-foreground mt-1 flex items-center">
            <Clock className="h-3 w-3 mr-1" />
            {trendLabel}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function ActionCard({ title, description, icon, badge, href, iconBgColor, iconTextColor }: {
  title: string;
  description: string;
  icon: React.ReactNode;
  badge?: string;
  href: string;
  iconBgColor: string;
  iconTextColor: string;
}) {
  return (
    <Link href={href}>
      <div className="group p-4 rounded-lg border hover:border-gray-300 hover:shadow-sm transition-all cursor-pointer">
        <div className="flex items-start space-x-3">
          <div className={`p-2 ${iconBgColor} rounded-lg ${iconTextColor}`}>
            {icon}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-1 gap-2">
              <h4 className="font-medium text-sm sm:text-base">{title}</h4>
              {badge && (
                <Badge variant="outline" className="text-xs w-fit">
                  {badge}
                </Badge>
              )}
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground">{description}</p>
          </div>
        </div>
      </div>
    </Link>
  );
} 