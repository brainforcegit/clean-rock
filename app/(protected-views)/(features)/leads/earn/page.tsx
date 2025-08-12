'use client'

import { Fragment, useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  Users, 
  Copy, 
  Plus, 
  TrendingUp, 
  DollarSign, 
  UserCheck, 
  Calendar,
  ExternalLink,
  Gift,
  Star,
  CheckCircle,
  Info
} from "lucide-react"
import { useToast } from "@/components/hooks/use-toast"
import Link from "next/link"
import { LeadsService } from "@/lib/api/generated"
import type { LeadCredit } from "@/lib/api/generated"

export default function LeadsEarnPage() {
  const { toast } = useToast()
  const [creditBalance, setCreditBalance] = useState<LeadCredit | null>(null)
  const [loadingCredits, setLoadingCredits] = useState(true)
  const [affiliateLink, setAffiliateLink] = useState("")
  const [customEmails, setCustomEmails] = useState("")
  
  // Mock affiliate data - replace with real API calls
  const [affiliateStats, setAffiliateStats] = useState({
    totalReferrals: 0,
    creditsEarned: 0,
    activeReferrals: 0,
    pendingCredits: 0,
    thisMonthEarnings: 0,
    conversionRate: 0
  })

  // Mock recent activity - replace with real API calls
  const [recentActivity, setRecentActivity] = useState([
    { id: 1, type: 'signup', user: 'john@example.com', credits: 50, date: '2024-01-19', status: 'completed' },
    { id: 2, type: 'purchase', user: 'sarah@agency.com', credits: 200, date: '2024-01-18', status: 'completed' },
    { id: 3, type: 'signup', user: 'mike@business.com', credits: 50, date: '2024-01-17', status: 'pending' },
  ])

  // Load credit balance
  useEffect(() => {
    const loadCreditBalance = async () => {
      setLoadingCredits(true)
      try {
        const balance = await LeadsService.getUserLeadCreditBalance()
        setCreditBalance(balance)
      } catch (error: any) {
        console.error('Error loading credit balance:', error)
      } finally {
        setLoadingCredits(false)
      }
    }
    loadCreditBalance()
  }, [])

  // Generate affiliate link
  useEffect(() => {
    // Mock affiliate link generation - replace with real logic
    const userId = "user123" // Get from auth context
    setAffiliateLink(`https://app.localrank.com/leads?ref=${userId}`)
  }, [])

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast({
      title: "Copied!",
      description: "Affiliate link copied to clipboard",
    })
  }

  const handleReferByEmail = () => {
    if (!customEmails.trim()) {
      toast({
        title: "Error",
        description: "Please enter at least one email address",
        variant: "destructive"
      })
      return
    }

    // Mock email sending - replace with real API call
    toast({
      title: "Invites Sent!",
      description: `Referral invites sent to ${customEmails.split(',').length} email(s)`,
    })
    setCustomEmails("")
  }

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto bg-blue-50/30 min-h-screen">
      {/* Header */}
      <div className="space-y-4 mb-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-blue-900">Earn Lead Credits</h1>
            <p className="text-blue-700 mt-1">Refer users and earn credits when they join or upgrade</p>
          </div>
          
          <div className="flex items-center gap-3">
            <Link href="/leads/search">
              <Button variant="outline" size="sm" className="flex items-center gap-2 text-blue-600 border-blue-300 hover:bg-blue-50">
                <Users className="h-4 w-4" />
                Back to Search
              </Button>
            </Link>
            <Link href="/upgrade?tab=leads">
              <Button size="sm" className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white">
                <Plus className="h-4 w-4" />
                Buy More Credits
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Current Balance Card */}
      <div className="mb-8">
        <Card className="bg-gradient-to-br from-blue-900 via-blue-800 to-blue-700 text-white border-0 shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-200 mb-2 text-sm font-medium">Current Balance</p>
                <p className="text-3xl font-bold">
                  {loadingCredits ? 'Loading...' : `${creditBalance?.balance?.toLocaleString() || 0} credits`}
                </p>
                <p className="text-blue-300 text-sm mt-1">
                  Worth ${loadingCredits ? '0' : ((creditBalance?.balance || 0) * 0.005).toFixed(2)}
                </p>
              </div>
              <div className="text-right">
                <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3">
                  <Gift className="h-8 w-8 text-white" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card className="border-blue-200 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">Total Referrals</p>
                <p className="text-2xl font-bold text-blue-900">{affiliateStats.totalReferrals}</p>
              </div>
              <div className="bg-blue-100 rounded-lg p-2">
                <Users className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-blue-200 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">Credits Earned</p>
                <p className="text-2xl font-bold text-blue-900">+{affiliateStats.creditsEarned}</p>
              </div>
              <div className="bg-blue-100 rounded-lg p-2">
                <TrendingUp className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-blue-200 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">Active Referrals</p>
                <p className="text-2xl font-bold text-blue-900">{affiliateStats.activeReferrals}</p>
              </div>
              <div className="bg-blue-100 rounded-lg p-2">
                <UserCheck className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-blue-200 shadow-sm hover:shadow-md transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">This Month</p>
                <p className="text-2xl font-bold text-blue-900">+{affiliateStats.thisMonthEarnings}</p>
              </div>
              <div className="bg-blue-100 rounded-lg p-2">
                <Calendar className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column */}
        <div className="space-y-6">
          {/* How It Works */}
          <Card className="border-blue-200 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-blue-900">
                <div className="bg-blue-100 rounded-lg p-1.5">
                  <Star className="h-4 w-4 text-blue-600" />
                </div>
                How to Earn Credits
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-semibold flex-shrink-0 mt-0.5">1</div>
                  <div>
                    <p className="font-medium text-blue-900">Share your affiliate link</p>
                    <p className="text-sm text-blue-700 mt-1">Send your unique link to potential users</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-semibold flex-shrink-0 mt-0.5">2</div>
                  <div>
                    <p className="font-medium text-blue-900">They sign up & use leads</p>
                    <p className="text-sm text-blue-700 mt-1">New users create accounts and start using lead search</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center text-sm font-semibold flex-shrink-0 mt-0.5">3</div>
                  <div>
                    <p className="font-medium text-blue-900">You earn credits automatically</p>
                    <p className="text-sm text-blue-700 mt-1">Get credits for signups, purchases, and ongoing activity</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Affiliate Link */}
          <Card className="border-blue-200 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-blue-900">Your Affiliate Link</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input 
                  value={affiliateLink} 
                  readOnly 
                  className="font-mono text-sm bg-blue-50 border-blue-300"
                />
                <Button 
                  onClick={() => copyToClipboard(affiliateLink)}
                  size="sm"
                  variant="outline"
                  className="border-blue-300 hover:bg-blue-50"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex gap-2">
                <Button 
                  onClick={() => window.open(`https://twitter.com/intent/tweet?text=Check out LocalRank for lead generation! ${affiliateLink}`, '_blank')}
                  size="sm" 
                  variant="outline"
                  className="flex-1 border-blue-300 hover:bg-blue-50"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Share on Twitter
                </Button>
                <Button 
                  onClick={() => window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(affiliateLink)}`, '_blank')}
                  size="sm" 
                  variant="outline"
                  className="flex-1 border-blue-300 hover:bg-blue-50"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Share on LinkedIn
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Refer by Email */}
          <Card className="border-blue-200 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-blue-900">Refer by Email</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="emails" className="text-blue-800 font-medium">Email Addresses</Label>
                <Input
                  id="emails"
                  placeholder="Enter emails separated by commas"
                  value={customEmails}
                  onChange={(e) => setCustomEmails(e.target.value)}
                  className="mt-2 border-blue-300 focus:border-blue-500"
                />
                <p className="text-xs text-blue-600 mt-1">
                  Separate multiple emails with commas
                </p>
              </div>
              <Button onClick={handleReferByEmail} className="w-full bg-blue-600 hover:bg-blue-700 text-white">
                Send Referral Invites
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Earning Rates */}
          <Card className="border-blue-200 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-blue-900">Earning Rates</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-200 rounded-full p-1">
                      <CheckCircle className="h-4 w-4 text-blue-600" />
                    </div>
                    <span className="font-medium text-blue-900">User Signs Up</span>
                  </div>
                  <Badge variant="secondary" className="bg-blue-600 text-white hover:bg-blue-700">
                    +50 credits
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-200 rounded-full p-1">
                      <CheckCircle className="h-4 w-4 text-blue-600" />
                    </div>
                    <span className="font-medium text-blue-900">First Lead Search</span>
                  </div>
                  <Badge variant="secondary" className="bg-blue-600 text-white hover:bg-blue-700">
                    +100 credits
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-200 rounded-full p-1">
                      <CheckCircle className="h-4 w-4 text-blue-600" />
                    </div>
                    <span className="font-medium text-blue-900">Upgrades to Paid Plan</span>
                  </div>
                  <Badge variant="secondary" className="bg-blue-600 text-white hover:bg-blue-700">
                    +500 credits
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-200 rounded-full p-1">
                      <CheckCircle className="h-4 w-4 text-blue-600" />
                    </div>
                    <span className="font-medium text-blue-900">Monthly Renewal</span>
                  </div>
                  <Badge variant="secondary" className="bg-blue-600 text-white hover:bg-blue-700">
                    +10% of credits
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card className="border-blue-200 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-blue-900">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentActivity.length === 0 ? (
                  <p className="text-blue-600 text-center py-8 text-sm">No recent activity</p>
                ) : (
                  recentActivity.map((activity) => (
                    <div key={activity.id} className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <div>
                        <p className="font-medium text-sm text-blue-900">
                          {activity.type === 'signup' ? 'New Signup' : 'Plan Purchase'}
                        </p>
                        <p className="text-xs text-blue-700">{activity.user}</p>
                        <p className="text-xs text-blue-600 mt-1">{activity.date}</p>
                      </div>
                      <div className="text-right">
                        <Badge 
                          variant="secondary"
                          className={activity.status === 'completed' 
                            ? 'bg-blue-600 text-white hover:bg-blue-700' 
                            : 'bg-blue-300 text-blue-800'
                          }
                        >
                          +{activity.credits}
                        </Badge>
                        <p className="text-xs text-blue-600 mt-1 capitalize">{activity.status}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Terms */}
          <Card className="border-blue-200 shadow-sm">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-2 text-blue-900">
                <div className="bg-blue-100 rounded-lg p-1.5">
                  <Info className="h-4 w-4 text-blue-600" />
                </div>
                Program Terms
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm text-blue-700 leading-relaxed">
                <p>• Credits are awarded when referred users complete qualifying actions</p>
                <p>• Credits have no expiration date</p>
                <p>• 1 credit = approximately $0.005 in lead search value</p>
                <p>• Abuse of the referral system may result in credit forfeiture</p>
                <p>• LocalRank reserves the right to modify terms at any time</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
} 