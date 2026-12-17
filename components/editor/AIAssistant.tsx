'use client';

import { useState, useEffect, useRef } from 'react';
import { X, Bot, Check, Wand2, ArrowUp } from 'lucide-react';
import { useStudioDialog } from './useStudioDialog';
import { useTranslator } from '../common/LocaleProvider';

interface AIAssistantProps {
  projectId: string;
  onClose: () => void;
  onApplyUpdate: (update: unknown) => void | Promise<void | 'refresh'>;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  suggestions?: string[];
}

export default function AIAssistant({
  projectId,
  onClose,
  onApplyUpdate,
}: AIAssistantProps) {
  const t = useTranslator();
  const WELCOME_MESSAGE = t('editor.ai.welcome');
  const STARTER_PROMPTS = [
    t('editor.ai.starter.jump'),
    t('editor.ai.starter.coins'),
    t('editor.ai.starter.chase'),
    t('editor.ai.starter.jumpSound'),
  ];
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: WELCOME_MESSAGE },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [applyingUpdate, setApplyingUpdate] = useState(false);
  const request = useRef<AbortController | null>(null);
  const [proposal, setProposal] = useState<unknown>(null);
  const dialogRef = useStudioDialog(true, () => { if (!applyingUpdate) onClose(); });
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  useEffect(() => () => request.current?.abort(), []);

  const resolveProposal = async (apply: boolean) => {
    if (!proposal || applyingUpdate) return;
    let content = t('editor.ai.discarded');
    if (apply) {
      setApplyingUpdate(true);
      try {
        const result = await onApplyUpdate(proposal);
        content = result === 'refresh' ? t('editor.ai.refresh') : t('editor.ai.applied');
      } catch {
        content = t('editor.ai.failed');
      } finally {
        setApplyingUpdate(false);
      }
    }
    setProposal(null);
    setMessages((prev) => [...prev, { role: 'assistant', content }]);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleSend = async (override?: string) => {
    const text = (override ?? input).trim();
    if (!text || request.current || proposal) return;
    const controller = new AbortController();
    request.current = controller;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setIsLoading(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          message: text,
          history: messages.slice(1).slice(-12).map((m) => ({ role: m.role, content: m.content })),
        }),
      });

      const data = await response.json();
      if (controller.signal.aborted) return;
      if (data.error || typeof data.message !== 'string') throw new Error('Invalid assistant response');

      const assistantMessage: Message = {
        role: 'assistant',
        content: data.message,
        suggestions: data.suggestions,
      };
      setMessages((prev) => [...prev, assistantMessage]);

      if (data.update) setProposal(data.update);
    } catch {
      if (!controller.signal.aborted) {
        setInput(text);
        setMessages((prev) => [...prev, { role: 'assistant', content: t('editor.ai.requestFailed') }]);
      }
    } finally {
      request.current = null;
      setIsLoading(false);
      if (controller.signal.aborted) {
        setMessages((prev) => prev.slice(0, -1));
        setInput(text);
      }
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  const disabled = isLoading || applyingUpdate || !!proposal;

  return (
    <div
      className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => { if (!applyingUpdate) onClose(); }}
    >
      <div
        ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="ai-title" tabIndex={-1}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl h-[min(700px,92dvh)] flex flex-col overflow-hidden border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-violet-100 bg-violet-50">
          <div className="flex items-center gap-3">
            <span
              className="inline-flex items-center justify-center w-10 h-10 rounded-xl text-white"
              style={{
                background: `linear-gradient(135deg, #9a6cfb, #6237d2)`,
              }}
            >
              <Bot className="w-5 h-5" />
            </span>
            <div>
              <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider leading-none mb-0.5">
                {t('editor.ai.beta')}
              </div>
              <h2 id="ai-title" className="font-[family-name:var(--display)] text-2xl font-semibold">
                {t('editor.ai.title')}
              </h2>
            </div>
          </div>
          <button
            disabled={applyingUpdate} onClick={onClose}
            aria-label={t('editor.common.close')}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div role="log" aria-live="polite" className="flex-1 overflow-y-auto px-6 py-5 space-y-4 bg-gradient-to-b from-slate-50 to-white">
          {messages.map((message, i) => (
            <div key={i} className="space-y-2">
              <ChatRow role={message.role}>{message.content}</ChatRow>
              {message.suggestions && message.suggestions.length > 0 && (
                <SuggestionRow
                  suggestions={message.suggestions}
                  onClick={(s) => handleSend(s)}
                  disabled={disabled}
                />
              )}
            </div>
          ))}

          {/* Starter prompts (only shown on the very first turn) */}
          {messages.length === 1 && !isLoading && (
            <SuggestionRow
              suggestions={STARTER_PROMPTS}
              onClick={(s) => handleSend(s)}
              disabled={disabled}
              label={t('editor.ai.tryOne')}
            />
          )}

          {isLoading && (
            <StatusRow icon={<Wand2 className="w-4 h-4 animate-pulse" />}>
              {t('editor.ai.thinking')}
              <button className="font-bold text-violet-700 underline" onClick={() => request.current?.abort()}>{t('editor.ai.stop')}</button>
            </StatusRow>
          )}
          {!!proposal && !applyingUpdate && (
            <div className="space-y-3 rounded-2xl border border-violet-200 bg-violet-50 p-4 text-sm font-bold">
              <p>{t('editor.ai.review')}</p>
              <ChangeSummary proposal={proposal} />
              <div className="flex flex-wrap gap-2">
                <button type="button" className="studio-primary" onClick={() => resolveProposal(true)}><Check size={16} />{t('editor.ai.apply')}</button>
                <button type="button" className="studio-secondary" onClick={() => resolveProposal(false)}>{t('editor.ai.dismiss')}</button>
              </div>
            </div>
          )}
          {applyingUpdate && (
            <StatusRow tone="success" icon={<Check className="w-4 h-4" />}>
              {t('editor.ai.applying')}
            </StatusRow>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-4 border-t border-slate-200 bg-white">
          <div className="flex items-end gap-2 rounded-2xl border border-slate-200 focus-within:border-slate-400 bg-white p-2">
            <textarea
              data-initial-focus aria-label={t('editor.ai.inputPlaceholder')} ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              rows={1}
              placeholder={t('editor.ai.inputPlaceholder')}
              className="flex-1 resize-none border-0 focus:outline-none px-2 py-1.5 text-sm max-h-32 text-slate-900 placeholder:text-slate-400 bg-transparent"
              disabled={disabled}
            />
            <button
              onClick={() => handleSend()}
              disabled={!input.trim() || disabled}
              aria-label={t('editor.ai.send')}
              className="shrink-0 inline-flex items-center justify-center w-8 h-8 rounded-full bg-violet-600 hover:bg-violet-700 text-white disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-2 text-[10px] text-slate-400 px-1">
            {t('editor.ai.footerHint')}
          </div>
        </div>
      </div>
    </div>
  );
}

function ChatRow({
  role,
  children,
}: {
  role: 'user' | 'assistant';
  children: React.ReactNode;
}) {
  const isUser = role === 'user';
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] break-words rounded-2xl px-4 py-2.5 text-sm shadow-sm whitespace-pre-wrap ${
          isUser
            ? 'bg-violet-600 text-white'
            : 'bg-white text-slate-800 border border-slate-200'
        }`}
      >
        {children}
      </div>
    </div>
  );
}

function SuggestionRow({
  suggestions,
  onClick,
  disabled,
  label,
}: {
  suggestions: string[];
  onClick: (suggestion: string) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <div className="flex justify-start">
      <div className="max-w-full space-y-1.5">
        {label && (
          <p className="text-[11px] text-slate-500 font-semibold uppercase tracking-wider px-1">
            {label}
          </p>
        )}
        <div className="flex flex-wrap gap-1.5">
          {suggestions.map((s, i) => (
            <button
              key={i}
              disabled={disabled}
              onClick={() => onClick(s)}
              className="text-start text-sm font-bold text-violet-800 bg-white hover:bg-violet-50 border border-violet-200 hover:border-violet-400 rounded-xl px-4 py-3 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatusRow({
  icon,
  children,
  tone,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
  tone?: 'success';
}) {
  const styles =
    tone === 'success'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
      : 'bg-white border-slate-200 text-slate-600';
  return (
    <div className="flex justify-start">
      <div
        className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm border shadow-sm ${styles}`}
      >
        {icon}
        {children}
      </div>
    </div>
  );
}

function ChangeSummary({ proposal }: { proposal: unknown }) {
  if (!proposal || typeof proposal !== 'object') return null;
  const item = proposal as Record<string, unknown>;
  if (item.type === 'add_logic_blocks' && Array.isArray(item.logic_blocks)) {
    const target = item.target_object ?? item.targetObject;
    return (
      <div className="flex flex-wrap items-center gap-2 break-words">
        {typeof target === 'string' && <strong>{target}</strong>}
        {item.logic_blocks.map((block, i) => {
          const type = block?.block_type ?? block?.type;
          if (typeof type !== 'string') return null;
          return <span key={i} className="rounded-lg bg-white px-2 py-1 text-violet-800">+ {type.replaceAll('_', ' ')}</span>;
        })}
      </div>
    );
  }
  const object = (item.game_object ?? item.data) as Record<string, unknown> | undefined;
  if (typeof object?.name !== 'string') return null;
  return <p className="break-words text-violet-800">+ {object.name} {typeof object.type === 'string' && (' · ' + object.type)}</p>;
}
