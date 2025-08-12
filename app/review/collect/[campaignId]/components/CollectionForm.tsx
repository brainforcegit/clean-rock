'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Gift, Loader2, Star, ExternalLink } from 'lucide-react'
import { toast } from '@/components/hooks/use-toast'
import { ReviewBoosterService, OpenAPI } from '@/lib/api/generated'
import { useEffect } from 'react'

// Interactive Star Rating Component
const InteractiveStarRating = ({ rating, onRatingChange, disabled = false }: { 
  rating: number, 
  onRatingChange: (rating: number) => void,
  disabled?: boolean 
}) => {
  const [hoverRating, setHoverRating] = useState(0)
  
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={disabled}
          className={`transition-colors ${disabled ? 'cursor-not-allowed' : 'cursor-pointer hover:scale-110'}`}
          onMouseEnter={() => !disabled && setHoverRating(star)}
          onMouseLeave={() => !disabled && setHoverRating(0)}
          onClick={() => !disabled && onRatingChange(star)}
        >
          <Star
            className={`h-8 w-8 ${
              star <= (hoverRating || rating)
                ? 'text-yellow-400 fill-yellow-400'
                : 'text-gray-300'
            }`}
          />
        </button>
      ))}
    </div>
  )
}

interface CollectionFormProps {
  campaign: {
    id: string
    businessName: string
    businessAddress?: string
    businessPhone?: string
    businessWebsite?: string
    reviewUrl?: string
    incentiveText: string
    logoUrl: string | null
    primaryColor: string
  }
}

