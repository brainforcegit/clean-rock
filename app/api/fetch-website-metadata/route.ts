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
      
      // Extract additional metadata with cheerio - prioritize og tags and structured data
      let name = '';
      let description = '';
      let logo = metadata.logo || metadata.image || '';
      
      // Enhanced title extraction - try multiple sources in order of preference
      const titleSources = [
        () => $('meta[property="og:site_name"]').attr('content'),
        () => $('meta[property="og:title"]').attr('content'),
        () => $('meta[name="twitter:title"]').attr('content'),
        () => $('meta[name="application-name"]').attr('content'),
        () => $('meta[itemprop="name"]').attr('content'),
        () => metadata.title,
        () => metadata.publisher,
        () => $('title').text(),
        () => $('h1').first().text(),
      ];
      
      for (const getTitle of titleSources) {
        const titleValue = getTitle();
        if (titleValue && titleValue.trim()) {
          name = titleValue.trim();
          break;
        }
      }
      
      // Enhanced description extraction - try multiple sources
      const descriptionSources = [
        () => $('meta[property="og:description"]').attr('content'),
        () => $('meta[name="description"]').attr('content'),
        () => $('meta[name="twitter:description"]').attr('content'),
        () => $('meta[itemprop="description"]').attr('content'),
        () => metadata.description,
        () => {
          // Try JSON-LD structured data
          const jsonLd = $('script[type="application/ld+json"]').html();
          if (jsonLd) {
            try {
              const data = JSON.parse(jsonLd);
              return data.description || data.about || '';
            } catch {
              return '';
            }
          }
          return '';
        },
        () => {
          // Try to find descriptive content in specific semantic HTML
          const aboutText = $('.about, .description, .intro, .summary').first().text();
          if (aboutText && aboutText.length > 30) {
            return aboutText;
          }
          return '';
        },
        () => {
          // Get from first meaningful paragraph (skip short ones)
          let meaningfulParagraph = '';
          $('p').each((i, elem) => {
            const text = $(elem).text().trim();
            if (text.length > 50 && !text.includes('cookie') && !text.includes('Cookie')) {
              meaningfulParagraph = text;
              return false; // break the loop
            }
          });
          return meaningfulParagraph;
        }
      ];
      
      for (const getDescription of descriptionSources) {
        const descValue = getDescription();
        if (descValue && descValue.trim() && descValue.trim().length > 20) {
          description = descValue.trim();
          break;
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
      
      // Clean up the name - remove common suffixes and clean HTML entities
      if (name) {
        // Decode HTML entities
        name = name
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/&nbsp;/g, ' ');
        
        // Remove common page suffixes
        const suffixPatterns = [
          /\s*[-–—|•:]\s*(Home|Homepage|Official\s*Site|Welcome|Main\s*Page|Front\s*Page).*$/i,
          /\s*\|\s*.*$/,  // Remove everything after pipe
          /\s*[-–—]\s*$/,  // Remove trailing dashes
          /^\s*(Home|Homepage|Welcome|Main)\s*[-–—|•:]\s*/i,  // Remove prefixes
        ];
        
        for (const pattern of suffixPatterns) {
          name = name.replace(pattern, '');
        }
        
        name = name.trim();
      }
      
      // If name is still empty, too generic, or too long, try alternatives
      const urlObj = new URL(finalUrl);
      const genericNames = ['home', 'homepage', 'welcome', 'main', 'index', 'untitled'];
      
      if (!name || genericNames.includes(name.toLowerCase()) || name.length > 50) {
        // Try to extract a better name from the domain
        const domainParts = urlObj.hostname.replace('www.', '').split('.');
        let domainName = domainParts[0];
        
        // Handle special cases for known domains
        const knownDomains: { [key: string]: string } = {
          'upwork': 'Upwork',
          'linkedin': 'LinkedIn',
          'github': 'GitHub',
          'stackoverflow': 'Stack Overflow',
          'facebook': 'Facebook',
          'twitter': 'Twitter',
          'x': 'X (Twitter)',
          'youtube': 'YouTube',
          'amazon': 'Amazon',
          'google': 'Google',
          'microsoft': 'Microsoft',
          'apple': 'Apple',
        };
        
        if (knownDomains[domainName.toLowerCase()]) {
          name = knownDomains[domainName.toLowerCase()];
        } else {
          // Capitalize properly
          name = domainName
            .replace(/-/g, ' ')
            .replace(/_/g, ' ')
            .split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');
        }
      }
      
      // Clean up description - decode HTML entities and remove unwanted content
      if (description) {
        // Decode HTML entities
        description = description
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/&nbsp;/g, ' ')
          .replace(/\s+/g, ' ')  // Normalize whitespace
          .trim();
        
        // Remove cookie notices and other common junk
        const junkPatterns = [
          /This\s+site\s+uses\s+cookies.*/i,
          /We\s+use\s+cookies.*/i,
          /Cookie\s+Policy.*/i,
          /Accept\s+cookies.*/i,
          /JavaScript\s+is\s+disabled.*/i,
          /Please\s+enable\s+JavaScript.*/i,
        ];
        
        for (const pattern of junkPatterns) {
          description = description.replace(pattern, '').trim();
        }
      }
      
      // Ensure we have a description
      if (!description || description.length < 20) {
        // Create a meaningful description based on the site name
        const businessType = urlObj.hostname.includes('.org') ? 'organization' : 
                           urlObj.hostname.includes('.edu') ? 'educational institution' :
                           urlObj.hostname.includes('.gov') ? 'government website' : 
                           'platform';
        
        description = `${name} is a ${businessType} providing services and information to users worldwide.`;
      }
      
      // Limit description length properly
      if (description.length > 160) {
        // Try to cut at a sentence or word boundary
        let cutDescription = description.substring(0, 157);
        const lastPeriod = cutDescription.lastIndexOf('.');
        const lastSpace = cutDescription.lastIndexOf(' ');
        
        if (lastPeriod > 100) {
          description = cutDescription.substring(0, lastPeriod + 1);
        } else if (lastSpace > 100) {
          description = cutDescription.substring(0, lastSpace) + '...';
        } else {
          description = cutDescription + '...';
        }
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