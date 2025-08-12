'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Plus, Search, Globe, Shield, BarChart3, Brain, TrendingUp, Eye, Target } from 'lucide-react'

interface CompetitorSetupProps {
  onClose: () => void
}

export function CompetitorSetup({ onClose }: CompetitorSetupProps) {
  const [domain, setDomain] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsAnalyzing(true)
    
    // Simulate API call
    setTimeout(() => {
      setIsAnalyzing(false)
      onClose()
    }, 2000)
  }

  const existingCompetitors = [
    { name: 'Competitor A', domain: 'competitora.com', status: 'Active', signals: 234 },
    { name: 'Competitor B', domain: 'competitorb.com', status: 'Active', signals: 189 },
    { name: 'Competitor C', domain: 'competitorc.com', status: 'Monitoring', signals: 156 }
  ]

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-white border-0 shadow-2xl">
        {/* Premium Background Effects */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/30 via-white to-purple-50/30 pointer-events-none"></div>
        <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-500/10 to-purple-500/10 rounded-bl-full pointer-events-none"></div>
        
        <div className="relative">
          <DialogHeader className="text-center pb-6 border-b border-slate-100">
            <div className="mx-auto w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center mb-4 shadow-xl">
              <Target className="w-8 h-8 text-white" />
            </div>
            <DialogTitle className="text-2xl font-bold text-slate-900 mb-2">
              Competitive Intelligence Setup
            </DialogTitle>
            <DialogDescription className="text-slate-600 text-lg">
              Add competitors to your enterprise-grade intelligence network
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 py-8">
            {/* Add New Competitor */}
            <div className="space-y-6">
              <Card className="border-0 shadow-lg bg-gradient-to-br from-white to-slate-50/50">
                <CardHeader>
                  <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Plus className="w-5 h-5 text-blue-500" />
                    Add New Competitor
                  </CardTitle>
                  <CardDescription>
                    Enter competitor domain to begin comprehensive analysis
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="domain" className="text-sm font-semibold text-slate-700">
                        Competitor Website
                      </Label>
                      <div className="relative">
                        <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                          id="domain"
                          type="url"
                          placeholder="https://competitor.com"
                          value={domain}
                          onChange={(e) => setDomain(e.target.value)}
                          className="pl-10 h-12 border-slate-200 focus:border-blue-500 focus:ring-blue-500/20"
                          required
                        />
                      </div>
                    </div>
                    
                    <Button 
                      type="submit" 
                      disabled={isAnalyzing || !domain}
                      className="w-full h-12 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-200"
                    >
                      {isAnalyzing ? (
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                          Analyzing Intelligence...
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <Search className="w-4 h-4" />
                          Begin Intelligence Gathering
                        </div>
                      )}
                    </Button>
                  </form>
                </CardContent>
              </Card>

              {/* Enterprise Features */}
              <Card className="border-0 shadow-lg bg-white">
                <CardHeader>
                  <CardTitle className="text-lg font-bold text-slate-900">
                    What We'll Monitor
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-lg">
                    <Eye className="w-4 h-4 text-emerald-600" />
                    <div>
                      <p className="text-sm font-medium text-emerald-900">Advertising Campaigns</p>
                      <p className="text-xs text-emerald-700">Track all ad creatives, spend, and targeting</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                    <TrendingUp className="w-4 h-4 text-blue-600" />
                    <div>
                      <p className="text-sm font-medium text-blue-900">Pricing Changes</p>
                      <p className="text-xs text-blue-700">Real-time price monitoring across all plans</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg">
                    <BarChart3 className="w-4 h-4 text-purple-600" />
                    <div>
                      <p className="text-sm font-medium text-purple-900">Feature Updates</p>
                      <p className="text-xs text-purple-700">Product changelog and feature releases</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Current Competitors */}
            <div className="space-y-6">
              <Card className="border-0 shadow-lg bg-white">
                <CardHeader>
                  <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Target className="w-5 h-5 text-slate-600" />
                    Active Intelligence Network
                  </CardTitle>
                  <CardDescription>
                    Currently monitoring {existingCompetitors.length} competitors
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {existingCompetitors.map((competitor, index) => (
                    <div key={index} className="p-4 border border-slate-100 rounded-lg hover:bg-slate-50/50 transition-colors">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-slate-900">{competitor.name}</h4>
                        <Badge className={`${
                          competitor.status === 'Active' 
                            ? 'bg-emerald-100 text-emerald-700' 
                            : 'bg-blue-100 text-blue-700'
                        }`}>
                          {competitor.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-600 mb-2">{competitor.domain}</p>
                      <div className="flex items-center gap-1 text-xs text-slate-500">
                        <BarChart3 className="w-3 h-3" />
                        {competitor.signals} intelligence signals collected
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Security Notice */}
              <Card className="border-0 shadow-lg bg-gradient-to-br from-slate-50 to-white">
                <CardHeader>
                  <CardTitle className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-emerald-500" />
                    Enterprise Security
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                    <span>SOC2 Type II compliant data handling</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                    <span>GDPR and CCPA data protection</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                    <span>End-to-end encryption in transit</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
            <Button 
              variant="outline" 
              onClick={onClose}
              className="border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
} 