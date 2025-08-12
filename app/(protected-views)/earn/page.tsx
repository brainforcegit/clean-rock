'use client'

import { Fragment, useState } from "react"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Twitter } from "lucide-react"
import { useToast } from "@/components/hooks/use-toast"

export default function AffiliatePage() {
  const { toast } = useToast()
  const [referrals, setReferrals] = useState({
    starter: 50,
    daily: 25,
    enterprise: 15
  })

  const calculateEarnings = () => {
    const starter = referrals.starter * 19 * 0.2
    const daily = referrals.daily * 39 * 0.2
    const enterprise = referrals.enterprise * 59 * 0.2
    return Math.round(starter + daily + enterprise)
  }

  return (
    <Fragment>
      <div className="mx-auto max-w-4xl space-y-8 py-8">
        {/* Hero Section */}
        <div className="space-y-4 text-center">
          <h1 className="text-3xl font-bold md:text-4xl">
            Earn With LocalRank
          </h1>
          <p className="text-lg text-muted-foreground md:text-xl">
            Choose how you want to earn: become an affiliate or share on Twitter
          </p>
        </div>

        {/* Tabs Interface */}
        <Tabs defaultValue="affiliate" className="w-full">
          <TabsList className="w-full mb-8 grid grid-cols-2">
            <TabsTrigger value="affiliate">
              <span>Affiliate Program</span>
            </TabsTrigger>
            <TabsTrigger value="tweet">
              <span>Tweet For Credits</span>
            </TabsTrigger>
          </TabsList>
          
          {/* Affiliate Tab */}
          <TabsContent value="affiliate" className="mt-4 space-y-8">
            <div className="space-y-4 text-center">
              <h2 className="text-3xl font-bold">
                You can earn <span className="text-blue-500">${calculateEarnings()}</span> every month (for life!)
              </h2>
              <p className="text-xl text-muted-foreground">
                20% commission on all referrals, paid monthly for life
              </p>
            </div>

            {/* Calculator Section */}
            <div className="rounded-lg border bg-card p-8 shadow-sm">
              <div className="space-y-8">
                <div className="space-y-6">
                  {/* Starter Plan Slider */}
                  <div className="grid gap-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Starter plan</p>
                        <p className="text-sm text-muted-foreground">$19/mo</p>
                      </div>
                      <div className="text-right">
                        <span className="font-medium">{referrals.starter}</span>
                        <span className="text-muted-foreground"> referrals</span>
                      </div>
                    </div>
                    <Slider
                      value={[referrals.starter]}
                      min={0}
                      max={200}
                      step={1}
                      onValueChange={(value) => setReferrals(prev => ({ ...prev, starter: value[0] }))}
                    />
                  </div>

                  {/* Daily Plan Slider */}
                  <div className="grid gap-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Daily plan</p>
                        <p className="text-sm text-muted-foreground">$39/mo</p>
                      </div>
                      <div className="text-right">
                        <span className="font-medium">{referrals.daily}</span>
                        <span className="text-muted-foreground"> referrals</span>
                      </div>
                    </div>
                    <Slider
                      value={[referrals.daily]}
                      min={0}
                      max={200}
                      step={1}
                      onValueChange={(value) => setReferrals(prev => ({ ...prev, daily: value[0] }))}
                    />
                  </div>

                  {/* Enterprise Plan Slider */}
                  <div className="grid gap-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Enterprise plan</p>
                        <p className="text-sm text-muted-foreground">$59/mo</p>
                      </div>
                      <div className="text-right">
                        <span className="font-medium">{referrals.enterprise}</span>
                        <span className="text-muted-foreground"> referrals</span>
                      </div>
                    </div>
                    <Slider
                      value={[referrals.enterprise]}
                      min={0}
                      max={200}
                      step={1}
                      onValueChange={(value) => setReferrals(prev => ({ ...prev, enterprise: value[0] }))}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* CTA Button */}
            <div className="text-center">
              <Button
                size="lg"
                className="bg-blue-600 px-8 text-white hover:bg-blue-700"
                asChild
              >
                <a href="https://localrank.tolt.io/login" target="_blank" rel="noopener noreferrer">Sign up TODAY (free)</a>
              </Button>
            </div>

            {/* Rules Section */}
            <div className="space-y-6 rounded-lg border bg-card p-8 shadow-sm">
              <h2 className="text-2xl font-bold">Affiliate Program Rules</h2>

              <div className="prose prose-blue max-w-none">
                <p className="text-muted-foreground">
                  By joining, you agree not to run any paid ads campaign or sponsorships in order to promote LocalRank.
                  Should you do so, commissions will not be due and you will not be refunded for the money you spent in ads.
                </p>

                <h3 className="mb-3 mt-6 text-lg font-semibold">Program Guidelines</h3>
                <ul className="list-disc space-y-2 pl-5 text-muted-foreground">
                  <li>Monthly payments processed on the 1st (or next business Monday)</li>
                  <li>$30 minimum payout threshold required</li>
                  <li>Commissions finalize after 60-day refund window</li>
                  <li>Strictly organic promotion only - no paid advertising allowed. Violations or unauthorized promotions/discounts will result in commission forfeiture and possible account termination. We monitor traffic sources and may request verification.</li>
                </ul>
              </div>
            </div>
          </TabsContent>
          
          {/* Tweet for Credits Tab */}
          <TabsContent value="tweet" className="mt-4 space-y-8">
            <div className="space-y-4 text-center">
              <h2 className="text-3xl font-bold">
                Tweet About Us, Get <span className="text-blue-500">1,000 FREE CREDITS</span>
              </h2>
              <p className="text-xl text-muted-foreground">
                Share LocalRank with your followers and earn credits instantly
              </p>
            </div>

            {/* Tweet Instructions */}
            <div className="rounded-lg border bg-card p-8 shadow-sm">
              <div className="space-y-6">
                <h3 className="text-xl font-semibold">How it works:</h3>
                
                <ol className="list-decimal space-y-4 pl-5">
                  <li className="text-muted-foreground">
                    <span className="font-medium text-foreground">Tweet about LocalRank</span>
                    <p>Share your experience with LocalRank maps and how they've impacted your business or agency (either time saved or money made). Include a screenshot of your LocalRank map showing your ranking improvements. Be sure to mention @getlocalrank</p>
                  </li>
                  <li className="text-muted-foreground">
                    <span className="font-medium text-foreground">Get 1,000 credits</span>
                    <p>Send tweet URL to support chat and we'll verify your tweet and add the credits to your account automatically</p>
                  </li>
                </ol>
                <div className="mt-6 rounded-md bg-blue-50 p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-blue-500" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/>
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-blue-800">Example Tweet</h3>
                      <div className="mt-2 text-sm text-blue-700">
                        <blockquote className="twitter-tweet">
                          <p lang="en" dir="ltr">
                            <a href="https://x.com/indexsy/status/1926633826752536759?ref_src=twsrc%5Etfw">
                              Example tweet
                            </a>
                          </p>
                        </blockquote>
                        <script async src="https://platform.twitter.com/widgets.js" charSet="utf-8"></script>
                      </div>
                    </div>
                  </div>
                </div>

                {/* <div className="mt-6 rounded-md bg-blue-50 p-4">
                  <div className="flex">
                    <div className="flex-shrink-0">
                      <Twitter className="h-5 w-5 text-blue-500" />
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-blue-800">Sample Tweet</h3>
                      <div className="mt-2 text-sm text-blue-700">
                        <p>I've been using @getlocalrank to boost my local business rankings and the results are amazing! Their tools have helped me get more visibility in local searches. Check them out if you're struggling with local SEO!</p>
                      </div>
                    </div>
                  </div>
                </div> */}

                {/* Tweet URL Submission Instructions */}
                <div className="mt-6 rounded-md bg-yellow-50 p-4">
                  <div className="flex">
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-yellow-800">How to Submit Your Tweet</h3>
                      <div className="mt-2 text-sm text-yellow-700">
                        <p>After posting your tweet (following step 1 exactly), copy the tweet URL and send it to our support chat in the bottom right corner. Our team will verify your tweet and add 1,000 credits to your account within 24 hours.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Terms */}
            {/* <div className="space-y-6 rounded-lg border bg-card p-8 shadow-sm">
              <h2 className="text-2xl font-bold">Terms & Conditions</h2>

              <div className="prose prose-blue max-w-none">
                <ul className="list-disc space-y-2 pl-5 text-muted-foreground">
                  <li>You can earn credits by tweeting about LocalRank once per week</li>
                  <li>Tweets must be public and remain posted for at least 7 days</li>
                  <li>Credits will be added to your account within 24 hours of verification</li>
                  <li>Credits can be used for any LocalRank service</li>
                  <li>LocalRank reserves the right to reject tweets that don't meet our guidelines or contain inappropriate content</li>
                </ul>
              </div>
            </div> */}
          </TabsContent>
        </Tabs>
      </div>
    </Fragment>
  )
} 