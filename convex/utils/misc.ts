// Small generic helpers (time, arrays, citations)

export function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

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

