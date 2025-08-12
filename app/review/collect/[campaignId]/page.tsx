import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CollectionForm } from './components/CollectionForm'

export const metadata: Metadata = {
  title: 'Leave Your Contact Info',
  description: 'Get a reminder to leave a review',
}

interface PageProps {
  params: Promise<{
    campaignId: string
  }>
}

export default async function CollectionPage({ params }: PageProps) {
  const { campaignId } = await params
  
  // Fetch campaign details from API
  let campaign = null
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
    const response = await fetch(`${apiUrl}/review-booster/collect/${campaignId}/`, {
      cache: 'no-store' // Always fetch fresh data for public pages
    })
    
    if (response.ok) {
      const data = await response.json()
      campaign = {
        id: campaignId,
        businessName: data.business_name || data.campaign_name,
        businessAddress: data.business_address,
        businessPhone: data.business_phone,
        businessWebsite: data.business_website,
        reviewUrl: data.review_url,
        incentiveText: 'Thank you for choosing us! We value your feedback.',
        logoUrl: null,
        primaryColor: '#3B82F6',
      }
    }
  } catch (error) {
    console.error('Error fetching campaign:', error)
  }

  if (!campaign) {
    notFound()
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <CollectionForm campaign={campaign} />
      </div>
    </div>
  )
}