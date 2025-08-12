'use client';
import { useRef, useEffect, useState } from 'react';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { useOpenRouterChatStream } from '@/utils/useOpenRouterChatStream';
import { SYSTEM_PROMPT } from '@/utils/systemPrompt';
import type { Id } from '../../../convex/_generated/dataModel';
import { AGENT_WINDOW_SYSTEM_PROMPT } from './agentWindowSystemPrompt';

export function useAgentChatConvex() {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userId, setUserId] = useState<Id<"users"> | null>(null);
  const [currentAssistantMessageId, setCurrentAssistantMessageId] = useState<Id<"agentMessages"> | null>(null);
  
  // Get raw Convex documents - no custom types!
  const convexMessages = useQuery(
    api.agentMessages.getMessages, 
    userId ? { userId } : "skip"
  ) ?? [];
  
  const addMessageMutation = useMutation(api.agentMessages.addMessage);
  const updateLastMessageMutation = useMutation(api.agentMessages.updateLastMessage);
  const clearMessagesMutation = useMutation(api.agentMessages.clearMessages);
  
  const { sendOpenRouterMessage } = useOpenRouterChatStream();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const uid = localStorage.getItem('uid');
      if (uid) {
        setUserId(uid as Id<"users">);
      }
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [convexMessages]);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const handleSubmit = async (inputValue: string) => {
    if (!inputValue.trim() || !userId) return;

    if (inputValue.trim() === '/clear') {
      await clearMessagesMutation({ userId });
      setInput('');
      return;
    }

    // Create message object for OpenRouter (it expects specific format)
    const userMessage = { role: 'user' as const, content: inputValue };
    
    await addMessageMutation({
      userId,
      role: 'user',
      content: inputValue
    });
    
    setInput('');

    try {
      setIsLoading(true);
      setError(null);
      
      // Create empty assistant message and store its ID
      const assistantMessageId = await addMessageMutation({
        userId,
        role: 'assistant',
        content: ''
      });
      
      // Store the ID for streaming updates
      setCurrentAssistantMessageId(assistantMessageId);
      
      // Convert Convex messages to format OpenRouter expects
      const messagesForAPI = convexMessages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));
      
      await sendOpenRouterMessage(
        [...messagesForAPI, userMessage],
        async (chunk) => {
          // Use the stored message ID - much more efficient!
          if (assistantMessageId) {
            await updateLastMessageMutation({
              messageId: assistantMessageId,
              content: chunk,
            });
          }
        },
        {
          systemPrompt: AGENT_WINDOW_SYSTEM_PROMPT
        }
      );
      
      setIsLoading(false);
      setCurrentAssistantMessageId(null); // Clear after completion
    } catch (err) {
      console.error('Error sending message:', err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred');
      setIsLoading(false);
    }
  };

  return {
    // Return raw Convex documents directly to UI
    messages: convexMessages,
    input,
    isLoading,
    error,
    setInput,
    handleSubmit,
    messagesEndRef,
    inputRef,
    isAuthenticated: !!userId
  };
}