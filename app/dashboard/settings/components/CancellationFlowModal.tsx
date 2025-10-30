'use client'

import { useState } from 'react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../../components/ui/dialog'
import { Button } from '../../../components/ui/button'
import { RadioGroup, RadioGroupItem } from '../../../components/ui/radio-group'
import { Input } from '../../../components/ui/input'
import { Card, CardContent } from '../../../components/ui/card'
import { CheckIcon, AlertTriangle, ArrowRight, X } from 'lucide-react'
import { useCurrentConvexUser } from '../../../logic/auth/useCurrentConvexUser'
import { CustomerPortalService } from '../../../lib/api/customer-portal-service'
import { toast } from 'sonner'

interface CancellationFlowModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function CancellationFlowModal({ open, onOpenChange }: CancellationFlowModalProps) {
  const user = useCurrentConvexUser()
  const [currentStep, setCurrentStep] = useState(1)
  const [cancellationReason, setCancellationReason] = useState('')
  const [otherReason, setOtherReason] = useState('')

  const resetModal = () => {
    setCurrentStep(1)
    setCancellationReason('')
    setOtherReason('')
  }

  const handleClose = () => {
    resetModal()
    onOpenChange(false)
  }

  const renderStep1 = () => (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
        <AlertTriangle className="w-5 h-5" />
        <h3 className="text-lg font-bold">What to expect after cancelling</h3>
      </div>

      <div className="space-y-3">
        <Card className="border-red-200 dark:border-red-800 bg-gradient-to-br from-red-50 to-red-100/50 dark:from-red-950/50 dark:to-red-900/30 shadow-lg">
          <CardContent className="p-4">
            <h4 className="font-bold text-red-800 dark:text-red-200 mb-3 text-base">You will lose access to:</h4>
            <ul className="space-y-2 text-sm text-red-700 dark:text-red-300">
              <li className="flex items-start gap-3">
                <X className="w-4 h-4 text-red-500 dark:text-red-400 mt-0.5 flex-shrink-0" />
                <span><strong>All your LLM rank tracking data</strong> - Your complete AI search rankings history will be permanently deleted</span>
              </li>
              <li className="flex items-start gap-3">
                <X className="w-4 h-4 text-red-500 dark:text-red-400 mt-0.5 flex-shrink-0" />
                <span><strong>Social Boost (Reddit) features</strong> - AI-generated comments, upvote networks, and Reddit automation</span>
              </li>
              <li className="flex items-start gap-3">
                <X className="w-4 h-4 text-red-500 dark:text-red-400 mt-0.5 flex-shrink-0" />
                <span><strong>Competitor tracking & insights</strong> - All competitor analysis and monitoring data</span>
              </li>
              <li className="flex items-start gap-3">
                <X className="w-4 h-4 text-red-500 dark:text-red-400 mt-0.5 flex-shrink-0" />
                <span><strong>Historical reports and analytics</strong> - All your performance data and keyword insights</span>
              </li>
              <li className="flex items-start gap-3">
                <X className="w-4 h-4 text-red-500 dark:text-red-400 mt-0.5 flex-shrink-0" />
                <span><strong>All your projects and saved keywords</strong> - Your entire project structure and keyword database</span>
              </li>
            </ul>
          </CardContent>
        </Card>

        <Card className="border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-950/50 dark:to-blue-900/30 shadow-lg">
          <CardContent className="p-4">
            <h4 className="font-bold text-blue-800 dark:text-blue-200 mb-3 text-base">Your account will be:</h4>
            <ul className="space-y-2 text-sm text-blue-700 dark:text-blue-300">
              <li className="flex items-start gap-3">
                <CheckIcon className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                <span><strong>Downgraded to free tier</strong> with no credits or features</span>
              </li>
              <li className="flex items-start gap-3">
                <CheckIcon className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                <span><strong>Data export available</strong> if requested within 30 days</span>
              </li>
              <li className="flex items-start gap-3">
                <CheckIcon className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                <span><strong>Reactivation possible</strong> but historical data may not be recoverable</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-3 pt-4">
        <Button
          variant="outline"
          onClick={handleClose}
          className="flex-1 border-blue-300 dark:border-blue-700 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950 rounded-lg shadow-lg shadow-blue-700/10"
        >
          Keep Subscription
        </Button>
        <Button
          onClick={() => setCurrentStep(2)}
          variant="destructive"
          className="flex-1 bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 rounded-lg shadow-lg shadow-red-700/20 text-sm px-4 py-3"
        >
          <span className="text-red-100">Continue with Cancellation</span>
          <ArrowRight className="w-4 h-4 ml-2 flex-shrink-0" />
        </Button>
      </div>
    </div>
  )

