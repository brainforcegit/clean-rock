'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Calculator, TrendingUp, Play, Info } from "lucide-react"
import Link from "next/link"
import { useAnalytics } from '@/hooks/use-analytics'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

// Static array to prevent recreation on every render
const IMPROVEMENT_SCENARIOS = ['conservative', 'moderate', 'optimistic'] as const

interface ROICalculatorProps {
  typeToggle: 'growth' | 'ranktracker'
}

export default function ROICalculator({ typeToggle }: ROICalculatorProps) {
  const analytics = useAnalytics()
  const pricingSectionRef = useRef<HTMLElement | null>(null)
  const [monthlyRevenue, setMonthlyRevenue] = useState<string>('10000')
  const [localSearchPercentage, setLocalSearchPercentage] = useState<string>('30')
  const [currentRanking, setCurrentRanking] = useState<'not-ranking' | '11-20' | '4-10' | '1-3'>('not-ranking')
  const [improvementScenario, setImprovementScenario] = useState<'conservative' | 'moderate' | 'optimistic'>('moderate')

  // Track when calculator is first viewed
  useEffect(() => {
    analytics.track('roi_calculator_viewed', {
      type: typeToggle
    })
  }, [typeToggle, analytics])

  // Setup pricing section ref
  useEffect(() => {
    pricingSectionRef.current = document.getElementById('pricing-section') || document.querySelector('[data-pricing]')
  }, [])

  // More realistic improvement percentages based on current ranking
  const getImprovementPercentage = () => {
    const baseRates = {
      'not-ranking': { conservative: 0.15, moderate: 0.25, optimistic: 0.35 },
      '11-20': { conservative: 0.10, moderate: 0.20, optimistic: 0.30 },
      '4-10': { conservative: 0.08, moderate: 0.15, optimistic: 0.20 },
      '1-3': { conservative: 0.05, moderate: 0.10, optimistic: 0.15 }
    }
    
    return baseRates[currentRanking][improvementScenario]
  }

  // Memoized ROI calculation to prevent unnecessary re-calculations
  const roi = useMemo(() => {
    const revenue = parseFloat(monthlyRevenue) || 0
    const localPercent = parseFloat(localSearchPercentage) || 0
    
    const currentLocalRevenue = revenue * (localPercent / 100)
    const improvementRate = getImprovementPercentage()
    const improvedLocalRevenue = currentLocalRevenue * (1 + improvementRate)
    const monthlyIncrease = improvedLocalRevenue - currentLocalRevenue
    const annualIncrease = monthlyIncrease * 12
    
    return {
      monthlyIncrease: Math.round(monthlyIncrease),
      annualIncrease: Math.round(annualIncrease),
      currentLocalRevenue: Math.round(currentLocalRevenue),
      improvementPercentage: Math.round(improvementRate * 100)
    }
  }, [monthlyRevenue, localSearchPercentage, currentRanking, improvementScenario])

  return (
    <div className="w-full max-w-4xl mx-auto mb-16">
      <Card className="border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-white">
        <CardHeader className="text-center pb-4">
          <div className="flex items-center justify-center mb-2">
            <Calculator className="h-8 w-8 text-blue-600 mr-2" />
            <CardTitle className="text-2xl font-bold text-gray-900">
              {typeToggle === 'growth' ? 'Citations ROI Calculator' : 'Rank Tracking ROI Calculator'}
            </CardTitle>
          </div>
          <p className="text-gray-600">
            {typeToggle === 'growth' 
              ? 'See how much more revenue you could generate with better local rankings from one-click citations'
              : 'See how much more revenue you could generate from improved rank tracking and monitoring'
            }
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="monthly-revenue" className="text-sm font-medium text-gray-700">
                  Current Monthly Revenue
                </Label>
                <div className="relative mt-1">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">$</span>
                  <Input
                    id="monthly-revenue"
                    type="number"
                    value={monthlyRevenue}
                    onChange={(e) => {
                      setMonthlyRevenue(e.target.value)
                      analytics.track('roi_calculator_revenue_changed', {
                        type: typeToggle,
                        new_value: e.target.value
                      })
                    }}
                    className="pl-8"
                    placeholder="10000"
                  />
                </div>
              </div>
              
              <div>
                <Label htmlFor="local-search-percentage" className="text-sm font-medium text-gray-700">
                  % Revenue from Local Search
                </Label>
                <div className="relative mt-1">
                  <Input
                    id="local-search-percentage"
                    type="number"
                    value={localSearchPercentage}
                    onChange={(e) => {
                      setLocalSearchPercentage(e.target.value)
                      analytics.track('roi_calculator_percentage_changed', {
                        type: typeToggle,
                        new_value: e.target.value
                      })
                    }}
                    className="pr-8"
                    placeholder="30"
                    min="0"
                    max="100"
                  />
                  <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500">%</span>
                </div>
              </div>

              <div>
                <Label htmlFor="current-ranking" className="text-sm font-medium text-gray-700 flex items-center gap-1">
                  Current Google Maps Ranking
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger>
                        <Info className="h-3 w-3 text-gray-400" />
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Your typical ranking position for main keywords</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </Label>
                <Select value={currentRanking} onValueChange={(value) => {
                  // Type-safe value validation
                  if (value === 'not-ranking' || value === '11-20' || value === '4-10' || value === '1-3') {
                    setCurrentRanking(value)
                    analytics.track('roi_calculator_ranking_changed', {
                      type: typeToggle,
                      new_ranking: value
                    })
                  }
                }}>
                  <SelectTrigger id="current-ranking" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="not-ranking">Not ranking (20+)</SelectItem>
                    <SelectItem value="11-20">Positions 11-20</SelectItem>
                    <SelectItem value="4-10">Positions 4-10</SelectItem>
                    <SelectItem value="1-3">Top 3 positions</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-700">
                  Improvement Scenario
                </Label>
                <div className="flex gap-2 mt-1">
                  {IMPROVEMENT_SCENARIOS.map((scenario) => (
                    <Button
                      key={scenario}
                      variant={improvementScenario === scenario ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => {
                        setImprovementScenario(scenario)
                        analytics.track('roi_calculator_scenario_changed', {
                          type: typeToggle,
                          scenario: scenario
                        })
                      }}
                      className="capitalize flex-1"
                    >
                      {scenario}
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <TrendingUp className="h-5 w-5 text-green-600 mr-2" />
                Potential Revenue Increase
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Current local revenue:</span>
                  <span className="font-medium">${roi.currentLocalRevenue.toLocaleString()}/mo</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Improvement rate:</span>
                  <span className="font-medium text-blue-600">{roi.improvementPercentage}%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Additional monthly revenue:</span>
                  <span className="font-bold text-green-600">+${roi.monthlyIncrease.toLocaleString()}/mo</span>
                </div>
                <div className="border-t pt-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-700">Annual increase:</span>
                    <span className="text-xl font-bold text-green-600">+${roi.annualIncrease.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="text-center pt-4 border-t border-gray-200">
            <div className="bg-blue-50 rounded-lg p-3 mb-4">
              <p className="text-sm text-gray-700">
                <span className="font-medium">Results vary by industry and competition.</span> Based on actual client data showing {' '}
                {improvementScenario === 'conservative' ? '5-15%' : improvementScenario === 'moderate' ? '10-25%' : '15-35%'} 
                {' '}improvement in rankings when {currentRanking === 'not-ranking' ? 'not previously ranking' : `starting from positions ${currentRanking}`}.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link 
                href={typeToggle === 'growth' ? '/citations/overview' : '/scan/overview'}
                onClick={() => {
                  analytics.track('roi_calculator_cta_clicked', {
                    type: typeToggle,
                    button: 'try_free',
                    calculated_roi: roi.annualIncrease,
                    scenario: improvementScenario,
                    ranking: currentRanking
                  })
                }}
              >
                <Button 
                  variant="outline" 
                  size="lg" 
                  className="text-lg px-8 py-3"
                >
                  {typeToggle === 'growth' ? 'Try Citations (Free)' : 'Try Rank Tracker (Free)'}
                </Button>
              </Link>
              <Button 
                size="lg" 
                className="text-lg px-8 py-3"
                onClick={() => {
                  analytics.track('roi_calculator_cta_clicked', {
                    type: typeToggle,
                    button: 'upgrade_now',
                    calculated_roi: roi.annualIncrease,
                    scenario: improvementScenario,
                    ranking: currentRanking
                  })
                  // Use ref-based scrolling instead of direct DOM manipulation
                  if (pricingSectionRef.current) {
                    pricingSectionRef.current.scrollIntoView({ behavior: 'smooth' });
                  } else {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
              >
                Upgrade Now
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
