'use client'

import { useAuth } from '@/contexts/auth-context'
import { Crown, Check, Sparkles, Bot, BookOpen, Users, MessageSquareText, Target, Settings2, Phone, Rocket, ArrowRight, Star } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { useEffect, useState } from 'react'
import { CurrentSubscriptionResponse, SubscriptionsService } from '@/lib/api'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

// Feature maps from upgrade page
const growthFeaturesMap: Record<string, Array<{title: string, description: string, icon: any}>> = {
  "Growth - Starter": [
    { title: "1 Location Citations", description: "Create 350+ citations for one location", icon: BookOpen },
    { title: "One-click Submissions", description: "Submit to directories instantly", icon: Rocket },
    { title: "Citation Dashboard", description: "Manage all citations in one place", icon: Settings2 },
    { title: "Bulk Edit/Delete", description: "Manage citations efficiently", icon: Target }
  ],
  "Growth - Professional": [
    { title: "Unlimited Locations", description: "Create 350+ citations for unlimited locations", icon: BookOpen },
    { title: "0 free Local Boosts", description: "0 free Local Boosts on LocalRank - Pro", icon: Rocket },
    { title: "GBP AI Autopilot", description: "Automate your Google Business Profile", icon: Bot },
    { title: "Review Booster", description: "Farm 5 star reviews on autopilot", icon: Star },
    { title: "VIP Support", description: "Priority assistance when you need it", icon: Phone },
    { title: "Private Onboarding", description: "1 hour personal setup session", icon: MessageSquareText },
    { title: "Coming Soon: CTR Campaigns", description: "Limited organic CTR campaigns", icon: Target },
    { title: "Coming Soon: LocalAgent", description: "AI email agent for outreach", icon: Bot }
  ],
  "Growth - Enterprise": [
    { title: "Unlimited Everything", description: "All locations, citations, and features", icon: Crown },
    { title: "Unlimited Local Boosts", description: "Literally unlimited boosts for all businesses", icon: Rocket },
    { title: "All Professional Features", description: "Everything in Professional, plus more", icon: Sparkles },
    { title: "Coming Soon: Unlimited CTR", description: "Unlimited organic CTR campaigns", icon: Target },
    { title: "Enterprise Support", description: "Dedicated account management", icon: Phone }
  ]
}

const rankTrackerFeaturesMap: Record<string, Array<{title: string, description: string, icon: any}>> = {
  "Starter": [
    { title: "10,000 Monthly Credits", description: "Track rankings across locations", icon: Target },
    { title: "Unlimited Keywords", description: "Track as many keywords as you need", icon: BookOpen }
  ],
  "Business": [
    { title: "50,000 Monthly Credits", description: "Credits rollover monthly", icon: Target },
    { title: "Unlimited Keywords", description: "Track all your important keywords", icon: BookOpen },
    { title: "Unlimited Map Scans", description: "Within credit limits", icon: Rocket },
    { title: "Automated Scans", description: "Schedule scans to run automatically", icon: Bot },
    { title: "Share URLs", description: "Interactive dynamic share links", icon: Users },
    { title: "VIP Support", description: "Priority assistance", icon: Phone },
    { title: "Private Onboarding", description: "1 hour setup session", icon: MessageSquareText }
  ],
  "Baller": [
    { title: "150,000 Monthly Credits", description: "Credits rollover monthly", icon: Target },
    { title: "All Business Features", description: "Everything in Business plan", icon: Sparkles },
    { title: "White Label Reports", description: "Custom branded reporting", icon: Settings2 },
    { title: "Bulk Keyword Search", description: "Search multiple keywords at once", icon: BookOpen },
    { title: "Service Area Scans", description: "Track service area businesses", icon: Rocket }
  ]
}

