'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Search,
  Calendar,
  Target,
  AlertTriangle,
  CheckCircle,
  Clock,
  BarChart3,
  Users,
  Zap,
  Shield
} from 'lucide-react'

export function PricingMonitor() {
  const [searchTerm, setSearchTerm] = useState('')
  const [competitor, setCompetitor] = useState('all')
  const [planType, setPlanType] = useState('all')

  // Premium pricing statistics
  const pricingStats = [
    {
      title: 'Price Changes Detected',
      value: '23',
      change: '+5 this month',
      icon: TrendingUp,
      trend: 'up',
      color: 'blue'
    },
    {
      title: 'Avg Price Increase',
      value: '+12%',
      change: 'Across all competitors',
      icon: ArrowUpRight,
      trend: 'up',
      color: 'emerald'
    },
    {
      title: 'Market Opportunities',
      value: '8',
      change: 'Underpriced segments',
      icon: Target,
      trend: 'neutral',
      color: 'amber'
    },
    {
      title: 'Competitive Alerts',
      value: '4',
      change: 'Require attention',
      icon: AlertTriangle,
      trend: 'warning',
      color: 'red'
    }
  ]

  // Mock pricing data with enterprise details
  const pricingData = [
    {
      id: 1,
      competitor: 'Competitor A',
      planName: 'Enterprise Pro',
      category: 'Enterprise',
      currentPrice: 349,
      previousPrice: 299,
      changeAmount: 50,
      changePercent: 16.7,
      changeDate: '2024-01-15',
      features: ['Advanced Analytics', 'Custom Integrations', '24/7 Support', 'SSO'],
      userLimit: '500+',
      billingCycle: 'monthly',
      status: 'increased',
      impact: 'high',
      marketPosition: 'premium'
    },
    {
      id: 2,
      competitor: 'Competitor B',
      planName: 'Professional',
      category: 'Mid-Market',
      currentPrice: 129,
      previousPrice: 149,
      changeAmount: -20,
      changePercent: -13.4,
      changeDate: '2024-01-18',
      features: ['Team Collaboration', 'API Access', 'Priority Support'],
      userLimit: '50',
      billingCycle: 'monthly',
      status: 'decreased',
      impact: 'medium',
      marketPosition: 'competitive'
    },
    {
      id: 3,
      competitor: 'Competitor C',
      planName: 'Starter Plus',
      category: 'SMB',
      currentPrice: 49,
      previousPrice: 49,
      changeAmount: 0,
      changePercent: 0,
      changeDate: '2024-01-10',
      features: ['Basic Analytics', 'Email Support', '10GB Storage'],
      userLimit: '10',
      billingCycle: 'monthly',
      status: 'stable',
      impact: 'low',
      marketPosition: 'value'
    },
    {
      id: 4,
      competitor: 'Competitor A',
      planName: 'Business',
      category: 'Mid-Market',
      currentPrice: 199,
      previousPrice: 179,
      changeAmount: 20,
      changePercent: 11.2,
      changeDate: '2024-01-20',
      features: ['Advanced Reports', 'Team Management', 'Phone Support'],
      userLimit: '100',
      billingCycle: 'monthly',
      status: 'increased',
      impact: 'medium',
      marketPosition: 'competitive'
    }
  ]

  const filteredData = pricingData.filter(item => {
    const matchesSearch = item.planName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.competitor.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCompetitor = competitor === 'all' || item.competitor === competitor
    const matchesPlan = planType === 'all' || item.category.toLowerCase() === planType.toLowerCase()
    
    return matchesSearch && matchesCompetitor && matchesPlan
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'increased':
        return 'border-l-red-400 bg-red-50/30'
      case 'decreased':
        return 'border-l-emerald-400 bg-emerald-50/30'
      case 'stable':
        return 'border-l-slate-400 bg-slate-50/30'
      default:
        return 'border-l-slate-400 bg-slate-50/30'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'increased':
        return <TrendingUp className="w-4 h-4 text-red-600" />
      case 'decreased':
        return <TrendingDown className="w-4 h-4 text-emerald-600" />
      case 'stable':
        return <CheckCircle className="w-4 h-4 text-slate-600" />
      default:
        return <Clock className="w-4 h-4 text-slate-600" />
    }
  }

  const getMarketPositionBadge = (position: string) => {
    switch (position) {
      case 'premium':
        return <Badge className="bg-purple-100 text-purple-800 border-purple-200">Premium</Badge>
      case 'competitive':
        return <Badge className="bg-blue-100 text-blue-800 border-blue-200">Competitive</Badge>
      case 'value':
        return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200">Value</Badge>
      default:
        return <Badge className="bg-slate-100 text-slate-800 border-slate-200">Standard</Badge>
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
      case 'red':
        return {
          bg: 'from-red-50 to-red-100',
          icon: 'from-red-500 to-red-600'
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
        {pricingStats.map((stat, index) => {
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
            <DollarSign className="w-5 h-5 text-slate-600" />
            Pricing Intelligence Dashboard
          </CardTitle>
          <CardDescription className="text-slate-600">
            Real-time competitive pricing analysis and market positioning insights
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search plans, competitors, or pricing..."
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
            <Select value={planType} onValueChange={setPlanType}>
              <SelectTrigger className="w-full lg:w-48 h-11 border-slate-200 bg-white">
                <SelectValue placeholder="Plan Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Plans</SelectItem>
                <SelectItem value="enterprise">Enterprise</SelectItem>
                <SelectItem value="mid-market">Mid-Market</SelectItem>
                <SelectItem value="smb">SMB</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Premium Pricing Cards */}
      <div className="space-y-4">
        {filteredData.map((item) => (
          <Card key={item.id} className={`group relative overflow-hidden shadow-lg border-0 bg-white hover:shadow-xl transition-all duration-300 border-l-4 ${getStatusColor(item.status)}`}>
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                {/* Competitor & Plan Info */}
                <div className="lg:col-span-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-semibold text-slate-900">{item.planName}</h3>
                    {getStatusIcon(item.status)}
                  </div>
                  <p className="text-sm text-slate-600">{item.competitor}</p>
                  <div className="flex items-center gap-2">
                    {getMarketPositionBadge(item.marketPosition)}
                    <Badge className="bg-slate-100 text-slate-700 text-xs">{item.category}</Badge>
                  </div>
                </div>

                {/* Pricing Information */}
                <div className="lg:col-span-3 space-y-2">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-bold text-slate-900">${item.currentPrice}</span>
                    <span className="text-sm text-slate-500">/{item.billingCycle}</span>
                  </div>
                  {item.changeAmount !== 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-slate-500">was ${item.previousPrice}</span>
                      <Badge className={`text-xs ${
                        item.changeAmount > 0 
                          ? 'bg-red-100 text-red-700 border-red-200' 
                          : 'bg-emerald-100 text-emerald-700 border-emerald-200'
                      }`}>
                        {item.changeAmount > 0 ? '+' : ''}{item.changePercent.toFixed(1)}%
                      </Badge>
                    </div>
                  )}
                  <div className="flex items-center gap-1 text-xs text-slate-500">
                    <Calendar className="w-3 h-3" />
                    Changed {item.changeDate}
                  </div>
                </div>

                {/* Features */}
                <div className="lg:col-span-4 space-y-2">
                  <p className="text-sm font-medium text-slate-700">Key Features</p>
                  <div className="flex flex-wrap gap-1">
                    {item.features.slice(0, 3).map((feature, idx) => (
                      <Badge key={idx} className="bg-slate-100 text-slate-700 text-xs border-slate-200">
                        {feature}
                      </Badge>
                    ))}
                    {item.features.length > 3 && (
                      <Badge className="bg-slate-100 text-slate-700 text-xs border-slate-200">
                        +{item.features.length - 3} more
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {item.userLimit} users
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="lg:col-span-2 flex flex-col gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-xs h-8 border-slate-200 hover:bg-slate-50"
                  >
                    <BarChart3 className="w-3 h-3 mr-1" />
                    View Trends
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="text-xs h-8 border-slate-200 hover:bg-slate-50"
                  >
                    <Zap className="w-3 h-3 mr-1" />
                    Set Alert
                  </Button>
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
            <h3 className="text-lg font-semibold text-slate-900 mb-2">No pricing data found</h3>
            <p className="text-slate-600 mb-4">Try adjusting your search criteria or filters</p>
            <Button 
              onClick={() => {
                setSearchTerm('')
                setCompetitor('all')
                setPlanType('all')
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