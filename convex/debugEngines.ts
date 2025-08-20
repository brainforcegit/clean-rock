import { action } from "./_generated/server";
import { v } from "convex/values";

// Test data for country/city combinations
const TEST_COMBINATIONS = [
  { country: 'US', city: 'New York', description: 'US - New York (default)' },
  { country: 'US', city: 'Los Angeles', description: 'US - Los Angeles' },
  { country: 'GB', city: 'London', description: 'UK - London' },
  { country: 'FR', city: 'Paris', description: 'France - Paris' },
  { country: 'DE', city: 'Berlin', description: 'Germany - Berlin' },
  { country: 'JP', city: 'Tokyo', description: 'Japan - Tokyo' },
  { country: 'AU', city: 'Sydney', description: 'Australia - Sydney' },
  { country: 'CA', city: 'Toronto', description: 'Canada - Toronto' }
];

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

// Test DataForSEO API with different country/city combinations
export const testCountryCityCombinations = action({
  args: {
    keyword: v.optional(v.string()),
    engine: v.optional(v.string()),
  },
  handler: async (ctx, { keyword = "AI tools", engine = "chatgpt" }) => {
    const DATAFORSEO_CONFIG = {
      baseURL: "https://api.dataforseo.com/v3/ai_optimization",
      timeout: 120000,
    };

    const results = [];
    
    console.log(`Testing DataForSEO API with keyword: "${keyword}" and engine: "${engine}"`);
    console.log(`Testing ${TEST_COMBINATIONS.length} country/city combinations...`);

    for (let i = 0; i < TEST_COMBINATIONS.length; i++) {
      const combo = TEST_COMBINATIONS[i];
      
      try {
        console.log(`\n=== Testing ${combo.description} ===`);
        
        // Build config with current country/city
        const config = {
          model_name: engine === "chatgpt" ? "gpt-4o-mini" : 
                     engine === "claude" ? "claude-3-5-sonnet-latest" :
                     engine === "gemini" ? "gemini-2.5-flash" : "sonar-pro",
          temperature: 0.1,
          max_output_tokens: 500, // Reduced for testing
          web_search: true,
          force_web_search: true,
          web_search_country_iso_code: combo.country,
          web_search_city: combo.city,
        };

        // Map engine name to API path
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

        const prompt = `Do a search for the top 5 companies for "${keyword}" in 2024. Please provide a numbered list.`;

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

        console.log(`${combo.description} - Status: ${response.status}`);

        if (!response.ok) {
          const errorText = await response.text();
          console.error(`${combo.description} - Error: ${errorText}`);
          results.push({
            combination: combo,
            success: false,
            error: `API Error: ${response.status} ${response.statusText}`,
            details: errorText,
          });
          continue;
        }

        const data = await response.json();
        
        // Validate response structure
        if (!data.tasks?.[0]?.result?.[0]?.items?.[0]) {
          console.error(`${combo.description} - Invalid response structure`);
          results.push({
            combination: combo,
            success: false,
            error: "Invalid API response structure",
            rawResponse: data,
          });
          continue;
        }

        // Extract response text
        const sections = data.tasks[0].result[0].items[0].sections || [];
        const responseText = sections
          .map((section: any) => section.text)
          .join('');

        console.log(`${combo.description} - Success! Response length: ${responseText.length} chars`);
        console.log(`${combo.description} - Cost: ${data.cost || 0}`);
        console.log(`${combo.description} - Sample response: ${responseText.substring(0, 200)}...`);

        results.push({
          combination: combo,
          success: true,
          cost: data.cost || 0,
          responseLength: responseText.length,
          sampleResponse: responseText.substring(0, 300),
          fullResponse: responseText,
        });

        // Add small delay between requests to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 2000));

      } catch (error) {
        console.error(`${combo.description} - Exception:`, error);
        results.push({
          combination: combo,
          success: false,
          error: error instanceof Error ? error.message : "Unknown error",
        });
      }
    }

    // Summary
    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;
    
    console.log(`\n=== TEST SUMMARY ===`);
    console.log(`Total tests: ${results.length}`);
    console.log(`Successful: ${successful}`);
    console.log(`Failed: ${failed}`);
    console.log(`Success rate: ${Math.round((successful / results.length) * 100)}%`);

    if (successful > 0) {
      const totalCost = results
        .filter(r => r.success)
        .reduce((sum, r: any) => sum + (r.cost || 0), 0);
      console.log(`Total cost: $${totalCost.toFixed(4)}`);
    }

    return {
      summary: {
        total: results.length,
        successful,
        failed,
        successRate: Math.round((successful / results.length) * 100),
        totalCost: results
          .filter(r => r.success)
          .reduce((sum, r: any) => sum + (r.cost || 0), 0),
      },
      results,
    };
  },
});