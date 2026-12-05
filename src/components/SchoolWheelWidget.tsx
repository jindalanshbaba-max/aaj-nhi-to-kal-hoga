import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Disc3,
  Maximize2,
  Minus,
  Plus,
  RefreshCw,
  Shuffle,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { ClassRanker } from '../shared/pollParser';
import { isSoundMuted } from '../utils/soundFx';

interface SchoolWheelWidgetProps {
  open: boolean;
  minimized: boolean;
  ytChatUsers: string[];
  pollStudents: ClassRanker[];
  onRefreshYtUsers?: () => Promise<string[] | null>;
  onToggleMinimize: () => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

const SLICE_COLORS = [
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#f43f5e',
  '#8b5cf6',
  '#06b6d4',
  '#ec4899',
  '#22c55e',
];

let wheelAudioCtx: AudioContext | null = null;

function playWheelSound(freq: number, dur = 0.04, gainVal = 0.08): void {
  if (isSoundMuted()) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!wheelAudioCtx || wheelAudioCtx.state === 'closed') {
      wheelAudioCtx = new AudioCtx();
    }
    if (wheelAudioCtx.state === 'suspended') {
      void wheelAudioCtx.resume().catch(() => {});
    }
    const ctx = wheelAudioCtx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.01);
  } catch {
    // ignore
  }
}

