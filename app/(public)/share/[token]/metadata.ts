import { Metadata } from 'next';
import axios from "@/lib/axios";

export async function generateMetadata({ params }: { params: { token: string } }): Promise<Metadata> {
  try {
    // Fetch the scan data for this token
    const resp = await axios.get(`/api/scans/public/${params.token}/`);
    const scanData = resp.data;

    // Extract business name and location
    const businessName = scanData.business_location?.name || 'Business Location';
    const keywords = scanData.keywords?.join(', ') || 'local rankings';

    // Set the metadataBase for production URLs
    const metadataBase = new URL('https://app.localrank.so');

    return {
      metadataBase,
      title: `${businessName} - Local Search Rankings | LocalRank`,
      description: `View local search rankings for ${businessName} for keywords: ${keywords}. Powered by LocalRank.`,
      openGraph: {
        title: `${businessName} - Local Search Rankings | Powered by LocalRank`,
        description: `View local search rankings for ${businessName} for keywords: ${keywords}. Powered by LocalRank.`,
        images: [{
          url: 'https://imagedelivery.net/2jPNE8we4HbusSaG-yuDrA/b3af05ab-be5a-4b71-d3d5-11c1c2b55a00/public',
          width: 1200,
          height: 630,
          alt: 'LocalRank Search Results'
        }],
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title: `${businessName} - Local Search Rankings | Powered by LocalRank`,
        description: `View local search rankings for ${businessName} for keywords: ${keywords}. Powered by LocalRank.`,
        images: ['https://imagedelivery.net/2jPNE8we4HbusSaG-yuDrA/b3af05ab-be5a-4b71-d3d5-11c1c2b55a00/public'],
      }
    };
  } catch (error) {
    // Fallback metadata if there's an error
    // Set the metadataBase for production URLs even in error case
    const metadataBase = new URL('https://app.localrank.so');
    
    return {
      metadataBase,
      title: 'Local Search Rankings | LocalRank',
      description: 'View local search rankings powered by LocalRank.',
      openGraph: {
        title: 'Local Search Rankings | Powered by LocalRank',
        description: 'View local search rankings powered by LocalRank.',
        images: [{
          url: 'https://imagedelivery.net/2jPNE8we4HbusSaG-yuDrA/b3af05ab-be5a-4b71-d3d5-11c1c2b55a00/public',
          width: 1200,
          height: 630,
          alt: 'LocalRank Search Results'
        }],
        type: 'website',
      },
      twitter: {
        card: 'summary_large_image',
        title: 'Local Search Rankings | Powered by LocalRank',
        description: 'View local search rankings powered by LocalRank.',
        images: ['https://imagedelivery.net/2jPNE8we4HbusSaG-yuDrA/b3af05ab-be5a-4b71-d3d5-11c1c2b55a00/public'],
      }
    };
  }
}
