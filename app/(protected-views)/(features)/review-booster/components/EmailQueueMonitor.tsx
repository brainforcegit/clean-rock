'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, RefreshCw, AlertCircle, CheckCircle, Clock, X } from 'lucide-react'
import { ReviewBoosterService } from '@/lib/api/generated'
import type { ReviewEmailQueue, PaginatedReviewEmailQueueList } from '@/lib/api/generated'

interface EmailQueueMonitorProps {
  campaignId?: string
}

export function EmailQueueMonitor({ campaignId }: EmailQueueMonitorProps) {
  const [emailQueue, setEmailQueue] = useState<ReviewEmailQueue[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [retryingEmails, setRetryingEmails] = useState<Set<string>>(new Set())

  const fetchEmailQueue = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Build query parameters
      const params: any = { page: 1 }
      if (campaignId) params.campaign = campaignId
      if (statusFilter !== 'all') params.status = statusFilter

      const response: PaginatedReviewEmailQueueList = await ReviewBoosterService.reviewBoosterEmailQueueList(params.page)
      setEmailQueue(response.results || [])
    } catch (err) {
      console.error('Error fetching email queue:', err)
      setError('Failed to load email queue')
    } finally {
      setLoading(false)
    }
  }

  const handleRetryEmail = async (emailId: string) => {
    try {
      setRetryingEmails(prev => new Set(prev).add(emailId))
      
      await ReviewBoosterService.reviewBoosterEmailQueueRetryCreate(emailId)
      
      // Refresh the queue to see updated status
      await fetchEmailQueue()
    } catch (err) {
      console.error('Error retrying email:', err)
      setError('Failed to retry email')
    } finally {
      setRetryingEmails(prev => {
        const newSet = new Set(prev)
        newSet.delete(emailId)
        return newSet
      })
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'sent':
        return <Badge variant="default" className="bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" />Sent</Badge>
      case 'pending':
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pending</Badge>
      case 'scheduled':
        return <Badge variant="outline"><Clock className="w-3 h-3 mr-1" />Scheduled</Badge>
      case 'failed_invalid_email':
        return <Badge variant="destructive"><X className="w-3 h-3 mr-1" />Invalid Email</Badge>
      case 'failed_no_consent':
        return <Badge variant="destructive"><X className="w-3 h-3 mr-1" />No Consent</Badge>
      case 'failed_plan_limit':
        return <Badge variant="destructive"><X className="w-3 h-3 mr-1" />Plan Limit</Badge>
      case 'failed_rate_limited':
        return <Badge variant="destructive"><AlertCircle className="w-3 h-3 mr-1" />Rate Limited</Badge>
      case 'failed_retryable':
        return <Badge variant="destructive"><AlertCircle className="w-3 h-3 mr-1" />Failed (Retryable)</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const canRetry = (status: string) => {
    return status === 'failed_retryable' || status === 'failed_rate_limited'
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  useEffect(() => {
    fetchEmailQueue()
  }, [campaignId, statusFilter])

  const statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'pending', label: 'Pending' },
    { value: 'scheduled', label: 'Scheduled' },
    { value: 'sent', label: 'Sent' },
    { value: 'failed_retryable', label: 'Failed (Retryable)' },
    { value: 'failed_rate_limited', label: 'Rate Limited' },
    { value: 'failed_invalid_email', label: 'Invalid Email' },
    { value: 'failed_no_consent', label: 'No Consent' },
    { value: 'failed_plan_limit', label: 'Plan Limit' }
  ]

  const stats = {
    total: emailQueue.length,
    pending: emailQueue.filter(e => e.status === 'pending' || e.status === 'scheduled').length,
    sent: emailQueue.filter(e => e.status === 'sent').length,
    failed: emailQueue.filter(e => e.status?.startsWith('failed')).length,
    retryable: emailQueue.filter(e => canRetry(e.status || '')).length
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold">{stats.total}</div>
            <div className="text-sm text-muted-foreground">Total Emails</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
            <div className="text-sm text-muted-foreground">Pending</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-green-600">{stats.sent}</div>
            <div className="text-sm text-muted-foreground">Sent</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-red-600">{stats.failed}</div>
            <div className="text-sm text-muted-foreground">Failed</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="text-2xl font-bold text-blue-600">{stats.retryable}</div>
            <div className="text-sm text-muted-foreground">Retryable</div>
          </CardContent>
        </Card>
      </div>

      {/* Email Queue Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Email Queue</CardTitle>
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map(option => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchEmailQueue}
                disabled={loading}
              >
                <RefreshCw className={`w-4 h-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin mr-2" />
              Loading email queue...
            </div>
          ) : emailQueue.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No emails in queue
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Sent</TableHead>
                    <TableHead>Error</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {emailQueue.map((email) => (
                    <TableRow key={email.id}>
                      <TableCell className="font-medium">
                        {email.email}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(email.status || 'unknown')}
                      </TableCell>
                      <TableCell className="text-sm">
                        {formatDate(email.created_at || '')}
                      </TableCell>
                      <TableCell className="text-sm">
                        {email.sent_at ? formatDate(email.sent_at) : '-'}
                      </TableCell>
                      <TableCell className="text-sm text-red-600 max-w-40 truncate">
                        {email.error_message || '-'}
                      </TableCell>
                      <TableCell>
                        {canRetry(email.status || '') && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRetryEmail(email.id || '')}
                            disabled={retryingEmails.has(email.id || '')}
                          >
                            {retryingEmails.has(email.id || '') ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <RefreshCw className="w-3 h-3" />
                            )}
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}