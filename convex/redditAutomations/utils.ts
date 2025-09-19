export function encodeBase64(value: string): string {
  if (typeof globalThis.Buffer !== "undefined") {
    return globalThis.Buffer.from(value, "utf-8").toString("base64");
  }

  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const encoder = typeof TextEncoder !== "undefined" ? new TextEncoder() : null;
  const bytes = encoder
    ? encoder.encode(value)
    : new Uint8Array([...value].map((ch) => ch.charCodeAt(0)));

  let output = "";
  let i = 0;

  for (; i + 2 < bytes.length; i += 3) {
    const triple = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    output += chars[(triple >> 18) & 63];
    output += chars[(triple >> 12) & 63];
    output += chars[(triple >> 6) & 63];
    output += chars[triple & 63];
  }

  if (i < bytes.length) {
    const remaining = bytes.length - i;
    const triple = (bytes[i] << 16) | (remaining === 2 ? bytes[i + 1] << 8 : 0);
    output += chars[(triple >> 18) & 63];
    output += chars[(triple >> 12) & 63];

    if (remaining === 2) {
      output += chars[(triple >> 6) & 63];
      output += "=";
    } else {
      output += "=";
      output += "=";
    }
  }

  return output;
}

export function normalizeDomain(domain: string) {
  const trimmed = domain.trim();
  if (!trimmed) throw new Error("Domain is required");
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function decodeHtml(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}
