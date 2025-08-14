import { NextRequest, NextResponse } from 'next/server';

// Simple helper to extract meta content using regex (Edge-compatible)
function extractMetaContent(html: string, property: string): string | null {
  // Try property attribute first (OpenGraph)
  let regex = new RegExp(`<meta[^>]*property=["']${property}["'][^>]*content=["']([^"']+)["']`, 'i');
  let match = html.match(regex);
  if (match) return match[1];
  
  // Try name attribute (standard meta tags)
  regex = new RegExp(`<meta[^>]*name=["']${property}["'][^>]*content=["']([^"']+)["']`, 'i');
  match = html.match(regex);
  if (match) return match[1];
  
  // Try content first variant
  regex = new RegExp(`<meta[^>]*content=["']([^"']+)["'][^>]*(?:property|name)=["']${property}["']`, 'i');
  match = html.match(regex);
  if (match) return match[1];
  
  return null;
}

// Extract title from HTML
function extractTitle(html: string): string {
  // Try OpenGraph title first (most reliable)
  let title = extractMetaContent(html, 'og:title') || 
              extractMetaContent(html, 'og:site_name') ||
              extractMetaContent(html, 'twitter:title');
  
  // Fallback to title tag
  if (!title) {
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    title = titleMatch ? titleMatch[1] : '';
  }
  
  // Clean up the title
  if (title) {
    // Decode basic HTML entities
    title = title
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .trim();
  }
  
  return title || '';
}

// Extract description from HTML
function extractDescription(html: string): string {
  // Try standard meta description sources
  let description = extractMetaContent(html, 'og:description') ||
                   extractMetaContent(html, 'description') ||
                   extractMetaContent(html, 'twitter:description');
  
  // Clean up the description
  if (description) {
    // Decode basic HTML entities
    description = description
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    
    // Limit length
    if (description.length > 160) {
      description = description.substring(0, 157) + '...';
    }
  }
  
  return description || '';
}

// Extract logo/image from HTML
function extractLogo(html: string, baseUrl: string): string {
  // Try various image sources in order of preference
  let logo = extractMetaContent(html, 'og:image') ||
             extractMetaContent(html, 'twitter:image') ||
             extractMetaContent(html, 'twitter:image:src');
  
  // Try to find favicon or apple-touch-icon
  if (!logo) {
    const appleIconMatch = html.match(/<link[^>]*rel=["']apple-touch-icon["'][^>]*href=["']([^"']+)["']/i);
    const iconMatch = html.match(/<link[^>]*rel=["'](?:icon|shortcut icon)["'][^>]*href=["']([^"']+)["']/i);
    logo = appleIconMatch?.[1] || iconMatch?.[1] || '/favicon.ico';
  }
  
  // Convert relative URLs to absolute
  if (logo && !logo.startsWith('http')) {
    const urlObj = new URL(baseUrl);
    if (logo.startsWith('//')) {
      logo = `https:${logo}`;
    } else if (logo.startsWith('/')) {
      logo = `${urlObj.protocol}//${urlObj.host}${logo}`;
    } else {
      logo = `${urlObj.protocol}//${urlObj.host}/${logo}`;
    }
  }
  
  return logo || '';
}

// Normalize URL
function normalizeUrl(url: string): string {
  let normalized = url.trim();
  
  // Remove trailing slashes
  normalized = normalized.replace(/\/+$/, '');
  
  // Add protocol if missing
  if (!normalized.includes('://')) {
    normalized = `https://${normalized}`;
  }
  
  return normalized;
}

export const runtime = 'edge'; // Specify Edge runtime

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
    
    // Fetch the website with a real browser user agent
    const response = await fetch(normalizedUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(10000), // 10 second timeout
    });

    if (!response.ok) {
      // Try without www or with www
      let alternativeUrl = normalizedUrl;
      if (normalizedUrl.includes('://www.')) {
        alternativeUrl = normalizedUrl.replace('://www.', '://');
      } else {
        const urlObj = new URL(normalizedUrl);
        alternativeUrl = `${urlObj.protocol}//www.${urlObj.host}${urlObj.pathname}`;
      }
      
      const altResponse = await fetch(alternativeUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(10000),
      });
      
      if (altResponse.ok) {
        const html = await altResponse.text();
        const finalUrl = altResponse.url || alternativeUrl;
        
        const title = extractTitle(html);
        const description = extractDescription(html);
        const logo = extractLogo(html, finalUrl);
        
        // Use domain as fallback for title
        const urlObj = new URL(finalUrl);
        const fallbackName = urlObj.hostname.replace('www.', '').split('.')[0];
        
        return NextResponse.json({
          name: title || fallbackName,
          description: description || `Website for ${title || fallbackName}`,
          logo: logo || `${urlObj.protocol}//${urlObj.host}/favicon.ico`,
          website: finalUrl,
        });
      }
    }

    const html = await response.text();
    const finalUrl = response.url || normalizedUrl;
    
    const title = extractTitle(html);
    const description = extractDescription(html);
    const logo = extractLogo(html, finalUrl);
    
    // Use domain as fallback for title
    const urlObj = new URL(finalUrl);
    const fallbackName = urlObj.hostname.replace('www.', '').split('.')[0];
    
    return NextResponse.json({
      name: title || fallbackName,
      description: description || `Website for ${title || fallbackName}`,
      logo: logo || `${urlObj.protocol}//${urlObj.host}/favicon.ico`,
      website: finalUrl,
    });
    
  } catch (error) {
    console.error('Error fetching website metadata:', error);
    
    // Try to return basic info from URL alone
    try {
      const urlObj = new URL(normalizeUrl(url));
      const domainName = urlObj.hostname.replace('www.', '').split('.')[0];
      
      return NextResponse.json({
        name: domainName,
        description: `Website for ${domainName}`,
        logo: `${urlObj.protocol}//${urlObj.host}/favicon.ico`,
        website: urlObj.href,
      });
    } catch {
      return NextResponse.json(
        { 
          error: 'Failed to fetch website metadata',
          suggestion: 'Please enter the details manually'
        },
        { status: 500 }
      );
    }
  }
}