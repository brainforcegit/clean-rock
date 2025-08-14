import { NextRequest, NextResponse } from 'next/server';
import * as cheerio from 'cheerio';
import metascraper from 'metascraper';
import metascraperAuthor from 'metascraper-author';
import metascraperDate from 'metascraper-date';
import metascraperDescription from 'metascraper-description';
import metascraperImage from 'metascraper-image';
import metascraperLogo from 'metascraper-logo';
import metascraperPublisher from 'metascraper-publisher';
import metascraperTitle from 'metascraper-title';
import metascraperUrl from 'metascraper-url';

// Initialize metascraper with plugins
const scraper = metascraper([
  metascraperAuthor(),
  metascraperDate(),
  metascraperDescription(),
  metascraperImage(),
  metascraperLogo(),
  metascraperPublisher(),
  metascraperTitle(),
  metascraperUrl()
]);

// List of user agents to try (some sites block certain user agents)
const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/121.0',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15',
];

// Helper function to normalize URLs
function normalizeUrl(url: string): string {
  let normalized = url.trim();
  
  // Remove any trailing slashes
  normalized = normalized.replace(/\/+$/, '');
  
  // Add protocol if missing
  if (!normalized.includes('://')) {
    // Check if it looks like a domain
    if (normalized.includes('.')) {
      normalized = `https://${normalized}`;
    } else {
      normalized = `https://${normalized}.com`;
    }
  } else if (!normalized.startsWith('http://') && !normalized.startsWith('https://')) {
    // Has :// but wrong protocol
    normalized = `https://${normalized.split('://')[1]}`;
  }
  
  return normalized;
}

// Helper function to fetch with retries
async function fetchWithRetries(url: string, maxRetries = 3): Promise<{ html: string; finalUrl: string }> {
  const urls = [url];
  
  // Add URL variations to try
  if (url.startsWith('https://')) {
    urls.push(url.replace('https://', 'http://'));
  }
  if (url.includes('://www.')) {
    urls.push(url.replace('://www.', '://'));
  } else if (!url.includes('://www.')) {
    const urlObj = new URL(url);
    urls.push(`${urlObj.protocol}//www.${urlObj.host}${urlObj.pathname}`);
  }
  
  for (const tryUrl of urls) {
    for (let i = 0; i < maxRetries; i++) {
      for (const userAgent of USER_AGENTS) {
        try {
          const response = await fetch(tryUrl, {
            headers: {
              'User-Agent': userAgent,
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
              'Accept-Language': 'en-US,en;q=0.9',
              'Accept-Encoding': 'gzip, deflate, br',
              'Cache-Control': 'no-cache',
              'Pragma': 'no-cache',
              'Sec-Fetch-Dest': 'document',
              'Sec-Fetch-Mode': 'navigate',
              'Sec-Fetch-Site': 'none',
              'Upgrade-Insecure-Requests': '1',
            },
            redirect: 'follow',
            signal: AbortSignal.timeout(20000), // 20 second timeout
          });

          if (response.ok) {
            const html = await response.text();
            return { html, finalUrl: response.url || tryUrl };
          }
        } catch (error) {
          // Continue to next attempt
          console.log(`Attempt failed with user agent ${userAgent.substring(0, 30)}... for ${tryUrl}`);
        }
      }
    }
  }
  
  throw new Error('Failed to fetch website after multiple attempts');
}

