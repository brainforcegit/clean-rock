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

    // Ensure URL has protocol
    let formattedUrl = url;
    if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
      formattedUrl = `https://${formattedUrl}`;
    }

    // Fetch the website HTML
    const response = await fetch(formattedUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      },
      signal: AbortSignal.timeout(10000), // 10 second timeout
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch website: ${response.status}`);
    }

    const html = await response.text();

    // Extract metadata using regex (simple parsing)
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const descriptionMatch = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i) ||
                            html.match(/<meta[^>]*property=["']og:description["'][^>]*content=["']([^"']+)["']/i);
    const ogImageMatch = html.match(/<meta[^>]*property=["']og:image["'][^>]*content=["']([^"']+)["']/i);
    const faviconMatch = html.match(/<link[^>]*rel=["'](?:icon|shortcut icon)["'][^>]*href=["']([^"']+)["']/i) ||
                        html.match(/<link[^>]*href=["']([^"']+)["'][^>]*rel=["'](?:icon|shortcut icon)["']/i);

    // Parse base URL for resolving relative paths
    const urlObj = new URL(formattedUrl);
    const baseUrl = `${urlObj.protocol}//${urlObj.host}`;

    // Process logo/favicon URL
    let logo = ogImageMatch?.[1] || faviconMatch?.[1] || '/favicon.ico';
    if (logo && !logo.startsWith('http')) {
      if (logo.startsWith('//')) {
        logo = `https:${logo}`;
      } else if (logo.startsWith('/')) {
        logo = `${baseUrl}${logo}`;
      } else {
        logo = `${baseUrl}/${logo}`;
      }
    }

    // Extract site name from title or og:site_name
    const siteNameMatch = html.match(/<meta[^>]*property=["']og:site_name["'][^>]*content=["']([^"']+)["']/i);
    let name = siteNameMatch?.[1] || titleMatch?.[1] || '';
    
    // Clean up the name (remove common suffixes)
    name = name.replace(/\s*[-–|]\s*.*$/, '').trim();

    const metadata = {
      name: name || urlObj.hostname.replace('www.', ''),
      description: descriptionMatch?.[1] || `Website for ${name || urlObj.hostname}`,
      logo: logo,
      website: formattedUrl,
    };

    return NextResponse.json(metadata);
  } catch (error) {
    console.error('Error fetching website metadata:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch website metadata',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}