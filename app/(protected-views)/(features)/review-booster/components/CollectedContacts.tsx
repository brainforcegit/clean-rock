'use client'

import { useState, useEffect } from 'react'
import { createCSVContent, downloadCSV } from '@/lib/utils/export-helpers'
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { 
  Search, 
  Download, 
  MoreHorizontal, 
  Filter,
  Mail,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  Upload,
  RefreshCw
} from 'lucide-react'
import { toast } from 'sonner'
import { format } from 'date-fns'
import { ImportContacts } from './ImportContacts'
import { useContacts } from '../logic/useContacts'
import type { CustomerOptin } from '@/lib/api/generated'

interface CollectedContact {
  id: string
  name: string
  email?: string
  collectedAt: string
  status: 'pending' | 'scheduled' | 'sent' | 'viewed' | 'submitted' | 'failed'
  lastReminderSent?: string
  scheduledSendAt?: string
  sentAt?: string
  reminderCount: number
  reviewSubmitted?: boolean
  emailQueueStatus?: string // Detailed email queue status (pending, failed_invalid_email, etc.)
  emailQueueError?: string // Specific error message from email queue
}

interface CollectedContactsProps {
  campaignId: string
}

export function CollectedContacts({ campaignId }: CollectedContactsProps) {
  const {
    contacts: apiContacts,
    loading,
    error,
    fetchContacts,
    updateContactStatus,
    deleteContact,
    clearError
  } = useContacts({ campaignId })
  
  const [searchTerm, setSearchTerm] = useState('')
  const [showImportDialog, setShowImportDialog] = useState(false)

  // Transform API contacts to match the component interface
  const contacts: CollectedContact[] = apiContacts.map(contact => ({
    id: contact.id || '',
    name: contact.customer_name || (contact.email ? contact.email.split('@')[0] : 'User'),
    email: contact.email || undefined,
    collectedAt: contact.created_at || '',
    status: contact.status || 'pending', // Use actual status from API
    lastReminderSent: contact.review_reminder_sent_at || undefined,
    scheduledSendAt: contact.scheduled_send_at || undefined, // Now available from backend
    sentAt: contact.sent_at || undefined, // Now available from backend
    reminderCount: 0, // CustomerOptin doesn't track reminder count
    reviewSubmitted: contact.review_submitted || false,
    emailQueueStatus: contact.email_queue_status || undefined, // Detailed email queue status
    emailQueueError: contact.email_queue_error || undefined, // Specific error message
  }))

  const filteredContacts = contacts.filter(contact =>
    contact.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    contact.email?.toLowerCase().includes(searchTerm.toLowerCase())
  )


  const handleDeleteContact = async (contactId: string) => {
    try {
      const success = await deleteContact(contactId)
      if (success) {
        toast.success('Contact removed successfully')
      } else {
        toast.error(error || 'Failed to remove contact')
      }
    } catch (err) {
      toast.error('Failed to remove contact')
    }
  }

  const handleExportContacts = () => {
    const headers = ['Name', 'Email', 'Status', 'Email Status', 'Collected At', 'Email Scheduled', 'Email Delivered', 'Error Message', 'Review Submitted'];
    const rows = filteredContacts.map(c => [
      c.name,
      c.email || '',
      c.status,
      c.emailQueueStatus || 'Unknown',
      c.collectedAt ? format(new Date(c.collectedAt), 'yyyy-MM-dd HH:mm') : '',
      c.scheduledSendAt ? format(new Date(c.scheduledSendAt), 'yyyy-MM-dd HH:mm') : 'Not scheduled',
      c.sentAt ? format(new Date(c.sentAt), 'yyyy-MM-dd HH:mm') : 'Not sent',
      c.emailQueueError || '',
      c.reviewSubmitted ? 'Yes' : 'No'
    ]);
    const csvContent = createCSVContent(headers, rows);
    downloadCSV(csvContent, `contacts-${campaignId}.csv`);
  };

  const getStatusBadge = (contact: CollectedContact) => {
    // Use detailed email queue status if available, otherwise fall back to basic status
    const emailStatus = contact.emailQueueStatus
    
    // Handle specific email queue failures first
    if (emailStatus?.startsWith('failed_')) {
      switch (emailStatus) {
        case 'failed_invalid_email':
          return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Invalid Email</Badge>
        case 'failed_rate_limited':
          return <Badge variant="destructive"><Clock className="w-3 h-3 mr-1" />Rate Limited</Badge>
        case 'failed_plan_limit':
          return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Plan Limit</Badge>
        case 'failed_no_consent':
          return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />No Consent</Badge>
        case 'failed_retryable':
          return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200"><Clock className="w-3 h-3 mr-1" />Retrying</Badge>
        default:
          return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Failed</Badge>
      }
    }
    
    // Handle email queue status
    if (emailStatus) {
      switch (emailStatus) {
        case 'pending':
          return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pending</Badge>
        case 'scheduled':
          return <Badge className="bg-orange-100 text-orange-800 border-orange-200"><Clock className="w-3 h-3 mr-1" />Scheduled</Badge>
        case 'sent':
          return <Badge variant="default"><Mail className="w-3 h-3 mr-1" />Sent</Badge>
      }
    }
    
    // Fall back to customer optin status
    switch (contact.status) {
      case 'pending':
        if (contact.scheduledSendAt && !contact.sentAt) {
          return <Badge className="bg-orange-100 text-orange-800 border-orange-200"><Clock className="w-3 h-3 mr-1" />Scheduled</Badge>
        }
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pending</Badge>
      case 'scheduled':
        return <Badge className="bg-orange-100 text-orange-800 border-orange-200"><Clock className="w-3 h-3 mr-1" />Scheduled</Badge>
      case 'sent':
        return <Badge variant="default"><Mail className="w-3 h-3 mr-1" />Sent</Badge>
      case 'viewed':
        return <Badge className="bg-blue-100 text-blue-800 border-blue-200"><Mail className="w-3 h-3 mr-1" />Viewed</Badge>
      case 'submitted':
        return <Badge className="bg-green-100 text-green-800 border-green-200"><CheckCircle className="w-3 h-3 mr-1" />Reviewed</Badge>
      case 'failed':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Failed</Badge>
      default:
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pending</Badge>
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Email Status</CardTitle>
              <CardDescription>
                Unified view of collected contacts with complete email delivery tracking
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={fetchContacts}
                disabled={loading}
                size="sm"
                title="Refresh contacts"
                className="h-8 w-8 p-0"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowImportDialog(true)}
                size="sm"
                title="Import contacts"
                className="h-8 w-8 p-0"
              >
                <Upload className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                onClick={handleExportContacts}
                disabled={filteredContacts.length === 0}
                size="sm"
                title="Export contacts"
                className="h-8 w-8 p-0"
              >
                <Download className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {error && (
            <div className="mx-6 mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
              <Button
                variant="ghost"
                size="sm"
                onClick={clearError}
                className="ml-2 h-auto p-0 text-red-700 hover:text-red-800"
              >
                Dismiss
              </Button>
            </div>
          )}
          
          <div className="p-6 pb-0">
            <div className="flex items-center gap-2 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
              {/* <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon">
                    <Filter className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>All Contacts</DropdownMenuItem>
                  <DropdownMenuItem>Pending</DropdownMenuItem>
                  <DropdownMenuItem>Sent</DropdownMenuItem>
                  <DropdownMenuItem>Viewed</DropdownMenuItem>
                  <DropdownMenuItem>Reviewed</DropdownMenuItem>
                  <DropdownMenuItem>Failed</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu> */}
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-8 px-6">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : (
            <div className="w-full overflow-x-auto border-t max-h-[600px] overflow-y-auto relative">
              <table className="min-w-[1300px] w-full table-fixed caption-bottom text-sm">
                <TableHeader className="sticky top-0 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 z-10 shadow-sm">
                  <TableRow>
                    <TableHead className="w-[150px] min-w-[150px]">Name</TableHead>
                    <TableHead className="w-[250px] min-w-[250px]">Contact</TableHead>
                    <TableHead className="w-[120px] min-w-[120px]">Collected</TableHead>
                    <TableHead className="w-[160px] min-w-[160px]">Email Schedule</TableHead>
                    <TableHead className="w-[160px] min-w-[160px]">Email Delivery</TableHead>
                    <TableHead className="w-[160px] min-w-[160px]">Status</TableHead>
                    <TableHead className="w-[190px] min-w-[190px]">Error</TableHead>
                    <TableHead className="w-[60px] min-w-[60px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredContacts.map((contact) => (
                    <TableRow key={contact.id}>
                      <TableCell className="font-medium w-[150px] min-w-[150px] px-4">
                        <div className="truncate" title={contact.name}>
                          {contact.name}
                        </div>
                      </TableCell>
                      <TableCell className="w-[250px] min-w-[250px] px-4">
                        <div className="space-y-1">
                          {contact.email && (
                            <div className="flex items-center gap-2 text-sm">
                              <Mail className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                              <span className="truncate" title={contact.email}>
                                {contact.email}
                              </span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="w-[120px] min-w-[120px] px-4">
                        <div className="text-sm whitespace-nowrap">
                          {format(new Date(contact.collectedAt), 'MMM d, yyyy')}
                        </div>
                      </TableCell>
                      <TableCell className="w-[160px] min-w-[160px] px-4">
                        {contact.scheduledSendAt ? (
                          <div className="text-sm">
                            <div className="flex items-center gap-2 whitespace-nowrap">
                              <Clock className="w-3 h-3 text-orange-500 flex-shrink-0" />
                              <span>
                                {format(new Date(contact.scheduledSendAt), 'MMM d, yyyy')}
                              </span>
                            </div>
                            <div className="text-muted-foreground text-xs whitespace-nowrap">
                              {format(new Date(contact.scheduledSendAt), 'h:mm a')}
                            </div>
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-sm whitespace-nowrap">Not scheduled</span>
                        )}
                      </TableCell>
                      <TableCell className="w-[160px] min-w-[160px] px-4">
                        {contact.sentAt ? (
                          <div className="text-sm">
                            <div className="flex items-center gap-2 whitespace-nowrap">
                              <CheckCircle className="w-3 h-3 text-green-500 flex-shrink-0" />
                              <span>
                                {format(new Date(contact.sentAt), 'MMM d, yyyy')}
                              </span>
                            </div>
                            <div className="text-muted-foreground text-xs whitespace-nowrap">
                              {format(new Date(contact.sentAt), 'h:mm a')}
                            </div>
                          </div>
                        ) : contact.emailQueueStatus?.startsWith('failed_') ? (
                          <span className="text-red-600 text-sm whitespace-nowrap">Delivery failed</span>
                        ) : contact.scheduledSendAt ? (
                          <span className="text-orange-600 text-sm whitespace-nowrap">Pending delivery</span>
                        ) : (
                          <span className="text-muted-foreground text-sm whitespace-nowrap">Not sent</span>
                        )}
                      </TableCell>
                      <TableCell className="w-[160px] min-w-[160px] px-4">
                        <div className="flex justify-start">
                          {getStatusBadge(contact)}
                        </div>
                      </TableCell>
                      <TableCell className="w-[190px] min-w-[190px] px-4">
                        {contact.emailQueueError ? (
                          <div className="text-sm text-red-600 break-words leading-tight" title={contact.emailQueueError}>
                            {contact.emailQueueError}
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-sm">—</span>
                        )}
                      </TableCell>
                      <TableCell className="w-[60px] min-w-[60px] px-4">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem 
                              className="text-destructive"
                              onClick={() => handleDeleteContact(contact.id)}
                            >
                              Remove
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>


      <ImportContacts
        campaignId={campaignId}
        isOpen={showImportDialog}
        onClose={() => setShowImportDialog(false)}
        onContactsImported={() => {
          fetchContacts();
          setShowImportDialog(false);
        }}
      />
    </>
  )
}