// Fallback to third-party API if direct fetching fails
async function fetchViaThirdPartyAPI(url: string): Promise<any> {
  try {
    // Using LinkPreview.net free tier (requires registration for API key)
    // For now, using jsonlink.io which is free and doesn't require API key
    const apiUrl = `https://jsonlink.io/api/extract?url=${encodeURIComponent(url)}`;
    
    const response = await fetch(apiUrl, {
      signal: AbortSignal.timeout(10000),
    });
    
    if (response.ok) {
      const data = await response.json();
      return {
        name: data.title || '',
        description: data.description || '',
        logo: data.favicon || data.images?.[0] || '',
        website: url,
      };
    }
  } catch (error) {
    console.error('Third-party API failed:', error);
  }
  
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();
    
    if (!url) {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      );
    }

    const normalizedUrl = normalizeUrl(url);
    
    try {
      // Try direct fetching first
      const { html, finalUrl } = await fetchWithRetries(normalizedUrl);
      
      // Use metascraper for intelligent extraction
      const metadata = await scraper({ html, url: finalUrl });
      
      // If metascraper doesn't get everything, use cheerio as fallback
      const $ = cheerio.load(html);
      
      // Extract additional metadata with cheerio
      let name = metadata.title || metadata.publisher || '';
      let description = metadata.description || '';
      let logo = metadata.logo || metadata.image || '';
      
      // Fallback extraction with cheerio if needed
      if (!name) {
        name = $('meta[property="og:title"]').attr('content') ||
               $('meta[name="twitter:title"]').attr('content') ||
               $('title').text() ||
               '';
      }
      
      if (!description) {
        description = $('meta[property="og:description"]').attr('content') ||
                     $('meta[name="twitter:description"]').attr('content') ||
                     $('meta[name="description"]').attr('content') ||
                     '';
        
        // Try to get from first paragraph if still empty
        if (!description) {
          const firstParagraph = $('p').first().text();
          if (firstParagraph && firstParagraph.length > 50) {
            description = firstParagraph.substring(0, 160);
          }
        }
      }
      
      if (!logo) {
        // Try various logo/favicon sources
        logo = $('meta[property="og:image"]').attr('content') ||
               $('meta[name="twitter:image"]').attr('content') ||
               $('link[rel="apple-touch-icon"]').attr('href') ||
               $('link[rel="icon"]').attr('href') ||
               $('link[rel="shortcut icon"]').attr('href') ||
               '';
        
        // Convert relative URLs to absolute
        if (logo && !logo.startsWith('http')) {
          const urlObj = new URL(finalUrl);
          if (logo.startsWith('//')) {
            logo = `https:${logo}`;
          } else if (logo.startsWith('/')) {
            logo = `${urlObj.protocol}//${urlObj.host}${logo}`;
          } else {
            logo = `${urlObj.protocol}//${urlObj.host}/${logo}`;
          }
        }
      }
      
      // Clean up the name
      if (name) {
        name = name
          .replace(/\s*[-–|•]\s*(Home|Homepage|Official\s*Site|Welcome).*$/i, '')
          .replace(/\s*[-–|•]\s*$/, '')
          .trim();
      }
      
      // If name is still empty or generic, use domain
      const urlObj = new URL(finalUrl);
      if (!name || name.toLowerCase() === 'home' || name.toLowerCase() === 'homepage') {
        name = urlObj.hostname
          .replace('www.', '')
          .split('.')[0]
          .replace(/-/g, ' ')
          .replace(/\b\w/g, l => l.toUpperCase());
      }
      
      // Ensure we have a description
      if (!description) {
        description = `${name} - AI search ranking tracking`;
      }
      
      // Limit description length
      if (description.length > 160) {
        description = description.substring(0, 157) + '...';
      }
      
      return NextResponse.json({
        name,
        description,
        logo: logo || `${urlObj.protocol}//${urlObj.host}/favicon.ico`,
        website: finalUrl,
      });
      
    } catch (directFetchError) {
      console.error('Direct fetch failed, trying third-party API:', directFetchError);
      
      // Try third-party API as fallback
      const thirdPartyData = await fetchViaThirdPartyAPI(normalizedUrl);
      
      if (thirdPartyData) {
        return NextResponse.json(thirdPartyData);
      }
      
      // If everything fails, return a basic response with domain info
      const urlObj = new URL(normalizedUrl);
      const domainName = urlObj.hostname
        .replace('www.', '')
        .split('.')[0]
        .replace(/-/g, ' ')
        .replace(/\b\w/g, l => l.toUpperCase());
      
      return NextResponse.json({
        name: domainName,
        description: `${domainName} website`,
        logo: `${urlObj.protocol}//${urlObj.host}/favicon.ico`,
        website: normalizedUrl,
      });
    }
    
  } catch (error) {
    console.error('Error in metadata extraction:', error);
    
    // Provide helpful error message
    let errorMessage = 'Failed to fetch website metadata';
    let errorDetails = 'Unknown error';
    
    if (error instanceof Error) {
      errorDetails = error.message;
      
      if (error.message.includes('fetch')) {
        errorMessage = 'Could not connect to the website. The site might be blocking automated requests.';
      } else if (error.message.includes('timeout')) {
        errorMessage = 'The website took too long to respond.';
      } else if (error.message.includes('Invalid URL')) {
        errorMessage = 'The URL appears to be invalid.';
      }
    }
    
    return NextResponse.json(
      { 
        error: errorMessage,
        details: errorDetails,
        suggestion: 'You can still enter the project details manually. Some sites block automated metadata extraction for security reasons.'
      },
      { status: 500 }
    );
  }
}