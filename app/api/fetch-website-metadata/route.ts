import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();
    
    if (!url) {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      );
    }

    // Clean and format the URL
    let formattedUrl = url.trim();
    
    // Remove any trailing slashes
    formattedUrl = formattedUrl.replace(/\/+$/, '');
    
    // Add protocol if missing
    if (!formattedUrl.includes('://')) {
      // Default to https
      formattedUrl = `https://${formattedUrl}`;
    } else if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
      // Has :// but wrong protocol
      formattedUrl = `https://${formattedUrl.split('://')[1]}`;
    }

    // Try with the formatted URL first
    let response;
    let finalUrl = formattedUrl;
    
    try {
      response = await fetch(formattedUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Accept-Encoding': 'gzip, deflate, br',
          'Cache-Control': 'no-cache',
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(15000), // 15 second timeout
      });
    } catch (error) {
      // If https fails, try http
      const httpUrl = formattedUrl.replace('https://', 'http://');
      try {
        response = await fetch(httpUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          },
          redirect: 'follow',
          signal: AbortSignal.timeout(15000),
        });
        finalUrl = httpUrl;
      } catch (httpError) {
        // If both fail, try without www
        if (formattedUrl.includes('www.')) {
          const noWwwUrl = formattedUrl.replace('www.', '');
          response = await fetch(noWwwUrl, {
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            },
            redirect: 'follow',
            signal: AbortSignal.timeout(15000),
          });
          finalUrl = noWwwUrl;
        } else {
          throw httpError;
        }
      }
    }

    if (!response || !response.ok) {
      throw new Error(`Failed to fetch website: ${response?.status || 'Unknown error'}`);
    }

    const html = await response.text();

    // Extract metadata using multiple strategies
    // Try to get title
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const ogTitleMatch = html.match(/<meta[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i);
    const twitterTitleMatch = html.match(/<meta[^>]*name=["']twitter:title["'][^>]*content=["']([^"']+)["']/i);
    
    // Try to get description
    const descriptionMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) ||
                            html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i) ||
                            html.match(/<meta[^>]*name=["']twitter:description["'][^>]*content=["']([^"']+)["']/i);
    
    // Try to get image/logo
    const ogImageMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
    const twitterImageMatch = html.match(/<meta[^>]*name=["']twitter:image["'][^>]*content=["']([^"']+)["']/i);
    const appleTouchIconMatch = html.match(/<link[^>]*rel=["']apple-touch-icon["'][^>]*href=["']([^"']+)["']/i);
    const faviconMatch = html.match(/<link[^>]*rel=["'](?:icon|shortcut icon)["'][^>]*href=["']([^"']+)["']/i) ||
                        html.match(/<link[^>]*href=["']([^"']+)["'][^>]*rel=["'](?:icon|shortcut icon)["']/i);

    // Parse base URL for resolving relative paths
    const urlObj = new URL(finalUrl);
    const baseUrl = `${urlObj.protocol}//${urlObj.host}`;

    // Process logo/favicon URL (prioritize higher quality images)
    let logo = ogImageMatch?.[1] || 
               twitterImageMatch?.[1] || 
               appleTouchIconMatch?.[1] || 
               faviconMatch?.[1] || 
               '/favicon.ico';
    
    if (logo && !logo.startsWith('http')) {
      if (logo.startsWith('//')) {
        logo = `https:${logo}`;
      } else if (logo.startsWith('/')) {
        logo = `${baseUrl}${logo}`;
      } else {
        logo = `${baseUrl}/${logo}`;
      }
    }

    // Extract site name from multiple sources
    const siteNameMatch = html.match(/<meta[^>]*property=["']og:site_name["'][^>]*content=["']([^"']+)["']/i);
    const applicationNameMatch = html.match(/<meta[^>]*name=["']application-name["'][^>]*content=["']([^"']+)["']/i);
    
    let name = siteNameMatch?.[1] || 
               applicationNameMatch?.[1] || 
               ogTitleMatch?.[1] || 
               titleMatch?.[1] || 
               '';
    
    // Clean up the name (remove common suffixes like " - Home", " | Official Site", etc.)
    name = name
      .replace(/\s*[-–|•]\s*(Home|Homepage|Official\s*Site|Welcome).*$/i, '')
      .replace(/\s*[-–|•]\s*$/, '')
      .trim();

    // If name is still empty or too generic, use the domain name
    if (!name || name.toLowerCase() === 'home' || name.toLowerCase() === 'homepage') {
      name = urlObj.hostname
        .replace('www.', '')
        .split('.')[0] // Get first part of domain
        .replace(/-/g, ' ') // Replace hyphens with spaces
        .replace(/\b\w/g, l => l.toUpperCase()); // Capitalize first letters
    }

    // Clean up description
    let description = descriptionMatch?.[1] || '';
    if (!description) {
      // Try to extract from first paragraph tag
      const paragraphMatch = html.match(/<p[^>]*>([^<]{50,300})/i);
      description = paragraphMatch?.[1] || `${name} - AI search ranking tracking`;
    }
    
    // Limit description length
    if (description.length > 160) {
      description = description.substring(0, 157) + '...';
    }

    const metadata = {
      name: name,
      description: description,
      logo: logo,
      website: finalUrl,
    };

    return NextResponse.json(metadata);
  } catch (error) {
    console.error('Error fetching website metadata:', error);
    
    // Provide more helpful error messages
    let errorMessage = 'Failed to fetch website metadata';
    let errorDetails = 'Unknown error';
    
    if (error instanceof Error) {
      errorDetails = error.message;
      
      if (error.message.includes('fetch')) {
        errorMessage = 'Could not connect to the website. Please check the URL and try again.';
      } else if (error.message.includes('timeout')) {
        errorMessage = 'The website took too long to respond. Please try again.';
      } else if (error.message.includes('Invalid URL')) {
        errorMessage = 'The URL appears to be invalid. Please check and try again.';
      }
    }
    
    return NextResponse.json(
      { 
        error: errorMessage,
        details: errorDetails,
        suggestion: 'Try entering the full URL including https:// or http://'
      },
      { status: 500 }
    );
  }
}