export const SchoolWheelWidget: React.FC<SchoolWheelWidgetProps> = ({
  open,
  minimized,
  ytChatUsers,
  pollStudents,
  onRefreshYtUsers,
  onToggleMinimize,
  onClose,
  onToast,
}) => {
  const [entries, setEntries] = useState<string[]>([]);
  const [newEntry, setNewEntry] = useState('');
  const [rotationDeg, setRotationDeg] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [removeAfterSpin, setRemoveAfterSpin] = useState(false);
  const [refreshingYt, setRefreshingYt] = useState(false);

  const animRef = useRef<number | null>(null);
  const rotRef = useRef(0);
  const manualListEditedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  const combinedYtUsers = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const name of ytChatUsers) {
      const clean = name.trim();
      if (!clean) continue;
      const k = clean.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(clean);
    }
    for (const r of pollStudents) {
      const clean = r.name.trim();
      if (!clean) continue;
      const k = clean.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(clean);
    }
    return out;
  }, [ytChatUsers, pollStudents]);

  // Auto-sync real YouTube live chat users until the teacher manually edits the wheel list
  useEffect(() => {
    if (!manualListEditedRef.current && combinedYtUsers.length > 0 && !spinning) {
      setEntries(combinedYtUsers.slice(0, 24));
    }
  }, [combinedYtUsers, spinning]);

  const validEntries = useMemo(
    () => entries.map((e) => e.trim()).filter(Boolean),
    [entries]
  );

  const handleLoadAllYt = () => {
    manualListEditedRef.current = false;
    setWinner(null);
    if (!combinedYtUsers.length) {
      onToast('No YouTube Live Chat users captured yet — tap Fetch YT Chat');
      return;
    }
    const list = combinedYtUsers.slice(0, 24);
    setEntries(list);
    onToast(`Loaded ${list.length} YouTube chat users`);
  };

  const handleLoadPollToppers = () => {
    manualListEditedRef.current = true;
    setWinner(null);
    if (!pollStudents.length) {
      onToast('No scored YouTube poll winners yet');
      return;
    }
    const list = pollStudents.slice(0, 20).map((r) => r.name);
    setEntries(list);
    onToast(`Loaded ${list.length} poll winners`);
  };

  const handleFetchYtChat = async () => {
    if (refreshingYt || !onRefreshYtUsers) return;
    setRefreshingYt(true);
    manualListEditedRef.current = false;
    setWinner(null);
    try {
      const fresh = await onRefreshYtUsers();
      if (fresh && fresh.length > 0) {
        setEntries(fresh.slice(0, 24));
      }
    } finally {
      setRefreshingYt(false);
    }
  };

  const handleAddEntry = () => {
    const trimmed = newEntry.trim();
    if (!trimmed) return;
    const parts = trimmed
      .split(/[\n,;]+/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (!parts.length) return;
    manualListEditedRef.current = true;
    setEntries((prev) => [...prev, ...parts].slice(0, 36));
    setNewEntry('');
  };

  const handleShuffle = () => {
    manualListEditedRef.current = true;
    setEntries((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
  };

  const handleSpin = useCallback(() => {
    if (spinning || validEntries.length < 2) return;
    setSpinning(true);
    setWinner(null);

    const startRot = rotRef.current;
    const extraSpins = 5 + Math.floor(Math.random() * 4);
    const deltaDeg = extraSpins * 360 + Math.random() * 360;
    const duration = 3800;
    const t0 = performance.now();
    const sliceDeg = 360 / validEntries.length;
    let lastSliceIdx = Math.floor(startRot / sliceDeg);

    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const curRot = startRot + deltaDeg * eased;
      rotRef.current = curRot;
      setRotationDeg(curRot);

      const curSliceIdx = Math.floor(curRot / sliceDeg);
      if (curSliceIdx !== lastSliceIdx) {
        lastSliceIdx = curSliceIdx;
        playWheelSound(520 + (curSliceIdx % 5) * 45, 0.025, 0.05);
      }

      if (p < 1) {
        animRef.current = requestAnimationFrame(tick);
      } else {
        setSpinning(false);
        const norm = ((360 - (curRot % 360)) + 360) % 360;
        const winIdx = Math.floor(norm / sliceDeg) % validEntries.length;
        const winName = validEntries[winIdx] || validEntries[0];
        setWinner(winName);
        playWheelSound(784, 0.14, 0.12);
        setTimeout(() => playWheelSound(1046, 0.22, 0.12), 110);
        if (removeAfterSpin && validEntries.length > 2) {
          manualListEditedRef.current = true;
          setEntries((prev) => prev.filter((_, idx) => idx !== winIdx));
        }
      }
    };

    animRef.current = requestAnimationFrame(tick);
  }, [spinning, validEntries, removeAfterSpin]);

  if (!open) return null;

  if (minimized) {
    return (
      <div className="fixed bottom-16 right-4 z-[64] flex items-center gap-1.5 bg-[#101622]/96 backdrop-blur-2xl border border-[#2a3852] rounded-xl px-2.5 py-1.5 shadow-[0_14px_38px_rgba(0,0,0,0.7)]">
        <button
          type="button"
          onClick={onToggleMinimize}
          className="flex items-center gap-2 text-xs font-bold text-[#facc15] hover:text-white whitespace-nowrap shrink-0"
        >
          <Disc3 className="w-3.5 h-3.5" />
          <span>{winner ? `Selected: ${winner}` : `YT Wheel (${validEntries.length})`}</span>
          <Maximize2 className="w-3 h-3 text-[#94a3b8]" />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close YT Wheel"
          className="w-6 h-6 rounded-lg hover:bg-white/[0.08] text-[#94a3b8] hover:text-white flex items-center justify-center shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  const wheelSize = 256;
  const cx = wheelSize / 2;
  const cy = wheelSize / 2;
  const r = wheelSize / 2 - 8;
  const count = Math.max(1, validEntries.length);
  const sliceAngle = (Math.PI * 2) / count;

  return (
    <div className="fixed inset-0 z-[72] bg-black/70 backdrop-blur-sm flex items-center justify-center p-2.5">
      <div className="w-full max-w-[740px] max-h-[88dvh] bg-[#0e141f] border border-white/[0.14] rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden">
        <div className="px-4 py-2.5 bg-gradient-to-b from-[#364154] to-[#262f3f] border-b border-white/[0.12] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            <Disc3 className="w-4 h-4 text-[#facc15]" />
            <span className="text-sm font-extrabold text-white">YT Wheel</span>
            <span className="text-[11px] font-semibold text-[#cbd5e1]">
              · YouTube Live Chat Users
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleMinimize}
              title="Minimize YT Wheel"
              aria-label="Minimize YT Wheel"
              className="w-8 h-8 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] text-[#e2e8f0] flex items-center justify-center"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title="Close YT Wheel"
              aria-label="Close YT Wheel"
              className="w-8 h-8 rounded-lg bg-white/[0.08] hover:bg-[#ff5468]/25 text-[#e2e8f0] hover:text-white flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 grid grid-cols-1 md:grid-cols-[1.02fr_1fr] gap-4 items-center">
          {/* Wheel Stage */}
          <div className="flex flex-col items-center gap-2.5">
            <div className="relative flex items-center justify-center">
              <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-[#facc15] drop-shadow" />
              <svg
                width={wheelSize}
                height={wheelSize}
                viewBox={`0 0 ${wheelSize} ${wheelSize}`}
                style={{ transform: `rotate(${rotationDeg}deg)` }}
                className="drop-shadow-[0_14px_30px_rgba(0,0,0,0.65)] select-none"
              >
                {validEntries.length === 0 ? (
                  <>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill="#121c2c"
                      stroke="#2a3a54"
                      strokeWidth={2}
                      strokeDasharray="6 6"
                    />
                    <text
                      x={cx}
                      y={cy - 6}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize={12}
                      fontWeight="700"
                    >
                      No YT users loaded
                    </text>
                    <text
                      x={cx}
                      y={cy + 14}
                      textAnchor="middle"
                      fill="#64748b"
                      fontSize={10}
                      fontWeight="600"
                    >
                      Fetch YT Chat or add names
                    </text>
                  </>
                ) : (
                  validEntries.map((label, i) => {
                    const a0 = -Math.PI / 2 + i * sliceAngle;
                    const a1 = a0 + sliceAngle;
                    const x0 = cx + Math.cos(a0) * r;
                    const y0 = cy + Math.sin(a0) * r;
                    const x1 = cx + Math.cos(a1) * r;
                    const y1 = cy + Math.sin(a1) * r;
                    const large = sliceAngle > Math.PI ? 1 : 0;
                    const d =
                      count === 1
                        ? `M ${cx} ${cy} m -${r},0 a ${r},${r} 0 1,0 ${r * 2},0 a ${r},${r} 0 1,0 -${r * 2},0`
                        : `M ${cx} ${cy} L ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1} ${y1} Z`;
                    const midDeg = ((a0 + sliceAngle / 2) * 180) / Math.PI;
                    const col = SLICE_COLORS[i % SLICE_COLORS.length];
                    return (
                      <g key={`${label}-${i}`}>
                        <path d={d} fill={col} stroke="#0e141f" strokeWidth={2} />
                        <g transform={`translate(${cx},${cy}) rotate(${midDeg})`}>
                          <text
                            x={r * 0.62}
                            y={4}
                            textAnchor="middle"
                            fill="#ffffff"
                            fontSize={count > 14 ? 9 : 11}
                            fontWeight="700"
                          >
                            {label.length > 13 ? `${label.slice(0, 12)}…` : label}
                          </text>
                        </g>
                      </g>
                    );
                  })
                )}
                {validEntries.length > 0 && (
                  <circle cx={cx} cy={cy} r={20} fill="#0e141f" stroke="#ffffff" strokeWidth={3} />
                )}
              </svg>
            </div>

            <button
              type="button"
              disabled={spinning || validEntries.length < 2}
              onClick={handleSpin}
              className="h-10 px-7 rounded-xl bg-[#facc15] hover:bg-[#fde047] disabled:opacity-45 text-[#1c1300] font-extrabold text-sm shadow-lg transition-transform active:scale-95 whitespace-nowrap"
            >
              {spinning ? 'Spinning…' : 'Spin YT Wheel'}
            </button>

            {winner && (
              <div className="px-4 py-1.5 rounded-xl bg-[#0e2a20] border border-[#10d47a] text-[#6ee7b7] flex items-center gap-2 text-sm font-extrabold">
                <Trophy className="w-4 h-4 text-[#facc15]" />
                <span>Picked: {winner}</span>
              </div>
            )}
          </div>

          {/* Right YouTube Live Chat Users & Controls */}
          <div className="space-y-2.5 bg-white/[0.03] border border-white/[0.08] rounded-xl p-3">
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={handleFetchYtChat}
                disabled={refreshingYt || !onRefreshYtUsers}
                className="h-8 px-2 rounded-lg bg-[#0b3d52] hover:bg-[#0e4d67] disabled:opacity-50 text-[11px] font-bold text-[#7fe3ff] flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshingYt ? 'animate-spin' : ''}`} />
                <span>{refreshingYt ? 'Loading…' : 'Fetch YT'}</span>
              </button>
              <button
                type="button"
                onClick={handleLoadAllYt}
                className="h-8 px-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-[11px] font-bold text-[#e2e8f0] flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <Users className="w-3.5 h-3.5 text-[#10d47a]" />
                <span>Chatters ({combinedYtUsers.length})</span>
              </button>
              <button
                type="button"
                onClick={handleLoadPollToppers}
                className="h-8 px-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-[11px] font-bold text-[#e2e8f0] flex items-center justify-center gap-1 whitespace-nowrap"
              >
                <Trophy className="w-3.5 h-3.5 text-[#facc15]" />
                <span>Winners ({pollStudents.length})</span>
              </button>
            </div>

            <div className="flex gap-1.5">
              <input
                type="text"
                value={newEntry}
                onChange={(e) => setNewEntry(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddEntry();
                }}
                placeholder="Add YT user or paste comma list…"
                className="flex-1 h-8 px-2.5 rounded-lg bg-[#090d14] border border-white/[0.1] text-xs text-white placeholder-[#64748b] outline-none focus:border-[#00c4ff]"
              />
              <button
                type="button"
                onClick={handleAddEntry}
                aria-label="Add YouTube user"
                className="w-8 h-8 rounded-lg bg-[#00c4ff] text-[#041822] font-bold flex items-center justify-center shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-40 min-h-[110px] overflow-y-auto space-y-1 pr-1 custom-scroll">
              {entries.length === 0 ? (
                <div className="text-[11px] text-[#94a3b8] leading-relaxed px-2 py-4 text-center border border-dashed border-white/[0.1] rounded-lg">
                  Link a YouTube Live stream in Live Poll → Operator and tap{' '}
                  <strong className="text-[#7fe3ff]">Fetch YT</strong>, or add YouTube viewer names above.
                </div>
              ) : (
                entries.map((item, idx) => (
                  <div
                    key={`${item}-${idx}`}
                    className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-white/[0.04] text-xs text-[#e2e8f0]"
                  >
                    <span className="truncate">{item}</span>
                    <button
                      type="button"
                      onClick={() => {
                        manualListEditedRef.current = true;
                        setEntries((prev) => prev.filter((_, i) => i !== idx));
                      }}
                      aria-label={`Remove ${item}`}
                      className="text-[#94a3b8] hover:text-[#ff7082] shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => setRemoveAfterSpin((v) => !v)}
                className={`h-8 px-2.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 whitespace-nowrap ${
                  removeAfterSpin
                    ? 'bg-[#0b3d52] border-[#00c4ff] text-[#7fe3ff]'
                    : 'bg-white/[0.03] border-white/[0.08] text-[#94a3b8]'
                }`}
              >
                <Check className="w-3 h-3" />
                <span>No Repeat</span>
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleShuffle}
                  title="Shuffle users"
                  className="h-8 px-2.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-xs font-bold text-[#cbd5e1] flex items-center gap-1"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Shuffle</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    manualListEditedRef.current = true;
                    setWinner(null);
                    setEntries([]);
                  }}
                  title="Clear list"
                  aria-label="Clear list"
                  className="w-8 h-8 rounded-lg bg-white/[0.05] hover:bg-[#ff5468]/20 text-[#cbd5e1] hover:text-[#ff7082] flex items-center justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
