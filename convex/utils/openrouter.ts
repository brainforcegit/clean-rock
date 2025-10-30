// OpenRouter helpers centralised for consistent usage across Convex functions

// Single model for all OpenRouter calls
export const OPENROUTER_MODEL = "google/gemini-2.5-flash" as const;

export type OR = {
  ok: boolean;
  status?: number;
  content?: string;
  error?: string;
  usageTokens?: number;
  id?: string;
  cost?: number;
};

export async function openRouterJSON(system: string, user: string): Promise<OR> {
  const key =
    process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_KEY;
  if (!key) return { ok: false, error: "Missing OPENROUTER_API_KEY" };
  const model = OPENROUTER_MODEL;
  const body = {
    model,
    messages: [
      { role: "system", content: system },
      { role: "user", content: (user || "").slice(0, 6000) },
    ],
    response_format: { type: "json_object" as const },
    usage: { include: true },
  };
  const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://trackings.ai",
      "X-Title": "Sentiment Orchestrator",
    },
    body: JSON.stringify(body),
  });
  const status = resp.status;
  let txt = "";
  try {
    txt = await resp.text();
  } catch {}
  try {
    const json: any = JSON.parse(txt);
    const content = json?.choices?.[0]?.message?.content;
    const usageTokens =
      json?.usage?.total_tokens ?? json?.usage?.output_tokens ?? undefined;
    const id = json?.id;
    const cost =
      typeof json?.usage?.cost === "number" ? json.usage.cost : undefined;
    return {
      ok: resp.ok,
      status,
      content,
      usageTokens,
      id,
      cost,
      error: resp.ok ? undefined : json?.error?.message || String(status),
    };
  } catch {
    return { ok: resp.ok, status, content: txt, error: resp.ok ? undefined : String(status) };
  }
}

export async function openRouterToolCall(
  system: string,
  user: string,
  toolName: string,
  parametersSchema: any,
): Promise<{ ok: boolean; status?: number; content?: string; error?: string; toolArgs?: any; cost?: number }>{
  const key =
    process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_KEY;
  if (!key) return { ok: false, error: "Missing OPENROUTER_API_KEY" };
  const model = OPENROUTER_MODEL; // unified model
  const tools = [
    { type: "function", function: { name: toolName, description: `Report data for ${toolName}` , parameters: parametersSchema } },
  ];
  const body: any = {
    model,
    messages: [
      { role: "system", content: system },
      { role: "user", content: (user || "").slice(0, 6000) },
    ],
    tools,
    tool_choice: { type: "function", function: { name: toolName } },
  };
  const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://trackings.ai",
      "X-Title": "Sentiment Orchestrator",
    },
    body: JSON.stringify(body),
  });
  const status = resp.status;
  let txt = "";
  try { txt = await resp.text(); } catch {}
  try {
    const json: any = JSON.parse(txt);
    const call = json?.choices?.[0]?.message?.tool_calls?.[0];
    const argsStr = call?.function?.arguments;
    const args = argsStr ? JSON.parse(argsStr) : undefined;
    const cost = typeof json?.usage?.cost === "number" ? json.usage.cost : undefined;
    return { ok: resp.ok, status, content: txt, toolArgs: args, cost, error: resp.ok ? undefined : json?.error?.message || String(status) };
  } catch {
    return { ok: resp.ok, status, content: txt, error: resp.ok ? undefined : String(status) };
  }
}

export async function openRouterJSONSchema(
  system: string,
  user: string,
  schema: any,
  name: string,
  modelOverride?: string,
): Promise<OR> {
  const key =
    process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_KEY;
  if (!key) return { ok: false, error: "Missing OPENROUTER_API_KEY" };
  const model = modelOverride || OPENROUTER_MODEL;
  const body = {
    model,
    messages: [
      { role: "system", content: system },
      { role: "user", content: (user || "").slice(0, 6000) },
    ],
    response_format: { type: "json_schema", json_schema: { name, schema, strict: true } } as any,
    structured_outputs: true,
    usage: { include: true },
  };
  const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://trackings.ai",
      "X-Title": "Sentiment Orchestrator",
    },
    body: JSON.stringify(body),
  });
  const status = resp.status;
  let txt = "";
  try { txt = await resp.text(); } catch {}
  try {
    const json: any = JSON.parse(txt);
    const content = json?.choices?.[0]?.message?.content;
    const usageTokens = json?.usage?.total_tokens ?? json?.usage?.output_tokens ?? undefined;
    const id = json?.id;
    const cost = typeof json?.usage?.cost === "number" ? json.usage.cost : undefined;
    return { ok: resp.ok, status, content, usageTokens, id, cost, error: resp.ok ? undefined : json?.error?.message || String(status) };
  } catch {
    return { ok: resp.ok, status, content: txt, error: resp.ok ? undefined : String(status) };
  }
}

