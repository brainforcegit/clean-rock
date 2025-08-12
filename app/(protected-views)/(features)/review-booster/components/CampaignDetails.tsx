'use client'

import React, { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowLeft, QrCode, Users, Settings, BarChart3 } from 'lucide-react'
import { QRCodeGenerator } from './QRCodeGenerator'
import { CollectedContacts } from './CollectedContacts'
import CampaignStats from './CampaignStats'
import { AnalyticsCharts } from './AnalyticsCharts'
import { AdvancedAnalytics } from './AdvancedAnalytics'

interface CampaignDetailsProps {
  campaignId: string
  campaignName: string
  businessName: string
  testMode?: boolean
  onBack: () => void
}

export function CampaignDetails({ 
  campaignId, 
  campaignName, 
  businessName,
  testMode = false,
  onBack 
}: CampaignDetailsProps) {
  const [activeTab, setActiveTab] = useState('qr-code')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h2 className="text-2xl font-bold">{campaignName}</h2>
            <p className="text-muted-foreground">{businessName}</p>
          </div>
        </div>
        
      </div>

      {/* Test Mode Banner */}
      {testMode && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="text-orange-400 text-xl">✨</div>
              <div>
                <h3 className="font-semibold text-orange-900 mb-1">Test Mode Campaign</h3>
                <p className="text-sm text-orange-700 mb-2">
                  This is a test campaign to help you explore how Review Booster works. No real emails will be sent.
                </p>
                <div className="text-xs text-orange-600">
                  <div className="font-medium mb-1">What you can do:</div>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Share the QR code or collection URL with test contacts</li>
                    <li>See how the customer experience works</li>
                    <li>View analytics and email queue without sending real emails</li>
                    <li>Upgrade to a paid plan to create real campaigns</li>
                  </ul>
                </div>
              </div>
            </div>
            <Button 
              className="bg-orange-600 hover:bg-orange-700 text-white text-sm px-4 py-2 shrink-0"
              onClick={() => window.location.href = '/upgrade'}
            >
              Upgrade Now
            </Button>
          </div>
        </div>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="qr-code">
            <QrCode className="w-4 h-4 mr-2" />
            QR Code
          </TabsTrigger>
          <TabsTrigger value="contacts">
            <Users className="w-4 h-4 mr-2" />
            Emails
          </TabsTrigger>
          <TabsTrigger value="analytics">
            <BarChart3 className="w-4 h-4 mr-2" />
            Analytics
          </TabsTrigger>
          <TabsTrigger value="advanced">
            <Settings className="w-4 h-4 mr-2" />
            Advanced
          </TabsTrigger>
        </TabsList>

        <TabsContent value="qr-code" className="space-y-6">
          <div className="w-full">
            <QRCodeGenerator 
              campaignId={campaignId} 
              businessName={businessName} 
            />
            {/* <Card>
              <CardHeader>
                <CardTitle>Quick Stats</CardTitle>
                <CardDescription>
                  Real-time collection metrics
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Total Scans</span>
                  <span className="text-2xl font-bold">47</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Contacts Collected</span>
                  <span className="text-2xl font-bold">31</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Conversion Rate</span>
                  <span className="text-2xl font-bold">66</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Reviews Received</span>
                  <span className="text-2xl font-bold">12</span>
                </div>
              </CardContent>
            </Card> */}
          </div>
        </TabsContent>

        <TabsContent value="contacts">
          <CollectedContacts campaignId={campaignId} />
        </TabsContent>

        <TabsContent value="analytics">
          <AnalyticsCharts campaignId={campaignId} />
        </TabsContent>

        <TabsContent value="advanced">
          <AdvancedAnalytics campaignId={campaignId} />
        </TabsContent>

      </Tabs>
    </div>
  )
}