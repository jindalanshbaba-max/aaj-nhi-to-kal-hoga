import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Link2,
  Maximize2,
  MessageSquare,
  MessageSquareQuote,
  Minus,
  Pause,
  Pin,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { apiUrl } from '../lib/apiConfig';
import { getAccessToken, googleSignIn } from '../lib/googleAuth';
import type { PinnedDoubt, YtChatStreamInfo, YtLiveChatMessage } from '../shared/pollParser';

interface YtLiveChatWidgetProps {
  open: boolean;
  minimized: boolean;
  onToggleMinimize: () => void;
  onClose: () => void;
  onPinMessageAsDoubt: (doubt: PinnedDoubt) => void;
  onParticipantsUpdate: (names: string[]) => void;
  onToast: (msg: string) => void;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export const YtLiveChatWidget: React.FC<YtLiveChatWidgetProps> = ({
  open,
  minimized,
  onToggleMinimize,
  onClose,
  onPinMessageAsDoubt,
  onParticipantsUpdate,
  onToast,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [streamInfo, setStreamInfo] = useState<YtChatStreamInfo | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [messages, setMessages] = useState<YtLiveChatMessage[]>([]);
  const [paused, setPaused] = useState(false);
  const [filterText, setFilterText] = useState('');
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [compactOpacity, setCompactOpacity] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  const wrapRef = useRef<HTMLDivElement>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const onResize = () => {
      setPos((prev) => {
        if (!prev) return null;
        return {
          left: clamp(prev.left, 8, window.innerWidth - 320),
          top: clamp(prev.top, 56, window.innerHeight - 160),
        };
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const stopPolling = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const pollOnce = useCallback(
    async (sid: string) => {
      try {
        const token = getAccessToken();
        const headers: Record<string, string> = {};
        if (token) headers.Authorization = `Bearer ${token}`;

        let roomCode = '';
        try {
          const raw = sessionStorage.getItem('atk_tv_board_room_v1');
          if (raw) {
            const parsed = JSON.parse(raw) as { code?: string };
            if (parsed.code) roomCode = parsed.code;
          }
        } catch {
          // ignore
        }

        const qs = new URLSearchParams({ sessionId: sid });
        if (roomCode) qs.set('roomCode', roomCode);

        const res = await fetch(apiUrl(`/api/yt-chat/poll?${qs.toString()}`), { headers });
        const data = (await res.json()) as {
          messages?: YtLiveChatMessage[];
          participants?: string[];
          pollIntervalMs?: number;
          error?: string;
        };

        if (!res.ok) {
          setErrorMsg(data.error || 'Chat connection interrupted.');
          if (res.status === 404) {
            setSessionId(null);
            return;
          }
        } else {
          setErrorMsg('');
          if (Array.isArray(data.messages) && data.messages.length > 0) {
            setMessages((prev) => {
              const seen = new Set(prev.map((m) => m.id));
              const fresh = data.messages!.filter((m) => {
                if (seen.has(m.id)) return false;
                seen.add(m.id);
                return true;
              });
              return fresh.length ? [...prev, ...fresh].slice(-180) : prev;
            });
          }
          if (Array.isArray(data.participants) && data.participants.length > 0) {
            onParticipantsUpdate(data.participants);
          }
        }
        const waitMs = clamp(Number(data.pollIntervalMs || 3200), 2200, 9000);
        timerRef.current = window.setTimeout(() => {
          void pollOnce(sid);
        }, waitMs);
      } catch {
        setErrorMsg('Reconnecting to YouTube live chat...');
        timerRef.current = window.setTimeout(() => {
          void pollOnce(sid);
        }, 4500);
      }
    },
    [onParticipantsUpdate]
  );

  useEffect(() => {
    stopPolling();
    if (!sessionId || paused || !open) return;
    void pollOnce(sessionId);
    return () => stopPolling();
  }, [sessionId, paused, open, pollOnce, stopPolling]);

  useEffect(() => {
    if (!paused && feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [messages.length, paused]);

  const handleConnectUrl = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const raw = urlInput.trim();
    if (!raw) {
      onToast('Paste a YouTube Live video URL first');
      return;
    }
    setConnecting(true);
    setErrorMsg('');
    try {
      const token = getAccessToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(apiUrl('/api/yt-chat/connect'), {
        method: 'POST',
        headers,
        body: JSON.stringify({ urlOrId: raw }),
      });
      const data = (await res.json()) as {
        sessionId?: string;
        stream?: YtChatStreamInfo;
        error?: string;
      };
      if (!res.ok || !data.sessionId || !data.stream) {
        setErrorMsg(data.error || 'Could not attach live chat for this URL.');
        return;
      }
      setMessages([]);
      setPaused(false);
      setStreamInfo(data.stream);
      setSessionId(data.sessionId);
      onToast(`Live chat attached: ${data.stream.title}`);
    } catch {
      setErrorMsg('Network error while connecting to live stream.');
    } finally {
      setConnecting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      await googleSignIn();
      onToast('Google YouTube account linked — try connecting URL');
      if (urlInput.trim()) void handleConnectUrl();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google sign-in failed');
    } finally {
      setSigningIn(false);
    }
  };

  const startDrag = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, input')) return;
    const el = wrapRef.current;
    if (!el) return;
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    const rect = el.getBoundingClientRect();

    const mv = (me: PointerEvent) => {
      setPos({
        left: clamp(rect.left + (me.clientX - sx), 8, window.innerWidth - rect.width - 8),
        top: clamp(rect.top + (me.clientY - sy), 54, window.innerHeight - rect.height - 8),
      });
    };
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  if (!open) return null;

  const lastMsg = messages[messages.length - 1];

  if (minimized) {
    return (
      <div
        ref={wrapRef}
        onPointerDown={startDrag}
        style={pos ? { left: `${pos.left}px`, top: `${pos.top}px` } : { right: '14px', top: '124px' }}
        className="fixed z-[61] max-w-[300px] flex items-center gap-1.5 bg-gradient-to-b from-[#2f394a] to-[#202735] border-2 border-[#38bdf8]/70 rounded-full px-2.5 py-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.65)] cursor-move touch-none"
      >
        <button
          type="button"
          onClick={onToggleMinimize}
          className="flex items-center gap-1.5 text-xs font-bold text-white hover:text-[#7dd3fc] min-w-0"
        >
          <MessageSquare className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
          <span className="truncate">
            {lastMsg ? `${lastMsg.author}: ${lastMsg.text}` : streamInfo ? `YT Chat (${messages.length})` : 'YT Live Chat'}
          </span>
          <Maximize2 className="w-3 h-3 text-[#7dd3fc] shrink-0" />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close YT Live Chat"
          className="w-6 h-6 rounded-full hover:bg-white/15 text-[#cbd5e1] hover:text-white flex items-center justify-center shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  const normalizedFilter = filterText.trim().toLowerCase();
  const visibleMessages = normalizedFilter
    ? messages.filter(
        (m) =>
          m.text.toLowerCase().includes(normalizedFilter) ||
          m.author.toLowerCase().includes(normalizedFilter)
      )
    : messages;

  const textSizeClass =
    fontSize === 'sm' ? 'text-[11px]' : fontSize === 'lg' ? 'text-[14px]' : 'text-[12.5px]';

  return (
    <section
      ref={wrapRef}
      style={
        pos
          ? { left: `${pos.left}px`, top: `${pos.top}px` }
          : { right: '14px', top: '66px' }
      }
      className={`fixed z-[61] w-[min(365px,94vw)] h-[min(510px,calc(100dvh-136px))] rounded-2xl border-2 border-[#334155] shadow-[0_24px_64px_rgba(0,0,0,0.78)] flex flex-col overflow-hidden backdrop-blur-xl transition-colors ${
        compactOpacity ? 'bg-[#19212e]/78' : 'bg-[#1b2331]/95'
      }`}
    >
      {/* Note 3 Charcoal Titlebar (Draggable) */}
      <div
        onPointerDown={startDrag}
        className="bg-gradient-to-b from-[#364154] to-[#262f3f] px-3 py-2 border-b border-white/15 flex items-center justify-between gap-2 cursor-move touch-none select-none shrink-0"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
              sessionId && !paused ? 'bg-[#10d47a] poll-dot-live' : 'bg-[#64748b]'
            }`}
          />
          <MessageSquare className="w-4 h-4 text-[#7dd3fc] shrink-0" />
          <span className="text-xs font-extrabold text-white truncate">
            {streamInfo ? streamInfo.title : 'YouTube Live Chat'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setCompactOpacity((v) => !v)}
            title={compactOpacity ? 'Solid card' : 'Translucent overlay'}
            className={`h-6 px-1.5 rounded text-[10px] font-bold ${
              compactOpacity ? 'bg-[#0284c7] text-white' : 'bg-white/10 text-[#cbd5e1]'
            }`}
          >
            Glass
          </button>
          <button
            type="button"
            onClick={() =>
              setFontSize((f) => (f === 'sm' ? 'md' : f === 'md' ? 'lg' : 'sm'))
            }
            title="Cycle chat text size"
            className="h-6 px-1.5 rounded bg-white/10 hover:bg-white/20 text-[10px] font-extrabold text-white uppercase"
          >
            {fontSize}
          </button>
          <button
            type="button"
            onClick={onToggleMinimize}
            title="Minimize YT Live Chat"
            aria-label="Minimize YT Live Chat"
            className="w-6 h-6 rounded bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close YT Live Chat"
            aria-label="Close YT Live Chat"
            className="w-6 h-6 rounded bg-white/15 hover:bg-[#ef4444] text-white flex items-center justify-center"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Paste Video URL Strip */}
      <form
        onSubmit={handleConnectUrl}
        className="p-2 bg-[#141a25]/90 border-b border-white/10 space-y-1.5 shrink-0"
      >
        <div className="flex items-center gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Link2 className="w-3.5 h-3.5 text-[#7dd3fc] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Paste YouTube Live URL or video ID..."
              className="w-full h-8 pl-8 pr-2 rounded-lg bg-[#0c1018] border border-white/15 text-xs text-white placeholder-[#64748b] outline-none focus:border-[#38bdf8]"
            />
          </div>
          <button
            type="submit"
            disabled={connecting}
            className="h-8 px-3 rounded-lg bg-[#0284c7] hover:bg-[#0369a1] disabled:opacity-50 text-xs font-extrabold text-white flex items-center gap-1 shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${connecting ? 'animate-spin' : ''}`} />
            <span>{connecting ? 'Linking' : sessionId ? 'Switch' : 'Attach'}</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3 h-3 text-[#64748b] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Search messages or doubt..."
              className="w-full h-7 pl-6 pr-2 rounded-md bg-white/[0.05] border border-white/10 text-[11px] text-[#e2e8f0] placeholder-[#64748b] outline-none focus:border-[#38bdf8]"
            />
          </div>

          {sessionId && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              title={paused ? 'Resume auto-scroll' : 'Pause chat'}
              className={`h-7 px-2 rounded-md text-[10.5px] font-bold flex items-center gap-1 shrink-0 ${
                paused ? 'bg-[#facc15] text-[#1c1300]' : 'bg-white/10 text-[#cbd5e1] hover:text-white'
              }`}
            >
              {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              <span>{paused ? 'Resume' : 'Pause'}</span>
            </button>
          )}

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              title="Clear feed"
              aria-label="Clear feed"
              className="w-7 h-7 rounded-md bg-white/10 hover:bg-white/20 text-[#cbd5e1] flex items-center justify-center shrink-0"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="rounded-lg bg-[#3b151e] border border-[#f87171]/40 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] text-[#fecaca]">
            <span className="leading-snug">{errorMsg}</span>
            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleSignIn}
              className="px-2 py-1 rounded bg-white text-[#0f172a] font-bold text-[10px] whitespace-nowrap shrink-0"
            >
              {signingIn ? 'Signing in...' : 'Google Sign-In'}
            </button>
          </div>
        )}
      </form>

      {/* Scrolling Chat Feed */}
      <div ref={feedRef} className="flex-1 overflow-y-auto p-2.5 space-y-1.5 custom-scroll">
        {!sessionId ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 gap-3 text-[#94a3b8]">
            <div className="w-12 h-12 rounded-2xl bg-[#273245] border border-[#38bdf8]/40 flex items-center justify-center text-[#7dd3fc]">
              <MessageSquareQuote className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="text-sm font-bold text-white">Show Live YouTube Chat Here</div>
              <p className="text-xs leading-relaxed text-[#94a3b8]">
                Paste any live video URL above to read student messages, pin doubts directly to the board, and auto-fill the YT Wheel.
              </p>
            </div>
            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleSignIn}
              className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-bold text-[#e2e8f0] flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#facc15]" />
              <span>{signingIn ? 'Linking Google...' : 'Optional: Link Channel via Google'}</span>
            </button>
          </div>
        ) : visibleMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[#94a3b8] gap-1.5">
            <Users className="w-5 h-5 text-[#7dd3fc]" />
            <span>
              {normalizedFilter
                ? 'No chat messages match your filter.'
                : 'Connected! Waiting for new live chat messages...'}
            </span>
          </div>
        ) : (
          visibleMessages.map((m) => (
            <div
              key={m.id}
              className="group rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.07] px-2.5 py-1.5 flex items-start gap-2 transition-colors"
            >
              {m.avatarUrl ? (
                <img
                  src={m.avatarUrl}
                  alt=""
                  className="w-6 h-6 rounded-full object-cover shrink-0 mt-0.5 border border-white/20"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-6 h-6 rounded-full bg-[#0284c7] text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                  {m.author.slice(0, 1).toUpperCase()}
                </div>
              )}

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className={`text-[11px] font-extrabold truncate ${
                      m.role === 'owner'
                        ? 'text-[#facc15]'
                        : m.role === 'mod'
                        ? 'text-[#38bdf8]'
                        : m.role === 'member'
                        ? 'text-[#34d399]'
                        : 'text-[#cbd5e1]'
                    }`}
                  >
                    {m.author}
                  </span>
                  {m.role && (
                    <span className="px-1 py-0.2 rounded bg-white/10 text-[9px] font-bold uppercase text-[#e2e8f0]">
                      {m.role}
                    </span>
                  )}
                </div>
                <p className={`${textSizeClass} text-white leading-snug break-words mt-0.5`}>
                  {m.text}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  onPinMessageAsDoubt({
                    id: m.id,
                    author: m.author,
                    text: m.text,
                    pinnedAt: Date.now(),
                  })
                }
                title="Pin this message onto whiteboard"
                aria-label={`Pin ${m.author}'s message to board`}
                className="opacity-80 group-hover:opacity-100 w-7 h-7 rounded-lg bg-[#0b3d52] hover:bg-[#0284c7] text-[#7dd3fc] hover:text-white flex items-center justify-center shrink-0 mt-0.5"
              >
                <Pin className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
};
