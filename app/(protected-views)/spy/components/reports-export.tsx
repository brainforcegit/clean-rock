'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Checkbox } from '@/components/ui/checkbox'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Progress } from '@/components/ui/progress'
import { FileText, Download, CalendarIcon, Clock, Mail, Send, BarChart3, PieChart, TrendingUp, Table, FileSpreadsheet, FileJson, CheckCircle2, Plus } from 'lucide-react'
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns'
import { cn } from '@/lib/utils'

export function ReportsExport() {
  const [exportFormat, setExportFormat] = useState<'csv' | 'json' | 'pdf'>('csv')
  const [reportType, setReportType] = useState<'summary' | 'detailed' | 'custom'>('summary')
  const [dateRange, setDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: startOfMonth(new Date()),
    to: new Date()
  })
  const [selectedData, setSelectedData] = useState({
    emails: true,
    tweets: true,
    alerts: true,
    engagement: true
  })
  const [scheduleFrequency, setScheduleFrequency] = useState<'none' | 'daily' | 'weekly' | 'monthly'>('none')
  const [isExporting, setIsExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)

  // Mock scheduled reports
  const mockScheduledReports = [
    {
      id: '1',
      name: 'Weekly Executive Summary',
      frequency: 'weekly',
      nextRun: new Date(Date.now() + 86400000 * 3), // 3 days from now
      recipients: ['ceo@company.com', 'cto@company.com'],
      format: 'pdf',
      status: 'active'
    },
    {
      id: '2',
      name: 'Daily Monitoring Report',
      frequency: 'daily',
      nextRun: new Date(Date.now() + 3600000 * 8), // 8 hours from now
      recipients: ['team@company.com'],
      format: 'csv',
      status: 'active'
    },
    {
      id: '3',
      name: 'Monthly Analytics',
      frequency: 'monthly',
      nextRun: new Date(Date.now() + 86400000 * 15), // 15 days from now
      recipients: ['analytics@company.com'],
      format: 'json',
      status: 'paused'
    }
  ]

  // Mock export history
  const mockExportHistory = [
    {
      id: '1',
      name: 'Email Activity Report',
      date: new Date(Date.now() - 3600000), // 1 hour ago
      size: '2.4 MB',
      format: 'csv',
      records: 3451
    },
    {
      id: '2',
      name: 'Twitter Engagement Analysis',
      date: new Date(Date.now() - 86400000), // 1 day ago
      size: '5.8 MB',
      format: 'pdf',
      records: 12500
    },
    {
      id: '3',
      name: 'Alert History Export',
      date: new Date(Date.now() - 86400000 * 3), // 3 days ago
      size: '450 KB',
      format: 'json',
      records: 892
    }
  ]

  const handleExport = () => {
    setIsExporting(true)
    setExportProgress(0)
    
    // Simulate export progress
    const interval = setInterval(() => {
      setExportProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval)
          setIsExporting(false)
          return 100
        }
        return prev + 10
      })
    }, 200)
  }

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'csv':
        return <FileSpreadsheet className="w-4 h-4" />
      case 'json':
        return <FileJson className="w-4 h-4" />
      case 'pdf':
        return <FileText className="w-4 h-4" />
      default:
        return <FileText className="w-4 h-4" />
    }
  }

  const setQuickDateRange = (range: 'today' | 'week' | 'month' | 'all') => {
    const now = new Date()
    switch (range) {
      case 'today':
        setDateRange({ from: now, to: now })
        break
      case 'week':
        setDateRange({ from: startOfWeek(now), to: endOfWeek(now) })
        break
      case 'month':
        setDateRange({ from: startOfMonth(now), to: endOfMonth(now) })
        break
      case 'all':
        setDateRange({ from: undefined, to: undefined })
        break
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Reports & Data Export</h2>
        <p className="text-slate-600">Generate custom reports and export your monitoring data</p>
      </div>

      {/* Export Configuration */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle>Create Report</CardTitle>
          <CardDescription>Configure and generate a custom report from your monitoring data</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Report Type */}
          <div>
            <Label className="text-base font-semibold mb-3 block">Report Type</Label>
            <RadioGroup value={reportType} onValueChange={(v: any) => setReportType(v)}>
              <div className="grid grid-cols-3 gap-4">
                <label className={cn(
                  "flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all",
                  reportType === 'summary' ? "border-slate-900 bg-slate-50" : "border-slate-200 hover:border-slate-300"
                )}>
                  <RadioGroupItem value="summary" className="mt-1" />
                  <div>
                    <p className="font-medium">Summary Report</p>
                    <p className="text-sm text-slate-600">High-level overview with key metrics</p>
                  </div>
                </label>
                <label className={cn(
                  "flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all",
                  reportType === 'detailed' ? "border-slate-900 bg-slate-50" : "border-slate-200 hover:border-slate-300"
                )}>
                  <RadioGroupItem value="detailed" className="mt-1" />
                  <div>
                    <p className="font-medium">Detailed Report</p>
                    <p className="text-sm text-slate-600">Complete data with all fields</p>
                  </div>
                </label>
                <label className={cn(
                  "flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all",
                  reportType === 'custom' ? "border-slate-900 bg-slate-50" : "border-slate-200 hover:border-slate-300"
                )}>
                  <RadioGroupItem value="custom" className="mt-1" />
                  <div>
                    <p className="font-medium">Custom Report</p>
                    <p className="text-sm text-slate-600">Select specific fields to include</p>
                  </div>
                </label>
              </div>
            </RadioGroup>
          </div>

          {/* Date Range */}
          <div>
            <Label className="text-base font-semibold mb-3 block">Date Range</Label>
            <div className="flex gap-3 mb-3">
              <Button variant="outline" size="sm" onClick={() => setQuickDateRange('today')}>Today</Button>
              <Button variant="outline" size="sm" onClick={() => setQuickDateRange('week')}>This Week</Button>
              <Button variant="outline" size="sm" onClick={() => setQuickDateRange('month')}>This Month</Button>
              <Button variant="outline" size="sm" onClick={() => setQuickDateRange('all')}>All Time</Button>
            </div>
            <div className="grid grid-cols-2 gap-4">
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
          </div>

          {/* Data Sources */}
          <div>
            <Label className="text-base font-semibold mb-3 block">Data Sources</Label>
            <div className="grid grid-cols-2 gap-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <Checkbox 
                  checked={selectedData.emails}
                  onCheckedChange={(checked) => setSelectedData(prev => ({ ...prev, emails: !!checked }))}
                />
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-slate-600" />
                  <span className="text-sm font-medium">Email Data</span>
                </div>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <Checkbox 
                  checked={selectedData.tweets}
                  onCheckedChange={(checked) => setSelectedData(prev => ({ ...prev, tweets: !!checked }))}
                />
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-slate-600" />
                  <span className="text-sm font-medium">Twitter Data</span>
                </div>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <Checkbox 
                  checked={selectedData.alerts}
                  onCheckedChange={(checked) => setSelectedData(prev => ({ ...prev, alerts: !!checked }))}
                />
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-slate-600" />
                  <span className="text-sm font-medium">Alert History</span>
                </div>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <Checkbox 
                  checked={selectedData.engagement}
                  onCheckedChange={(checked) => setSelectedData(prev => ({ ...prev, engagement: !!checked }))}
                />
                <div className="flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-slate-600" />
                  <span className="text-sm font-medium">Engagement Metrics</span>
                </div>
              </label>
            </div>
          </div>

          {/* Export Format */}
          <div>
            <Label className="text-base font-semibold mb-3 block">Export Format</Label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { value: 'csv', label: 'CSV', icon: FileSpreadsheet, description: 'Best for spreadsheets' },
                { value: 'json', label: 'JSON', icon: FileJson, description: 'Best for developers' },
                { value: 'pdf', label: 'PDF', icon: FileText, description: 'Best for reports' }
              ].map((format) => {
                const Icon = format.icon
                return (
                  <button
                    key={format.value}
                    onClick={() => setExportFormat(format.value as any)}
                    className={cn(
                      "p-4 rounded-lg border-2 transition-all",
                      exportFormat === format.value 
                        ? "border-slate-900 bg-slate-50" 
                        : "border-slate-200 hover:border-slate-300"
                    )}
                  >
                    <Icon className="w-6 h-6 mb-2 text-slate-700 mx-auto" />
                    <p className="font-medium text-sm">{format.label}</p>
                    <p className="text-xs text-slate-500">{format.description}</p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Export Actions */}
          <div className="flex gap-3 pt-4 border-t">
            <Button 
              className="flex-1 bg-slate-900 hover:bg-slate-800 text-white"
              onClick={handleExport}
              disabled={isExporting}
            >
              {isExporting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Exporting...
                </>
              ) : (
                <>
                  <Download className="w-4 h-4 mr-2" />
                  Export Now
                </>
              )}
            </Button>
            <Button variant="outline">
              <Clock className="w-4 h-4 mr-2" />
              Schedule Report
            </Button>
          </div>

          {/* Export Progress */}
          {isExporting && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">Preparing export...</span>
                <span className="font-medium">{exportProgress}%</span>
              </div>
              <Progress value={exportProgress} className="h-2" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Scheduled Reports */}
      <Card className="border-slate-200">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Scheduled Reports</CardTitle>
              <CardDescription>Automated reports sent to your inbox</CardDescription>
            </div>
            <Button variant="outline">
              <Plus className="w-4 h-4 mr-2" />
              New Schedule
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {mockScheduledReports.map((report) => (
              <div key={report.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <div className="flex items-start gap-4">
                  <div className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center",
                    report.status === 'active' ? "bg-slate-900 text-white" : "bg-slate-300 text-slate-600"
                  )}>
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-medium text-slate-900">{report.name}</h4>
                    <div className="flex items-center gap-4 text-sm text-slate-600 mt-1">
                      <span className="flex items-center gap-1">
                        {getFormatIcon(report.format)}
                        {report.format.toUpperCase()}
                      </span>
                      <span>•</span>
                      <span>{report.frequency}</span>
                      <span>•</span>
                      <span>Next: {format(report.nextRun, 'MMM d, h:mm a')}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <Mail className="w-3 h-3 text-slate-500" />
                      <span className="text-xs text-slate-500">{report.recipients.join(', ')}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={report.status === 'active' ? 'default' : 'secondary'}>
                    {report.status}
                  </Badge>
                  <Button variant="ghost" size="sm">
                    Edit
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Export History */}
      <Card className="border-slate-200">
        <CardHeader>
          <CardTitle>Export History</CardTitle>
          <CardDescription>Recently generated reports and exports</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {mockExportHistory.map((export_) => (
              <div key={export_.id} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-lg transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center">
                    {getFormatIcon(export_.format)}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{export_.name}</p>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span>{format(export_.date, 'MMM d, h:mm a')}</span>
                      <span>•</span>
                      <span>{export_.size}</span>
                      <span>•</span>
                      <span>{export_.records.toLocaleString()} records</span>
                    </div>
                  </div>
                </div>
                <Button variant="outline" size="sm">
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}