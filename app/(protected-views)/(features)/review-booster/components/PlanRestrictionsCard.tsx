'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Loader2, Crown, AlertTriangle, CheckCircle, Zap, Star } from 'lucide-react'
import Link from 'next/link'
import PaywallAlert from './PaywallAlert'

interface PlanRestrictionsCardProps {
  className?: string
}

// Mock data - this would typically come from a subscription API
const getMockPlanData = () => ({
  planType: 'FREE', // 'FREE', 'UNLIMITED', 'ENTERPRISE'
  emailLimits: {
    dailyLimit: 10,
    monthlyLimit: 500,
    dailyUsed: 3,
    monthlyUsed: 67
  },
  features: {
    canUseReviewBooster: false,
    canSendEmails: false,
    maxCampaigns: 1,
    campaignsUsed: 0
  },
  nextResetDate: new Date(Date.now() + 24 * 60 * 60 * 1000) // Tomorrow
})

export function PlanRestrictionsCard({ className }: PlanRestrictionsCardProps) {
  const [planData, setPlanData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Simulate API call
    const timer = setTimeout(() => {
      setPlanData(getMockPlanData())
      setLoading(false)
    }, 1000)

    return () => clearTimeout(timer)
  }, [])

  if (loading) {
    return (
      <Card className={className}>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin mr-2" />
            Loading plan information...
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!planData) {
    return null
  }

  const getPlanBadge = (planType: string) => {
    switch (planType) {
      case 'FREE':
        return <Badge variant="outline">Free Plan</Badge>
      case 'UNLIMITED':
        return <Badge variant="default" className="bg-blue-600"><Crown className="w-3 h-3 mr-1" />Unlimited</Badge>
      case 'ENTERPRISE':
        return <Badge variant="default" className="bg-purple-600"><Zap className="w-3 h-3 mr-1" />Enterprise</Badge>
      default:
        return <Badge variant="outline">{planType}</Badge>
    }
  }

  const dailyPercentage = (planData.emailLimits.dailyUsed / planData.emailLimits.dailyLimit) * 100
  const monthlyPercentage = (planData.emailLimits.monthlyUsed / planData.emailLimits.monthlyLimit) * 100

  const canUseReviewBooster = planData.features.canUseReviewBooster
  const isNearDailyLimit = dailyPercentage > 80
  const isNearMonthlyLimit = monthlyPercentage > 80

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Plan & Usage</CardTitle>
          {getPlanBadge(planData.planType)}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Plan Status */}
        {!canUseReviewBooster && (
          <PaywallAlert />
        )}

        {canUseReviewBooster && (
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              Review Booster is active on your {planData.planType.toLowerCase()} plan
            </AlertDescription>
          </Alert>
        )}

        {/* Email Limits */}
        {canUseReviewBooster && (
          <div className="space-y-4">
            <h4 className="font-medium">Email Limits</h4>
            
            {/* Daily Limit */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Daily Emails</span>
                <span className={isNearDailyLimit ? 'text-red-600 font-medium' : ''}>
                  {planData.emailLimits.dailyUsed} / {planData.emailLimits.dailyLimit}
                </span>
              </div>
              <Progress 
                value={dailyPercentage} 
                className={`h-2 ${isNearDailyLimit ? 'bg-red-100' : ''}`}
              />
              {isNearDailyLimit && (
                <p className="text-xs text-red-600">
                  Daily limit almost reached. Resets at midnight.
                </p>
              )}
            </div>

            {/* Monthly Limit */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span>Monthly Emails</span>
                <span className={isNearMonthlyLimit ? 'text-red-600 font-medium' : ''}>
                  {planData.emailLimits.monthlyUsed} / {planData.emailLimits.monthlyLimit}
                </span>
              </div>
              <Progress 
                value={monthlyPercentage} 
                className={`h-2 ${isNearMonthlyLimit ? 'bg-red-100' : ''}`}
              />
              {isNearMonthlyLimit && (
                <p className="text-xs text-red-600">
                  Monthly limit almost reached. Consider upgrading.
                </p>
              )}
            </div>

            <div className="text-xs text-muted-foreground">
              Daily limit resets at midnight. Monthly limit resets on the 1st.
            </div>
          </div>
        )}

        {/* Campaign Limits */}
        <div className="space-y-2">
          <h4 className="font-medium">Campaign Limits</h4>
          <div className="flex items-center justify-between text-sm">
            <span>Active Campaigns</span>
            <span>
              {planData.features.campaignsUsed} / {planData.features.maxCampaigns}
            </span>
          </div>
          <Progress 
            value={(planData.features.campaignsUsed / planData.features.maxCampaigns) * 100} 
            className="h-2"
          />
        </div>

        {/* Upgrade CTA */}
        {planData.planType === 'FREE' && (
          <div className="pt-4 border-t">
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
              <h4 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <Zap className="w-4 h-4 text-blue-600" />
                Supercharge Your Reviews
              </h4>
              <p className="text-sm text-gray-600 mb-3">
                Upgrade to unlock unlimited campaigns, advanced analytics, and premium features.
              </p>
              <Button asChild className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg transition-all duration-200">
                <Link href="/upgrade">
                  <Crown className="w-4 h-4 mr-2" />
                  Upgrade Plan
                </Link>
              </Button>
            </div>
          </div>
        )}

        {/* Feature List */}
        {canUseReviewBooster && (
          <div className="pt-4 border-t">
            <h4 className="font-medium mb-2">Plan Features</h4>
            <div className="space-y-1 text-sm">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3 h-3 text-green-600" />
                Email campaigns
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3 h-3 text-green-600" />
                SMS reminders
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3 h-3 text-green-600" />
                Advanced analytics
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3 h-3 text-green-600" />
                QR code generation
              </div>
              {planData.planType === 'ENTERPRISE' && (
                <>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-3 h-3 text-green-600" />
                    White-label options
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-3 h-3 text-green-600" />
                    Priority support
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