export default function ProPerksPage() {
  const { user } = useAuth()
  const [subscriptionData, setSubscriptionData] = useState<CurrentSubscriptionResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchSubscriptions = async () => {
      try {
        const data = await SubscriptionsService.currentSubscription()
        setSubscriptionData(data)
      } catch (error) {
        console.error('Error fetching subscriptions:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchSubscriptions()
  }, [])

  // Determine user's current plans
  const growthPlan = subscriptionData?.citations?.current_plan || 'FREE'
  const rankTrackerPlan = subscriptionData?.ranktracker?.current_plan || 'FREE'

  // Get features based on plans
  const getGrowthFeatures = () => {
    // Find matching plan in features map
    const plans = Object.keys(growthFeaturesMap)
    const matchingPlan = plans.find(plan => 
      growthPlan.toLowerCase().includes(plan.toLowerCase().replace('Growth - ', ''))
    )
    return matchingPlan ? growthFeaturesMap[matchingPlan] : []
  }

  const getRankTrackerFeatures = () => {
    // Find matching plan in features map
    const plans = Object.keys(rankTrackerFeaturesMap)
    const matchingPlan = plans.find(plan => 
      rankTrackerPlan.toLowerCase().includes(plan.toLowerCase())
    )
    return matchingPlan ? rankTrackerFeaturesMap[matchingPlan] : []
  }

  const growthFeatures = getGrowthFeatures()
  const rankTrackerFeatures = getRankTrackerFeatures()
  const hasAnyPlan = growthPlan !== 'FREE' || rankTrackerPlan !== 'FREE'

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="mb-4 size-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent mx-auto"></div>
          <p className="text-gray-600 text-sm">Loading your perks...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Header */}
      <div className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-purple-500 to-blue-600 rounded-xl">
                <Crown className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Your Pro Perks</h1>
                <p className="text-sm text-gray-600">Exclusive benefits for LocalRank members</p>
              </div>
            </div>
            <Link href="/upgrade">
              <Button variant="outline" className="gap-2">
                Upgrade Plan
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-8">
        {!hasAnyPlan ? (
          // No plan state
          <Card className="text-center py-16 px-8">
            <div className="max-w-md mx-auto">
              <div className="mb-6 inline-flex p-4 bg-gray-100 rounded-full">
                <Sparkles className="h-12 w-12 text-gray-400" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-3">
                Unlock Exclusive Pro Perks
              </h2>
              <p className="text-gray-600 mb-8">
                Upgrade to a premium plan to access powerful features that help you dominate local search rankings.
              </p>
              <Link href="/upgrade">
                <Button size="lg" className="gap-2">
                  View Plans
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="space-y-8">
            {/* Active Plans Summary */}
            <div className="grid md:grid-cols-2 gap-4 max-w-4xl">
              {growthPlan !== 'FREE' && (
                <Card className="border border-gray-200">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Growth Plan</CardTitle>
                      <Badge variant="secondary">
                        {growthPlan}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600">
                      {growthFeatures.length} exclusive perks unlocked
                    </p>
                  </CardContent>
                </Card>
              )}
              
              {rankTrackerPlan !== 'FREE' && (
                <Card className="border border-gray-200">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Rank Tracker Plan</CardTitle>
                      <Badge variant="secondary">
                        {rankTrackerPlan}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600">
                      {rankTrackerFeatures.length} exclusive perks unlocked
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Growth Perks */}
            {growthFeatures.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <BookOpen className="h-5 w-5 text-blue-600" />
                  <h2 className="text-xl font-semibold text-gray-900">Growth Perks</h2>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl">
                  {growthFeatures.map((feature, index) => (
                    <Card key={index} className="group hover:shadow-lg transition-all duration-300 border-gray-100 hover:border-blue-200">
                      <CardContent className="p-6">
                        <div className="flex items-start gap-4">
                          <div className="p-2 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg group-hover:from-blue-100 group-hover:to-blue-200 transition-colors">
                            <feature.icon className="h-5 w-5 text-blue-600" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900 mb-1">{feature.title}</h3>
                            <p className="text-sm text-gray-600">{feature.description}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Rank Tracker Perks */}
            {rankTrackerFeatures.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <Target className="h-5 w-5 text-green-600" />
                  <h2 className="text-xl font-semibold text-gray-900">Rank Tracker Perks</h2>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl">
                  {rankTrackerFeatures.map((feature, index) => (
                    <Card key={index} className="group hover:shadow-lg transition-all duration-300 border-gray-100 hover:border-green-200">
                      <CardContent className="p-6">
                        <div className="flex items-start gap-4">
                          <div className="p-2 bg-gradient-to-br from-green-50 to-green-100 rounded-lg group-hover:from-green-100 group-hover:to-green-200 transition-colors">
                            <feature.icon className="h-5 w-5 text-green-600" />
                          </div>
                          <div className="flex-1">
                            <h3 className="font-semibold text-gray-900 mb-1">{feature.title}</h3>
                            <p className="text-sm text-gray-600">{feature.description}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* What You Get Section */}
            <div className="mt-12 max-w-4xl">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">What You Get With Your Plan</h2>
              
              {/* Growth Plan Details */}
              {growthPlan !== 'FREE' && (
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-blue-600" />
                    {growthPlan} - Growth Plan Benefits
                  </h3>
                  <Card className="border border-gray-200">
                    <CardContent className="p-6">
                      <ul className="space-y-3">
                        {growthPlan.toLowerCase().includes('starter') && (
                          <>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">1 Location: Create 350+ citations for only one location</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">One-click directory submissions</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Simple citation management dashboard</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Bulk edit/delete citations</span>
                            </li>
                          </>
                        )}
                        {growthPlan.toLowerCase().includes('professional') && (
                          <>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Unlimited Locations: Create 350+ citations for unlimited locations</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">0 free Local Boosts on LocalRank - Pro</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Google Business Profile (GBP) AI Autopilot</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Review Booster - Farm 5 star reviews on autopilot</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">VIP Support</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">1H Private Onboarding</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Rocket className="h-5 w-5 text-blue-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">🔜 Limited Organic CTR Campaigns</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Rocket className="h-5 w-5 text-blue-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">🔜 LocalAgent: AI email agent</span>
                            </li>
                          </>
                        )}
                        {growthPlan.toLowerCase().includes('enterprise') && (
                          <>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Unlimited Locations: Create 350+ citations for unlimited locations</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Unlimited Local Boosts (literally unlimited boosts for all your businesses)</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Google Business Profile (GBP) AI Autopilot</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Review Booster - Farm 5 star reviews on autopilot</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">VIP Support</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">1H Private Onboarding</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Rocket className="h-5 w-5 text-blue-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">🔜 Unlimited Organic CTR Campaigns</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Rocket className="h-5 w-5 text-blue-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">🔜 LocalAgent: AI email agent</span>
                            </li>
                          </>
                        )}
                      </ul>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Rank Tracker Plan Details */}
              {rankTrackerPlan !== 'FREE' && (
                <div className="mb-8">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                    <Target className="h-5 w-5 text-green-600" />
                    {rankTrackerPlan} - Rank Tracker Plan Benefits
                  </h3>
                  <Card className="border border-gray-200">
                    <CardContent className="p-6">
                      <ul className="space-y-3">
                        {rankTrackerPlan.toLowerCase().includes('starter') && (
                          <>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">10,000 Monthly Credits (No rollover)</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Unlimited Keyword Tracking</span>
                            </li>
                          </>
                        )}
                        {rankTrackerPlan.toLowerCase().includes('business') && (
                          <>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">50,000 Credits (Unused credits rollover monthly)</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Unlimited Keyword Tracking</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Unlimited Map Scans (within credit limits)</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Scheduled Automated Scans</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Interactive Dynamic Share URLs</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">VIP Support</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">1H Private Onboarding</span>
                            </li>
                          </>
                        )}
                        {rankTrackerPlan.toLowerCase().includes('baller') && (
                          <>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">150,000 Credits (Unused credits rollover monthly)</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Unlimited Keyword Tracking</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Unlimited Map Scans (within credit limits)</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Scheduled Automated Scans</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">White Label Reporting</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Bulk Keyword Search</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">Service Area Business Scans</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">VIP Support</span>
                            </li>
                            <li className="flex items-start gap-3">
                              <Check className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span className="text-gray-700">1H Private Onboarding</span>
                            </li>
                          </>
                        )}
                      </ul>
                      <p className="text-sm text-gray-500 mt-4 italic">*1 pin = 5 credits. Unused credit allotment expires at the end of each billing cycle, except for Business and Baller plans.</p>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Upgrade CTA - Only show if user has at least one plan */}
              {hasAnyPlan && (
                <div className="text-center mt-8">
                  <p className="text-gray-600 mb-4">Want to unlock more features?</p>
                  <Link href="/upgrade">
                    <Button size="lg" className="gap-2">
                      Upgrade Your Plan
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

    </div>
  )
}