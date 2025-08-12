export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ChatStreamOptions {
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  model?: string;
}

