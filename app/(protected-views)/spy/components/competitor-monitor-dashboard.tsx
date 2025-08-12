'use client'

import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Plus, TrendingUp, Eye, Target, DollarSign, Zap, Shield, Brain, BarChart3, Activity, Globe, Users, AlertTriangle, Mail, Twitter, Bell, FileText, Settings } from 'lucide-react'
import { CompetitorSetup } from './competitor-setup'
import { AdsMonitor } from './ads-monitor'
import { PricingMonitor } from './pricing-monitor'
import { FeaturesMonitor } from './features-monitor'
import { EmailMonitor } from './email-monitor'
import { TwitterMonitor } from './twitter-monitor'
import { AlertsManager } from './alerts-manager'
import { ReportsExport } from './reports-export'
import { AccountSettings } from './account-settings'

export function CompetitorMonitorDashboard() {
  const [showSetup, setShowSetup] = useState(false)
  const [activeTab, setActiveTab] = useState('overview')

  // Clean, professional statistics
  const stats = [
    {
      title: 'Monitored Emails',
      value: '3,451',
      change: '+847 today',
      trend: 'up',
      icon: Mail
    },
    {
      title: 'Twitter Activity',
      value: '12.5K',
      change: '+2.3K this week',
      trend: 'up',
      icon: Twitter
    },
    {
      title: 'Active Alerts',
      value: '8',
      change: '3 triggered today',
      trend: 'up',
      icon: Bell
    },
    {
      title: 'Connected Accounts',
      value: '5',
      change: '2 email, 3 social',
      trend: 'stable',
      icon: Users
    }
  ]

  // Clean intelligence feed
  const intelligenceFeed = [
    {
      id: 1,
      type: 'email',
      competitor: 'support@example.com',
      title: 'Urgent keyword detected in email thread',
      description: 'Customer escalation about payment processing issue',
      time: '15 minutes ago',
      impact: 'high',
      category: 'Email Alert',
      status: 'active'
    },
    {
      id: 2,
      type: 'twitter',
      competitor: '@competitorX',
      title: 'Viral tweet gaining traction',
      description: '5.2K retweets on product launch announcement',
      time: '1 hour ago',
      impact: 'high',
      category: 'Social Media',
      status: 'monitoring'
    },
    {
      id: 3,
      type: 'email',
      competitor: 'marketing@rival.com',
      title: 'New campaign strategy mentioned',
      description: 'Q1 2025 marketing plans discussed in email',
      time: '3 hours ago',
      impact: 'medium',
      category: 'Email Intelligence',
      status: 'analyzed'
    },
    {
      id: 4,
      type: 'twitter',
      competitor: '@industryLeader',
      title: 'Negative sentiment spike detected',
      description: 'Customer complaints trending with #ProductIssue',
      time: '5 hours ago',
      impact: 'medium',
      category: 'Social Monitoring',
      status: 'tracking'
    }
  ]

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case 'high':
        return 'border-l-slate-900 bg-slate-50'
      case 'medium':
        return 'border-l-slate-600 bg-slate-50/50'
      default:
        return 'border-l-slate-400 bg-slate-50/30'
    }
  }

  const getStatusBadge = (status: string) => {
    const baseClasses = "text-xs font-medium"
    switch (status) {
      case 'active':
        return <Badge className={`${baseClasses} bg-slate-900 text-white`}>{status}</Badge>
      case 'monitoring':
        return <Badge className={`${baseClasses} bg-slate-700 text-white`}>{status}</Badge>
      case 'analyzed':
        return <Badge className={`${baseClasses} bg-slate-600 text-white`}>{status}</Badge>
      default:
        return <Badge className={`${baseClasses} bg-slate-500 text-white`}>{status}</Badge>
    }
  }

  return (
    <div className="space-y-8">
      {/* Clean Tab Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="border-b border-slate-200 bg-white/95 backdrop-blur-sm sticky top-0 z-10">
          <TabsList className="grid w-full grid-cols-9 bg-transparent h-16 rounded-none border-b-0">
            <TabsTrigger 
              value="overview" 
              className="data-[state=active]:bg-slate-900 data-[state=active]:text-white h-full rounded-none border-b-2 border-transparent data-[state=active]:border-slate-900 font-semibold transition-all duration-200 text-slate-600 hover:text-slate-900 text-xs px-2"
            >
              <BarChart3 className="w-4 h-4 mr-1" />
              Overview
            </TabsTrigger>
            <TabsTrigger 
              value="emails" 
              className="data-[state=active]:bg-slate-900 data-[state=active]:text-white h-full rounded-none border-b-2 border-transparent data-[state=active]:border-slate-900 font-semibold transition-all duration-200 text-slate-600 hover:text-slate-900 text-xs px-2"
            >
              <Mail className="w-4 h-4 mr-1" />
              Emails
            </TabsTrigger>
            <TabsTrigger 
              value="twitter" 
              className="data-[state=active]:bg-slate-900 data-[state=active]:text-white h-full rounded-none border-b-2 border-transparent data-[state=active]:border-slate-900 font-semibold transition-all duration-200 text-slate-600 hover:text-slate-900 text-xs px-2"
            >
              <Twitter className="w-4 h-4 mr-1" />
              Twitter
            </TabsTrigger>
            <TabsTrigger 
              value="ads" 
              className="data-[state=active]:bg-slate-900 data-[state=active]:text-white h-full rounded-none border-b-2 border-transparent data-[state=active]:border-slate-900 font-semibold transition-all duration-200 text-slate-600 hover:text-slate-900 text-xs px-2"
            >
              <Eye className="w-4 h-4 mr-1" />
              Ads
            </TabsTrigger>
            <TabsTrigger 
              value="pricing" 
              className="data-[state=active]:bg-slate-900 data-[state=active]:text-white h-full rounded-none border-b-2 border-transparent data-[state=active]:border-slate-900 font-semibold transition-all duration-200 text-slate-600 hover:text-slate-900 text-xs px-2"
            >
              <DollarSign className="w-4 h-4 mr-1" />
              Pricing
            </TabsTrigger>
            <TabsTrigger 
              value="features" 
              className="data-[state=active]:bg-slate-900 data-[state=active]:text-white h-full rounded-none border-b-2 border-transparent data-[state=active]:border-slate-900 font-semibold transition-all duration-200 text-slate-600 hover:text-slate-900 text-xs px-2"
            >
              <Zap className="w-4 h-4 mr-1" />
              Features
            </TabsTrigger>
            <TabsTrigger 
              value="alerts" 
              className="data-[state=active]:bg-slate-900 data-[state=active]:text-white h-full rounded-none border-b-2 border-transparent data-[state=active]:border-slate-900 font-semibold transition-all duration-200 text-slate-600 hover:text-slate-900 text-xs px-2"
            >
              <Bell className="w-4 h-4 mr-1" />
              Alerts
            </TabsTrigger>
            <TabsTrigger 
              value="reports" 
              className="data-[state=active]:bg-slate-900 data-[state=active]:text-white h-full rounded-none border-b-2 border-transparent data-[state=active]:border-slate-900 font-semibold transition-all duration-200 text-slate-600 hover:text-slate-900 text-xs px-2"
            >
              <FileText className="w-4 h-4 mr-1" />
              Reports
            </TabsTrigger>
            <TabsTrigger 
              value="settings" 
              className="data-[state=active]:bg-slate-900 data-[state=active]:text-white h-full rounded-none border-b-2 border-transparent data-[state=active]:border-slate-900 font-semibold transition-all duration-200 text-slate-600 hover:text-slate-900 text-xs px-2"
            >
              <Settings className="w-4 h-4 mr-1" />
              Settings
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="overview" className="space-y-8 mt-8">
          {/* Clean Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((stat, index) => {
              const IconComponent = stat.icon
              return (
                <Card key={index} className="relative overflow-hidden group hover:shadow-lg transition-all duration-300 border border-slate-200 hover:border-slate-300 bg-white hover:scale-[1.01]">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="p-2.5 rounded-lg bg-slate-100 group-hover:bg-slate-200 transition-colors">
                        <IconComponent className="w-5 h-5 text-slate-700" />
                      </div>
                      <Badge className="bg-slate-100 text-slate-700 border-slate-200 text-xs">Live</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <h3 className="text-2xl font-bold text-slate-900">{stat.value}</h3>
                      <p className="text-sm font-medium text-slate-700">{stat.title}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        {stat.change}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {/* Intelligence Feed & Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Real-time Intelligence Feed */}
            <Card className="lg:col-span-2 border border-slate-200 bg-white shadow-sm">
              <CardHeader className="border-b border-slate-100 bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl font-semibold text-slate-900 flex items-center gap-2">
                      <Activity className="w-5 h-5 text-slate-700" />
                      Live Intelligence Feed
                    </CardTitle>
                    <CardDescription className="text-slate-600">
                      Real-time competitor movements and strategic insights
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-slate-900 animate-pulse"></div>
                    <span className="text-xs font-medium text-slate-700">Live</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="space-y-0">
                  {intelligenceFeed.map((item, index) => (
                    <div key={item.id} className={`p-6 border-l-4 ${getImpactColor(item.impact)} border-b border-slate-100 last:border-b-0 hover:bg-slate-50/50 transition-colors cursor-pointer`}>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <Badge className="bg-slate-100 text-slate-700 text-xs border-slate-200">{item.category}</Badge>
                            {getStatusBadge(item.status)}
                          </div>
                          <h4 className="font-semibold text-slate-900 mb-1">{item.title}</h4>
                          <p className="text-sm text-slate-600 mb-2">{item.description}</p>
                          <div className="flex items-center gap-4 text-xs text-slate-500">
                            <span className="flex items-center gap-1">
                              <Globe className="w-3 h-3" />
                              {item.competitor}
                            </span>
                            <span>{item.time}</span>
                          </div>
                        </div>
                        <Badge className={`ml-4 text-xs ${
                          item.impact === 'high' ? 'bg-slate-900 text-white' :
                          item.impact === 'medium' ? 'bg-slate-600 text-white' :
                          'bg-slate-400 text-white'
                        }`}>
                          {item.impact}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions & Setup */}
            <div className="space-y-6">
              {/* Competitor Setup Card */}
              <Card className="border border-slate-200 bg-white shadow-sm">
                <CardHeader className="text-center pb-4">
                  <div className="mx-auto w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center mb-4 shadow-sm">
                    <Plus className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle className="text-lg font-semibold text-slate-900">Add Competitors</CardTitle>
                  <CardDescription className="text-slate-600">
                    Expand your intelligence network
                  </CardDescription>
                </CardHeader>
                <CardContent className="text-center">
                  <Button 
                    onClick={() => setShowSetup(true)}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white font-medium shadow-sm hover:shadow-md transition-all duration-200"
                  >
                    Setup New Competitor
                  </Button>
                </CardContent>
              </Card>

              {/* Enterprise Features */}
              <Card className="border border-slate-200 bg-white shadow-sm">
                <CardHeader>
                  <CardTitle className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-slate-700" />
                    Enterprise Features
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
                    <Shield className="w-4 h-4 text-slate-600" />
                    <div>
                      <p className="text-sm font-medium text-slate-900">Enterprise Security</p>
                      <p className="text-xs text-slate-600">SOC2 + GDPR compliant</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
                    <BarChart3 className="w-4 h-4 text-slate-600" />
                    <div>
                      <p className="text-sm font-medium text-slate-900">Real-time Analytics</p>
                      <p className="text-xs text-slate-600">Live data processing</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg border border-slate-100">
                    <Brain className="w-4 h-4 text-slate-600" />
                    <div>
                      <p className="text-sm font-medium text-slate-900">AI-Powered Insights</p>
                      <p className="text-xs text-slate-600">Predictive intelligence</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="emails" className="mt-8">
          <EmailMonitor />
        </TabsContent>

        <TabsContent value="twitter" className="mt-8">
          <TwitterMonitor />
        </TabsContent>

        <TabsContent value="ads" className="mt-8">
          <AdsMonitor />
        </TabsContent>

        <TabsContent value="pricing" className="mt-8">
          <PricingMonitor />
        </TabsContent>

        <TabsContent value="features" className="mt-8">
          <FeaturesMonitor />
        </TabsContent>

        <TabsContent value="alerts" className="mt-8">
          <AlertsManager />
        </TabsContent>

        <TabsContent value="reports" className="mt-8">
          <ReportsExport />
        </TabsContent>

        <TabsContent value="settings" className="mt-8">
          <AccountSettings />
        </TabsContent>
      </Tabs>

      {/* Premium Setup Modal */}
      {showSetup && (
        <CompetitorSetup onClose={() => setShowSetup(false)} />
      )}
    </div>
  )
} 