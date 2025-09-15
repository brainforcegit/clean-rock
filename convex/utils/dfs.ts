// DataForSEO LLM helper
// Keeps runtime-compatible auth (btoa) and response shaping consistent with existing calls

export type DFSOut = {
  ok: boolean;
  text?: string;
  citations?: { title: string; url: string }[];
  cost?: number;
};

export async function dfsLLM(
  enginePath: string,
  model: string,
  userPrompt: string,
): Promise<DFSOut> {
  const username = process.env.DATAFORSEO_USERNAME;
  const password = process.env.DATAFORSEO_PASSWORD;
  if (!username || !password) return { ok: true };
  const endpoint = `https://api.dataforseo.com/v3/ai_optimization/${enginePath}/llm_responses/live`;

  // Use web-safe base64 (btoa available in Convex actions)
  const credentials = btoa(`${username}:${password}`);
  const resp = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      {
        user_prompt: userPrompt,
        model_name: model,
        web_search: true,
        ...(enginePath === "chat_gpt" ? { force_web_search: true } : {}),
      },
    ]),
  });
  if (!resp.ok) return { ok: false };
  const data = await resp.json();
  const task = (data as any)?.tasks?.[0];
  const r0 = task?.result?.[0];
  const items: any[] = r0?.items || [];
  const allSections: any[] = items.flatMap((it: any) =>
    Array.isArray(it?.sections) ? it.sections : [],
  );
  const textSections: any[] = allSections.filter((s: any) => s?.type === "text");
  const text = textSections
    .map((s: any) => s.text)
    .filter(Boolean)
    .join("\n\n");
  const citations = textSections
    .flatMap((s: any) => (Array.isArray(s.annotations) ? s.annotations : []))
    .map((a: any) => ({ title: a?.title, url: a?.url }))
    .filter((c: any) => c && c.url);
  return { ok: true, text, citations, cost: task?.cost };
}

