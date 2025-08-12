'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { tomorrow } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useThemeStore } from '@/store/themeStore';

interface TerminalMarkdownProps {
  content: string;
}

export default function TerminalMarkdown({ content }: TerminalMarkdownProps) {
  const { getTheme } = useThemeStore();
  const theme = getTheme();
  
  return (
    <div className="terminal-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
        // Headings
        h1: ({ children }) => (
          <div className="font-bold text-lg my-3" style={{ color: theme.accent }}>
            <span className="mr-2" style={{ color: theme.textMuted }}>##</span> {children}
          </div>
        ),
        h2: ({ children }) => (
          <div className="font-bold text-base my-2" style={{ color: theme.accent }}>
            <span className="mr-2" style={{ color: theme.textMuted }}>###</span> {children}
          </div>
        ),
        h3: ({ children }) => (
          <div className="font-bold my-2" style={{ color: theme.accent }}>
            <span className="mr-2" style={{ color: theme.textMuted }}>####</span> {children}
          </div>
        ),
        
        // Paragraphs
        p: ({ children }) => (
          <div className="my-2 leading-relaxed" style={{ color: theme.text }}>{children}</div>
        ),
        
        // Lists
        ul: ({ children }) => (
          <ul className="my-2 ml-4 space-y-1">{children}</ul>
        ),
        ol: ({ children }) => (
          <ol className="my-2 ml-4 space-y-1 list-decimal list-inside">{children}</ol>
        ),
        li: ({ children }) => (
          <li style={{ color: theme.text }}>
            <span className="mr-2" style={{ color: theme.accent }}>▸</span>
            <span className="inline">{children}</span>
          </li>
        ),
        
        // Code
        code: ({ inline, className, children, ...props }: any) => {
          const match = /language-(\w+)/.exec(className || '');
          const language = match ? match[1] : '';
          
          if (!inline && match) {
            return (
              <div 
                className="my-3 rounded-lg overflow-hidden"
                style={{ 
                  border: `1px solid ${theme.border}`,
                }}
              >
                <div 
                  className="px-3 py-2 text-xs font-mono flex items-center justify-between"
                  style={{
                    backgroundColor: theme.bgSecondary,
                    color: theme.accent,
                  }}
                >
                  <span className="font-mono">{language}</span>
                  <span style={{ color: theme.textMuted }}>code</span>
                </div>
                <SyntaxHighlighter
                  language={language}
                  style={tomorrow}
                  customStyle={{
                    margin: 0,
                    padding: '1rem',
                    backgroundColor: theme.bg,
                    fontSize: '0.875rem',
                    fontFamily: 'var(--font-geist-mono), monospace',
                    lineHeight: '1.5',
                  }}
                  {...props}
                >
                  {String(children).replace(/\n$/, '')}
                </SyntaxHighlighter>
              </div>
            );
          }
          
          return (
            <code 
              className="px-1.5 py-0.5 rounded font-mono text-sm"
              style={{
                backgroundColor: `${theme.bgSecondary}80`,
                color: theme.accent,
                border: `1px solid ${theme.borderSecondary}`,
              }}
              {...props}
            >
              {children}
            </code>
          );
        },
        
        // Blockquote
        blockquote: ({ children }) => (
          <div 
            className="pl-4 my-3 italic py-2"
            style={{
              borderLeft: `2px solid ${theme.accent}`,
              color: theme.textMuted,
              backgroundColor: `${theme.bgSecondary}30`,
            }}
          >
            {children}
          </div>
        ),
        
        // Links
        a: ({ href, children }) => (
          <a
            href={href}
            className="underline transition-colors"
            style={{
              color: theme.link,
              textDecorationColor: `${theme.link}80`,
            }}
            target="_blank"
            rel="noopener noreferrer"
          >
            {children}
          </a>
        ),
        
        // Strong/Bold
        strong: ({ children }) => (
          <span className="font-semibold" style={{ color: theme.textSecondary }}>{children}</span>
        ),
        
        // Emphasis/Italic
        em: ({ children }) => (
          <span className="italic" style={{ color: theme.text }}>{children}</span>
        ),
        
        // Horizontal Rule
        hr: () => (
          <div className="my-4" style={{ borderTop: `1px solid ${theme.border}` }}></div>
        ),
        
        // Tables
        table: ({ children }) => (
          <div className="my-3 overflow-x-auto max-w-full">
            <div className="inline-block min-w-full">
              <table 
                className="border-collapse table-auto w-auto"
                style={{ 
                  border: `1px solid ${theme.border}`,
                  backgroundColor: theme.bg,
                  fontFamily: 'var(--font-geist-mono), monospace',
                  width: 'auto',
                  minWidth: 'max-content',
                  fontSize: '0.875rem'
                }}
              >
                {children}
              </table>
            </div>
          </div>
        ),
        thead: ({ children }) => (
          <thead 
            style={{ 
              backgroundColor: theme.bgSecondary, 
              color: theme.accent,
              borderBottom: `2px solid ${theme.border}`
            }}
          >
            {children}
          </thead>
        ),
        tbody: ({ children }) => (
          <tbody style={{ color: theme.text }}>{children}</tbody>
        ),
        tr: ({ children }) => (
          <tr 
            className="hover:bg-opacity-10 transition-colors"
            style={{ 
              borderBottom: `1px solid ${theme.borderSecondary}`,
              backgroundColor: 'transparent'
            }}
          >
            {children}
          </tr>
        ),
        th: ({ children }) => (
          <th 
            className="px-3 py-2 text-left font-semibold text-sm whitespace-nowrap"
            style={{ 
              borderRight: `1px solid ${theme.border}`,
              color: theme.accent,
              backgroundColor: theme.bgSecondary,
              width: 'auto',
              minWidth: 'fit-content'
            }}
          >
            {children}
          </th>
        ),
        td: ({ children }) => (
          <td 
            className="px-3 py-2 text-sm"
            style={{ 
              borderRight: `1px solid ${theme.borderSecondary}`,
              color: theme.text,
              verticalAlign: 'top',
              width: 'auto',
              minWidth: 'fit-content',
              wordWrap: 'break-word',
              maxWidth: '200px',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            <div 
              className="break-words overflow-hidden"
              style={{
                maxWidth: '100%',
                lineHeight: '1.4'
              }}
            >
              {children}
            </div>
          </td>
        ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
