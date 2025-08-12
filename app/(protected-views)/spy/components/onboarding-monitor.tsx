'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  MousePointer, 
  Search, 
  Filter, 
  ExternalLink, 
  Calendar,
  Clock,
  User,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  Play,
  Image as ImageIcon
} from 'lucide-react'

interface Competitor {
  id: number
  name: string
  domain: string
  status: string
  alerts: number
}

interface OnboardingMonitorProps {
  competitors: Competitor[]
}

export function OnboardingMonitor({ competitors }: OnboardingMonitorProps) {
  const [selectedCompetitor, setSelectedCompetitor] = useState<string>('all')
  const [selectedFlow, setSelectedFlow] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const mockFlows = [
    {
      id: 1,
      competitor: 'Competitor A',
      flowName: 'User Registration Flow',
      totalSteps: 5,
      completionRate: '78%',
      avgTime: '3m 45s',
      lastUpdated: '2024-01-20',
      friction: 'low',
      steps: [
        { step: 1, title: 'Email Signup', description: 'Simple email + password form', friction: 'none', screenshot: true },
        { step: 2, title: 'Email Verification', description: 'Email confirmation required', friction: 'low', screenshot: true },
        { step: 3, title: 'Profile Setup', description: 'Name, company, role selection', friction: 'low', screenshot: true },
        { step: 4, title: 'Team Invitation', description: 'Optional team member invites', friction: 'none', screenshot: true },
        { step: 5, title: 'First Project', description: 'Guided project creation', friction: 'medium', screenshot: true }
      ],
      requirements: ['Email verification', 'Company name'],
      patterns: ['Progressive disclosure', 'Optional steps', 'Social proof']
    },
    {
      id: 2,
      competitor: 'Competitor B',
      flowName: 'Free Trial Onboarding',
      totalSteps: 4,
      completionRate: '65%',
      avgTime: '5m 12s',
      lastUpdated: '2024-01-18',
      friction: 'medium',
      steps: [
        { step: 1, title: 'Trial Signup', description: 'Email + credit card required', friction: 'high', screenshot: true },
        { step: 2, title: 'Account Setup', description: 'Detailed company information', friction: 'medium', screenshot: true },
        { step: 3, title: 'Feature Tour', description: 'Interactive product walkthrough', friction: 'low', screenshot: true },
        { step: 4, title: 'First Use Case', description: 'Setup first automation', friction: 'medium', screenshot: true }
      ],
      requirements: ['Credit card', 'Phone verification', 'Company details'],
      patterns: ['Credit card upfront', 'Detailed onboarding', 'Interactive tour']
    },
    {
      id: 3,
      competitor: 'Competitor C',
      flowName: 'Social Login Flow',
      totalSteps: 3,
      completionRate: '89%',
      avgTime: '1m 30s',
      lastUpdated: '2024-01-22',
      friction: 'low',
      steps: [
        { step: 1, title: 'Social Login', description: 'Google/LinkedIn OAuth', friction: 'none', screenshot: true },
        { step: 2, title: 'Permission Setup', description: 'Data access permissions', friction: 'low', screenshot: true },
        { step: 3, title: 'Quick Start', description: 'Immediate value demonstration', friction: 'none', screenshot: true }
      ],
      requirements: ['Social account'],
      patterns: ['Social login', 'Minimal friction', 'Immediate value']
    }
  ]

  const filteredFlows = mockFlows.filter(flow => {
    const matchesCompetitor = selectedCompetitor === 'all' || flow.competitor === selectedCompetitor
    const matchesFlow = selectedFlow === 'all' || flow.flowName.toLowerCase().includes(selectedFlow.toLowerCase())
    const matchesSearch = searchQuery === '' || 
      flow.flowName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      flow.competitor.toLowerCase().includes(searchQuery.toLowerCase())
    
    return matchesCompetitor && matchesFlow && matchesSearch
  })

  const onboardingStats = [
    { metric: 'Avg Completion Rate', value: '77%', change: '+5% vs last month' },
    { metric: 'Avg Time to Complete', value: '3m 29s', change: '-12s vs last month' },
    { metric: 'Avg Steps', value: '4.2', change: 'No change' },
    { metric: 'High Friction Points', value: '8', change: '+2 vs last month' }
  ]

  const getFrictionColor = (friction: string) => {
    switch (friction) {
      case 'none': return 'bg-green-100 text-green-800'
      case 'low': return 'bg-yellow-100 text-yellow-800'
      case 'medium': return 'bg-orange-100 text-orange-800'
      case 'high': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getFrictionIcon = (friction: string) => {
    switch (friction) {
      case 'none': return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'low': return <CheckCircle className="h-4 w-4 text-yellow-600" />
      case 'medium': return <AlertCircle className="h-4 w-4 text-orange-600" />
      case 'high': return <AlertCircle className="h-4 w-4 text-red-600" />
      default: return <AlertCircle className="h-4 w-4 text-gray-600" />
    }
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {onboardingStats.map((stat, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.metric}</CardTitle>
              <MousePointer className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">{stat.change}</p>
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
                placeholder="Search flows..."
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
          </div>
        </CardContent>
      </Card>

      {/* Onboarding Flows */}
      <div className="space-y-6">
        {filteredFlows.map((flow) => (
          <Card key={flow.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline">{flow.competitor}</Badge>
                    <Badge className={getFrictionColor(flow.friction)}>
                      {flow.friction} friction
                    </Badge>
                  </div>
                  <CardTitle className="text-lg">{flow.flowName}</CardTitle>
                  <CardDescription className="mt-2">
                    {flow.totalSteps} steps • {flow.completionRate} completion • {flow.avgTime} avg time
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm">
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Flow Steps */}
              <div className="space-y-4">
                <h4 className="font-medium">Onboarding Steps</h4>
                <div className="space-y-3">
                  {flow.steps.map((step, index) => (
                    <div key={index} className="flex items-center gap-4 p-3 border rounded-lg">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-medium">
                        {step.step}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <h5 className="font-medium">{step.title}</h5>
                          {getFrictionIcon(step.friction)}
                        </div>
                        <p className="text-sm text-muted-foreground">{step.description}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {step.screenshot && (
                          <Button variant="ghost" size="sm">
                            <ImageIcon className="h-4 w-4" />
                          </Button>
                        )}
                        <Badge variant="outline" className={getFrictionColor(step.friction)}>
                          {step.friction}
                        </Badge>
                      </div>
                      {index < flow.steps.length - 1 && (
                        <ArrowRight className="h-4 w-4 text-muted-foreground" />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Requirements & Patterns */}
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <h4 className="font-medium mb-3">Requirements</h4>
                  <div className="flex flex-wrap gap-2">
                    {flow.requirements.map((req, index) => (
                      <Badge key={index} variant="secondary">
                        {req}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="font-medium mb-3">UX Patterns</h4>
                  <div className="flex flex-wrap gap-2">
                    {flow.patterns.map((pattern, index) => (
                      <Badge key={index} variant="outline">
                        {pattern}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              {/* Metadata */}
              <div className="flex items-center justify-between text-sm text-muted-foreground border-t pt-4">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>Updated: {flow.lastUpdated}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    <span>Avg time: {flow.avgTime}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <CheckCircle className="h-4 w-4" />
                  <span>{flow.completionRate} completion rate</span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredFlows.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <MousePointer className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-muted-foreground">No onboarding flows found matching your filters</p>
            <p className="text-sm text-muted-foreground">Try adjusting your search criteria</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
} 