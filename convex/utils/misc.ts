// Small generic helpers (time, arrays, citations)

export function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

const VERTEX_REGEX =
  /vertexaisearch|grounding-api-redirect|vertexaisearch\.cloud\.google\.com/i;

export function mergeCitations(
  a: { title: string; url: string }[],
  b: { title: string; url: string }[],
): { title: string; url: string }[] {
  const out: { title: string; url: string }[] = [];
  const seen = new Set<string>();
  for (const arr of [a || [], b || []]) {
    for (const c of arr) {
      const u = (c?.url || "").trim();
      if (!u) continue;
      const key = (c.title || "") + "|" + u;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ title: c.title || u, url: u });
    }
  }
  return out.slice(0, 20);
}

const RESOLVE_TIMEOUT_MS = 5000;

async function resolveRedirect(url: string): Promise<string> {
  const attempt = async (method: "HEAD" | "GET"): Promise<string> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), RESOLVE_TIMEOUT_MS);
    try {
      const res = await fetch(url, {
        method,
        redirect: "follow",
        headers: {
          "User-Agent": "TrackingsAI-URLResolver/1.0",
        },
        signal: controller.signal,
      });
      if (method === "HEAD" && res.status === 405) {
        return attempt("GET");
      }
      return res.url || url;
    } catch {
      if (method === "HEAD") return attempt("GET");
      return url;
    } finally {
      clearTimeout(timeout);
    }
  };
  return attempt("HEAD");
}

export async function normalizeCitations(
  citations: { title: string; url: string }[],
): Promise<{ title: string; url: string }[]> {
  const resolved = await Promise.all(
    citations.map(async (c) => {
      const url = (c.url || "").trim();
      if (!url) return c;
      if (!VERTEX_REGEX.test(url)) return c;
      try {
        const finalUrl = await resolveRedirect(url);
        return { ...c, url: finalUrl };
      } catch {
        return c;
      }
    }),
  );
  return resolved;
}

export function monthYearLabel(d: Date): string {
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  return `${months[d.getMonth()]} ${d.getFullYear()}`;
}
