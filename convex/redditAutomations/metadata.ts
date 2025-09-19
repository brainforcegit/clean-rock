import { decodeHtml } from "./utils";

type Metadata = {
  title?: string;
  description?: string;
  image?: string;
  icon?: string;
};

export async function fetchHomepageMetadata(domain: string): Promise<Metadata> {
  try {
    const res = await fetch(domain, {
      headers: { "User-Agent": "trackings-ai/1.0" },
    });

    if (!res.ok) return {};
    const html = await res.text();
    return parseHtmlMetadata(html, domain);
  } catch (error) {
    console.warn("Failed to fetch homepage metadata", error);
    return {};
  }
}

function parseHtmlMetadata(html: string, baseUrl?: string): Metadata {
  const getMeta = (attr: string) => {
    const regex = new RegExp(`<meta[^>]+${attr}=["']([^"']+)["'][^>]*>`, "i");
    const match = html.match(regex);
    return match ? decodeHtml(match[1]) : undefined;
  };

  const titleMatch = html.match(/<title>([^<]*)<\/title>/i);
  const ogTitle = getMeta('property="og:title"');
  const ogDescription = getMeta('property="og:description"');
  const metaDescription = getMeta('name="description"');
  const ogImage = getMeta('property="og:image"');
  const iconMatch = html.match(
    /<link[^>]+rel=\"(?:shortcut )?icon\"[^>]*href=["']([^"']+)["'][^>]*>/i,
  );

  const resolveUrl = (value: string | undefined) => {
    if (!value) return undefined;
    if (/^https?:\/\//i.test(value)) return value;
    if (!baseUrl) return value;

    try {
      return new URL(value, baseUrl).toString();
    } catch {
      return value;
    }
  };

  return {
    title: ogTitle || (titleMatch ? decodeHtml(titleMatch[1]) : undefined),
    description: ogDescription || metaDescription,
    image: resolveUrl(ogImage),
    icon: resolveUrl(iconMatch ? decodeHtml(iconMatch[1]) : undefined),
  };
}

export function buildBusinessSummary(
  metadata: Metadata,
  additionalInfo?: string,
) {
  return [metadata.title, metadata.description, additionalInfo]
    .filter((value) => !!value?.trim())
    .join("\n");
}
