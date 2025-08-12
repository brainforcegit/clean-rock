import { v } from "convex/values";
import { action, mutation } from "./_generated/server";
import { api } from "./_generated/api";
import { openai } from '@ai-sdk/openai';
import { generateText } from 'ai';

// Convert source to template with custom prompt
export const convertSourceToTemplate = action({
  args: {
    sourceId: v.id("sources"),
    targetFormat: v.union(
      v.literal("facebook_ad"),
      v.literal("linkedin_post"),
      v.literal("tweet_thread"),
      v.literal("instagram_caption"),
      v.literal("cold_email"),
      v.literal("newsletter"),
      v.literal("youtube_script"),
      v.literal("blog_post"),
      v.literal("swipe_file"),
      v.literal("value_prop")
    ),
    customPrompt: v.optional(v.string()),
    model: v.optional(v.union(
      v.literal("gpt-4o"),
      v.literal("gpt-4o-mini"),
      v.literal("gpt-4-turbo"),
      v.literal("gpt-4"),
      v.literal("gpt-3.5-turbo")
    )),
    saveAsTemplate: v.optional(v.boolean()),
    templateName: v.optional(v.string()),
    ownerEmail: v.string(),
  },
  handler: async (ctx, args) => {
    // Get the source from database
    const source = await ctx.runQuery(api.sources.getSource, { sourceId: args.sourceId });
    if (!source) {
      throw new Error("Source not found");
    }

    // Build the conversion prompt
    const formatName = args.targetFormat.split("_").map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
    
    let systemPrompt = `You are an expert marketing copywriter. Convert the following source content into a high-quality ${formatName}.

Source Content:
${source.content}

${source.metadata?.title ? `Source Title: ${source.metadata.title}` : ''}
${source.metadata?.description ? `Source Description: ${source.metadata.description}` : ''}

Requirements:
1. Create compelling ${formatName} content that captures the essence of the source
2. Adapt the tone and style appropriately for the format
3. Include relevant calls to action
4. Make it engaging and platform-appropriate`;

    if (args.customPrompt) {
      systemPrompt += `\n\nAdditional Instructions: ${args.customPrompt}`;
    }

    try {
      const { text } = await generateText({
        model: openai(args.model || "gpt-4o"),
        system: systemPrompt,
        prompt: `Convert this content into a ${formatName}`,
        maxTokens: 2000,
        temperature: 0.8,
      });

      // Save as template if requested
      if (args.saveAsTemplate && args.templateName) {
        await ctx.runMutation(api.templates.createTemplate, {
          ownerEmail: args.ownerEmail,
          name: args.templateName,
          description: `Generated from source: ${source.metadata?.title || source.url || 'Text content'}`,
          format: args.targetFormat,
          content: text,
          tags: ["generated", "converted"],
          isPublic: false,
        });
      }

      return {
        content: text,
        format: args.targetFormat,
        sourceId: args.sourceId,
      };
    } catch (error: any) {
      console.error("Conversion error:", error);
      throw new Error(`Failed to convert source: ${error.message}`);
    }
  },
});

// Batch convert source to multiple formats
export const batchConvertSource = action({
  args: {
    sourceId: v.id("sources"),
    targetFormats: v.array(v.union(
      v.literal("facebook_ad"),
      v.literal("linkedin_post"),
      v.literal("tweet_thread"),
      v.literal("instagram_caption"),
      v.literal("cold_email"),
      v.literal("newsletter"),
      v.literal("youtube_script"),
      v.literal("blog_post"),
      v.literal("swipe_file"),
      v.literal("value_prop")
    )),
    customPrompt: v.optional(v.string()),
    model: v.optional(v.union(
      v.literal("gpt-4o"),
      v.literal("gpt-4o-mini"),
      v.literal("gpt-4-turbo"),
      v.literal("gpt-4"),
      v.literal("gpt-3.5-turbo")
    )),
    ownerEmail: v.string(),
  },
  handler: async (ctx, args) => {
    const results = [];
    
    for (const format of args.targetFormats) {
      try {
        const result = await ctx.runAction(api.sourceConversion.convertSourceToTemplate, {
          sourceId: args.sourceId,
          targetFormat: format,
          customPrompt: args.customPrompt,
          model: args.model,
          ownerEmail: args.ownerEmail,
          saveAsTemplate: false,
        });
        results.push(result);
      } catch (error) {
        console.error(`Failed to convert to ${format}:`, error);
        results.push({
          format,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }
    
    return results;
  },
});