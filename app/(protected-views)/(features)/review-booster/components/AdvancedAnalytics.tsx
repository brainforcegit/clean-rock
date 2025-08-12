'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Loader2, RefreshCw, AlertCircle, Eye, MousePointer, Mail, MessageSquare, Star } from 'lucide-react'
import { ReviewBoosterService } from '@/lib/api/generated'
import type { ReviewBoosterAnalytics, DailyAnalyticsSummary, PaginatedReviewBoosterAnalyticsList, PaginatedDailyAnalyticsSummaryList } from '@/lib/api/generated'

interface AdvancedAnalyticsProps {
  campaignId?: string
}

export function AdvancedAnalytics({ campaignId }: AdvancedAnalyticsProps) {
  const [analyticsEvents, setAnalyticsEvents] = useState<ReviewBoosterAnalytics[]>([])
  const [dailySummaries, setDailySummaries] = useState<DailyAnalyticsSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('all')
  const [activeTab, setActiveTab] = useState<string>('events')

  const fetchAnalyticsEvents = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const params: any = { page: 1 }
      if (campaignId) params.campaign = campaignId
      if (eventTypeFilter !== 'all') params.event_type = eventTypeFilter

      const response: PaginatedReviewBoosterAnalyticsList = await ReviewBoosterService.reviewBoosterAnalyticsEventsList(params)
      setAnalyticsEvents(response.results || [])
    } catch (err) {
      console.error('Error fetching analytics events:', err)
      setError('Failed to load analytics events')
    } finally {
      setLoading(false)
    }
  }

  const fetchDailySummaries = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const params: any = { page: 1 }
      if (campaignId) params.campaign = campaignId

      const response: PaginatedDailyAnalyticsSummaryList = await ReviewBoosterService.reviewBoosterDailyAnalyticsList(params)
      setDailySummaries(response.results || [])
    } catch (err) {
      console.error('Error fetching daily summaries:', err)
      setError('Failed to load daily summaries')
    } finally {
      setLoading(false)
    }
  }

  const getEventIcon = (eventType: string) => {
    switch (eventType) {
      case 'page_view':
        return <Eye className="w-4 h-4" />
      case 'opt_in':
        return <MousePointer className="w-4 h-4" />
      case 'email_sent':
        return <Mail className="w-4 h-4" />
      case 'sms_sent':
        return <MessageSquare className="w-4 h-4" />
      case 'email_opened':
        return <Mail className="w-4 h-4" />
      case 'review_clicked':
        return <MousePointer className="w-4 h-4" />
      case 'review_submitted':
        return <Star className="w-4 h-4" />
      default:
        return <AlertCircle className="w-4 h-4" />
    }
  }

  const getEventBadge = (eventType: string) => {
    const colors: { [key: string]: string } = {
      page_view: 'bg-blue-100 text-blue-800',
      opt_in: 'bg-green-100 text-green-800',
      email_sent: 'bg-purple-100 text-purple-800',
      sms_sent: 'bg-orange-100 text-orange-800',
      email_opened: 'bg-indigo-100 text-indigo-800',
      review_clicked: 'bg-yellow-100 text-yellow-800',
      review_submitted: 'bg-emerald-100 text-emerald-800'
    }

    const labels: { [key: string]: string } = {
      page_view: 'Page View',
      opt_in: 'Opt In',
      email_sent: 'Email Sent',
      sms_sent: 'SMS Sent',
      email_opened: 'Email Opened',
      review_clicked: 'Review Clicked',
      review_submitted: 'Review Submitted'
    }

    return (
      <Badge className={colors[eventType] || 'bg-gray-100 text-gray-800'}>
        {getEventIcon(eventType)}
        <span className="ml-1">{labels[eventType] || eventType}</span>
      </Badge>
    )
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const formatPercentage = (value: number) => {
    return `${(value * 100).toFixed(1)}%`
  }

  useEffect(() => {
    if (activeTab === 'events') {
      fetchAnalyticsEvents()
    } else if (activeTab === 'daily') {
      fetchDailySummaries()
    }
  }, [campaignId, eventTypeFilter, activeTab])

  const eventTypeOptions = [
    { value: 'all', label: 'All Events' },
    { value: 'page_view', label: 'Page Views' },
    { value: 'opt_in', label: 'Opt Ins' },
    { value: 'email_sent', label: 'Emails Sent' },
    { value: 'sms_sent', label: 'SMS Sent' },
    { value: 'email_opened', label: 'Email Opened' },
    { value: 'review_clicked', label: 'Review Clicked' },
    { value: 'review_submitted', label: 'Review Submitted' }
  ]

  const eventStats = analyticsEvents.reduce((acc, event) => {
    const type = event.event_type || 'unknown'
    acc[type] = (acc[type] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  return (
    <div className="space-y-6">
      {/* Event Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{eventStats.page_view || 0}</div>
            <div className="text-sm text-muted-foreground">Page Views</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">{eventStats.opt_in || 0}</div>
            <div className="text-sm text-muted-foreground">Opt Ins</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-purple-600">{eventStats.email_sent || 0}</div>
            <div className="text-sm text-muted-foreground">Emails Sent</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-yellow-600">{eventStats.review_submitted || 0}</div>
            <div className="text-sm text-muted-foreground">Reviews</div>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Tabs */}
      <Card>
        <CardHeader>
          <CardTitle>Advanced Analytics</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="events">Event Timeline</TabsTrigger>
              <TabsTrigger value="daily">Daily Summaries</TabsTrigger>
            </TabsList>

            <TabsContent value="events" className="space-y-4">
              <div className="flex items-center justify-between">
                <Select value={eventTypeFilter} onValueChange={setEventTypeFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {eventTypeOptions.map(option => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchAnalyticsEvents}
                  disabled={loading}
                >
                  <RefreshCw className={`w-4 h-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin mr-2" />
                  Loading analytics events...
                </div>
              ) : analyticsEvents.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No analytics events found
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Event Type</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>IP Address</TableHead>
                        <TableHead>Timestamp</TableHead>
                        <TableHead>Metadata</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {analyticsEvents.map((event) => (
                        <TableRow key={event.id}>
                          <TableCell>
                            {getEventBadge(event.event_type || 'unknown')}
                          </TableCell>
                          <TableCell className="font-medium">
                            {event.customer_email || '-'}
                          </TableCell>
                          <TableCell className="text-sm font-mono">
                            {event.ip_address || '-'}
                          </TableCell>
                          <TableCell className="text-sm">
                            {formatDate(event.created_at || '')}
                          </TableCell>
                          <TableCell className="text-sm">
                            {event.metadata && Object.keys(event.metadata).length > 0 ? (
                              <code className="text-xs bg-gray-100 p-1 rounded">
                                {JSON.stringify(event.metadata)}
                              </code>
                            ) : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>

            <TabsContent value="daily" className="space-y-4">
              <div className="flex items-center justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchDailySummaries}
                  disabled={loading}
                >
                  <RefreshCw className={`w-4 h-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin mr-2" />
                  Loading daily summaries...
                </div>
              ) : dailySummaries.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No daily summaries found
                </div>
              ) : (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Page Views</TableHead>
                        <TableHead>Opt Ins</TableHead>
                        <TableHead>Emails Sent</TableHead>
                        <TableHead>Email Opens</TableHead>
                        <TableHead>Review Clicks</TableHead>
                        <TableHead>Reviews</TableHead>
                        <TableHead>Conversion Rate</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {dailySummaries.map((summary) => (
                        <TableRow key={summary.id}>
                          <TableCell className="font-medium">
                            {summary.date}
                          </TableCell>
                          <TableCell>{summary.page_views}</TableCell>
                          <TableCell>{summary.opt_ins}</TableCell>
                          <TableCell>{summary.emails_sent}</TableCell>
                          <TableCell>{summary.emails_opened}</TableCell>
                          <TableCell>{summary.review_clicks}</TableCell>
                          <TableCell>{summary.reviews_submitted}</TableCell>
                          <TableCell>
                            {summary.conversion_rate ? formatPercentage(summary.conversion_rate) : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}