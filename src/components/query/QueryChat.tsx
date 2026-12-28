import { useEffect, useRef, useState, KeyboardEvent, type ReactNode } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { X, Send, Trash2, Loader2, ChevronLeft, Pin, Plus, Trash, PanelRight, PictureInPicture2, Maximize2, History } from 'lucide-react';
import { ROW_FOCUS, rowActivation } from '@/lib/rowActivation';
import { MantaRayIcon } from './MantaRayIcon';
import { MarkdownMessage } from './MarkdownMessage';
import { ActionCard } from './ActionCard';
import { MessageFeedback } from './MessageFeedback';
import { useQueryChat, TITLE_PLACEHOLDER, type QuerySession } from '@/hooks/useQueryChat';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

/** Desktop layouts (docs/requirements/QUERY_UI_LAYOUT_AND_RECORD_NAV.md §2). */
export type QueryLayout = 'floating' | 'sidebar' | 'fullscreen';

const LAYOUTS: { value: QueryLayout; Icon: typeof PanelRight }[] = [
  { value: 'floating', Icon: PictureInPicture2 },
  { value: 'sidebar', Icon: PanelRight },
  { value: 'fullscreen', Icon: Maximize2 },
];

interface QueryChatProps {
  onClose: () => void;
  /** Mobile full-screen page: a back arrow replaces the close button. */
  fullScreen?: boolean;
  /** Desktop: the current layout and how to switch it; absent on mobile. */
  layout?: QueryLayout;
  onLayoutChange?: (layout: QueryLayout) => void;
  /** Called with the record's page after a confirmation card's write succeeded. */
  onOpenRecord?: (path: string) => void;
}

const HEADER_BUTTON = 'p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors';

