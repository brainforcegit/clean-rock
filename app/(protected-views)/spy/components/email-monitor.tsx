'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Mail, Search, Filter, Star, Trash2, Archive, Flag, CalendarIcon, Download, RefreshCw, ChevronDown } from 'lucide-react'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'
import { useMonitoringStore } from '../store/monitoringStore'

export function EmailMonitor() {
  const [selectedEmails, setSelectedEmails] = useState<string[]>([])
  const [dateRange, setDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined
  })
  const [searchQuery, setSearchQuery] = useState('')
  const [senderFilter, setSenderFilter] = useState('')
  const [importanceFilter, setImportanceFilter] = useState<'all' | 'low' | 'medium' | 'high'>('all')
  const [showFilters, setShowFilters] = useState(false)

  // Mock email data
  const mockEmails = [
    {
      id: '1',
      from: 'customer@example.com',
      to: ['support@mycompany.com'],
      subject: 'Urgent: Payment processing issue needs immediate attention',
      body: 'We are experiencing issues with payment processing on your platform...',
      receivedAt: new Date(Date.now() - 900000), // 15 minutes ago
      keywords: ['urgent', 'payment', 'issue'],
      importance: 'high' as const,
      isRead: false,
      isStarred: true,
      labels: ['Support', 'Priority']
    },
    {
      id: '2',
      from: 'partner@business.com',
      to: ['sales@mycompany.com'],
      subject: 'Re: Partnership proposal for Q1 2025',
      body: 'Thank you for your proposal. We would like to schedule a meeting...',
      receivedAt: new Date(Date.now() - 3600000), // 1 hour ago
      keywords: ['partnership', 'proposal', 'meeting'],
      importance: 'medium' as const,
      isRead: true,
      isStarred: false,
      labels: ['Sales', 'Partnership']
    },
    {
      id: '3',
      from: 'noreply@newsletter.com',
      to: ['team@mycompany.com'],
      subject: 'Weekly industry insights and trends',
      body: 'Here are this week\'s top stories in your industry...',
      receivedAt: new Date(Date.now() - 7200000), // 2 hours ago
      keywords: ['newsletter', 'insights', 'trends'],
      importance: 'low' as const,
      isRead: true,
      isStarred: false,
      labels: ['Newsletter']
    },
    {
      id: '4',
      from: 'client@enterprise.com',
      to: ['support@mycompany.com'],
      subject: 'Feature request: Advanced reporting capabilities',
      body: 'We would like to request additional reporting features...',
      receivedAt: new Date(Date.now() - 14400000), // 4 hours ago
      keywords: ['feature', 'request', 'reporting'],
      importance: 'medium' as const,
      isRead: false,
      isStarred: true,
      labels: ['Feature Request', 'Enterprise']
    },
    {
      id: '5',
      from: 'angry-customer@email.com',
      to: ['support@mycompany.com'],
      subject: 'Complaint: Service has been down for 3 hours!',
      body: 'This is unacceptable! Our business is losing money because...',
      receivedAt: new Date(Date.now() - 10800000), // 3 hours ago
      keywords: ['complaint', 'down', 'unacceptable'],
      importance: 'high' as const,
      isRead: true,
      isStarred: true,
      labels: ['Support', 'Complaint', 'Urgent']
    }
  ]

  const toggleEmailSelection = (emailId: string) => {
    setSelectedEmails(prev => 
      prev.includes(emailId) 
        ? prev.filter(id => id !== emailId)
        : [...prev, emailId]
    )
  }

  const toggleAllEmails = () => {
    if (selectedEmails.length === mockEmails.length) {
      setSelectedEmails([])
    } else {
      setSelectedEmails(mockEmails.map(e => e.id))
    }
  }

  const getImportanceBadge = (importance: string) => {
    switch (importance) {
      case 'high':
        return <Badge className="bg-red-100 text-red-700 border-red-200">High</Badge>
      case 'medium':
        return <Badge className="bg-amber-100 text-amber-700 border-amber-200">Medium</Badge>
      case 'low':
        return <Badge className="bg-slate-100 text-slate-700 border-slate-200">Low</Badge>
      default:
        return null
    }
  }

  const getTimeAgo = (date: Date) => {
    const minutes = Math.floor((Date.now() - date.getTime()) / 60000)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    return format(date, 'MMM d')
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
                  placeholder="Search emails..." 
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
              <div className="grid grid-cols-4 gap-4 pt-4 border-t">
                <div>
                  <Label className="text-sm">Sender</Label>
                  <Input 
                    placeholder="Filter by sender..."
                    value={senderFilter}
                    onChange={(e) => setSenderFilter(e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-sm">Importance</Label>
                  <Select value={importanceFilter} onValueChange={(v: any) => setImportanceFilter(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm">From Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !dateRange.from && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dateRange.from ? format(dateRange.from, "PPP") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={dateRange.from}
                        onSelect={(date) => setDateRange(prev => ({ ...prev, from: date }))}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                <div>
                  <Label className="text-sm">To Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !dateRange.to && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dateRange.to ? format(dateRange.to, "PPP") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={dateRange.to}
                        onSelect={(date) => setDateRange(prev => ({ ...prev, to: date }))}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Email List */}
      <Card className="border-slate-200">
        <CardHeader className="border-b border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Checkbox 
                checked={selectedEmails.length === mockEmails.length && mockEmails.length > 0}
                onCheckedChange={toggleAllEmails}
              />
              <CardTitle className="text-lg">Monitored Emails</CardTitle>
              <Badge variant="secondary">{mockEmails.length} emails</Badge>
            </div>
            {selectedEmails.length > 0 && (
              <div className="flex gap-2">
                <Button variant="outline" size="sm">
                  <Archive className="w-4 h-4 mr-2" />
                  Archive
                </Button>
                <Button variant="outline" size="sm">
                  <Flag className="w-4 h-4 mr-2" />
                  Flag
                </Button>
                <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700">
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[600px]">
            {mockEmails.map((email) => (
              <div 
                key={email.id} 
                className={cn(
                  "flex items-start gap-4 p-4 border-b border-slate-100 hover:bg-slate-50 transition-colors cursor-pointer",
                  !email.isRead && "bg-blue-50/30"
                )}
              >
                <Checkbox 
                  checked={selectedEmails.includes(email.id)}
                  onCheckedChange={() => toggleEmailSelection(email.id)}
                  onClick={(e) => e.stopPropagation()}
                />
                <button 
                  className={cn(
                    "mt-1",
                    email.isStarred ? "text-amber-500" : "text-slate-300 hover:text-slate-400"
                  )}
                  onClick={(e) => {
                    e.stopPropagation()
                    // Toggle star
                  }}
                >
                  <Star className="w-4 h-4 fill-current" />
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4 mb-1">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className={cn("font-medium text-sm", !email.isRead && "font-semibold")}>
                          {email.from}
                        </p>
                        <span className="text-slate-400">→</span>
                        <p className="text-sm text-slate-600">{email.to.join(', ')}</p>
                      </div>
                      <h4 className={cn("text-sm mb-1", !email.isRead && "font-semibold text-slate-900")}>
                        {email.subject}
                      </h4>
                      <p className="text-sm text-slate-600 line-clamp-1">{email.body}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className="text-xs text-slate-500 whitespace-nowrap">{getTimeAgo(email.receivedAt)}</span>
                      {getImportanceBadge(email.importance)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mt-2">
                    {email.keywords.map((keyword) => (
                      <Badge key={keyword} variant="outline" className="text-xs">
                        {keyword}
                      </Badge>
                    ))}
                    {email.labels.map((label) => (
                      <Badge key={label} className="text-xs bg-slate-100 text-slate-700 border-slate-200">
                        {label}
                      </Badge>
                    ))}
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