  const renderStep2 = () => (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-bold mb-2">Help us improve</h3>
        <p className="text-muted-foreground text-sm">What's your main reason for cancelling?</p>
      </div>

      <RadioGroup value={cancellationReason} onValueChange={setCancellationReason}>
        <div className="space-y-3">
          <div className="flex items-center space-x-3 p-2 rounded-lg border hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors">
            <RadioGroupItem value="too-expensive" id="too-expensive" />
            <label htmlFor="too-expensive" className="text-sm font-medium cursor-pointer flex-1">
              Too expensive for my budget
            </label>
          </div>
          <div className="flex items-center space-x-3 p-2 rounded-lg border hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors">
            <RadioGroupItem value="not-using" id="not-using" />
            <label htmlFor="not-using" className="text-sm font-medium cursor-pointer flex-1">
              Not using it enough to justify the cost
            </label>
          </div>
          <div className="flex items-center space-x-3 p-2 rounded-lg border hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors">
            <RadioGroupItem value="missing-features" id="missing-features" />
            <label htmlFor="missing-features" className="text-sm font-medium cursor-pointer flex-1">
              Missing features I need
            </label>
          </div>
          <div className="flex items-center space-x-3 p-2 rounded-lg border hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors">
            <RadioGroupItem value="found-alternative" id="found-alternative" />
            <label htmlFor="found-alternative" className="text-sm font-medium cursor-pointer flex-1">
              Found a better alternative
            </label>
          </div>
          <div className="flex items-center space-x-3 p-2 rounded-lg border hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors">
            <RadioGroupItem value="other" id="other" />
            <label htmlFor="other" className="text-sm font-medium cursor-pointer flex-1">
              Other reason
            </label>
          </div>
        </div>
      </RadioGroup>

      {cancellationReason === 'other' && (
        <Input
          placeholder="Please tell us more about your reason..."
          value={otherReason}
          onChange={(e) => setOtherReason(e.target.value)}
          className="mt-4 rounded-lg"
        />
      )}

      <div className="flex gap-3 pt-4">
        <Button
          onClick={handleClose}
          variant="outline"
          className="flex-1 rounded-lg border-green-300 dark:border-green-700 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-950"
        >
          Keep Subscription
        </Button>
        <Button
          onClick={() => setCurrentStep(3)}
          disabled={!cancellationReason}
          variant="destructive"
          className="flex-1 bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 rounded-lg shadow-lg shadow-red-700/20 text-sm px-4 py-3"
        >
          <span className="text-red-100">Continue with Cancellation</span>
          <ArrowRight className="w-4 h-4 ml-2 flex-shrink-0" />
        </Button>
      </div>
    </div>
  )

  const renderStep3 = () => (
    <div className="space-y-4">
      <Card className="border-orange-200 dark:border-orange-800 bg-gradient-to-br from-orange-50 to-orange-100/50 dark:from-orange-950/50 dark:to-orange-900/30 shadow-lg">
        <CardContent className="p-4">
          <h4 className="font-bold text-orange-800 dark:text-orange-200 mb-3 text-base">If you cancel now, you'll pay more later!</h4>
          <div className="space-y-3 text-sm text-orange-700 dark:text-orange-300">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-orange-500 dark:text-orange-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold">Prices increase as we add features</p>
                <p>We continuously add new LLM engines, Reddit features, and tracking capabilities</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-orange-500 dark:text-orange-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold">Your current rate is locked in</p>
                <p>You're getting lifetime pricing - your rate will NEVER increase</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-orange-500 dark:text-orange-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold">No guarantee of same pricing</p>
                <p>If you return later, you'll pay the current market rate which will be higher</p>
              </div>
            </div>
          </div>
          <div className="mt-3 p-3 bg-orange-100 dark:bg-orange-950/50 rounded-lg border border-orange-200 dark:border-orange-800">
            <p className="text-orange-800 dark:text-orange-200 font-medium text-center text-sm">
              🔒 Keep your lifetime pricing forever by staying subscribed
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3 pt-4">
        <Button
          onClick={handleClose}
          variant="outline"
          className="flex-1 rounded-lg border-green-300 dark:border-green-700 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-950"
        >
          Keep My Lifetime Rate
        </Button>
        <Button
          onClick={() => setCurrentStep(4)}
          variant="destructive"
          className="flex-1 bg-orange-600 hover:bg-orange-700 dark:bg-orange-700 dark:hover:bg-orange-800 rounded-lg shadow-lg shadow-orange-700/20 text-sm px-4 py-3"
        >
          <span className="text-orange-100">Continue Anyway</span>
          <ArrowRight className="w-4 h-4 ml-2 flex-shrink-0" />
        </Button>
      </div>
    </div>
  )

