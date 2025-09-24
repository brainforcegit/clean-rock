// Minimal wrapper for BuyUpvotes partner API
// Uses process.env.BUYUPVOTES_API_KEY

type SubmitCommentOk = {
  message: string;
  order_number: string;
};

type SubmitUpvoteOk = {
  message: string;
  order_number: string;
};

type StatusOk = {
  order_number: string;
  status: string; // e.g., "Completed", "In progress"
  service?: string;
  vote_quantity?: number;
  votes_delivered?: number;
};

type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string; status?: number };

const BASE = "https://api.buyupvotes.io" as const;

function getKey(): string | undefined {
  return process.env.BUYUPVOTES_API_KEY || process.env.NEXT_PUBLIC_BUYUPVOTES_KEY;
}

async function postJson<T>(path: string, body: any): Promise<ApiResult<T>> {
  const key = getKey();
  if (!key) return { ok: false, error: "Missing BUYUPVOTES_API_KEY" };
  try {
    const res = await fetch(`${BASE}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": key,
      },
      body: JSON.stringify(body),
    });
    const status = res.status;
    const text = await res.text();
    try {
      const json = JSON.parse(text);
      if (res.ok) return { ok: true, data: json as T };
      return { ok: false, error: json?.message || String(status), status };
    } catch {
      return { ok: false, error: text || String(status), status };
    }
  } catch (e: any) {
    return { ok: false, error: e?.message || "Network error" };
  }
}

export async function submitComment(link: string, content: string): Promise<ApiResult<SubmitCommentOk>> {
  return postJson<SubmitCommentOk>("/comment_order/submit/", { link, content });
}

export async function commentStatus(orderNumber: string): Promise<ApiResult<StatusOk>> {
  return postJson<StatusOk>("/comment_order/status/", { order_number: orderNumber });
}

export async function submitUpvote(link: string, quantity: number, service: 1|2|3|4, speed: 12|30|60|120|180|240|300): Promise<ApiResult<SubmitUpvoteOk>> {
  return postJson<SubmitUpvoteOk>("/upvote_order/submit/", { link, quantity, service, speed });
}

export async function upvoteStatus(orderNumber: string): Promise<ApiResult<StatusOk>> {
  return postJson<StatusOk>("/upvote_order/status/", { order_number: orderNumber });
}

