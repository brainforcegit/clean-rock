'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Mail, Twitter, Plus, Settings, Trash2, RefreshCw, Shield, CheckCircle2, XCircle, AlertCircle, Globe, FileText } from 'lucide-react'
import { useMonitoringStore } from '../store/monitoringStore'

export function AccountSettings() {
  const [showAddEmail, setShowAddEmail] = useState(false)
  const [showAddTwitter, setShowAddTwitter] = useState(false)
  const [emailInput, setEmailInput] = useState('')
  const [twitterHandle, setTwitterHandle] = useState('')
  
  const { 
    emailAccounts, 
    twitterAccounts, 
    addEmailAccount, 
    addTwitterAccount, 
    removeEmailAccount, 
    removeTwitterAccount,
    toggleAccountStatus 
  } = useMonitoringStore()

  // Mock connected accounts
  const mockEmailAccounts = [
    { id: '1', email: 'team@mycompany.com', provider: 'gmail' as const, isActive: true, lastSync: new Date() },
    { id: '2', email: 'support@mycompany.com', provider: 'outlook' as const, isActive: true, lastSync: new Date(Date.now() - 3600000) },
    { id: '3', email: 'sales@mycompany.com', provider: 'gmail' as const, isActive: false, lastSync: new Date(Date.now() - 86400000) }
  ]

  const mockTwitterAccounts = [
    { id: '1', handle: '@mycompany', isActive: true, lastSync: new Date() },
    { id: '2', handle: '@companyCEO', isActive: true, lastSync: new Date(Date.now() - 1800000) },
    { id: '3', handle: '@companySupport', isActive: false, lastSync: new Date(Date.now() - 7200000) }
  ]

  const handleAddEmail = () => {
    if (emailInput) {
      const provider = emailInput.includes('gmail') ? 'gmail' : emailInput.includes('outlook') ? 'outlook' : 'other'
      addEmailAccount({
        id: Date.now().toString(),
        email: emailInput,
        provider: provider as any,
        isActive: true,
        lastSync: new Date()
      })
      setEmailInput('')
      setShowAddEmail(false)
    }
  }

  const handleAddTwitter = () => {
    if (twitterHandle) {
      addTwitterAccount({
        id: Date.now().toString(),
        handle: twitterHandle.startsWith('@') ? twitterHandle : `@${twitterHandle}`,
        isActive: true,
        lastSync: new Date()
      })
      setTwitterHandle('')
      setShowAddTwitter(false)
    }
  }

  const getProviderIcon = (provider: string) => {
    switch (provider) {
      case 'gmail':
        return <Mail className="w-4 h-4 text-red-500" />
      case 'outlook':
        return <Mail className="w-4 h-4 text-blue-500" />
      default:
        return <Mail className="w-4 h-4 text-slate-500" />
    }
  }

  const getTimeSinceSync = (date: Date) => {
    const minutes = Math.floor((Date.now() - date.getTime()) / 60000)
    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    return `${Math.floor(hours / 24)}d ago`
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Account Settings</h2>
        <p className="text-slate-600">Manage your connected accounts and monitoring preferences</p>
      </div>

      <Tabs defaultValue="accounts" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-8">
          <TabsTrigger value="accounts" className="data-[state=active]:bg-slate-900 data-[state=active]:text-white">
            Connected Accounts
          </TabsTrigger>
          <TabsTrigger value="monitoring" className="data-[state=active]:bg-slate-900 data-[state=active]:text-white">
            Monitoring Config
          </TabsTrigger>
          <TabsTrigger value="privacy" className="data-[state=active]:bg-slate-900 data-[state=active]:text-white">
            Privacy & Data
          </TabsTrigger>
        </TabsList>

        <TabsContent value="accounts" className="space-y-6">
          {/* Email Accounts */}
          <Card className="border-slate-200">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Mail className="w-5 h-5" />
                    Email Accounts
                  </CardTitle>
                  <CardDescription>Connect your email accounts to monitor incoming messages</CardDescription>
                </div>
                <Dialog open={showAddEmail} onOpenChange={setShowAddEmail}>
                  <DialogTrigger asChild>
                    <Button className="bg-slate-900 hover:bg-slate-800 text-white">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Email
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Connect Email Account</DialogTitle>
                      <DialogDescription>
                        Add an email account to monitor. We support Gmail, Outlook, and other providers.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 mt-4">
                      <div>
                        <Label htmlFor="email">Email Address</Label>
                        <Input 
                          id="email"
                          type="email"
                          placeholder="your@email.com"
                          value={emailInput}
                          onChange={(e) => setEmailInput(e.target.value)}
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-4">
                        <Button 
                          variant="outline" 
                          className="h-24 flex flex-col items-center justify-center gap-2 hover:border-red-500"
                          onClick={() => setEmailInput(emailInput || 'example@gmail.com')}
                        >
                          <Mail className="w-8 h-8 text-red-500" />
                          <span className="text-xs">Gmail</span>
                        </Button>
                        <Button 
                          variant="outline" 
                          className="h-24 flex flex-col items-center justify-center gap-2 hover:border-blue-500"
                          onClick={() => setEmailInput(emailInput || 'example@outlook.com')}
                        >
                          <Mail className="w-8 h-8 text-blue-500" />
                          <span className="text-xs">Outlook</span>
                        </Button>
                        <Button 
                          variant="outline" 
                          className="h-24 flex flex-col items-center justify-center gap-2 hover:border-slate-500"
                          onClick={() => setEmailInput(emailInput || 'example@company.com')}
                        >
                          <Globe className="w-8 h-8 text-slate-500" />
                          <span className="text-xs">Other</span>
                        </Button>
                      </div>
                      <Button 
                        onClick={handleAddEmail} 
                        className="w-full bg-slate-900 hover:bg-slate-800 text-white"
                        disabled={!emailInput}
                      >
                        Connect Account
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {mockEmailAccounts.map((account) => (
                <div key={account.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="flex items-center gap-4">
                    {getProviderIcon(account.provider)}
                    <div>
                      <p className="font-medium text-slate-900">{account.email}</p>
                      <p className="text-sm text-slate-500">Last synced {getTimeSinceSync(account.lastSync)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <Switch 
                      checked={account.isActive}
                      onCheckedChange={() => toggleAccountStatus('email', account.id)}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-slate-500 hover:text-slate-700"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-500 hover:text-red-700"
                      onClick={() => removeEmailAccount(account.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Twitter Accounts */}
          <Card className="border-slate-200">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Twitter className="w-5 h-5" />
                    Twitter/X Accounts
                  </CardTitle>
                  <CardDescription>Connect your Twitter accounts to monitor tweets and mentions</CardDescription>
                </div>
                <Dialog open={showAddTwitter} onOpenChange={setShowAddTwitter}>
                  <DialogTrigger asChild>
                    <Button className="bg-slate-900 hover:bg-slate-800 text-white">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Account
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Connect Twitter/X Account</DialogTitle>
                      <DialogDescription>
                        Add a Twitter handle to monitor tweets, mentions, and engagement.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 mt-4">
                      <div>
                        <Label htmlFor="twitter">Twitter Handle</Label>
                        <Input 
                          id="twitter"
                          placeholder="@username"
                          value={twitterHandle}
                          onChange={(e) => setTwitterHandle(e.target.value)}
                        />
                      </div>
                      <Button 
                        onClick={handleAddTwitter} 
                        className="w-full bg-slate-900 hover:bg-slate-800 text-white"
                        disabled={!twitterHandle}
                      >
                        <Twitter className="w-4 h-4 mr-2" />
                        Connect with Twitter
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {mockTwitterAccounts.map((account) => (
                <div key={account.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="flex items-center gap-4">
                    <Twitter className="w-4 h-4 text-blue-400" />
                    <div>
                      <p className="font-medium text-slate-900">{account.handle}</p>
                      <p className="text-sm text-slate-500">Last synced {getTimeSinceSync(account.lastSync)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <Switch 
                      checked={account.isActive}
                      onCheckedChange={() => toggleAccountStatus('twitter', account.id)}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-slate-500 hover:text-slate-700"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-500 hover:text-red-700"
                      onClick={() => removeTwitterAccount(account.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="monitoring" className="space-y-6">
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle>Monitoring Configuration</CardTitle>
              <CardDescription>Configure how and what to monitor across your accounts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label className="text-base font-semibold mb-4 block">Keywords to Monitor</Label>
                <div className="flex gap-2 mb-3">
                  <Input placeholder="Add keyword..." className="flex-1" />
                  <Button className="bg-slate-900 hover:bg-slate-800 text-white">Add</Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {['urgent', 'payment', 'invoice', 'complaint', 'refund', 'cancel'].map((keyword) => (
                    <Badge key={keyword} variant="secondary" className="px-3 py-1">
                      {keyword}
                      <button className="ml-2 text-slate-500 hover:text-slate-700 transition-transform duration-150 active:scale-[0.98]">×</button>
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-base font-semibold mb-4 block">Monitoring Frequency</Label>
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { value: 5, label: '5 min' },
                    { value: 15, label: '15 min' },
                    { value: 30, label: '30 min' },
                    { value: 60, label: '1 hour' }
                  ].map((option) => (
                    <Button 
                      key={option.value} 
                      variant="outline" 
                      className="data-[active=true]:bg-slate-900 data-[active=true]:text-white"
                      data-active={false}
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div>
                <Label className="text-base font-semibold mb-4 block">Excluded Keywords</Label>
                <div className="flex gap-2 mb-3">
                  <Input placeholder="Add excluded keyword..." className="flex-1" />
                  <Button variant="outline">Add</Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {['newsletter', 'unsubscribe', 'promotion'].map((keyword) => (
                    <Badge key={keyword} variant="outline" className="px-3 py-1">
                      {keyword}
                      <button className="ml-2 text-slate-500 hover:text-slate-700 transition-transform duration-150 active:scale-[0.98]">×</button>
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="privacy" className="space-y-6">
          <Card className="border-slate-200">
            <CardHeader>
              <CardTitle>Privacy & Data Settings</CardTitle>
              <CardDescription>Control how your data is stored and processed</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Data Retention</p>
                    <p className="text-sm text-slate-500">Keep monitored data for 30 days</p>
                  </div>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Auto-delete old data</p>
                    <p className="text-sm text-slate-500">Remove data older than retention period</p>
                  </div>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Encryption at rest</p>
                    <p className="text-sm text-slate-500">Encrypt all stored monitoring data</p>
                  </div>
                  <Badge className="bg-emerald-100 text-emerald-700">
                    <Shield className="w-3 h-3 mr-1" />
                    Active
                  </Badge>
                </div>
              </div>

              <div className="pt-6 border-t">
                <h4 className="font-semibold mb-4">Data Export</h4>
                <div className="space-y-3">
                  <Button variant="outline" className="w-full justify-start">
                    <FileText className="w-4 h-4 mr-2" />
                    Export all monitoring data
                  </Button>
                  <Button variant="outline" className="w-full justify-start text-red-600 hover:text-red-700">
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete all monitoring data
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}