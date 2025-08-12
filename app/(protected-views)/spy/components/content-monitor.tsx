'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  FileText, 
  Search, 
  Filter, 
  ExternalLink, 
  Calendar,
  Eye,
  Heart,
  MessageCircle,
  Share,
  Play,
  BookOpen,
  Video,
  Mic,
  Image as ImageIcon,
  TrendingUp
} from 'lucide-react'

interface Competitor {
  id: number
  name: string
  domain: string
  status: string
  alerts: number
}

interface ContentMonitorProps {
  competitors: Competitor[]
}

export function ContentMonitor({ competitors }: ContentMonitorProps) {
  const [selectedCompetitor, setSelectedCompetitor] = useState<string>('all')
  const [selectedType, setSelectedType] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const mockContent = [
    {
      id: 1,
      competitor: 'Competitor A',
      title: 'The Future of AI in Business Automation',
      type: 'blog',
      url: 'https://competitora.com/blog/ai-business-automation',
      publishDate: '2024-01-20',
      author: 'John Smith',
      readTime: '8 min read',
      engagement: { views: 12500, likes: 245, shares: 89, comments: 32 },
      tags: ['AI', 'Automation', 'Business'],
      summary: 'Comprehensive guide on implementing AI automation in modern business workflows...',
      contentLength: '2,400 words',
      featured: true
    },
    {
      id: 2,
      competitor: 'Competitor B',
      title: 'Product Demo: New Dashboard Features',
      type: 'video',
      url: 'https://youtube.com/watch?v=example',
      publishDate: '2024-01-18',
      author: 'Marketing Team',
      duration: '12:34',
      engagement: { views: 8900, likes: 156, shares: 23, comments: 45 },
      tags: ['Product Demo', 'Features', 'Tutorial'],
      summary: 'Walkthrough of the latest dashboard improvements and new analytics features...',
      contentLength: '12 minutes',
      featured: false
    },
    {
      id: 3,
      competitor: 'Competitor C',
      title: 'Industry Trends Podcast: SaaS Growth Strategies',
      type: 'podcast',
      url: 'https://competitorc.com/podcast/saas-growth',
      publishDate: '2024-01-22',
      author: 'Sarah Johnson',
      duration: '45:20',
      engagement: { views: 3400, likes: 78, shares: 12, comments: 18 },
      tags: ['SaaS', 'Growth', 'Strategy'],
      summary: 'Deep dive into effective growth strategies for SaaS companies in 2024...',
      contentLength: '45 minutes',
      featured: false
    },
    {
      id: 4,
      competitor: 'Competitor A',
      title: 'Customer Success Story: 300% ROI in 6 Months',
      type: 'case-study',
      url: 'https://competitora.com/case-studies/roi-success',
      publishDate: '2024-01-15',
      author: 'Customer Success Team',
      readTime: '5 min read',
      engagement: { views: 6700, likes: 134, shares: 67, comments: 21 },
      tags: ['Case Study', 'ROI', 'Success'],
      summary: 'How TechCorp achieved 300% ROI using our platform within 6 months...',
      contentLength: '1,800 words',
      featured: true
    },
    {
      id: 5,
      competitor: 'Competitor B',
      title: 'Infographic: 2024 Marketing Statistics',
      type: 'infographic',
      url: 'https://competitorb.com/resources/marketing-stats-2024',
      publishDate: '2024-01-19',
      author: 'Design Team',
      readTime: '2 min read',
      engagement: { views: 15200, likes: 289, shares: 156, comments: 8 },
      tags: ['Statistics', 'Marketing', '2024'],
      summary: 'Visual representation of key marketing statistics and trends for 2024...',
      contentLength: 'Visual content',
      featured: false
    }
  ]

  const filteredContent = mockContent.filter(content => {
    const matchesCompetitor = selectedCompetitor === 'all' || content.competitor === selectedCompetitor
    const matchesType = selectedType === 'all' || content.type === selectedType
    const matchesSearch = searchQuery === '' || 
      content.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      content.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
    
    return matchesCompetitor && matchesType && matchesSearch
  })

  const contentStats = [
    { type: 'Blog Posts', count: 24, avgViews: '8.2K', engagement: '3.4%' },
    { type: 'Videos', count: 12, avgViews: '15.6K', engagement: '5.2%' },
    { type: 'Case Studies', count: 8, avgViews: '6.1K', engagement: '7.8%' },
    { type: 'Infographics', count: 6, avgViews: '12.3K', engagement: '4.1%' }
  ]

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'blog': return <BookOpen className="h-4 w-4" />
      case 'video': return <Video className="h-4 w-4" />
      case 'podcast': return <Mic className="h-4 w-4" />
      case 'case-study': return <FileText className="h-4 w-4" />
      case 'infographic': return <ImageIcon className="h-4 w-4" />
      default: return <FileText className="h-4 w-4" />
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'blog': return 'bg-blue-100 text-blue-800'
      case 'video': return 'bg-red-100 text-red-800'
      case 'podcast': return 'bg-purple-100 text-purple-800'
      case 'case-study': return 'bg-green-100 text-green-800'
      case 'infographic': return 'bg-orange-100 text-orange-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {contentStats.map((stat, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.type}</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.count}</div>
              <p className="text-xs text-muted-foreground">
                {stat.avgViews} avg views • {stat.engagement} engagement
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
                placeholder="Search content..."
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
                <SelectItem value="blog">Blog Posts</SelectItem>
                <SelectItem value="video">Videos</SelectItem>
                <SelectItem value="podcast">Podcasts</SelectItem>
                <SelectItem value="case-study">Case Studies</SelectItem>
                <SelectItem value="infographic">Infographics</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Content Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {filteredContent.map((content) => (
          <Card key={content.id} className={`overflow-hidden ${content.featured ? 'ring-2 ring-primary' : ''}`}>
            <div className="aspect-video bg-muted relative">
              <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                {getTypeIcon(content.type)}
                <span className="ml-2 capitalize">{content.type}</span>
              </div>
              <div className="absolute top-2 left-2">
                <Badge variant="outline">{content.competitor}</Badge>
              </div>
              <div className="absolute top-2 right-2 flex gap-2">
                <Badge className={getTypeColor(content.type)}>
                  {content.type}
                </Badge>
                {content.featured && (
                  <Badge variant="default">Featured</Badge>
                )}
              </div>
            </div>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="text-lg line-clamp-2">{content.title}</CardTitle>
                  <CardDescription className="mt-2 line-clamp-2">
                    {content.summary}
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm">
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">By {content.author}</span>
                <span className="text-muted-foreground">
                  {content.readTime || content.duration}
                </span>
              </div>

              {/* Engagement Stats */}
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1">
                    <Eye className="h-3 w-3" />
                    {content.engagement.views.toLocaleString()}
                  </div>
                  <div className="flex items-center gap-1">
                    <Heart className="h-3 w-3" />
                    {content.engagement.likes}
                  </div>
                  <div className="flex items-center gap-1">
                    <Share className="h-3 w-3" />
                    {content.engagement.shares}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <MessageCircle className="h-3 w-3" />
                  {content.engagement.comments}
                </div>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-1">
                {content.tags.map((tag, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground border-t pt-3">
                <div className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  <span>{content.publishDate}</span>
                </div>
                <span>{content.contentLength}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredContent.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-muted-foreground">No content found matching your filters</p>
            <p className="text-sm text-muted-foreground">Try adjusting your search criteria</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
} 