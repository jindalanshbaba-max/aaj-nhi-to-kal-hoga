import React, { useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minus,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

interface SolveTimerWidgetProps {
  open: boolean;
  minimized: boolean;
  onToggleMinimize: () => void;
  onClose: () => void;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

function playBellChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const freqs = [880, 1318.5];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.58);
    });
    setTimeout(() => {
      void ctx.close();
    }, 1000);
  } catch {
    // ignore audio block
  }
}

export const SolveTimerWidget: React.FC<SolveTimerWidgetProps> = ({
  open,
  minimized,
  onToggleMinimize,
  onClose,
}) => {
  const [presetSec, setPresetSec] = useState(45);
  const [remSec, setRemSec] = useState(45);
  const [running, setRunning] = useState(false);
  const [muted, setMuted] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (!muted) playBellChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, muted]);

  if (!open) return null;

  const startDrag = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    const el = wrapRef.current;
    if (!el) return;
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;
    const rect = el.getBoundingClientRect();

    const mv = (me: PointerEvent) => {
      setPos({
        left: clamp(rect.left + (me.clientX - sx), 8, window.innerWidth - rect.width - 8),
        top: clamp(rect.top + (me.clientY - sy), 56, window.innerHeight - rect.height - 8),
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

  const mm = String(Math.floor(remSec / 60)).padStart(2, '0');
  const ss = String(remSec % 60).padStart(2, '0');
  const isFinished = remSec === 0;
  const isUrgent = running && remSec > 0 && remSec <= 10;

  if (minimized) {
    return (
      <div
        ref={wrapRef}
        onPointerDown={startDrag}
        style={pos ? { left: `${pos.left}px`, top: `${pos.top}px` } : { right: '14px', top: '68px' }}
        className="fixed z-[56] flex items-center gap-1.5 bg-[#0e141f]/95 backdrop-blur-xl border border-[#2a3852] rounded-xl px-2.5 py-1.5 shadow-2xl cursor-move touch-none"
      >
        <Timer
          className={`w-3.5 h-3.5 ${
            isFinished ? 'text-[#ff5468]' : isUrgent ? 'text-[#fb923c]' : 'text-[#facc15]'
          }`}
        />
        <span
          className={`font-mono-num text-xs font-extrabold ${
            isFinished ? 'text-[#ff7082]' : isUrgent ? 'text-[#fdba74]' : 'text-white'
          }`}
        >
          {mm}:{ss}
        </span>
        <button
          type="button"
          onClick={() => {
            if (remSec === 0) setRemSec(presetSec);
            setRunning((r) => !r);
          }}
          aria-label={running ? 'Pause solve timer' : 'Start solve timer'}
          className="w-6 h-6 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-[#10d47a] flex items-center justify-center"
        >
          {running ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
        </button>
        <button
          type="button"
          onClick={onToggleMinimize}
          aria-label="Expand solve timer"
          className="w-6 h-6 rounded-lg hover:bg-white/[0.1] text-[#cbd5e1] flex items-center justify-center"
        >
          <Maximize2 className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close solve timer"
          className="w-6 h-6 rounded-lg hover:bg-[#ff5468]/20 text-[#94a3b8] hover:text-[#ff7082] flex items-center justify-center"
        >
          <X className="w-3 h-3" />
        </button>
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      onPointerDown={startDrag}
      style={pos ? { left: `${pos.left}px`, top: `${pos.top}px` } : { right: '14px', top: '68px' }}
      className="fixed z-[56] w-64 bg-[#101622]/96 backdrop-blur-2xl border border-white/[0.14] rounded-2xl overflow-hidden shadow-[0_20px_56px_rgba(0,0,0,0.78)] cursor-move touch-none select-none"
    >
      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-gradient-to-b from-[#364154] to-[#262f3f] border-b border-white/[0.12]">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#facc15]">
          <Timer className="w-3.5 h-3.5" />
          <span>Classroom Timer</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            title={muted ? 'Unmute bell' : 'Mute bell'}
            aria-label={muted ? 'Unmute bell' : 'Mute bell'}
            className="w-7 h-7 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] text-[#e2e8f0] flex items-center justify-center"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 text-[#cbd5e1]" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onToggleMinimize}
            title="Minimize timer"
            aria-label="Minimize timer"
            className="w-7 h-7 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] text-[#e2e8f0] flex items-center justify-center"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              onClose();
            }}
            title="Close timer"
            aria-label="Close timer"
            className="w-7 h-7 rounded-lg bg-white/[0.08] hover:bg-[#ff5468]/25 text-[#e2e8f0] hover:text-white flex items-center justify-center"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="p-3 space-y-2.5">
      {/* Big Time Display */}
      <div
        className={`py-2 rounded-xl border text-center font-mono-num text-3xl font-extrabold tracking-tight ${
          isFinished
            ? 'bg-[#3f141e]/65 border-[#ff5468]/60 text-[#ff8a98]'
            : isUrgent
            ? 'bg-[#3b2414]/65 border-[#fb923c]/60 text-[#fdba74]'
            : 'bg-white/[0.04] border-white/[0.08] text-white'
        }`}
      >
        {mm}:{ss}
      </div>

      {/* Presets */}
      <div className="grid grid-cols-4 gap-1">
        {[
          { label: '30s', sec: 30 },
          { label: '45s', sec: 45 },
          { label: '60s', sec: 60 },
          { label: '2m', sec: 120 },
        ].map((p) => (
          <button
            key={p.sec}
            type="button"
            onClick={() => {
              setRunning(false);
              setPresetSec(p.sec);
              setRemSec(p.sec);
            }}
            className={`h-7 rounded-lg font-mono-num text-[11px] font-bold transition-colors ${
              presetSec === p.sec
                ? 'bg-[#0b3d52] text-[#7fe3ff] ring-1 ring-[#00c4ff]/50'
                : 'bg-white/[0.05] text-[#cbd5e1] hover:bg-white/[0.1]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            if (remSec === 0) setRemSec(presetSec);
            setRunning((r) => !r);
          }}
          className={`flex-1 h-9 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
            running
              ? 'bg-[#fb923c] text-[#220e00]'
              : 'bg-[#10d47a] text-[#031d14] hover:bg-[#24e68b]'
          }`}
        >
          {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{running ? 'Pause' : remSec === 0 ? 'Restart' : 'Start'}</span>
        </button>
        <button
          type="button"
          onClick={() => setRemSec((s) => Math.min(3599, s + 15))}
          className="h-9 px-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] font-mono-num text-xs font-bold text-[#7fe3ff]"
        >
          +15s
        </button>
        <button
          type="button"
          onClick={() => {
            setRunning(false);
            setRemSec(presetSec);
          }}
          aria-label="Reset timer"
          className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-[#cbd5e1] flex items-center justify-center"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
      </div>
    </div>
  );
};
