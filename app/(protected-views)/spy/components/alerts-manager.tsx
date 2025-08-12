'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Bell, Plus, Search, Filter, Zap, Mail, Twitter, TrendingUp, AlertTriangle, CheckCircle2, Clock, Edit2, Trash2, Eye, BellOff, FileText } from 'lucide-react'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'

type NotificationChannel = 'email' | 'inApp' | 'push'

export function AlertsManager() {
  const [showCreateAlert, setShowCreateAlert] = useState(false)
  const [alertType, setAlertType] = useState<'keyword' | 'threshold' | 'account' | 'custom'>('keyword')
  const [searchQuery, setSearchQuery] = useState('')

  // Mock alerts data
  const mockAlerts = [
    {
      id: '1',
      type: 'keyword' as const,
      title: 'Urgent Customer Issues',
      description: 'Alert when emails contain "urgent", "critical", or "emergency"',
      trigger: 'Keywords: urgent, critical, emergency',
      isActive: true,
      createdAt: new Date(Date.now() - 86400000 * 30), // 30 days ago
      lastTriggered: new Date(Date.now() - 900000), // 15 minutes ago
      triggerCount: 42,
      notificationChannels: ['email', 'inApp'] as NotificationChannel[],
      source: 'email'
    },
    {
      id: '2',
      type: 'threshold' as const,
      title: 'High Twitter Engagement',
      description: 'Notify when a tweet gets over 1000 engagements',
      trigger: 'Engagement > 1000',
      isActive: true,
      createdAt: new Date(Date.now() - 86400000 * 15), // 15 days ago
      lastTriggered: new Date(Date.now() - 3600000), // 1 hour ago
      triggerCount: 18,
      notificationChannels: ['inApp', 'push'] as NotificationChannel[],
      source: 'twitter'
    },
    {
      id: '3',
      type: 'account' as const,
      title: 'Competitor Mentions',
      description: 'Track when competitors are mentioned in emails or tweets',
      trigger: 'Accounts: @competitorX, @rivalcorp',
      isActive: true,
      createdAt: new Date(Date.now() - 86400000 * 7), // 7 days ago
      lastTriggered: new Date(Date.now() - 7200000), // 2 hours ago
      triggerCount: 156,
      notificationChannels: ['email'] as NotificationChannel[],
      source: 'both'
    },
    {
      id: '4',
      type: 'custom' as const,
      title: 'Negative Sentiment Spike',
      description: 'Alert when negative sentiment exceeds 30% in last hour',
      trigger: 'Custom rule: sentiment.negative > 30% AND timeframe = 1h',
      isActive: false,
      createdAt: new Date(Date.now() - 86400000 * 45), // 45 days ago
      lastTriggered: new Date(Date.now() - 86400000 * 3), // 3 days ago
      triggerCount: 8,
      notificationChannels: ['email', 'inApp', 'push'] as NotificationChannel[],
      source: 'twitter'
    },
    {
      id: '5',
      type: 'keyword' as const,
      title: 'Payment & Billing Issues',
      description: 'Monitor payment-related keywords in support emails',
      trigger: 'Keywords: payment, billing, charge, refund, invoice',
      isActive: true,
      createdAt: new Date(Date.now() - 86400000 * 20), // 20 days ago
      lastTriggered: new Date(Date.now() - 10800000), // 3 hours ago
      triggerCount: 89,
      notificationChannels: ['inApp'] as NotificationChannel[],
      source: 'email'
    }
  ]

  const getAlertTypeIcon = (type: string) => {
    switch (type) {
      case 'keyword':
        return <Search className="w-4 h-4" />
      case 'threshold':
        return <TrendingUp className="w-4 h-4" />
      case 'account':
        return <Mail className="w-4 h-4" />
      case 'custom':
        return <Zap className="w-4 h-4" />
      default:
        return <Bell className="w-4 h-4" />
    }
  }

  const getSourceIcon = (source: string) => {
    switch (source) {
      case 'email':
        return <Mail className="w-3 h-3" />
      case 'twitter':
        return <Twitter className="w-3 h-3" />
      case 'both':
        return (
          <div className="flex gap-1">
            <Mail className="w-3 h-3" />
            <Twitter className="w-3 h-3" />
          </div>
        )
      default:
        return null
    }
  }

  const getTimeAgo = (date: Date) => {
    const minutes = Math.floor((Date.now() - date.getTime()) / 60000)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)
    return `${days}d ago`
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Alerts & Notifications</h2>
          <p className="text-slate-600">Create custom alerts to monitor important keywords, thresholds, and patterns</p>
        </div>
        <Dialog open={showCreateAlert} onOpenChange={setShowCreateAlert}>
          <DialogTrigger asChild>
            <Button className="bg-slate-900 hover:bg-slate-800 text-white">
              <Plus className="w-4 h-4 mr-2" />
              Create Alert
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Alert</DialogTitle>
              <DialogDescription>
                Set up a custom alert to monitor specific conditions across your emails and tweets
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6 mt-6">
              {/* Alert Type Selection */}
              <div>
                <Label>Alert Type</Label>
                <div className="grid grid-cols-4 gap-3 mt-2">
                  {[
                    { value: 'keyword', label: 'Keyword', icon: Search, description: 'Monitor specific words' },
                    { value: 'threshold', label: 'Threshold', icon: TrendingUp, description: 'Engagement metrics' },
                    { value: 'account', label: 'Account', icon: Mail, description: 'Track specific accounts' },
                    { value: 'custom', label: 'Custom', icon: Zap, description: 'Advanced rules' }
                  ].map((type) => {
                    const Icon = type.icon
                    return (
                      <button
                        key={type.value}
                        onClick={() => setAlertType(type.value as any)}
                        className={cn(
                          "p-4 rounded-lg border-2 transition-all text-left",
                          alertType === type.value 
                            ? "border-slate-900 bg-slate-50" 
                            : "border-slate-200 hover:border-slate-300"
                        )}
                      >
                        <Icon className="w-5 h-5 mb-2 text-slate-700" />
                        <p className="font-medium text-sm">{type.label}</p>
                        <p className="text-xs text-slate-500">{type.description}</p>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Alert Configuration */}
              <div className="space-y-4">
                <div>
                  <Label htmlFor="alert-name">Alert Name</Label>
                  <Input id="alert-name" placeholder="e.g., Critical Customer Issues" />
                </div>

                <div>
                  <Label htmlFor="alert-desc">Description</Label>
                  <Textarea 
                    id="alert-desc" 
                    placeholder="Describe what this alert monitors and why it's important"
                    rows={3}
                  />
                </div>

                {alertType === 'keyword' && (
                  <div>
                    <Label htmlFor="keywords">Keywords (comma-separated)</Label>
                    <Input id="keywords" placeholder="urgent, critical, emergency, important" />
                  </div>
                )}

                {alertType === 'threshold' && (
                  <div className="space-y-4">
                    <div>
                      <Label>Metric</Label>
                      <Select>
                        <SelectTrigger>
                          <SelectValue placeholder="Select metric" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="engagement">Total Engagement</SelectItem>
                          <SelectItem value="likes">Likes</SelectItem>
                          <SelectItem value="retweets">Retweets</SelectItem>
                          <SelectItem value="replies">Replies</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="threshold-value">Threshold Value</Label>
                      <Input id="threshold-value" type="number" placeholder="1000" />
                    </div>
                  </div>
                )}

                {alertType === 'account' && (
                  <div>
                    <Label htmlFor="accounts">Account Handles (comma-separated)</Label>
                    <Input id="accounts" placeholder="@competitorX, @industryLeader, rival@email.com" />
                  </div>
                )}

                <div>
                  <Label>Monitor Sources</Label>
                  <div className="flex gap-4 mt-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" className="rounded" defaultChecked />
                      <Mail className="w-4 h-4" />
                      <span className="text-sm">Emails</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" className="rounded" defaultChecked />
                      <Twitter className="w-4 h-4" />
                      <span className="text-sm">Twitter</span>
                    </label>
                  </div>
                </div>

                <div>
                  <Label>Notification Channels</Label>
                  <div className="space-y-3 mt-2">
                    <label className="flex items-center justify-between">
                      <span className="text-sm">Email Notifications</span>
                      <Switch defaultChecked />
                    </label>
                    <label className="flex items-center justify-between">
                      <span className="text-sm">In-App Notifications</span>
                      <Switch defaultChecked />
                    </label>
                    <label className="flex items-center justify-between">
                      <span className="text-sm">Push Notifications</span>
                      <Switch />
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button 
                  className="flex-1 bg-slate-900 hover:bg-slate-800 text-white"
                  onClick={() => setShowCreateAlert(false)}
                >
                  Create Alert
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setShowCreateAlert(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Alert Stats */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Active Alerts</p>
                <p className="text-2xl font-bold text-slate-900">
                  {mockAlerts.filter(a => a.isActive).length}
                </p>
              </div>
              <Bell className="w-8 h-8 text-emerald-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Triggered Today</p>
                <p className="text-2xl font-bold text-slate-900">24</p>
              </div>
              <Zap className="w-8 h-8 text-amber-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Triggers</p>
                <p className="text-2xl font-bold text-slate-900">
                  {mockAlerts.reduce((sum, alert) => sum + alert.triggerCount, 0)}
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Avg Response</p>
                <p className="text-2xl font-bold text-slate-900">3.2m</p>
              </div>
              <Clock className="w-8 h-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts List */}
      <Card className="border-slate-200">
        <CardHeader className="border-b border-slate-200">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Alert Rules</CardTitle>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input 
                  placeholder="Search alerts..." 
                  className="pl-10 w-64"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-200">
            {mockAlerts.map((alert) => (
              <div key={alert.id} className="p-4 hover:bg-slate-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex gap-4">
                    <div className={cn(
                      "w-10 h-10 rounded-lg flex items-center justify-center",
                      alert.isActive ? "bg-slate-900 text-white" : "bg-slate-200 text-slate-600"
                    )}>
                      {getAlertTypeIcon(alert.type)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-slate-900">{alert.title}</h4>
                        <Badge variant={alert.isActive ? "default" : "secondary"} className="text-xs">
                          {alert.isActive ? "Active" : "Paused"}
                        </Badge>
                        <div className="flex items-center gap-1 text-slate-500">
                          {getSourceIcon(alert.source)}
                        </div>
                      </div>
                      <p className="text-sm text-slate-600 mb-2">{alert.description}</p>
                      <div className="flex items-center gap-4 text-xs text-slate-500">
                        <span className="font-medium">{alert.trigger}</span>
                        <span>•</span>
                        <span>Triggered {alert.triggerCount} times</span>
                        <span>•</span>
                        <span>Last: {getTimeAgo(alert.lastTriggered)}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        {alert.notificationChannels.includes('email') && (
                          <Badge variant="outline" className="text-xs">
                            <Mail className="w-3 h-3 mr-1" />
                            Email
                          </Badge>
                        )}
                        {alert.notificationChannels.includes('inApp') && (
                          <Badge variant="outline" className="text-xs">
                            <Bell className="w-3 h-3 mr-1" />
                            In-App
                          </Badge>
                        )}
                        {alert.notificationChannels.includes('push') && (
                          <Badge variant="outline" className="text-xs">
                            <Zap className="w-3 h-3 mr-1" />
                            Push
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch checked={alert.isActive} />
                    <Button variant="ghost" size="sm">
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-700">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recent Alert History */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle className="text-lg">Recent Alert Activity</CardTitle>
          <CardDescription>Latest triggered alerts across all monitoring channels</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { alert: 'Urgent Customer Issues', time: '15 minutes ago', message: 'Email from customer@example.com contains "urgent"', type: 'email' },
              { alert: 'High Twitter Engagement', time: '1 hour ago', message: 'Tweet by @techguru reached 1.5K engagements', type: 'twitter' },
              { alert: 'Competitor Mentions', time: '2 hours ago', message: '@competitorX mentioned in industry analysis tweet', type: 'twitter' },
              { alert: 'Payment & Billing Issues', time: '3 hours ago', message: 'Support email about refund request received', type: 'email' }
            ].map((activity, index) => (
              <div key={index} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center">
                  {activity.type === 'email' ? <Mail className="w-4 h-4" /> : <Twitter className="w-4 h-4" />}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-sm text-slate-900">{activity.alert}</p>
                  <p className="text-sm text-slate-600">{activity.message}</p>
                  <p className="text-xs text-slate-500 mt-1">{activity.time}</p>
                </div>
                <Button variant="outline" size="sm">
                  <Eye className="w-4 h-4 mr-2" />
                  View
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}