  const renderStep4 = () => {
    const handleFinalCancel = async () => {
      handleClose()
      // Redirect to Stripe customer portal for cancellation
      try {
        if (!user?.email) {
          throw new Error('User email not found');
        }

        const { url } = await CustomerPortalService.createPortalSession(user.email);
        window.open(url, '_blank');
      } catch (error) {
        console.error('Error opening Stripe portal:', error);
        toast.error('Failed to open customer portal');
        // Fallback to hardcoded URL if dynamic generation fails
        window.open('https://billing.stripe.com/p/login/4gM5kC32Rbjv4mP96C28800', '_blank');
      }
    }

    return (
      <div className="space-y-4">
        <div className="text-center">
          <div className="flex items-center justify-center gap-2 mb-3">
            <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
            <h3 className="text-xl font-bold text-red-800 dark:text-red-200">Final Confirmation</h3>
          </div>
          <p className="text-muted-foreground text-sm">Your subscription will be cancelled immediately</p>
        </div>

        <Card className="border-red-200 dark:border-red-800 bg-gradient-to-br from-red-50 to-red-100/50 dark:from-red-950/50 dark:to-red-900/30 shadow-lg">
          <CardContent className="p-4 text-center">
            <h4 className="text-lg font-bold text-red-800 dark:text-red-200 mb-4">
              You will permanently lose access to:
            </h4>
            <div className="space-y-3 text-left">
              <div className="flex items-start gap-3">
                <X className="w-5 h-5 text-red-500 dark:text-red-400 mt-1 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-red-700 dark:text-red-300">All LLM rank tracking data</p>
                  <p className="text-sm text-red-600 dark:text-red-400">Your complete AI search rankings history across all engines</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <X className="w-5 h-5 text-red-500 dark:text-red-400 mt-1 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-red-700 dark:text-red-300">All Social Boost (Reddit) campaigns</p>
                  <p className="text-sm text-red-600 dark:text-red-400">AI comments, upvote networks, and automation progress</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <X className="w-5 h-5 text-red-500 dark:text-red-400 mt-1 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-red-700 dark:text-red-300">All projects and keywords</p>
                  <p className="text-sm text-red-600 dark:text-red-400">Your entire project structure and keyword database</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <X className="w-5 h-5 text-red-500 dark:text-red-400 mt-1 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-red-700 dark:text-red-300">Remaining credits</p>
                  <p className="text-sm text-red-600 dark:text-red-400">All unused credits will be forfeited immediately</p>
                </div>
              </div>
            </div>
            <div className="mt-4 p-3 bg-red-100 dark:bg-red-950/50 rounded-lg border border-red-200 dark:border-red-800">
              <p className="text-red-800 dark:text-red-200 font-medium text-sm">
                This action cannot be undone. All data will be permanently deleted.
              </p>
              <p className="text-red-700 dark:text-red-300 font-medium mt-1 text-sm">
                Warning: Your AI visibility may drop without ongoing rank tracking and Reddit presence.
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-3 pt-4">
          <Button
            onClick={handleClose}
            variant="outline"
            className="flex-1 rounded-lg border-green-300 dark:border-green-700 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-950"
          >
            Keep Subscription
          </Button>
          <Button
            onClick={handleFinalCancel}
            variant="destructive"
            className="flex-1 bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 rounded-lg shadow-lg shadow-red-700/20 text-sm px-4 py-3"
          >
            <span className="text-red-100">Cancel My Subscription</span>
          </Button>
        </div>
      </div>
    )
  }

  const getStepTitle = () => {
    switch (currentStep) {
      case 1: return 'Cancel Subscription'
      case 2: return 'Tell us why'
      case 3: return 'Price Increase Warning'
      case 4: return 'Final Confirmation'
      default: return 'Cancel Subscription'
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-lg">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {getStepTitle()}
          </DialogTitle>
        </DialogHeader>

        <div className="mt-4">
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}
          {currentStep === 4 && renderStep4()}
        </div>
      </DialogContent>
    </Dialog>
  )
}
