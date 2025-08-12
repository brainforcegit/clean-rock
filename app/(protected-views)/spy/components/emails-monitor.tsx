'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Mail, 
  Search, 
  Filter, 
  ExternalLink, 
  Calendar,
  Clock,
  User,
  Tag,
  ArrowRight
} from 'lucide-react'

interface Competitor {
  id: number
  name: string
  domain: string
  status: string
  alerts: number
}

interface EmailsMonitorProps {
  competitors: Competitor[]
}

export function EmailsMonitor({ competitors }: EmailsMonitorProps) {
  const [selectedCompetitor, setSelectedCompetitor] = useState<string>('all')
  const [selectedType, setSelectedType] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const mockEmails = [
    {
      id: 1,
      competitor: 'Competitor A',
      subject: 'Welcome to the future of productivity!',
      preview: 'Thanks for signing up! Here\'s everything you need to get started with our platform...',
      type: 'onboarding',
      sequence: 'Welcome Series',
      step: 1,
      totalSteps: 5,
      sentDate: '2024-01-15',
      timing: 'Immediately after signup',
      cta: 'Complete Your Profile',
      tags: ['welcome', 'setup']
    },
    {
      id: 2,
      competitor: 'Competitor B',
      subject: 'Your first project awaits 🚀',
      preview: 'Ready to create your first project? We\'ll walk you through it step by step...',
      type: 'onboarding',
      sequence: 'Getting Started',
      step: 2,
      totalSteps: 4,
      sentDate: '2024-01-16',
      timing: '1 day after signup',
      cta: 'Create Project',
      tags: ['tutorial', 'project']
    },
    {
      id: 3,
      competitor: 'Competitor A',
      subject: 'New Feature Alert: AI-Powered Analytics',
      preview: 'We\'ve just launched our most requested feature! Get insights like never before...',
      type: 'feature',
      sequence: 'Product Updates',
      step: 1,
      totalSteps: 1,
      sentDate: '2024-01-20',
      timing: 'Feature announcement',
      cta: 'Try New Feature',
      tags: ['feature', 'ai', 'analytics']
    },
    {
      id: 4,
      competitor: 'Competitor C',
      subject: 'Don\'t miss out - 50% off Pro plan',
      preview: 'Limited time offer! Upgrade to Pro and unlock advanced features at half the price...',
      type: 'promotional',
      sequence: 'Upgrade Campaign',
      step: 2,
      totalSteps: 3,
      sentDate: '2024-01-22',
      timing: 'Weekly promotion',
      cta: 'Upgrade Now',
      tags: ['promotion', 'discount', 'upgrade']
    },
    {
      id: 5,
      competitor: 'Competitor B',
      subject: 'We miss you! Come back with 30% off',
      preview: 'It\'s been a while since your last login. Here\'s a special offer to welcome you back...',
      type: 'retention',
      sequence: 'Win-back Campaign',
      step: 1,
      totalSteps: 2,
      sentDate: '2024-01-18',
      timing: '14 days inactive',
      cta: 'Reactivate Account',
      tags: ['winback', 'retention', 'discount']
    }
  ]

  const filteredEmails = mockEmails.filter(email => {
    const matchesCompetitor = selectedCompetitor === 'all' || email.competitor === selectedCompetitor
    const matchesType = selectedType === 'all' || email.type === selectedType
    const matchesSearch = searchQuery === '' || 
      email.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      email.preview.toLowerCase().includes(searchQuery.toLowerCase())
    
    return matchesCompetitor && matchesType && matchesSearch
  })

  const emailStats = [
    { type: 'Onboarding', count: 15, avgOpen: '68%', avgClick: '12%' },
    { type: 'Promotional', count: 8, avgOpen: '45%', avgClick: '8%' },
    { type: 'Feature', count: 6, avgOpen: '52%', avgClick: '15%' },
    { type: 'Retention', count: 4, avgOpen: '38%', avgClick: '18%' }
  ]

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'onboarding': return 'bg-blue-100 text-blue-800'
      case 'promotional': return 'bg-green-100 text-green-800'
      case 'feature': return 'bg-purple-100 text-purple-800'
      case 'retention': return 'bg-orange-100 text-orange-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {emailStats.map((stat, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.type}</CardTitle>
              <Mail className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.count}</div>
              <p className="text-xs text-muted-foreground">
                {stat.avgOpen} open • {stat.avgClick} click
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <Input
                placeholder="Search emails..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full"
              />
            </div>
            <Select value={selectedCompetitor} onValueChange={setSelectedCompetitor}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All Competitors" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Competitors</SelectItem>
                {competitors.map((competitor) => (
                  <SelectItem key={competitor.id} value={competitor.name}>
                    {competitor.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={selectedType} onValueChange={setSelectedType}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="onboarding">Onboarding</SelectItem>
                <SelectItem value="promotional">Promotional</SelectItem>
                <SelectItem value="feature">Feature</SelectItem>
                <SelectItem value="retention">Retention</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Emails List */}
      <div className="space-y-4">
        {filteredEmails.map((email) => (
          <Card key={email.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline">{email.competitor}</Badge>
                    <Badge className={getTypeColor(email.type)}>
                      {email.type}
                    </Badge>
                    {email.sequence && (
                      <Badge variant="secondary">
                        {email.sequence} ({email.step}/{email.totalSteps})
                      </Badge>
                    )}
                  </div>
                  <CardTitle className="text-lg">{email.subject}</CardTitle>
                  <CardDescription className="mt-2">
                    {email.preview}
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm">
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span>{email.sentDate}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span>{email.timing}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium text-primary">{email.cta}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Tag className="h-4 w-4 text-muted-foreground" />
                  <div className="flex gap-1">
                    {email.tags.map((tag, index) => (
                      <Badge key={index} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              {/* Email Sequence Progress */}
              {email.totalSteps > 1 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Sequence Progress</span>
                    <span>{email.step} of {email.totalSteps}</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div 
                      className="bg-primary h-2 rounded-full transition-all"
                      style={{ width: `${(email.step / email.totalSteps) * 100}%` }}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredEmails.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <Mail className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-muted-foreground">No emails found matching your filters</p>
            <p className="text-sm text-muted-foreground">Try adjusting your search criteria</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
} 