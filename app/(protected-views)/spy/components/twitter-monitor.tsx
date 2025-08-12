'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Slider } from '@/components/ui/slider'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Twitter, Search, Filter, Heart, Repeat2, MessageCircle, TrendingUp, Download, RefreshCw, ChevronDown, Hash, AtSign, BarChart3 } from 'lucide-react'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'

export function TwitterMonitor() {
  const [showFilters, setShowFilters] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [authorFilter, setAuthorFilter] = useState('')
  const [hashtagFilter, setHashtagFilter] = useState('')
  const [minEngagement, setMinEngagement] = useState([0])
  const [sentimentFilter, setSentimentFilter] = useState<'all' | 'positive' | 'neutral' | 'negative'>('all')

  // Mock tweet data
  const mockTweets = [
    {
      id: '1',
      tweetId: '1234567890',
      author: 'Tech Influencer',
      authorHandle: '@techguru',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=techguru',
      content: 'Just tried the new @mycompany product update - the AI features are absolutely game-changing! 🚀 This is the future of productivity tools. #AI #ProductivityTools #Innovation',
      likes: 1542,
      retweets: 234,
      replies: 89,
      engagementRate: 12.5,
      createdAt: new Date(Date.now() - 1800000), // 30 minutes ago
      hashtags: ['AI', 'ProductivityTools', 'Innovation'],
      mentions: ['@mycompany'],
      sentiment: 'positive' as const,
      verified: true
    },
    {
      id: '2',
      tweetId: '1234567891',
      author: 'Angry Customer',
      authorHandle: '@frustratted_user',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=angry',
      content: '@mycompany Your service has been down for 2 hours now! This is unacceptable for a paid subscription. We\'re losing business because of this. #ServiceDown #CustomerService',
      likes: 45,
      retweets: 12,
      replies: 23,
      engagementRate: 3.2,
      createdAt: new Date(Date.now() - 3600000), // 1 hour ago
      hashtags: ['ServiceDown', 'CustomerService'],
      mentions: ['@mycompany'],
      sentiment: 'negative' as const,
      verified: false
    },
    {
      id: '3',
      tweetId: '1234567892',
      author: 'Industry Analyst',
      authorHandle: '@marketanalyst',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=analyst',
      content: 'Interesting move by @competitorX launching their new pricing model. Wonder how @mycompany and others will respond. The market is getting competitive! 📊',
      likes: 234,
      retweets: 56,
      replies: 34,
      engagementRate: 8.1,
      createdAt: new Date(Date.now() - 7200000), // 2 hours ago
      hashtags: [],
      mentions: ['@competitorX', '@mycompany'],
      sentiment: 'neutral' as const,
      verified: true
    },
    {
      id: '4',
      tweetId: '1234567893',
      author: 'Happy Customer',
      authorHandle: '@satisfied_user',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=happy',
      content: 'Just want to give a shoutout to @mycompany support team! They resolved my issue in minutes. This is how customer service should be done! 💯 #CustomerSuccess #HappyCustomer',
      likes: 567,
      retweets: 89,
      replies: 45,
      engagementRate: 9.8,
      createdAt: new Date(Date.now() - 10800000), // 3 hours ago
      hashtags: ['CustomerSuccess', 'HappyCustomer'],
      mentions: ['@mycompany'],
      sentiment: 'positive' as const,
      verified: false
    },
    {
      id: '5',
      tweetId: '1234567894',
      author: 'Competitor CEO',
      authorHandle: '@competitorCEO',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=ceo',
      content: 'Excited to announce our new partnership with @bigcorp! Together we\'re bringing enterprise-grade solutions to millions of users. Big things coming! 🎯 #Partnership #Enterprise',
      likes: 3456,
      retweets: 567,
      replies: 234,
      engagementRate: 18.9,
      createdAt: new Date(Date.now() - 14400000), // 4 hours ago
      hashtags: ['Partnership', 'Enterprise'],
      mentions: ['@bigcorp'],
      sentiment: 'positive' as const,
      verified: true
    }
  ]

  const getSentimentBadge = (sentiment: string) => {
    switch (sentiment) {
      case 'positive':
        return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">Positive</Badge>
      case 'negative':
        return <Badge className="bg-red-100 text-red-700 border-red-200">Negative</Badge>
      case 'neutral':
        return <Badge className="bg-slate-100 text-slate-700 border-slate-200">Neutral</Badge>
      default:
        return null
    }
  }

  const getTimeAgo = (date: Date) => {
    const minutes = Math.floor((Date.now() - date.getTime()) / 60000)
    if (minutes < 60) return `${minutes}m`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h`
    return format(date, 'MMM d')
  }

  const formatEngagement = (num: number) => {
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
    return num.toString()
  }

  return (
    <div className="space-y-6">
      {/* Header with search and filters */}
      <Card className="border-slate-200">
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input 
                  placeholder="Search tweets, hashtags, mentions..." 
                  className="pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Button 
                variant="outline" 
                onClick={() => setShowFilters(!showFilters)}
                className="gap-2"
              >
                <Filter className="w-4 h-4" />
                Filters
                <ChevronDown className={cn("w-4 h-4 transition-transform", showFilters && "rotate-180")} />
              </Button>
              <Button variant="outline" className="gap-2">
                <RefreshCw className="w-4 h-4" />
                Refresh
              </Button>
              <Button variant="outline" className="gap-2">
                <Download className="w-4 h-4" />
                Export
              </Button>
            </div>

            {/* Expandable Filters */}
            {showFilters && (
              <div className="space-y-4 pt-4 border-t">
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <Label className="text-sm flex items-center gap-1">
                      <AtSign className="w-3 h-3" />
                      Author
                    </Label>
                    <Input 
                      placeholder="@username"
                      value={authorFilter}
                      onChange={(e) => setAuthorFilter(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label className="text-sm flex items-center gap-1">
                      <Hash className="w-3 h-3" />
                      Hashtag
                    </Label>
                    <Input 
                      placeholder="#hashtag"
                      value={hashtagFilter}
                      onChange={(e) => setHashtagFilter(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label className="text-sm">Sentiment</Label>
                    <Select value={sentimentFilter} onValueChange={(v: any) => setSentimentFilter(v)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All</SelectItem>
                        <SelectItem value="positive">Positive</SelectItem>
                        <SelectItem value="neutral">Neutral</SelectItem>
                        <SelectItem value="negative">Negative</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-sm flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />
                      Min Engagement: {minEngagement[0]}%
                    </Label>
                    <Slider 
                      value={minEngagement}
                      onValueChange={setMinEngagement}
                      max={20}
                      step={1}
                      className="mt-2"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stats Overview */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Total Tweets</p>
                <p className="text-2xl font-bold text-slate-900">12.5K</p>
              </div>
              <Twitter className="w-8 h-8 text-blue-400" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Engagement Rate</p>
                <p className="text-2xl font-bold text-slate-900">8.7%</p>
              </div>
              <BarChart3 className="w-8 h-8 text-emerald-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Mentions</p>
                <p className="text-2xl font-bold text-slate-900">3.2K</p>
              </div>
              <AtSign className="w-8 h-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-600">Trending Tags</p>
                <p className="text-2xl font-bold text-slate-900">45</p>
              </div>
              <Hash className="w-8 h-8 text-amber-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tweet Feed */}
      <Card className="border-slate-200">
        <CardHeader className="border-b border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <CardTitle className="text-lg">Twitter Feed</CardTitle>
              <Badge variant="secondary">{mockTweets.length} tweets</Badge>
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
              <span className="text-xs text-slate-600">Live monitoring</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[600px]">
            {mockTweets.map((tweet) => (
              <div 
                key={tweet.id} 
                className="p-4 border-b border-slate-100 hover:bg-slate-50 transition-colors"
              >
                <div className="flex gap-3">
                  <Avatar className="w-10 h-10">
                    <AvatarImage src={tweet.avatar} />
                    <AvatarFallback>{tweet.author[0]}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{tweet.author}</span>
                        {tweet.verified && (
                          <Badge className="h-4 px-1 bg-blue-500 text-white">✓</Badge>
                        )}
                        <span className="text-slate-500">{tweet.authorHandle}</span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500">{getTimeAgo(tweet.createdAt)}</span>
                      </div>
                      {getSentimentBadge(tweet.sentiment)}
                    </div>
                    <p className="text-slate-900 mb-3 whitespace-pre-wrap">{tweet.content}</p>
                    
                    {/* Hashtags and Mentions */}
                    <div className="flex flex-wrap gap-2 mb-3">
                      {tweet.hashtags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-xs text-blue-600 border-blue-200">
                          #{tag}
                        </Badge>
                      ))}
                      {tweet.mentions.map((mention) => (
                        <Badge key={mention} variant="outline" className="text-xs text-purple-600 border-purple-200">
                          {mention}
                        </Badge>
                      ))}
                    </div>

                    {/* Engagement Metrics */}
                    <div className="flex items-center gap-6 text-sm">
                      <button className="flex items-center gap-2 text-slate-500 hover:text-red-500 transition-all duration-150 active:scale-[0.98]">
                        <Heart className="w-4 h-4" />
                        <span>{formatEngagement(tweet.likes)}</span>
                      </button>
                      <button className="flex items-center gap-2 text-slate-500 hover:text-emerald-500 transition-all duration-150 active:scale-[0.98]">
                        <Repeat2 className="w-4 h-4" />
                        <span>{formatEngagement(tweet.retweets)}</span>
                      </button>
                      <button className="flex items-center gap-2 text-slate-500 hover:text-blue-500 transition-all duration-150 active:scale-[0.98]">
                        <MessageCircle className="w-4 h-4" />
                        <span>{formatEngagement(tweet.replies)}</span>
                      </button>
                      <div className="ml-auto flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-slate-400" />
                        <span className="text-slate-600 font-medium">{tweet.engagementRate}% engagement</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  )
}