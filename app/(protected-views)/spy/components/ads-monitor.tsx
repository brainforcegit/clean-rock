'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  Search, 
  Filter, 
  TrendingUp, 
  Eye, 
  Play, 
  Image as ImageIcon, 
  ExternalLink,
  Calendar,
  Target,
  DollarSign,
  BarChart3,
  Users,
  Globe,
  Zap,
  ThumbsUp,
  MessageCircle,
  Share,
  Heart
} from 'lucide-react'

export function AdsMonitor() {
  const [searchTerm, setSearchTerm] = useState('')
  const [platform, setPlatform] = useState('all')
  const [adType, setAdType] = useState('all')

  // Premium statistics data
  const adStats = [
    {
      title: 'Total Ads Tracked',
      value: '2,847',
      change: '+234 this week',
      icon: Eye,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'from-blue-50 to-blue-100',
      trend: 'up'
    },
    {
      title: 'Active Campaigns',
      value: '89',
      change: '+12 new campaigns',
      icon: Target,
      color: 'from-emerald-500 to-emerald-600',
      bgColor: 'from-emerald-50 to-emerald-100',
      trend: 'up'
    },
    {
      title: 'Est. Ad Spend',
      value: '$127K',
      change: '+$23K this month',
      icon: DollarSign,
      color: 'from-purple-500 to-purple-600',
      bgColor: 'from-purple-50 to-purple-100',
      trend: 'up'
    },
    {
      title: 'Engagement Rate',
      value: '4.2%',
      change: '+0.8% avg',
      icon: ThumbsUp,
      color: 'from-amber-500 to-amber-600',
      bgColor: 'from-amber-50 to-amber-100',
      trend: 'up'
    }
  ]

  // Mock ad data with enterprise details
  const mockAds = [
    {
      id: 1,
      competitor: 'Competitor A',
      platform: 'Facebook',
      type: 'Video',
      headline: 'Transform Your Business with AI-Powered Analytics',
      description: 'Get real-time insights that drive growth. Start your free trial today and see 300% faster decision making.',
      imageUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=300&fit=crop',
      videoUrl: 'https://example.com/video.mp4',
      dateFirst: '2024-01-15',
      dateLast: '2024-01-20',
      estimatedSpend: '$2,400',
      reach: '45K',
      engagement: '1,890',
      ctr: '4.2%',
      likes: 342,
      comments: 56,
      shares: 89,
      targeting: 'Business owners, 25-54, US, CA',
      callToAction: 'Start Free Trial',
      isActive: true
    },
    {
      id: 2,
      competitor: 'Competitor B',
      platform: 'Google',
      type: 'Search',
      headline: 'Best CRM Software for Growing Teams',
      description: 'Streamline your sales process with our award-winning CRM. Trusted by 50,000+ businesses worldwide.',
      imageUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&h=300&fit=crop',
      dateFirst: '2024-01-18',
      dateLast: '2024-01-22',
      estimatedSpend: '$1,800',
      reach: '32K',
      engagement: '956',
      ctr: '3.1%',
      clicks: 1200,
      impressions: 38700,
      targeting: 'Sales managers, SaaS industry',
      callToAction: 'Get Demo',
      isActive: true
    },
    {
      id: 3,
      competitor: 'Competitor C',
      platform: 'LinkedIn',
      type: 'Carousel',
      headline: 'The Future of Remote Work Management',
      description: 'See how leading companies manage distributed teams with our comprehensive platform.',
      imageUrl: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=400&h=300&fit=crop',
      dateFirst: '2024-01-12',
      dateLast: '2024-01-25',
      estimatedSpend: '$3,200',
      reach: '67K',
      engagement: '2,340',
      ctr: '3.8%',
      likes: 523,
      comments: 89,
      shares: 156,
      targeting: 'HR Directors, Fortune 500',
      callToAction: 'Learn More',
      isActive: false
    }
  ]

  const filteredAds = mockAds.filter(ad => {
    const matchesSearch = ad.headline.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         ad.competitor.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesPlatform = platform === 'all' || ad.platform.toLowerCase() === platform.toLowerCase()
    const matchesType = adType === 'all' || ad.type.toLowerCase() === adType.toLowerCase()
    
    return matchesSearch && matchesPlatform && matchesType
  })

  const getPlatformIcon = (platform: string) => {
    switch (platform.toLowerCase()) {
      case 'facebook':
        return '📘'
      case 'google':
        return '🔍'
      case 'linkedin':
        return '💼'
      case 'twitter':
        return '🐦'
      default:
        return '🌐'
    }
  }

  const getPlatformColor = (platform: string) => {
    switch (platform.toLowerCase()) {
      case 'facebook':
        return 'from-blue-500 to-blue-600'
      case 'google':
        return 'from-red-500 to-red-600'
      case 'linkedin':
        return 'from-blue-600 to-blue-700'
      case 'twitter':
        return 'from-sky-500 to-sky-600'
      default:
        return 'from-slate-500 to-slate-600'
    }
  }

  return (
    <div className="space-y-8">
      {/* Premium Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {adStats.map((stat, index) => {
          const IconComponent = stat.icon
          return (
            <Card key={index} className="relative overflow-hidden group hover:shadow-xl transition-all duration-300 border-0 shadow-lg hover:scale-[1.02] bg-white">
              <div className={`absolute inset-0 bg-gradient-to-br ${stat.bgColor} opacity-50`}></div>
              <div className={`absolute top-0 right-0 w-20 h-20 bg-gradient-to-br ${stat.color} opacity-10 rounded-bl-full`}></div>
              <CardHeader className="relative pb-2">
                <div className="flex items-center justify-between">
                  <div className={`p-2 rounded-lg bg-gradient-to-br ${stat.color} shadow-lg`}>
                    <IconComponent className="w-5 h-5 text-white" />
                  </div>
                  <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">Live</Badge>
                </div>
              </CardHeader>
              <CardContent className="relative">
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-slate-900">{stat.value}</h3>
                  <p className="text-sm font-medium text-slate-600">{stat.title}</p>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3 text-emerald-500" />
                    {stat.change}
                  </p>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Advanced Search & Filters */}
      <Card className="shadow-xl border-0 bg-white">
        <CardHeader className="border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
          <CardTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Search className="w-5 h-5 text-blue-500" />
            AI-Powered Ad Intelligence
          </CardTitle>
          <CardDescription className="text-slate-600">
            Advanced search and filtering across all competitor advertising campaigns
          </CardDescription>
        </CardHeader>
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search ads, competitors, or keywords..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-11 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20"
              />
            </div>
            <Select value={platform} onValueChange={setPlatform}>
              <SelectTrigger className="w-full lg:w-48 h-11 border-slate-200">
                <SelectValue placeholder="Platform" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Platforms</SelectItem>
                <SelectItem value="facebook">Facebook</SelectItem>
                <SelectItem value="google">Google</SelectItem>
                <SelectItem value="linkedin">LinkedIn</SelectItem>
                <SelectItem value="twitter">Twitter</SelectItem>
              </SelectContent>
            </Select>
            <Select value={adType} onValueChange={setAdType}>
              <SelectTrigger className="w-full lg:w-48 h-11 border-slate-200">
                <SelectValue placeholder="Ad Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="video">Video</SelectItem>
                <SelectItem value="image">Image</SelectItem>
                <SelectItem value="carousel">Carousel</SelectItem>
                <SelectItem value="search">Search</SelectItem>
              </SelectContent>
            </Select>
            <Button className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white h-11 px-6">
              <Filter className="w-4 h-4 mr-2" />
              Filter
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Premium Ad Cards */}
      <div className="space-y-6">
        {filteredAds.map((ad) => (
          <Card key={ad.id} className="group relative overflow-hidden shadow-xl border-0 bg-white hover:shadow-2xl transition-all duration-300">
            {/* Platform indicator */}
            <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${getPlatformColor(ad.platform)}`}></div>
            
            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Ad Preview */}
                <div className="lg:col-span-1">
                  <div className="relative group/preview">
                    <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 shadow-lg">
                      <img 
                        src={ad.imageUrl} 
                        alt={ad.headline}
                        className="w-full h-full object-cover group-hover/preview:scale-105 transition-transform duration-300"
                      />
                      {ad.type === 'Video' && (
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                          <div className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center shadow-lg">
                            <Play className="w-5 h-5 text-slate-800 ml-0.5" />
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="absolute top-3 left-3">
                      <Badge className={`bg-gradient-to-r ${getPlatformColor(ad.platform)} text-white border-0 shadow-lg`}>
                        {getPlatformIcon(ad.platform)} {ad.platform}
                      </Badge>
                    </div>
                    <div className="absolute top-3 right-3">
                      <Badge className={`${ad.isActive ? 'bg-emerald-500' : 'bg-slate-400'} text-white border-0 shadow-lg`}>
                        {ad.isActive ? 'Live' : 'Ended'}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* Ad Content */}
                <div className="lg:col-span-2 space-y-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-bold text-slate-900 line-clamp-2">{ad.headline}</h3>
                      <Badge className="bg-slate-100 text-slate-700 text-xs">{ad.type}</Badge>
                    </div>
                    <p className="text-slate-600 text-sm mb-2">{ad.competitor}</p>
                    <p className="text-slate-700 leading-relaxed text-sm">{ad.description}</p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-4 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {ad.dateFirst} - {ad.dateLast}
                      </span>
                      <span className="flex items-center gap-1">
                        <Target className="w-3 h-3" />
                        {ad.targeting}
                      </span>
                    </div>

                    {/* Engagement Metrics */}
                    <div className="flex items-center gap-6 text-sm">
                      {ad.likes && (
                        <div className="flex items-center gap-1 text-slate-600">
                          <Heart className="w-4 h-4 text-red-500" />
                          <span>{ad.likes.toLocaleString()}</span>
                        </div>
                      )}
                      {ad.comments && (
                        <div className="flex items-center gap-1 text-slate-600">
                          <MessageCircle className="w-4 h-4 text-blue-500" />
                          <span>{ad.comments}</span>
                        </div>
                      )}
                      {ad.shares && (
                        <div className="flex items-center gap-1 text-slate-600">
                          <Share className="w-4 h-4 text-green-500" />
                          <span>{ad.shares}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <Button className={`bg-gradient-to-r ${getPlatformColor(ad.platform)} text-white text-xs px-3 py-1 h-auto font-medium`}>
                        {ad.callToAction}
                      </Button>
                      <Button variant="outline" size="sm" className="text-xs h-auto px-3 py-1">
                        <ExternalLink className="w-3 h-3 mr-1" />
                        View Original
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Performance Metrics */}
                <div className="lg:col-span-1 space-y-4">
                  <div className="bg-gradient-to-br from-slate-50 to-white p-4 rounded-lg border border-slate-100">
                    <h4 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-blue-500" />
                      Performance
                    </h4>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-600">Est. Spend</span>
                        <span className="text-sm font-bold text-slate-900">{ad.estimatedSpend}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-600">Reach</span>
                        <span className="text-sm font-bold text-slate-900">{ad.reach}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-600">Engagement</span>
                        <span className="text-sm font-bold text-slate-900">{ad.engagement}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-slate-600">CTR</span>
                        <Badge className="bg-emerald-100 text-emerald-700 text-xs">{ad.ctr}</Badge>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Button variant="outline" size="sm" className="text-xs">
                      <Zap className="w-3 h-3 mr-1" />
                      AI Analysis
                    </Button>
                    <Button variant="outline" size="sm" className="text-xs">
                      <TrendingUp className="w-3 h-3 mr-1" />
                      Track Similar
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {filteredAds.length === 0 && (
        <Card className="shadow-xl border-0 bg-white">
          <CardContent className="text-center py-12">
            <div className="w-16 h-16 bg-gradient-to-br from-slate-100 to-slate-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">No ads found</h3>
            <p className="text-slate-600 mb-4">Try adjusting your search criteria or filters</p>
            <Button 
              onClick={() => {
                setSearchTerm('')
                setPlatform('all')
                setAdType('all')
              }}
              variant="outline"
            >
              Clear Filters
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
} 