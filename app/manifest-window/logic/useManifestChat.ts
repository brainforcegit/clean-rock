'use client';
import { useRef, useEffect } from 'react';
import { useOpenRouterChatStream } from '@/utils/useOpenRouterChatStream';
import type { Message } from '@/interfaces';
import { useManifestChatStore } from '../store/manifestChatStore';
import { SYSTEM_PROMPT } from '@/utils/systemPrompt';

export function useManifestChat() {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const { 
    messages, 
    input, 
    isLoading, 
    error,
    setInput,
    addMessage,
    addAIMessage,
    updateLastMessage,
    setLoading,
    setError,
    clearMessages
  } = useManifestChatStore();
  
  const { sendOpenRouterMessage } = useOpenRouterChatStream();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const handleSubmit = async (inputValue: string) => {
    if (!inputValue.trim()) return;

    if (inputValue.trim() === '/clear') {
      clearMessages();
      setInput('');
      return;
    }

    const userMessage: Message = { role: 'user', content: inputValue };
    addMessage(userMessage);
    setInput('');

    try {
      setLoading(true);
      setError(null);
      
      addAIMessage('');
      
      await sendOpenRouterMessage(
        [...messages, userMessage],
        (chunk) => {
          updateLastMessage(chunk);
        },
        {
          systemPrompt: SYSTEM_PROMPT
        }
      );
      
      setLoading(false);
    } catch (err) {
      console.error('Error sending message:', err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
      setLoading(false);
    }
  };

  return {
    messages,
    input,
    isLoading,
    error,
    setInput,
    handleSubmit,
    messagesEndRef,
    inputRef
  };
}