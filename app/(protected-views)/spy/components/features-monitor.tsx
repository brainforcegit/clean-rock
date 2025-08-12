'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  Zap, 
  TrendingUp,
  Plus,
  Search,
  Calendar,
  Code,
  Sparkles,
  Shield,
  BarChart3,
  Users,
  Globe,
  Clock,
  Star,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Layers,
  Settings,
  Database
} from 'lucide-react'

export function FeaturesMonitor() {
  const [searchTerm, setSearchTerm] = useState('')
  const [competitor, setCompetitor] = useState('all')
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState('all')

  // Premium feature statistics
  const featureStats = [
    {
      title: 'Features Tracked',
      value: '156',
      change: '+12 this month',
      icon: Zap,
      color: 'blue'
    },
    {
      title: 'New Releases',
      value: '18',
      change: 'This quarter',
      icon: Plus,
      color: 'emerald'
    },
    {
      title: 'Feature Gaps',
      value: '7',
      change: 'Opportunities',
      icon: TrendingUp,
      color: 'amber'
    },
    {
      title: 'Innovation Score',
      value: '8.4',
      change: 'Market average',
      icon: Star,
      color: 'purple'
    }
  ]

  // Mock feature data with enterprise details
  const featuresData = [
    {
      id: 1,
      competitor: 'Competitor A',
      featureName: 'AI-Powered Analytics Dashboard',
      category: 'Analytics',
      description: 'Advanced machine learning algorithms provide predictive insights and automated reporting capabilities.',
      releaseDate: '2024-01-15',
      status: 'launched',
      impact: 'high',
      adoption: '89%',
      technologies: ['Machine Learning', 'React', 'Python'],
      pricing: 'Enterprise only',
      userFeedback: 4.8,
      competitiveAdvantage: 'High',
      timeline: '6 months development',
      targetAudience: 'Data analysts, C-suite executives'
    },
    {
      id: 2,
      competitor: 'Competitor B',
      featureName: 'Real-time Collaboration Suite',
      category: 'Collaboration',
      description: 'Multi-user editing, live comments, and integrated video conferencing for seamless team collaboration.',
      releaseDate: '2024-01-20',
      status: 'beta',
      impact: 'medium',
      adoption: '34%',
      technologies: ['WebRTC', 'Socket.io', 'Vue.js'],
      pricing: 'All plans',
      userFeedback: 4.2,
      competitiveAdvantage: 'Medium',
      timeline: '3 months development',
      targetAudience: 'Remote teams, Project managers'
    },
    {
      id: 3,
      competitor: 'Competitor C',
      featureName: 'Advanced Security Framework',
      category: 'Security',
      description: 'Zero-trust architecture with end-to-end encryption, SSO integration, and compliance automation.',
      releaseDate: '2024-01-10',
      status: 'launched',
      impact: 'high',
      adoption: '67%',
      technologies: ['OAuth 2.0', 'AES-256', 'SAML'],
      pricing: 'Professional+',
      userFeedback: 4.9,
      competitiveAdvantage: 'Very High',
      timeline: '9 months development',
      targetAudience: 'Enterprise security teams'
    },
    {
      id: 4,
      competitor: 'Competitor A',
      featureName: 'Mobile-First Workflow Builder',
      category: 'Automation',
      description: 'Drag-and-drop workflow automation with mobile optimization and offline capabilities.',
      releaseDate: '2024-01-25',
      status: 'announced',
      impact: 'medium',
      adoption: '0%',
      technologies: ['React Native', 'Node.js', 'GraphQL'],
      pricing: 'TBA',
      userFeedback: 0,
      competitiveAdvantage: 'Medium',
      timeline: '4 months development',
      targetAudience: 'Mobile users, Field workers'
    }
  ]

  const filteredData = featuresData.filter(item => {
    const matchesSearch = item.featureName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.competitor.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCompetitor = competitor === 'all' || item.competitor === competitor
    const matchesCategory = category === 'all' || item.category.toLowerCase() === category.toLowerCase()
    const matchesStatus = status === 'all' || item.status === status
    
    return matchesSearch && matchesCompetitor && matchesCategory && matchesStatus
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'launched':
        return 'border-l-emerald-400 bg-emerald-50/30'
      case 'beta':
        return 'border-l-blue-400 bg-blue-50/30'
      case 'announced':
        return 'border-l-amber-400 bg-amber-50/30'
      case 'deprecated':
        return 'border-l-slate-400 bg-slate-50/30'
      default:
        return 'border-l-slate-400 bg-slate-50/30'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'launched':
        return <CheckCircle className="w-4 h-4 text-emerald-600" />
      case 'beta':
        return <Clock className="w-4 h-4 text-blue-600" />
      case 'announced':
        return <AlertCircle className="w-4 h-4 text-amber-600" />
      case 'deprecated':
        return <AlertCircle className="w-4 h-4 text-slate-600" />
      default:
        return <Clock className="w-4 h-4 text-slate-600" />
    }
  }

  const getImpactBadge = (impact: string) => {
    switch (impact) {
      case 'high':
        return <Badge className="bg-red-100 text-red-800 border-red-200">High Impact</Badge>
      case 'medium':
        return <Badge className="bg-amber-100 text-amber-800 border-amber-200">Medium Impact</Badge>
      case 'low':
        return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200">Low Impact</Badge>
      default:
        return <Badge className="bg-slate-100 text-slate-800 border-slate-200">Unknown Impact</Badge>
    }
  }

  const getCategoryIcon = (category: string) => {
    switch (category.toLowerCase()) {
      case 'analytics':
        return <BarChart3 className="w-4 h-4" />
      case 'collaboration':
        return <Users className="w-4 h-4" />
      case 'security':
        return <Shield className="w-4 h-4" />
      case 'automation':
        return <Settings className="w-4 h-4" />
      case 'integration':
        return <Layers className="w-4 h-4" />
      default:
        return <Code className="w-4 h-4" />
    }
  }

  const getStatColor = (color: string) => {
    switch (color) {
      case 'blue':
        return {
          bg: 'from-blue-50 to-blue-100',
          icon: 'from-blue-500 to-blue-600'
        }
      case 'emerald':
        return {
          bg: 'from-emerald-50 to-emerald-100',
          icon: 'from-emerald-500 to-emerald-600'
        }
      case 'amber':
        return {
          bg: 'from-amber-50 to-amber-100',
          icon: 'from-amber-500 to-amber-600'
        }
      case 'purple':
        return {
          bg: 'from-purple-50 to-purple-100',
          icon: 'from-purple-500 to-purple-600'
        }
      default:
        return {
          bg: 'from-slate-50 to-slate-100',
          icon: 'from-slate-500 to-slate-600'
        }
    }
  }

  return (
    <div className="space-y-8">
      {/* Premium Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {featureStats.map((stat, index) => {
          const IconComponent = stat.icon
          const colors = getStatColor(stat.color)
          return (
            <Card key={index} className="relative overflow-hidden group hover:shadow-xl transition-all duration-300 border-0 shadow-md hover:scale-[1.02] bg-white">
              <div className={`absolute inset-0 bg-gradient-to-br ${colors.bg} opacity-40`}></div>
              <div className={`absolute top-0 right-0 w-20 h-20 bg-gradient-to-br ${colors.icon} opacity-10 rounded-bl-full`}></div>
              <CardHeader className="relative pb-2">
                <div className="flex items-center justify-between">
                  <div className={`p-2.5 rounded-xl bg-gradient-to-br ${colors.icon} shadow-lg`}>
                    <IconComponent className="w-5 h-5 text-white" />
                  </div>
                  <Badge className="bg-white/80 text-slate-700 border-slate-200 shadow-sm">Live</Badge>
                </div>
              </CardHeader>
              <CardContent className="relative">
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-slate-900">{stat.value}</h3>
                  <p className="text-sm font-medium text-slate-700">{stat.title}</p>
                  <p className="text-xs text-slate-500">{stat.change}</p>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Advanced Search & Filters */}
      <Card className="shadow-lg border-0 bg-white">
        <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50/50 to-white">
          <CardTitle className="text-xl font-semibold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-slate-600" />
            Feature Intelligence Dashboard
          </CardTitle>
          <CardDescription className="text-slate-600">
            Track competitor feature releases, development roadmaps, and innovation trends
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search features, descriptions, or technologies..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-11 border-slate-200 focus:border-slate-400 focus:ring-slate-400/20 bg-white"
              />
            </div>
            <Select value={competitor} onValueChange={setCompetitor}>
              <SelectTrigger className="w-full lg:w-48 h-11 border-slate-200 bg-white">
                <SelectValue placeholder="Competitor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Competitors</SelectItem>
                <SelectItem value="Competitor A">Competitor A</SelectItem>
                <SelectItem value="Competitor B">Competitor B</SelectItem>
                <SelectItem value="Competitor C">Competitor C</SelectItem>
              </SelectContent>
            </Select>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full lg:w-48 h-11 border-slate-200 bg-white">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="analytics">Analytics</SelectItem>
                <SelectItem value="collaboration">Collaboration</SelectItem>
                <SelectItem value="security">Security</SelectItem>
                <SelectItem value="automation">Automation</SelectItem>
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-full lg:w-48 h-11 border-slate-200 bg-white">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="launched">Launched</SelectItem>
                <SelectItem value="beta">Beta</SelectItem>
                <SelectItem value="announced">Announced</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Premium Feature Cards */}
      <div className="space-y-4">
        {filteredData.map((feature) => (
          <Card key={feature.id} className={`group relative overflow-hidden shadow-lg border-0 bg-white hover:shadow-xl transition-all duration-300 border-l-4 ${getStatusColor(feature.status)}`}>
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Feature Info */}
                <div className="lg:col-span-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-slate-100">
                      {getCategoryIcon(feature.category)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-lg font-semibold text-slate-900 line-clamp-2">{feature.featureName}</h3>
                        {getStatusIcon(feature.status)}
                      </div>
                      <p className="text-sm text-slate-600 mb-2">{feature.competitor}</p>
                      <div className="flex items-center gap-2">
                        <Badge className="bg-slate-100 text-slate-700 text-xs">{feature.category}</Badge>
                        {getImpactBadge(feature.impact)}
                      </div>
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{feature.description}</p>
                </div>

                {/* Technical Details */}
                <div className="lg:col-span-4 space-y-3">
                  <div>
                    <p className="text-sm font-medium text-slate-700 mb-2">Technologies</p>
                    <div className="flex flex-wrap gap-1">
                      {feature.technologies.map((tech, idx) => (
                        <Badge key={idx} className="bg-blue-50 text-blue-700 border-blue-200 text-xs">
                          {tech}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-slate-500">Release Date</span>
                      <p className="font-medium text-slate-900">{feature.releaseDate}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Timeline</span>
                      <p className="font-medium text-slate-900">{feature.timeline}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Pricing</span>
                      <p className="font-medium text-slate-900">{feature.pricing}</p>
                    </div>
                    <div>
                      <span className="text-slate-500">Adoption</span>
                      <p className="font-medium text-slate-900">{feature.adoption}</p>
                    </div>
                  </div>
                </div>

                {/* Performance & Actions */}
                <div className="lg:col-span-4 space-y-4">
                  <div className="bg-gradient-to-br from-slate-50 to-white p-4 rounded-lg border border-slate-100">
                    <h4 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-slate-600" />
                      Performance Metrics
                    </h4>
                    <div className="space-y-3">
                      {feature.userFeedback > 0 && (
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-slate-600">User Rating</span>
                          <div className="flex items-center gap-1">
                            <Star className="w-3 h-3 text-amber-500 fill-current" />
                            <span className="text-sm font-bold text-slate-900">{feature.userFeedback}</span>
                          </div>
                        </div>
                      )}
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-600">Competitive Edge</span>
                        <Badge className={`text-xs ${
                          feature.competitiveAdvantage === 'Very High' ? 'bg-red-100 text-red-700' :
                          feature.competitiveAdvantage === 'High' ? 'bg-amber-100 text-amber-700' :
                          feature.competitiveAdvantage === 'Medium' ? 'bg-blue-100 text-blue-700' :
                          'bg-slate-100 text-slate-700'
                        }`}>
                          {feature.competitiveAdvantage}
                        </Badge>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-600">Target Audience</span>
                        <span className="text-xs text-slate-900 text-right">{feature.targetAudience}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Button variant="outline" size="sm" className="text-xs h-8 border-slate-200 hover:bg-slate-50">
                      <ExternalLink className="w-3 h-3 mr-1" />
                      View Details
                    </Button>
                    <Button variant="outline" size="sm" className="text-xs h-8 border-slate-200 hover:bg-slate-50">
                      <TrendingUp className="w-3 h-3 mr-1" />
                      Track Feature
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {filteredData.length === 0 && (
        <Card className="shadow-lg border-0 bg-white">
          <CardContent className="text-center py-12">
            <div className="w-16 h-16 bg-gradient-to-br from-slate-100 to-slate-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">No features found</h3>
            <p className="text-slate-600 mb-4">Try adjusting your search criteria or filters</p>
            <Button 
              onClick={() => {
                setSearchTerm('')
                setCompetitor('all')
                setCategory('all')
                setStatus('all')
              }}
              variant="outline"
              className="border-slate-200 hover:bg-slate-50"
            >
              Clear Filters
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
} 