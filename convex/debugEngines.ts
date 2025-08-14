import { action } from "./_generated/server";
import { v } from "convex/values";

// Debug each AI engine individually
export const testIndividualEngine = action({
  args: {
    engine: v.string(),
    keyword: v.string(),
  },
  handler: async (ctx, { engine, keyword }) => {
    const DATAFORSEO_CONFIG = {
      baseURL: "https://api.dataforseo.com/v3/ai_optimization",
      timeout: 120000,
    };

    const AI_ENGINE_CONFIGS = {
      chatgpt: {
        model_name: "gpt-4o-mini",
        temperature: 0.1,
        max_output_tokens: 1000,
        web_search: true,
        force_web_search: true,
        web_search_country_iso_code: "US",
        web_search_city: "New York",
      },
      claude: {
        model_name: "claude-3-5-sonnet-latest",
        temperature: 0.1,
        max_output_tokens: 1000,
        web_search: true,
        force_web_search: true,
        web_search_country_iso_code: "US",
      },
      gemini: {
        model_name: "gemini-2.5-flash",
        temperature: 0.1,
        max_output_tokens: 1000,
        web_search: true,
      },
      perplexity: {
        model_name: "sonar-pro",
        temperature: 0.1,
        max_output_tokens: 1000,
        web_search: true,
      },
    } as const;

    try {
      const config = AI_ENGINE_CONFIGS[engine as keyof typeof AI_ENGINE_CONFIGS];
      if (!config) {
        throw new Error(`Unknown engine: ${engine}`);
      }

      // Map engine name to correct DataForSEO API path
      const enginePaths = {
        chatgpt: "chat_gpt",
        claude: "claude", 
        gemini: "gemini",
        perplexity: "perplexity"
      } as const;
      
      const enginePath = enginePaths[engine as keyof typeof enginePaths] || engine;
      const endpoint = `${DATAFORSEO_CONFIG.baseURL}/${enginePath}/llm_responses/live`;
      
      const credentials = btoa(
        `${process.env.DATAFORSEO_USERNAME}:${process.env.DATAFORSEO_PASSWORD}`
      );

      const currentYear = new Date().getFullYear();
      const prompt = `Do a search for the top 20 companies/websites/apps/tools/services for "${keyword}" in ${currentYear}? Please provide a numbered list of companies. Make the company names/websites bolded so they appear bold.`;

      console.log(`Testing ${engine}:`, endpoint);

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([{
          user_prompt: prompt,
          ...config,
        }]),
      });

      console.log(`${engine} response status:`, response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.log(`${engine} error response:`, errorText);
        throw new Error(`${engine} API Error: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      console.log(`${engine} response:`, JSON.stringify(data, null, 2));

      // Validate response structure
      if (!data.tasks?.[0]?.result?.[0]?.items?.[0]?.sections) {
        console.log(`${engine} invalid structure:`, data);
        return {
          success: false,
          engine,
          error: "Invalid API response structure",
          rawResponse: data,
        };
      }

      // Combine all text sections for engines like Claude that use multiple sections
      const sections = data.tasks[0].result[0].items[0].sections;
      const responseText = sections
        .map((section: any) => section.text)
        .join('');
      console.log(`${engine} response text:`, responseText);

      return {
        success: true,
        engine,
        cost: data.cost || 0,
        responseText,
        fullResponse: data,
      };
    } catch (error) {
      console.error(`${engine} failed:`, error);
      return {
        success: false,
        engine,
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  },
});