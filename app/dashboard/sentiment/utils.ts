export function normalizeCitationUrl(rawUrl: string | undefined): string | undefined {
  if (!rawUrl) return undefined;
  try {
    const url = new URL(rawUrl);
    const isVertexHost =
      url.hostname.includes("vertexaisearch.cloud.google.com") ||
      url.hostname.includes("grounding-api-redirect") ||
      url.searchParams.has("url");

    if (!isVertexHost) {
      return rawUrl;
    }

    const paramKeys = ["url", "q", "resource", "target", "redirect"];
    for (const key of paramKeys) {
      const candidate = url.searchParams.get(key);
      if (!candidate) continue;
      const decoded = safeDecode(candidate);
      if (decoded.startsWith("http")) {
        return decoded.split(" ")[0];
      }
    }

    if (url.pathname && url.pathname.startsWith("/url")) {
      const alt = url.searchParams.get("q");
      if (alt) {
        const decoded = safeDecode(alt);
        if (decoded.startsWith("http")) {
          return decoded.split(" ")[0];
        }
      }
    }
  } catch {
    // fall through
  }

  return rawUrl;
}

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
