'use client';
import TerminalMarkdown from '@/components/TerminalMarkdown';
import { useThemeStore } from '@/store/themeStore';
import { useAgentChatConvex } from '../logic/useAgentChatConvex';

export default function AgentTerminalChat() {
  const { getTheme } = useThemeStore();
  const theme = getTheme();
  
  const {
    messages,
    input,
    isLoading,
    error,
    setInput,
    handleSubmit,
    messagesEndRef,
    inputRef,
    isAuthenticated
  } = useAgentChatConvex();

  const renderMessageContent = (text: string) => {
    return <TerminalMarkdown content={text} />;
  };

  if (!isAuthenticated) {
    return (
      <div 
        className="flex flex-col items-center justify-center h-full font-mono text-sm"
        style={{
          backgroundColor: theme.bg,
          color: theme.textMuted
        }}
      >
        <div>Please authenticate to use the agent window</div>
      </div>
    );
  }

  return (
    <div 
      className="flex flex-col font-mono text-sm h-full"
      style={{
        backgroundColor: theme.bg,
      }}
    >
      <div 
        className="px-3 py-2 text-xs"
        style={{
          backgroundColor: theme.bgSecondary,
          borderBottom: `1px solid ${theme.border}`,
          color: theme.textMuted,
        }}
      >
        <div className="flex items-center justify-between">
          <span style={{ color: theme.text }}>crude.space // agent_window</span>
          <div className="flex items-center gap-2">
            <span className="flex items-center" style={{ color: theme.success }}>
              <span 
                className="inline-block w-2 h-2 rounded-full mr-1"
                style={{ 
                  backgroundColor: theme.success,
                }}
              ></span>
              Agent Active
            </span>
          </div>
        </div>
      </div>
      <div 
        className="flex-1 overflow-y-auto min-h-0 terminal-scrollbar scrollbar-thin scrollbar-thumb-accent scrollbar-track-bg-secondary font-mono p-4"
        onClick={() => inputRef.current?.focus()}
        style={{
          backgroundColor: theme.bg,
          lineHeight: '1.5'
        }}
      >
        <div className="mb-4" style={{ color: theme.prompt }}>
          <div>┌─[<span className="font-bold" style={{ color: theme.accent }}>crude.space</span>@<span style={{ color: theme.textSecondary }}>agent</span>]─[<span style={{ color: theme.link }}>ai_assistant</span>]</div>
          <div>└───▶ AI Agent ready. I can help with complex tasks, research, and problem-solving.</div>
        </div>

        
        {messages.map((message, i: number) => (
          <div 
            key={i} 
            className="mb-4"
            style={{
              color: message.role === 'user' ? theme.prompt : theme.text
            }}
          >
            {message.role === 'user' ? (
              <div>
                <div className="font-semibold" style={{ color: theme.prompt }}>
                  <span className="mr-2" style={{ color: theme.accent }}>▸</span>
                  {message.content}
                </div>
              </div>
            ) : (
              message.content.trim().split(/\s+/).length > 2 && (
                <div>
                  <div className="font-semibold mb-1" style={{ color: theme.accent }}>[agent]</div>
                  <div className="ml-4">
                    {renderMessageContent(message.content)}
                  </div>
                </div>
              )
            )}
          </div>
        ))}
        {isLoading && (
          <div className="mb-4" style={{ color: theme.prompt }}>
            <div className="ml-4 italic" style={{ color: theme.textMuted }}>Processing...</div>
          </div>
        )}
        {error && (
          <div className="mb-4" style={{ color: theme.error }}>
            <div className="font-semibold mb-1" style={{ color: theme.error }}>[Error]</div>
            <div className="ml-4">{error}</div>
          </div>
        )}
        
        {!isLoading && (
          <div className="flex mt-4">
            <span className="mr-2 flex-shrink-0 font-semibold" style={{ color: theme.accent }}>▸</span>
            <input
              ref={inputRef}
              id="agent-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSubmit(input);
                  setInput('');
                }
                if (e.ctrlKey && e.key === 'c') {
                  setInput('');
                }
              }}
              placeholder="Ask the agent anything... (Enter to submit)"
              className="flex-grow bg-transparent focus:outline-none font-mono"
              style={{
                color: theme.prompt,
                lineHeight: '1.5',
                caretColor: theme.accent,
              }}
              disabled={isLoading}
            />
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
    </div>
  );
}