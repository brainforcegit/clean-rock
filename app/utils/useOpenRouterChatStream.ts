import { useState, useCallback } from 'react';
import type { Message, ChatStreamOptions } from '@/interfaces';

interface OpenRouterResponse {
  choices: Array<{
    delta: {
      content?: string;
    };
  }>;
}

export const useOpenRouterChatStream = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendOpenRouterMessage = useCallback(async (
    messages: Message[],
    onStream: (chunk: string) => void,
    options: ChatStreamOptions = {}
  ): Promise<string> => {
    setIsLoading(true);
    setError(null);

    try {
      // Build the messages array with system prompt if provided
      let apiMessages: Message[] = [...messages];
      
      if (options.systemPrompt) {
        // Prepend system prompt to the messages array for API call only
        apiMessages = [
          { role: 'system', content: options.systemPrompt },
          ...messages
        ];
      }

      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_OPENROUTER_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: options.model || 'qwen/qwen3-235b-a22b-thinking-2507',
          messages: apiMessages,
          stream: true,
          provider:{
            sort:"throughput"
          }
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData?.error?.message || 
          `HTTP error! status: ${response.status}`
        );
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No reader available');

      let result = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = new TextDecoder().decode(value);
        const lines = chunk.split('\n').filter(line => line.trim() !== '');

        for (const line of lines) {
          if (line.startsWith('data: ') && !line.includes('[DONE]')) {
            try {
              const data = JSON.parse(line.substring(6)) as OpenRouterResponse;
              const content = data.choices[0]?.delta?.content ?? '';
              result += content;
              onStream(content);
            } catch (err) {
              console.error('Error parsing stream chunk:', err);
            }
          }
        }
      }

      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Export with both names for backwards compatibility and clarity
  return { 
    sendOpenRouterMessage, 
    sendMessage: sendOpenRouterMessage, // Alias for backwards compatibility
    isLoading, 
    error 
  };
};