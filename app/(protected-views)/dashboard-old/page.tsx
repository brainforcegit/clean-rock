"use client"

import { Fragment, useState } from "react"
import { PremiumFeatureDialog } from "@/components/ui/premium-feature-dialog"

export default function Page() {
  const [showPremiumDialog, setShowPremiumDialog] = useState(false)

  return (
    <Fragment>
      <PremiumFeatureDialog
        open={showPremiumDialog}
        onOpenChange={setShowPremiumDialog}
        featureName="Create New Video"
        description="You need at least 20 credits to create a new video. Upgrade to premium to get more credits and unlock additional features!"
        isFeature={false}
      />

      {/* Hero Section */}
      <div className="relative mb-4 overflow-hidden rounded-xl border bg-gradient-to-br from-indigo-50 via-white to-white p-4 shadow-sm sm:mb-6 sm:p-6 lg:mb-8 lg:p-8">
        <div className="absolute right-0 top-0 -mt-16 size-64 rotate-45 bg-gradient-to-br from-indigo-100/40 to-indigo-50/20 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 size-64 -rotate-45 bg-gradient-to-br from-indigo-100/40 to-indigo-50/20 blur-3xl"></div>

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
          <div className="max-w-xl space-y-4 sm:space-y-6">
            <div className="space-y-3 sm:space-y-4">
              <div className="inline-flex items-center rounded-lg bg-indigo-50 px-3 py-1 text-sm text-indigo-700 ring-1 ring-inset ring-indigo-700/10">
                ✨ AI-Powered Video Creation
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl lg:text-4xl">Welcome to LocalRank AI <span className="animate-wave inline-block">👋</span></h1>
              <p className="text-base text-gray-600 sm:text-lg lg:text-xl">
                Create faceless videos on Auto-Pilot (in seconds..)
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            
            </div>
          </div>
          <div className="relative mx-auto aspect-video w-full max-w-lg overflow-hidden rounded-xl bg-gray-100 shadow-lg lg:mx-0">
            <div className="absolute inset-0 bg-gradient-to-t from-gray-900/20 to-transparent"></div>
            <video
              className="size-full object-cover"
              autoPlay
              loop
              muted
              playsInline
              poster="https://pub-5cdb4df56bf544dfb95e9ced07dfb00f.r2.dev/sample-video.png"
            >
              <source src="https://pub-5cdb4df56bf544dfb95e9ced07dfb00f.r2.dev/sample-video.mp4" type="video/mp4" />
            </video>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes wave {
          0% { transform: rotate(0deg); }
          20% { transform: rotate(14deg); }
          40% { transform: rotate(-8deg); }
          60% { transform: rotate(14deg); }
          80% { transform: rotate(-4deg); }
          100% { transform: rotate(10deg); }
        }
        .animate-wave {
          animation: wave 1.5s infinite;
          transform-origin: 70% 70%;
        }
        @keyframes border-glow {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        .animate-border-glow {
          animation: border-glow 2s ease-in-out infinite;
        }
      `}</style>
    </Fragment>
  )
}