export type OpenRouterWebSearchContext = {
  summary: string;
  insights: string[];
  sources?: { title?: string; url?: string }[];
};

export async function openRouterBusinessDescriptionResearch(
  projectName: string,
): Promise<{ ok: boolean; description?: string; cost?: number; error?: string }> {
  const key =
    process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_KEY;
  if (!key) return { ok: false, error: "Missing OPENROUTER_API_KEY" };

  const model = `${OPENROUTER_MODEL}:online`;

  const system =
    "You are a comprehensive business description writer. Your job is to research a company/product/service and write a detailed third-person description that thoroughly explains what they do, their features, capabilities, target audience, and value propositions. Write in a professional, informative tone that provides extensive detail about the product or service.";

  const user = `Research "${projectName}" and write a comprehensive third-person business description. 

Requirements:
- Write in third person ("[Company/Product] is...", "It provides...", "The platform...")
- Provide extensive detail about features, capabilities, and functionality
- Explain who the target audience is and what problems it solves
- Include specific technical details, integrations, and unique selling points
- Describe the platform's architecture, tools, and ecosystem if applicable
- Keep it professional and informative
- Do NOT include citations, links, or references
- Do NOT mention "Based on web research" or similar phrases
- Be thorough and detailed (aim for 4-6 sentences)
- Focus on explaining what the product/service does and how it works

Example format:
"[Product/Company] is a [category] that [main purpose]. It provides [key features] including [specific capabilities]. The platform serves [target audience] by [specific benefits]. Key features include [detailed feature list]. It specializes in [unique value propositions] and offers [additional capabilities]."

Generate a comprehensive business description without any citations or external references.`;

  const body = {
    model,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user.slice(0, 4000) },
    ],
    web_search: true,
    web_search_mode: "auto",
    search_results: true,
    usage: { include: true },
  };

  const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://trackings.ai",
      "X-Title": "Business Description Generator",
    },
    body: JSON.stringify(body),
  });

  const status = resp.status;
  let txt = "";
  try {
    txt = await resp.text();
  } catch {}

  try {
    const json: any = JSON.parse(txt);
    const content = json?.choices?.[0]?.message?.content;
    const cost =
      typeof json?.usage?.cost === "number" ? json.usage.cost : undefined;

    if (!resp.ok) {
      return {
        ok: false,
        error: json?.error?.message || String(status),
        cost,
      };
    }

    if (!content || typeof content !== "string") {
      return {
        ok: false,
        error: "No content generated",
        cost,
      };
    }

    return { ok: true, description: content.trim(), cost };
  } catch {
    return { ok: resp.ok, error: resp.ok ? undefined : String(status) };
  }
}

