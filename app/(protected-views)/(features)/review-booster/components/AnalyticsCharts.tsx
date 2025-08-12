'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Calendar, TrendingUp, TrendingDown, BarChart3, Users, Mail, MessageSquare, Star } from 'lucide-react'
import { OpenAPI } from '@/lib/api/client-config'
import { request } from '@/lib/api/generated/core/request'

interface AnalyticsData {
  campaign_id: string
  campaign_name: string
  date_range: {
    start_date: string
    end_date: string
  }
  totals: {
    page_view?: number
    opt_in?: number
    email_sent?: number
    sms_sent?: number
    email_opened?: number
  }
  daily_data: Record<string, Record<string, number>>
  metrics: {
    conversion_rate: number
  }
}

interface AnalyticsChartsProps {
  campaignId: string
}

export function AnalyticsCharts({ campaignId }: AnalyticsChartsProps) {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [timeRange, setTimeRange] = useState('7d')

  const fetchAnalytics = async (range: string) => {
    try {
      setLoading(true)
      const endDate = new Date()
      const startDate = new Date()

      switch (range) {
        case '7d':
          startDate.setDate(startDate.getDate() - 7)
          break
        case '30d':
          startDate.setDate(startDate.getDate() - 30)
          break
        case '90d':
          startDate.setDate(startDate.getDate() - 90)
          break
        default:
          startDate.setDate(startDate.getDate() - 7)
      }

      const query = {
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0]
      }

      const data = await request(OpenAPI, {
        method: 'GET',
        url: `/api/review-booster/campaigns/${campaignId}/analytics/`,
        query
      }) as AnalyticsData

      setAnalyticsData(data)
      setError(null)
    } catch (err) {
      console.error('Error fetching analytics:', err)
      setError(err instanceof Error ? err.message : 'Failed to load analytics')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAnalytics(timeRange)
  }, [campaignId, timeRange])

  const handleTimeRangeChange = (newRange: string) => {
    setTimeRange(newRange)
    fetchAnalytics(newRange)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Analytics</h3>
          <div className="h-8 w-20 bg-gray-200 animate-pulse rounded"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-4">
                <div className="h-4 bg-gray-200 rounded mb-2"></div>
                <div className="h-8 bg-gray-200 rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <Card className="border-red-200">
        <CardContent className="p-6">
          <div className="flex items-center space-x-2 text-red-600">
            <BarChart3 className="w-5 h-5" />
            <span className="font-medium">Analytics Error</span>
          </div>
          <p className="text-sm text-red-500 mt-2">{error}</p>
          <Button
            onClick={() => fetchAnalytics(timeRange)}
            variant="outline"
            size="sm"
            className="mt-3"
          >
            Try Again
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (!analyticsData) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center text-gray-500">
            <BarChart3 className="w-8 h-8 mx-auto mb-2" />
            <p>No analytics data available</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const { totals, metrics } = analyticsData

  // Calculate trend indicators (simplified - just showing positive/negative)
  const getTrendIcon = (value: number) => {
    return value > 0 ? (
      <TrendingUp className="w-4 h-4 text-green-500" />
    ) : (
      <TrendingDown className="w-4 h-4 text-red-500" />
    )
  }

  const analyticsCards = [
    {
      title: 'Page Views',
      value: totals.page_view || 0,
      icon: <Users className="w-5 h-5" />,
      description: 'Collection page visits'
    },
    {
      title: 'Opt-ins',
      value: totals.opt_in || 0,
      icon: <Mail className="w-5 h-5" />,
      description: 'Contact info submitted'
    },
    {
      title: 'Emails Sent',
      value: totals.email_sent || 0,
      icon: <Mail className="w-5 h-5" />,
      description: 'Review reminders sent'
    },
    // REMOVED: Reviews Submitted card - not trackable with Google
  ]

  return (
    <div className="space-y-6">
      {/* Header with Time Range Selector */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Analytics</h3>
        <Select value={timeRange} onValueChange={handleTimeRangeChange}>
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Analytics Cards */}
      <div className="w-full flex flex-row justify-center items-center gap-4">
        {analyticsCards.map((card, index) => (
          <Card key={index} className='w-full'>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                    {card.icon}
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{card.value}</p>
                    <p className="text-sm text-gray-600">{card.title}</p>
                  </div>
                </div>
                {getTrendIcon(card.value)}
              </div>
              <p className="text-xs text-gray-500 mt-2">{card.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Conversion Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="">Conversion Rate</CardTitle>
            <CardDescription>Visitors to opt-ins</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <span className="text-3xl font-bold text-blue-600">
                {metrics.conversion_rate}%
              </span>
              {getTrendIcon(metrics.conversion_rate)}
            </div>
            <div className="mt-4">
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span>Progress</span>
                <span>{metrics.conversion_rate}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(metrics.conversion_rate, 100)}%` }}
                ></div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Conversion Funnel</CardTitle>
            <CardDescription>Track customer journey from page view to email sent</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { label: 'Page Views', value: totals.page_view || 0, percentage: 100 },
                {
                  label: 'Opt-ins',
                  value: totals.opt_in || 0,
                  percentage: totals.page_view ? ((totals.opt_in || 0) / totals.page_view) * 100 : 0
                },
                {
                  label: 'Emails Sent',
                  value: totals.email_sent || 0,
                  percentage: totals.opt_in ? ((totals.email_sent || 0) / totals.opt_in) * 100 : 0
                }
              ].map((step, index) => (
                <div key={index}>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium">{step.label}</span>
                    <span className="text-sm text-gray-600">
                      {step.value}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 transition-all duration-300"
                      style={{ width: `${step.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

      </div>

    
    </div>
  )
}