export function CollectionForm({ campaign }: CollectionFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    acceptMarketing: true,
  })
  const [starRating, setStarRating] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [showLowRatingMessage, setShowLowRatingMessage] = useState(false)
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submissionResponse, setSubmissionResponse] = useState<any>(null)

  // Configure OpenAPI client for public collection page
  useEffect(() => {
    if (typeof window !== 'undefined') {
      OpenAPI.BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
      // For public collection, no authentication needed
      OpenAPI.TOKEN = undefined
      console.log('OpenAPI configured for collection with BASE:', OpenAPI.BASE)
    }
  }, [])

  // Handle star rating change
  const handleStarRatingChange = (rating: number) => {
    setStarRating(rating)
    
    if (rating < 4) {
      // Show thank you message for low ratings
      setShowLowRatingMessage(true)
      setShowForm(false)
    } else {
      // Show form for high ratings (4-5 stars)
      setShowForm(true)
      setShowLowRatingMessage(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Validate that a star rating was given
    if (starRating === 0) {
      toast({
        title: "Error",
        description: "Please provide a star rating first",
        variant: "destructive"
      })
      return
    }

    // Only allow form submission for 4+ star ratings
    if (starRating < 4) {
      toast({
        title: "Error", 
        description: "This form is only available for positive ratings",
        variant: "destructive"
      })
      return
    }

    // Validate at least one contact method
    if (!formData.email && !formData.phone) {
      toast({
        title: "Error",
        description: "Please provide either an email or phone number",
        variant: "destructive"
      })
      return
    }

    setLoading(true)

    try {
      // Only submit to review campaign for 4+ star ratings
      const responseData = await ReviewBoosterService.reviewBoosterCollectCreate(
        campaign.id,
        {
          campaign: campaign.id,
          customer_name: formData.name,
          email: formData.email || '',  // Send empty string if no email
          phone_number: formData.phone || undefined, // Send undefined if no phone
          email_consent: formData.acceptMarketing,
          sms_consent: formData.acceptMarketing,
          via_csv: false,  // Web form opt-ins are not from CSV
        }
      )

      setSubmissionResponse(responseData)
      setSubmitted(true)
      toast({
        title: "Success",
        description: "Thank you! We'll send you a reminder to leave a review."
      })
    } catch (error: any) {
      console.error('Error submitting form:', error)
      console.log('Full error object received:', JSON.stringify(error, null, 2));
      
      let errorMessage = "Something went wrong. Please try again."
      let errorBody = error.body || error.response?.data; // Get the most relevant part of the error

      if (errorBody) {
          if (errorBody.details && typeof errorBody.details === 'object') {
              // Check for specific unique constraint error first from details.details
              if (errorBody.details.non_field_errors && Array.isArray(errorBody.details.non_field_errors)) {
                  const uniqueEmailError = errorBody.details.non_field_errors.find((msg: string) =>
                      msg.includes("The fields campaign, email must make a unique set.")
                  );
                  const uniquePhoneError = errorBody.details.non_field_errors.find((msg: string) =>
                      msg.includes("The fields campaign, phone_number must make a unique set.") ||
                      msg.includes("The fields campaign, phone_number, email must make a unique set.")
                  );

                  if (uniqueEmailError || uniquePhoneError) {
                      errorMessage = "You have already opted in for this campaign";
                  } else {
                      // If it's non_field_errors but not the unique one, show it directly
                      errorMessage = `Validation failed: ${errorBody.details.non_field_errors.join(', ')}`;
                  }
              } else {
                  // Handle other field-specific errors if not non_field_errors
                  const fieldErrors = Object.keys(errorBody.details).map(key =>
                      `${key}: ${errorBody.details[key].join(', ')}`
                  ).join('\n');
                  errorMessage = `Validation failed:\n${fieldErrors}`;
              }
          } else if (errorBody.existing_optin) {
              errorMessage = "You have already opted in for this campaign";
          } else if (errorBody.error) {
              errorMessage = errorBody.error;
          }
      } else if (error.message) {
          errorMessage = error.message;
      }

      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      })

    } finally {
      setLoading(false)
    }
  }

  if (submitted) {
    const reviewUrl = submissionResponse?.review_url || campaign.reviewUrl

    return (
      <Card className="shadow-xl">
        <CardContent className="pt-6 text-center">
          <div className="mb-4">
            <div 
              className="w-16 h-16 rounded-full mx-auto flex items-center justify-center"
              style={{ backgroundColor: campaign.primaryColor }}
            >
              <Gift className="w-8 h-8 text-white" />
            </div>
          </div>
          <h3 className="text-2xl font-bold mb-2">Thank You!</h3>
          <p className="text-muted-foreground mb-4">
            We'll send you a reminder to leave a review soon.
          </p>
          
          {/* Google Review Button */}
          {reviewUrl && (
            <div className="mb-4">
              <p className="text-sm text-muted-foreground mb-3">
                Or leave a review right now:
              </p>
              <Button
                asChild
                className="w-full"
                style={{ backgroundColor: campaign.primaryColor }}
              >
                <a 
                  href={reviewUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2"
                >
                  <Star className="w-4 h-4" />
                  Leave a Google Review
                  <ExternalLink className="w-4 h-4" />
                </a>
              </Button>
            </div>
          )}
          
          {campaign.incentiveText && (
            <div 
              className="p-4 rounded-lg border-2"
              style={{ borderColor: campaign.primaryColor, backgroundColor: `${campaign.primaryColor}10` }}
            >
              <p className="font-semibold" style={{ color: campaign.primaryColor }}>
                {campaign.incentiveText}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="shadow-xl">
      <CardHeader className="text-center">
        {campaign.logoUrl && (
          <img 
            src={campaign.logoUrl} 
            alt={campaign.businessName}
            className="h-16 mx-auto mb-4 object-contain"
          />
        )}
        <CardTitle className="text-2xl">{campaign.businessName}</CardTitle>
        <CardDescription>
          We'd love to hear about your experience!
        </CardDescription>
        {campaign.incentiveText && (
          <div 
            className="mt-4 p-3 rounded-lg flex items-center gap-2 justify-center"
            style={{ backgroundColor: `${campaign.primaryColor}10` }}
          >
            <Gift className="w-4 h-4" style={{ color: campaign.primaryColor }} />
            <span className="font-medium text-sm" style={{ color: campaign.primaryColor }}>
              {campaign.incentiveText}
            </span>
          </div>
        )}
      </CardHeader>
      <CardContent>
        {/* Star Rating Section - Always shown first */}
        <div className="text-center space-y-4 mb-6">
          <div>
            <Label className="text-lg font-medium">How was your experience?</Label>
            <p className="text-sm text-muted-foreground mt-1">Please rate your experience with us</p>
          </div>
          <div className="flex justify-center">
            <InteractiveStarRating 
              rating={starRating} 
              onRatingChange={handleStarRatingChange}
              disabled={loading}
            />
          </div>
        </div>

        {/* Low Rating Thank You Message */}
        {showLowRatingMessage && (
          <div className="text-center space-y-4">
            <div 
              className="w-16 h-16 rounded-full mx-auto flex items-center justify-center"
              style={{ backgroundColor: campaign.primaryColor }}
            >
              <Gift className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-2xl font-bold">Thank You for Your Feedback!</h3>
            <p className="text-muted-foreground">
              We appreciate you taking the time to share your experience with us. 
              Your feedback helps us improve our services.
            </p>
            {campaign.incentiveText && (
              <div 
                className="p-4 rounded-lg border-2 mt-4"
                style={{ borderColor: campaign.primaryColor, backgroundColor: `${campaign.primaryColor}10` }}
              >
                <p className="font-semibold" style={{ color: campaign.primaryColor }}>
                  {campaign.incentiveText}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Contact Form - Only shown for 4+ star ratings */}
        {showForm && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="text-center mb-4">
              <p className="text-muted-foreground">
                Great! Would you mind sharing your positive experience online? 
                Leave your contact info and we'll send you a reminder.
              </p>
            </div>
            
            <div>
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                type="text"
                placeholder="John Doe"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="john@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="(555) 123-4567"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>

            <div className="flex items-start space-x-2">
              <Checkbox
                id="marketing"
                checked={formData.acceptMarketing}
                onCheckedChange={(checked) => 
                  setFormData({ ...formData, acceptMarketing: checked as boolean })
                }
              />
              <Label 
                htmlFor="marketing" 
                className="text-sm font-normal cursor-pointer"
              >
                I agree to receive review reminders via email/SMS
              </Label>
            </div>

            <Button
              type="submit"
              className="w-full"
              disabled={loading}
              style={{ backgroundColor: campaign.primaryColor }}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                'Get Review Reminder'
              )}
            </Button>

            <p className="text-xs text-center text-muted-foreground">
              We'll send you one reminder to leave a review. You can unsubscribe at any time.
            </p>
          </form>
        )}
      </CardContent>
    </Card>
  )
}