export function QueryChat({ onClose, fullScreen = false, layout = 'floating', onLayoutChange, onOpenRecord }: QueryChatProps) {
  const { t } = useTranslation(['query', 'common']);
  // Only the floating panel has rounded corners.
  const rounded = !fullScreen && layout === 'floating';
  const {
    sessions,
    activeSessionId,
    messages,
    isLoading,
    sendMessage,
    createSession,
    switchSession,
    deleteSession,
    togglePin,
  } = useQueryChat();
  // inputKey is incremented on every send to force-remount the textarea,
  // guaranteeing the DOM value and height are fully reset regardless of browser
  // or React controlled-component quirks.
  const [inputKey, setInputKey] = useState(0);
  const [hasInput, setHasInput] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [layoutOpen, setLayoutOpen] = useState(false);
  // The conversation waiting for the user to confirm its deletion (it cannot be undone).
  const [pendingDelete, setPendingDelete] = useState<QuerySession | null>(null);
  const currentLayout = LAYOUTS.find((l) => l.value === layout) ?? LAYOUTS[0];
  const layoutLabel = t('layoutButton', { layout: t(`layouts.${currentLayout.value}`) });
  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? null;
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Re-focus after each send (textarea remounts)
  useEffect(() => {
    inputRef.current?.focus();
  }, [inputKey]);

  // Initial focus — not on mobile, where it would pop the keyboard over the conversation
  useEffect(() => {
    if (!fullScreen) inputRef.current?.focus();
  }, [fullScreen]);

  const handleSend = () => {
    const text = inputRef.current?.value?.trim() ?? '';
    if (!text || isLoading) return;
    setHasInput(false);
    setInputKey((k) => k + 1);   // remounts textarea → value & height reset
    sendMessage(text);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header — actions, left to right: history, layout, new conversation, delete, close */}
      <div className={`flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-indigo-600 to-violet-600 shrink-0 ${fullScreen ? 'pl-2' : ''} ${rounded ? 'rounded-t-2xl' : ''}`}>
        {fullScreen && (
          <button
            onClick={onClose}
            aria-label={t('back')}
            title={t('back')}
            className="p-1.5 rounded-lg text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <ChevronLeft size={22} />
          </button>
        )}
        <div className="flex items-center gap-3 min-w-0 flex-1 text-left">
          <div className="flex items-center justify-center w-9 h-9 rounded-full bg-white/20 shrink-0">
            <MantaRayIcon size={24} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white font-semibold text-sm leading-none">Query</p>
            <p className="text-white/70 text-xs mt-0.5 truncate">
              {activeSession?.title && messages.length > 0 ? sessionTitle(activeSession.title, t) : t('tagline')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Popover open={historyOpen} onOpenChange={setHistoryOpen}>
            <PopoverTrigger asChild>
              <button aria-label={t('history')} title={t('history')} className={HEADER_BUTTON}>
                <History size={15} />
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" sideOffset={8} className="w-80 p-0 overflow-hidden">
              <SessionHistoryPanel
                sessions={sessions}
                activeSessionId={activeSessionId}
                onSelect={(id) => { switchSession(id); setHistoryOpen(false); }}
                onCreate={() => { createSession(); setHistoryOpen(false); }}
                onDelete={(id) => setPendingDelete(sessions.find((session) => session.id === id) ?? null)}
                onTogglePin={togglePin}
              />
            </PopoverContent>
          </Popover>
          {onLayoutChange && (
            <Popover open={layoutOpen} onOpenChange={setLayoutOpen}>
              <PopoverTrigger asChild>
                <button aria-label={layoutLabel} title={layoutLabel} className={HEADER_BUTTON}>
                  <currentLayout.Icon size={15} />
                </button>
              </PopoverTrigger>
              <PopoverContent align="end" sideOffset={8} className="w-auto p-1 flex gap-1">
                {LAYOUTS.map(({ value, Icon }) => (
                  <button
                    key={value}
                    onClick={() => { onLayoutChange(value); setLayoutOpen(false); }}
                    aria-label={t(`layouts.${value}`)}
                    aria-pressed={layout === value}
                    title={t(`layouts.${value}`)}
                    className={`p-2 rounded-md transition-colors ${
                      layout === value ? 'bg-indigo-50 text-indigo-600' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-800'
                    }`}
                  >
                    <Icon size={16} />
                  </button>
                ))}
              </PopoverContent>
            </Popover>
          )}
          <button onClick={() => createSession()} aria-label={t('addConversation')} title={t('addConversation')} className={HEADER_BUTTON}>
            <Plus size={15} />
          </button>
          <button
            onClick={() => setPendingDelete(activeSession)}
            disabled={!activeSession}
            aria-label={t('deleteConversation')}
            title={t('deleteConversation')}
            className={`${HEADER_BUTTON} disabled:opacity-40 disabled:pointer-events-none`}
          >
            <Trash2 size={15} />
          </button>
          {!fullScreen && (
            <button onClick={onClose} aria-label={t('close')} title={t('close')} className={HEADER_BUTTON}>
              <X size={15} />
            </button>
          )}
        </div>
      </div>

      <AlertDialog open={pendingDelete !== null} onOpenChange={(open) => !open && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('deleteHint', { title: sessionTitle(pendingDelete?.title ?? '', t) })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('common:actions.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => { if (pendingDelete) deleteSession(pendingDelete.id); setPendingDelete(null); }}
            >
              {t('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-4 bg-gray-50/80">
        {/* Welcome bubble */}
        <AssistantBubble>
          <MarkdownMessage content={t('welcome')} />
        </AssistantBubble>

        {messages.map((msg) =>
          msg.role === 'user' ? (
            <UserBubble key={msg.id} content={msg.content} />
          ) : msg.kind === 'action' && msg.actionId ? (
            <AssistantBubble key={msg.id}>
              <ActionCard actionId={msg.actionId} onOpenRecord={onOpenRecord} />
            </AssistantBubble>
          ) : (
            <AssistantBubble key={msg.id}>
              <MarkdownMessage content={msg.content} />
              {msg.traceId && <MessageFeedback messageId={msg.id} feedback={msg.feedback} />}
            </AssistantBubble>
          )
        )}

        {isLoading && <ThinkingBubble />}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggestions (shown when no messages) */}
      {messages.length === 0 && (
        <div className="px-4 pb-3 bg-gray-50/80 flex flex-wrap gap-2 shrink-0">
          {[t('suggestions.newOrder'), t('suggestions.lowStock'), t('suggestions.lookup')].map((s) => (
            <button
              key={s}
              onClick={() => { sendMessage(s); }}
              className="text-xs px-3 py-1.5 rounded-full bg-white border border-indigo-200 text-indigo-600 hover:bg-indigo-50 transition-colors shadow-sm"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className={`px-3 py-3 bg-white border-t border-gray-100 shrink-0 ${rounded ? 'rounded-b-2xl' : ''}`}>
        <div className="flex items-end gap-2 bg-gray-100 rounded-xl px-3 py-2">
          <textarea
            key={inputKey}
            ref={inputRef}
            defaultValue=""
            onChange={(e) => {
              setHasInput(e.target.value.trim().length > 0);
              const el = e.target;
              el.style.height = 'auto';
              el.style.height = Math.min(el.scrollHeight, 112) + 'px';
            }}
            onKeyDown={handleKeyDown}
            placeholder={t('placeholder')}
            aria-label={t('placeholder')}
            rows={1}
            className="flex-1 bg-transparent resize-none text-sm text-gray-800 placeholder:text-gray-400 outline-none leading-relaxed"
            style={{ height: 'auto', maxHeight: '112px' }}
          />
          <button
            onClick={handleSend}
            disabled={!hasInput || isLoading}
            aria-label={t('send')}
            title={t('send')}
            className="shrink-0 flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-600 text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-indigo-700 transition-colors"
          >
            {isLoading ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Send size={15} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

interface SessionHistoryPanelProps {
  sessions: QuerySession[];
  activeSessionId: string | null;
  onSelect: (id: string) => void;
  onCreate: () => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
}

function SessionHistoryPanel({
  sessions,
  activeSessionId,
  onSelect,
  onCreate,
  onDelete,
  onTogglePin,
}: SessionHistoryPanelProps) {
  const { t } = useTranslation('query');
  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-gray-100">
        <p className="text-sm font-semibold text-gray-800">{t('historyTitle')}</p>
        <button
          onClick={onCreate}
          className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 px-2 py-1 rounded-md hover:bg-indigo-50 transition-colors"
        >
          <Plus size={13} />
          {t('newConversation')}
        </button>
      </div>

      {sessions.length === 0 ? (
        <p className="px-3 py-6 text-center text-xs text-gray-400">{t('historyEmpty')}</p>
      ) : (
        <div className="max-h-80 overflow-y-auto overscroll-contain">
          <div className="py-1">
            {sessions.map((session) => (
              <SessionRow
                key={session.id}
                session={session}
                isActive={session.id === activeSessionId}
                onSelect={() => onSelect(session.id)}
                onDelete={() => onDelete(session.id)}
                onTogglePin={() => onTogglePin(session.id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SessionRow({
  session,
  isActive,
  onSelect,
  onDelete,
  onTogglePin,
}: {
  session: QuerySession;
  isActive: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onTogglePin: () => void;
}) {
  const { t, i18n } = useTranslation('query');
  return (
    <div
      aria-current={isActive || undefined}
      className={`group flex items-center gap-2 px-3 py-2 cursor-pointer transition-colors ${ROW_FOCUS} ${
        isActive ? 'bg-indigo-50' : 'hover:bg-gray-50'
      }`}
      {...rowActivation(onSelect)}
    >
      <div className="flex-1 min-w-0">
        <p className={`text-sm truncate ${isActive ? 'text-indigo-700 font-medium' : 'text-gray-700'}`}>
          {sessionTitle(session.title, t)}
        </p>
        <p className="text-[11px] text-gray-400 mt-0.5">{formatSessionTime(session.updatedAt, i18n.language)}</p>
      </div>
      <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 data-[pinned=true]:opacity-100" data-pinned={session.pinned}>
        <button
          onClick={(e) => { e.stopPropagation(); onTogglePin(); }}
          className={`p-1.5 rounded-md transition-colors ${
            session.pinned ? 'text-indigo-600' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
          }`}
          title={session.pinned ? t('unpin') : t('pin')}
          aria-label={session.pinned ? t('unpin') : t('pin')}
        >
          <Pin size={13} fill={session.pinned ? 'currentColor' : 'none'} />
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
          className="p-1.5 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
          title={t('deleteConversation')}
          aria-label={t('deleteConversation')}
        >
          <Trash size={13} />
        </button>
      </div>
    </div>
  );
}

/** A conversation without a title yet is stored under a fixed marker. */
function sessionTitle(title: string, t: TFunction<'query'>): string {
  return title === TITLE_PLACEHOLDER ? t('newConversation') : title;
}

function formatSessionTime(date: Date, locale: string): string {
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) {
    return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  }
  const isThisYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString(locale, {
    month: 'numeric',
    day: 'numeric',
    year: isThisYear ? undefined : 'numeric',
  });
}

function UserBubble({ content }: { content: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[80%] px-4 py-2.5 rounded-2xl rounded-tr-sm bg-indigo-600 text-white text-sm leading-relaxed">
        {content}
      </div>
    </div>
  );
}

function AssistantBubble({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-2.5 items-start">
      <div className="shrink-0 flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 mt-0.5">
        <MantaRayIcon size={16} className="text-white" />
      </div>
      <div className="max-w-[85%] px-4 py-3 rounded-2xl rounded-tl-sm bg-white shadow-sm border border-gray-100 text-gray-800">
        {children}
      </div>
    </div>
  );
}

function ThinkingBubble() {
  return (
    <div className="flex gap-2.5 items-center">
      <div className="shrink-0 flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600">
        <MantaRayIcon size={16} className="text-white" />
      </div>
      <div className="px-4 py-3 rounded-2xl rounded-tl-sm bg-white shadow-sm border border-gray-100">
        <div className="flex gap-1 items-center">
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:0ms]" />
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:150ms]" />
          <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:300ms]" />
        </div>
      </div>
    </div>
  );
}
