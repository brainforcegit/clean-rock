import { NextResponse } from "next/server";

const isHttpUrl = (url: unknown): url is string =>
  typeof url === 'string' && /^https?:\/\//i.test(url);

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const url = searchParams.get('url');
    if (!isHttpUrl(url)) return NextResponse.json({ url }, { status: 200 });

    const attempt = async (method: 'HEAD' | 'GET') => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch(url!, {
          method,
          redirect: 'follow',
          headers: { 'User-Agent': 'TrackingsAI-URLResolver/1.0' },
          signal: controller.signal,
        });
        if (method === 'HEAD' && res.status === 405) {
          return attempt('GET');
        }
        return res.url || url;
      } catch {
        if (method === 'HEAD') return attempt('GET');
        return url!;
      } finally {
        clearTimeout(timeout);
      }
    };

    const finalUrl = await attempt('HEAD');
    return NextResponse.json({ url: finalUrl }, { status: 200 });
  } catch {
    return NextResponse.json({ url: null }, { status: 200 });
  }
}

