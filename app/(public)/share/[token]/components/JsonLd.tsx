'use client';

import { ArticleJsonLd } from 'next-seo';

interface JsonLdProps {
  scanData: any;
}

export default function JsonLd({ scanData }: JsonLdProps) {
  if (!scanData) return null;
  
  const businessName = scanData.business_location?.name || 'Business Location';
  const keywords = scanData.keywords?.join(', ') || 'local rankings';
  const scanDate = scanData.completed_at || scanData.created_at;
  
  return (
    <ArticleJsonLd
      useAppDir={true}
      url={`https://app.localrank.so/share/${scanData.token}`}
      title={`${businessName} - Local Search Rankings | LocalRank`}
      images={[
        'https://imagedelivery.net/2jPNE8we4HbusSaG-yuDrA/b3af05ab-be5a-4b71-d3d5-11c1c2b55a00/public'
      ]}
      datePublished={scanDate}
      dateModified={scanDate}
      authorName="LocalRank"
      publisherName="LocalRank"
      publisherLogo="https://app.localrank.so/favicon.ico"
      description={`View local search rankings for ${businessName} for keywords: ${keywords}. Powered by LocalRank.`}
      isAccessibleForFree={true}
    />
  );
}