export async function openRouterKeywordWebResearch(
  seedKeywords: string[],
  businessDescription?: string | null,
): Promise<{ ok: boolean; context?: OpenRouterWebSearchContext; cost?: number; error?: string }> {
  const key =
    process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_KEY;
  if (!key) return { ok: false, error: "Missing OPENROUTER_API_KEY" };

  const model = `${OPENROUTER_MODEL}:online`;
  const dedupedSeeds = Array.from(
    new Set(
      seedKeywords
        .map((kw) => kw?.trim())
        .filter((kw): kw is string => !!kw && kw.length > 0),
    ),
  ).slice(0, 12);

  if (dedupedSeeds.length === 0) {
    return { ok: true, context: { summary: "", insights: [] } };
  }

  const system =
    "You are a precise web research assistant. Your job is to search the web and provide FOCUSED, ACCURATE context about the EXACT keywords provided. Stay strictly on-topic.\n\nAlways reply with strict JSON that matches the provided schema.";

  const businessSection = businessDescription?.trim()
    ? `\n\nBusiness Context: ${businessDescription.trim()}`
    : "";

  const user = `Research these EXACT keywords:\n- ${dedupedSeeds.join(
    "\n- ",
  )}${businessSection}\n\n🚨 CRITICAL: Only provide information about the EXACT keywords listed above. Do NOT expand to general categories, adjacent topics, or unrelated concepts.\n\nYour task:\n1) **Define**: What do these SPECIFIC keywords refer to? (product name, service, tool, concept)\n2) **Identify**: Are these real products/services? What are their official names?\n3) **Competitors**: What are direct competitors or alternatives to these specific items?\n4) **Context**: What specific industry/domain do THESE keywords belong to?\n5) **Usage**: How do people actually search for or discuss THESE specific items?\n\nFocus ONLY on the keywords provided. If a keyword refers to a specific product like "claude code", research that exact product, not general AI coding tools.\n\nReturn structured JSON with:\n- **summary**: Clear explanation of what THESE SPECIFIC keywords mean (<=80 words)\n- **insights**: 4-6 focused insights about THESE keywords, their competitors, and how they're used\n- **sources**: Top 3-5 most relevant sources`;

  const schema = {
    type: "object",
    additionalProperties: false,
    required: ["summary", "insights"],
    properties: {
      summary: { type: "string" },
      insights: {
        type: "array",
        minItems: 1,
        items: { type: "string" },
      },
      sources: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            title: { type: "string" },
            url: { type: "string" },
          },
          required: [],
        },
      },
    },
  };

  const body = {
    model,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user.slice(0, 6000) },
    ],
    response_format: {
      type: "json_schema",
      json_schema: { name: "web_research_summary", schema, strict: true },
    },
    structured_outputs: true,
    web_search: true,
    web_search_mode: "auto",
    search_results: true,
    usage: { include: true },
  };

  const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "https://trackings.ai",
      "X-Title": "Sentiment Orchestrator",
    },
    body: JSON.stringify(body),
  });

  const status = resp.status;
  let txt = "";
  try {
    txt = await resp.text();
  } catch {}

  try {
    const json: any = JSON.parse(txt);
    const content = json?.choices?.[0]?.message?.content;
    const cost =
      typeof json?.usage?.cost === "number" ? json.usage.cost : undefined;

    if (!resp.ok) {
      return {
        ok: false,
        error: json?.error?.message || String(status),
        cost,
      };
    }

    const parsed =
      typeof content === "string"
        ? safeParseJSON(content)
        : Array.isArray(content)
          ? content[0]
          : content;

    if (!parsed || typeof parsed !== "object") {
      return {
        ok: false,
        error: "Web search response was empty",
        cost,
      };
    }

    const context: OpenRouterWebSearchContext = {
      summary: typeof parsed.summary === "string" ? parsed.summary : "",
      insights: Array.isArray(parsed.insights)
        ? parsed.insights.filter((item: any) => typeof item === "string")
        : [],
      sources: Array.isArray(parsed.sources)
        ? parsed.sources
            .filter((item: any) => item && typeof item === "object")
            .map((item: any) => ({
              title: typeof item.title === "string" ? item.title : undefined,
              url: typeof item.url === "string" ? item.url : undefined,
            }))
        : undefined,
    };

    return { ok: true, context, cost };
  } catch {
    return { ok: resp.ok, error: resp.ok ? undefined : String(status) };
  }
}

export async function openRouterClassifyReviews(
  texts: string[],
): Promise<{ results: { label: "positive" | "neutral" | "negative"; confidence?: number }[] | null; cost?: number }> {
  if (!texts || texts.length === 0) return { results: [], cost: 0 };
  const system =
    'You are a strict sentiment classifier.\nFor each review in the provided array, assign label one of {positive, neutral, negative} and an optional confidence 0..1.\nReturn ONLY minified JSON: [{"label":"positive|neutral|negative","confidence":0..1}] with the same length/order as input.';
  const user = JSON.stringify({ reviews: texts.slice(0, 10) });
  const res = await openRouterJSON(system, user);
  const arr = extractFirstJsonArray(res.content || "") || safeParseJSON(res.content);
  if (Array.isArray(arr)) return { results: arr as any, cost: res.cost };
  return { results: null, cost: res.cost };
}

export function estimateORCostUSD(tokens?: number): number | undefined {
  if (typeof tokens !== "number") return undefined;
  const rate = parseFloat(process.env.OPENROUTER_USD_PER_1K_TOKENS || "0");
  if (!rate || isNaN(rate)) return undefined;
  return (tokens / 1000) * rate;
}

// Lightweight JSON helpers used internally
export function safeParseJSON(txt: any): any {
  try { return JSON.parse(typeof txt === "string" ? txt : ""); } catch { return null; }
}

export function extractFirstJsonArray(text?: string): any[] | null {
  if (!text || typeof text !== "string") return null;
  const cleaned = text.trim().replace(/^```(json)?/i, "").replace(/```$/i, "").trim();
  try {
    const direct = JSON.parse(cleaned);
    if (Array.isArray(direct)) return direct;
    if (typeof direct === "object" && Array.isArray((direct as any).items)) return (direct as any).items;
  } catch {}
  const start = cleaned.indexOf("[");
  const end = cleaned.lastIndexOf("]");
  if (start >= 0 && end > start) {
    const slice = cleaned.slice(start, end + 1);
    try { const arr = JSON.parse(slice); if (Array.isArray(arr)) return arr; } catch {}
  }
  return null;
}
