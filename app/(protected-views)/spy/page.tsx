import { Metadata } from 'next'
import { CompetitorMonitorDashboard } from './components/competitor-monitor-dashboard'

export const metadata: Metadata = {
  title: 'Intelligence Monitor | Spy Dashboard',
  description: 'Monitor emails, social media, competitor activity, and receive real-time alerts on important keywords and trends',
}

export default function SpyPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100">
      {/* Premium Header Section */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 via-purple-600/5 to-emerald-600/5"></div>
        <div className="relative max-w-7xl mx-auto px-8 pt-16 pb-8">
          <div className="text-center mb-16">
            <div className="inline-flex items-center px-4 py-2 rounded-full bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200/50 mb-6">
              <div className="w-2 h-2 rounded-full bg-emerald-500 mr-3 animate-pulse"></div>
              <span className="text-sm font-medium text-slate-700">Live Intelligence Active</span>
            </div>
            <h1 className="text-5xl font-bold tracking-[-0.03em] mb-6 bg-gradient-to-r from-slate-900 via-blue-900 to-purple-900 bg-clip-text text-transparent">
              Intelligence Monitoring Platform
            </h1>
            <p className="text-xl text-slate-600 leading-relaxed max-w-3xl mx-auto font-light">
              Real-time email and social media monitoring with keyword alerts, competitor tracking, and automated reporting for strategic insights
            </p>
            <div className="flex items-center justify-center gap-8 mt-8 text-sm text-slate-500">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                <span>24/7 Monitoring</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                <span>AI-Powered Analysis</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-purple-500"></div>
                <span>Predictive Insights</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Main Dashboard */}
      <div className="max-w-7xl mx-auto px-8 pb-16">
        <CompetitorMonitorDashboard />
      </div>
    </div>
  )
} 